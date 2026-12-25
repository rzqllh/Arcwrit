import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditExistingDocument, generateDocument, getArtifact, listArtifacts, readTemplate, selectArtifact } from '../lib/document-catalog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function tempProject(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'rangkai-docs-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test('catalog retains every facilitated BMAD template, canonical IDs, outputs, capability records, and method source files', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'lib/catalog.json'), 'utf8'));
  const artifacts = await listArtifacts();
  assert.equal(new Set(artifacts.map(artifact => artifact.id)).size, artifacts.length);
  assert.equal(artifacts.length, 99);
  const bmadDocs = artifacts.filter(a => a.template.upstream === 'bmad' && a.template.path.includes('/doc-templates/template-'));
  assert.equal(bmadDocs.length, 60);
  assert.equal(bmadDocs.filter(a => a.category === 'dev').length, 35);
  assert.equal(bmadDocs.filter(a => a.category === 'founder').length, 17);
  assert.equal(bmadDocs.filter(a => a.category === 'creative').length, 8);
  for (const artifact of artifacts) {
    assert.deepEqual(artifact.selection.actions, ['generate', 'skip']);
    assert.deepEqual(artifact.selection.modes, ['fresh', 'existing']);
    const { content } = await readTemplate(artifact.id);
    assert.ok(content.length > 0, artifact.id);
    for (const reference of [artifact.guidance, artifact.rubric, ...(artifact.helpers ?? [])].filter(Boolean)) await access(path.join(root, reference));
  }
  assert.equal(catalog.capabilities.filter(c => c.upstream === 'bmad' && c.status === 'active').length, 25);
  assert.equal(catalog.capabilities.filter(c => c.upstream === 'bmad' && c.status === 'deprecated').length, 2);
  assert.equal(catalog.capabilities.filter(c => c.upstream === 'bmad' && c.status === 'metadata').length, 3);
  assert.equal(catalog.capabilities.filter(c => c.upstream === 'openspec' && c.status === 'active').length, 13);
  assert.equal(catalog.capabilities.filter(c => c.upstream === 'anti-slop' && c.status === 'active').length, 7);
  for (const capability of catalog.capabilities) {
    await access(path.join(root, capability.source));
    for (const helper of capability.helpers ?? []) await access(path.join(root, helper));
  }
  assert.equal(catalog.methodCatalogs.reduce((total, item) => total + item.rows, 0), 295);
  for (const catalogFile of catalog.methodCatalogs) await access(path.join(root, catalogFile.path));
  assert.equal(catalog.retired.reduce((total, item) => total + item.removed.length, 0), 96);
});

