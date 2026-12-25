import { constants } from 'node:fs';
import { lstat, mkdir, open, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const resourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTIONS = new Set(['generate', 'skip']);
const MODES = new Set(['fresh', 'existing']);

async function loadCatalog(root = resourceRoot) {
  const catalog = JSON.parse(await readFile(path.join(root, 'lib', 'catalog.json'), 'utf8'));
  if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.artifacts)) throw new Error('Unsupported document catalog.');
  return catalog;
}

const normalizeAlias = value => String(value ?? '').trim().toLowerCase();

export async function listArtifacts({ category, upstream, resourceDir = resourceRoot } = {}) {
  const catalog = await loadCatalog(resourceDir);
  if (category && !catalog.categories.some(item => item.id === category)) throw new Error(`Unknown category: ${category}`);
  return catalog.artifacts.filter(item => (!category || item.category === category) && (!upstream || item.template.upstream === upstream));
}

export async function getArtifact(id, options = {}) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Choose a document artifact ID.');
  const choices = await listArtifacts(options);
  const normalized = normalizeAlias(id);
  const exact = choices.find(item => normalizeAlias(item.id) === normalized);
  if (exact) return exact;
  const matches = choices.filter(item => item.aliases.some(alias => normalizeAlias(alias) === normalized));
  if (matches.length > 1) throw new Error(`Ambiguous artifact "${id}": choose ${matches.map(item => item.id).join(', ')}.`);
  if (!matches.length) throw new Error(`Unknown artifact: ${id}`);
  return matches[0];
}

function relativeParts(value) {
  if (typeof value !== 'string' || !value || value.includes('\0') || value.includes('\\') || /^[/~]|^[A-Za-z]:/.test(value)) throw new Error('A safe project-relative path is required.');
  const parts = value.split('/');
  if (parts.some(part => part === '' || part === '.' || part === '..' || /[<>:"|?*\x00-\x1f]/.test(part) || /[. ]$/.test(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) throw new Error('Unsafe path segment.');
  return parts;
}

async function confined(root, relative, { createParents = false, mustExist = true } = {}) {
  const parts = relativeParts(relative);
  const base = await realpath(root);
  if (!(await lstat(base)).isDirectory()) throw new Error('Project/resource root must be a directory.');
  let current = base;
  for (let index = 0; index < parts.length; index++) {
    current = path.join(current, parts[index]);
    const parent = index < parts.length - 1;
    let stat;
    try { stat = await lstat(current); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (parent && createParents) {
        try { await mkdir(current); } catch (mkdirError) { if (mkdirError.code !== 'EEXIST') throw mkdirError; }
        stat = await lstat(current);
      } else if (parent || mustExist) throw error;
      else return current;
    }
    if (stat.isSymbolicLink()) throw new Error(`Symbolic links are not allowed in artifact paths: ${relative}`);
    if (parent && !stat.isDirectory()) throw new Error(`Artifact parent is not a directory: ${relative}`);
    if (!parent && !stat.isFile()) throw new Error(`Artifact is not a file: ${relative}`);
  }
  return current;
}

export async function readTemplate(id, options = {}) {
  const artifact = await getArtifact(id, options);
  const source = await confined(options.resourceDir ?? resourceRoot, artifact.template.path);
  return { artifact, content: await readFile(source, 'utf8') };
}

export async function selectArtifact(id, { action, mode, ...options } = {}) {
  if (!ACTIONS.has(action)) throw new Error('Explicitly choose generate or skip.');
  if (!MODES.has(mode)) throw new Error('Explicitly choose fresh or existing project mode.');
  const artifact = await getArtifact(id, options);
  return { artifact, action, mode, status: action === 'skip' ? 'skipped' : 'selected', writes: false };
}

function draftMarkdown(content, artifact) {
  const marker = `<!-- Arcwrit draft: ${artifact.id}; input and decisions require user confirmation. Source: ${artifact.template.upstream}/${artifact.template.path}. -->\n\n`;
  const match = content.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (match && /^status\s*:/m.test(match[0]) && !/^status\s*:\s*["']?draft["']?\s*(?:#.*)?$/m.test(match[0])) {
    throw new Error('Generated documents must retain draft status until reviewed.');
  }
  let body = match ? content.slice(match[0].length) : content;
  if (artifact.template.upstream === 'bmad' && artifact.mode === 'facilitated') {
    // BMAD progress treats any section without an open marker as settled.
    // Mark every real section open until the facilitator verifies it.
    let fence = null;
    const lines = body.split(/\r?\n/);
    const result = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const delimiter = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (delimiter) {
        if (!fence) fence = delimiter[1];
        else if (delimiter[1][0] === fence[0] && delimiter[1].length >= fence.length) fence = null;
      }
      result.push(line);
      const section = !fence && line.match(/^##\s+(.+?)\s*$/);
      if (section && section[1].toLowerCase() !== 'table of contents' && lines[i + 1]?.trim() !== '<!-- open -->') result.push('<!-- open -->');
    }
    body = result.join('\n');
  }
  return (match?.[0] ?? '') + marker + body;
}

/** Explicit selection only. Never write a skipped or unconfirmed output, or overwrite an existing file. */
export async function generateDocument({ id, action, mode, confirmed, projectRoot, outputPath, content, evidence, resourceDir = resourceRoot } = {}) {
  const selection = await selectArtifact(id, { action, mode, resourceDir });
  if (action === 'skip') return selection;
  if (confirmed !== true) throw new Error('Document generation requires explicit confirmation.');
  if (typeof projectRoot !== 'string' || !projectRoot) throw new Error('A project root is required.');
  relativeParts(outputPath);
  const artifact = selection.artifact;
  if (artifact.format !== 'markdown' || !outputPath.toLowerCase().endsWith('.md')) throw new Error('Only Markdown documents can be generated directly. For structured files, use the named upstream helper workflow.');
  // The underlying skill text is a workflow, not an output template. Require its result, never copy it as a fake report.
  if (artifact.template.kind === 'workflow' && (typeof content !== 'string' || !content.trim())) throw new Error('This artifact is workflow-generated: run the applicable workflow and supply its draft result.');
  if (artifact.requiresEvidence && (!Array.isArray(evidence) || !evidence.length || evidence.some(item => typeof item !== 'string' || !item.trim()))) throw new Error('A workflow requiring evidence must supply concrete source or verification references.');
  if (content !== undefined && (typeof content !== 'string' || !content.trim())) throw new Error('Document content must be nonempty Markdown.');
  const templateResult = await readTemplate(artifact.id, { resourceDir });
  let body = draftMarkdown(content ?? templateResult.content, artifact);
  // References are data only and do not constitute verified proof.
  if (artifact.requiresEvidence) body += '\n\n## Supplied evidence references (not independently verified)\n' + evidence.map(item => `- ${item.replace(/\r?\n/g, ' ')}`).join('\n') + '\n';
  const destination = await confined(projectRoot, outputPath, { createParents: true, mustExist: false });
  const handle = await open(destination, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0), 0o644);
  try {
    await handle.writeFile(body, 'utf8');
  } finally { await handle.close(); }
  return { ...selection, status: 'draft', writes: true, path: destination, needsReview: true };
}

function sectionNames(content) {
  return content.replace(/<!--[^]*?-->/g, '').split(/\r?\n/).map(line => line.match(/^#{2,6}\s+(.+?)\s*#*\s*$/)?.[1]).filter(Boolean);
}

/** Existing-doc inspection is read-only and explicitly limited to template structure. */
export async function auditExistingDocument({ id, projectRoot, existingPath, resourceDir = resourceRoot } = {}) {
  if (typeof projectRoot !== 'string' || !projectRoot) throw new Error('A project root is required.');
  const source = await confined(projectRoot, existingPath);
  const existing = await readFile(source, 'utf8');
  const { artifact, content: template } = await readTemplate(id, { resourceDir });
  if (artifact.template.kind !== 'template' || artifact.format !== 'markdown') return { artifact, path: source, status: 'workflow-review-required', writes: false };
  const headings = sectionNames(existing);
  const expected = sectionNames(template);
  const missingSections = expected.filter(item => !headings.some(value => normalizeAlias(value) === normalizeAlias(item)));
  const unresolved = existing.split(/\r?\n/).filter(line => /\[(?:ASSUMPTION|TBD|TODO|OPEN QUESTION)(?::|\])/i.test(line) || /\{title\}/.test(line)).length;
  return { artifact, path: source, status: 'review-required', writes: false, missingSections, unresolvedMarkers: unresolved, notes: 'Structural hints only. No semantic or approval judgment is made.' };
}