test('BMAD catalog indexes the actual installed template and method files, not merely totals', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'lib/catalog.json'), 'utf8'));
  const skillsDir = 'vendor/bmad/skills';
  const files = (await readdir(path.join(root, skillsDir), { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
  const templates = files.filter(file => /\/doc-templates\/template-[^/]+\.md$/.test(file)).sort();
  const registered = catalog.artifacts.filter(a => a.template.upstream === 'bmad' && a.template.path.includes('/doc-templates/template-'));
  assert.deepEqual(registered.map(a => a.template.path).sort(), templates);
  const methods = files.filter(file => /\/(?:methods(?:-[^/]*)?|brain-methods)\.csv$/.test(file)).sort();
  assert.deepEqual(catalog.methodCatalogs.map(c => c.path).sort(), methods);
  for (const artifact of registered) {
    const template = await readFile(path.join(root, artifact.template.path), 'utf8');
    const frontmatter = template.split(/^---\r?$/m)[1];
    assert.ok(frontmatter, artifact.id);
    for (const key of ['guidance', 'rubric', 'methods']) {
      const value = frontmatter.match(new RegExp(`^${key}: *([^\\r\\n]+)$`, 'm'))?.[1]?.trim();
      if (!value) {
        assert.ok(key === 'methods' || !artifact[key], `${artifact.id}: unexpected ${key}`);
        continue;
      }
      const expected = path.posix.join(path.posix.dirname(artifact.template.path), value);
      if (key === 'methods') assert.ok(methods.includes(expected), `${artifact.id}: missing ${expected}`);
      else assert.equal(artifact[key], expected, `${artifact.id}: mismatched ${key}`);
    }
  }
  for (const method of catalog.methodCatalogs) {
    const source = await readFile(path.join(root, method.path), 'utf8');
    const records = source.trimEnd().split(/\r?\n/);
    assert.equal(records[0], method.columns.join(','), method.path);
    assert.equal(records.length - 1, method.rows, method.path);
  }
});

test('resolve canonical, unambiguous aliases, and explicit category without guessing conflicts', async () => {
  assert.equal((await getArtifact('prd')).id, 'dev/prd');
  assert.equal((await getArtifact('founder/proposal')).category, 'founder');
  await assert.rejects(getArtifact('proposal'), /Ambiguous artifact/);
  assert.equal((await getArtifact('proposal', { category: 'dev' })).id, 'dev/change-proposal');
  await assert.rejects(getArtifact('fabricated-not-real'), /Unknown artifact/);
  await assert.rejects(listArtifacts({ category: 'not-real' }), /Unknown category/);
});

test('explicit Generate/Skip and fresh/existing modes never imply consent or mutate on selection', async t => {
  const projectRoot = await tempProject(t);
  await assert.rejects(selectArtifact('prd', { mode: 'fresh' }), /choose generate or skip/);
  await assert.rejects(selectArtifact('prd', { action: 'generate' }), /choose fresh or existing/);
  assert.equal((await selectArtifact('prd', { action: 'generate', mode: 'existing' })).writes, false);
  assert.equal((await generateDocument({ id: 'prd', action: 'skip', mode: 'fresh', projectRoot, outputPath: 'PRD.md' })).status, 'skipped');
  await assert.rejects(generateDocument({ id: 'prd', action: 'generate', mode: 'fresh', confirmed: false, projectRoot, outputPath: 'PRD.md' }), /explicit confirmation/);
  assert.deepEqual(await readdir(projectRoot), []);
});

test('generation writes a draft from a real template once and preserves existing documents', async t => {
  const projectRoot = await tempProject(t);
  const request = { id: 'prd', action: 'generate', mode: 'fresh', confirmed: true, projectRoot, outputPath: 'docs/PRD.md' };
  const result = await generateDocument(request);
  assert.equal(result.status, 'draft');
  assert.equal(result.needsReview, true);
  assert.equal(result.writes, true);
  const written = await readFile(result.path, 'utf8');
  assert.ok(written.startsWith('---\n'));
  assert.match(written, /Rangkai draft: dev\/prd/);
  assert.match(written, /## Problem and users/);
  await assert.rejects(generateDocument({ ...request, mode: 'existing' }), { code: 'EEXIST' });
  assert.equal(await readFile(result.path, 'utf8'), written);
  const audit = await auditExistingDocument({ id: 'prd', projectRoot, existingPath: 'docs/PRD.md' });
  assert.equal(audit.status, 'review-required');
  assert.equal(audit.writes, false);
  assert.equal(await readFile(result.path, 'utf8'), written);
});

test('path confinement blocks traversal, absolute, path separators and symlink escapes', async t => {
  const projectRoot = await tempProject(t);
  const outside = await tempProject(t);
  const request = { id: 'prd', action: 'generate', mode: 'fresh', confirmed: true, projectRoot };
  for (const outputPath of ['../escape.md', '/root.md', 'C:/escape.md', 'docs\\escape.md', 'docs//file.md', 'docs/../file.md', 'CON.md']) {
    await assert.rejects(generateDocument({ ...request, outputPath }), /safe|Unsafe/i, outputPath);
  }
  await symlink(outside, path.join(projectRoot, 'link'));
  await assert.rejects(generateDocument({ ...request, outputPath: 'link/escape.md' }), /Symbolic links/);
  await mkdir(path.join(projectRoot, 'docs'));
  const outsideFile = path.join(outside, 'target.md');
  await writeFile(outsideFile, 'untouched');
  await symlink(outsideFile, path.join(projectRoot, 'docs/target.md'));
  await assert.rejects(generateDocument({ ...request, outputPath: 'docs/target.md' }), /Symbolic links/);
  await assert.rejects(auditExistingDocument({ id: 'prd', projectRoot, existingPath: 'docs/target.md' }), /Symbolic links/);
  assert.equal(await readFile(outsideFile, 'utf8'), 'untouched');
});

test('workflow-only outputs and evidence gates never fabricate reports or structured files', async t => {
  const projectRoot = await tempProject(t);
  const request = { id: 'dev/measured-design-spec', action: 'generate', mode: 'existing', confirmed: true, projectRoot, outputPath: 'design.md' };
  await assert.rejects(generateDocument(request), /workflow-generated/);
  await assert.rejects(generateDocument({ ...request, content: '# Measurements' }), /supply concrete source/);
  const result = await generateDocument({ ...request, content: '# Measurements\nMeasured evidence provided for review.', evidence: ['capture/measurements.json'] });
  assert.equal(result.status, 'draft');
  const text = await readFile(result.path, 'utf8');
  assert.match(text, /not independently verified/);
  assert.doesNotMatch(text, /Non-Negotiable Rules & Hygiene/);
  await assert.rejects(generateDocument({ ...request, id: 'dev/ticket-breakdown', outputPath: 'tickets.toml', content: 'sample' }), /Only Markdown/);
});

test('facilitated drafts keep unresolved sections open and cannot claim final status', async t => {
  const projectRoot = await tempProject(t);
  const request = { id: 'creative/character', action: 'generate', mode: 'fresh', confirmed: true, projectRoot };
  const result = await generateDocument({ ...request, outputPath: 'character.md' });
  const draft = await readFile(result.path, 'utf8');
  assert.equal((draft.match(/<!-- open -->/g) ?? []).length, 9);
  assert.doesNotMatch(draft, /## Table of Contents\r?\n<!-- open -->/);
  await assert.rejects(generateDocument({ ...request, outputPath: 'final.md', content: '---\nstatus: final\n---\n# Character\n## Concept\nSome text\n' }), /draft/i);
  const supplied = await generateDocument({ ...request, outputPath: 'supplied.md', content: '# Character\n## Concept\nText\n```md\n## Example\n```\n' });
  const body = await readFile(supplied.path, 'utf8');
  assert.match(body, /## Concept\n<!-- open -->/);
  assert.doesNotMatch(body, /## Example\n<!-- open -->/);
});
