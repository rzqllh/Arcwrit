import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { loadRuntimeArchive, extractRuntimeArchive } from './archive.mjs';

const shared = '.agents/skills';
const own = (name) => '.' + name + '/skills';
// Shared project roots are used only when the host is known to read them.
// Dedicated global roots reflect documented user-scope discovery paths.
export const AGENTS = Object.freeze([
  ['agents', 'Universal (.agents)', shared, shared],
  ['codex', 'Codex', shared, shared],
  ['antigravity', 'Antigravity', shared, '.gemini/config/skills'],
  ['opencode', 'OpenCode', shared, '.config/opencode/skills'],
  ['claude', 'Claude Code', own('claude'), own('claude')],
  ['cursor', 'Cursor', own('cursor'), own('cursor')],
  ['cline', 'Cline', own('claude'), own('cline')],
  ['gemini', 'Gemini CLI', own('gemini'), own('gemini')],
  ['amp', 'Amp', shared, '.config/agents/skills'],
  ['hermes', 'Hermes Agent', shared, own('hermes')],
  ['copilot', 'GitHub Copilot', shared, shared],
  ['kimi', 'Kimi Code', shared, shared],
  ['deepseek', 'DeepSeek Harness', shared, shared],
  ['muse', 'Muse Code', shared, shared],
  ['kilo', 'Kilo Code', shared, shared],
  ['qoder', 'Qoder', own('qoder'), own('qoder')],
  ['pi', 'Pi', shared, '.pi/agent/skills'],
  ['qwen', 'Qwen Code', shared, shared],
].map(([id, label, project, global]) => Object.freeze({ id, label, project, global })));

const aliases = { universal: 'agents', 'claude-code': 'claude', 'gemini-cli': 'gemini', 'github-copilot': 'copilot', 'hermes-agent': 'hermes', 'kimi-code': 'kimi', 'qwen-code': 'qwen', 'dsh': 'deepseek', 'kilocode': 'kilo' };
// Stable ownership protocol: Arcwrit is a brand rename, not a second installation.
// Existing Rangkai releases can recognize updated manifests and the same resources.
const marker = '.rangkai-install.json';
const namePattern = /^[a-z][a-z0-9-]*$/;
const hash = (data) => createHash('sha256').update(data).digest('hex');
const existing = (file) => {
  try { return fs.lstatSync(file); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
};
const plainDirectory = (file) => {
  const info = existing(file);
  if (!info) return false;
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Unsafe/non-directory path: ' + file);
  return true;
};
function assertSafePath(base, destination) {
  const relative = path.relative(base, destination);
  if (!relative || relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) throw new Error('Destination outside install base: ' + destination);
  let cursor = base;
  for (const segment of relative.split(path.sep)) {
    cursor = path.join(cursor, segment);
    if (!plainDirectory(cursor)) break;
  }
}

export function normalizeAgents(value) {
  const input = typeof value === 'string' ? value.split(',') : value;
  if (!Array.isArray(input) || !input.length) throw new Error('Select at least one agent.');
  const result = [...new Set(input.map((id) => {
    if (typeof id !== 'string') throw new Error('Agent IDs must be strings.');
    const key = id.trim().toLowerCase();
    return Object.hasOwn(aliases, key) ? aliases[key] : key;
  }))];
  for (const id of result) if (!AGENTS.some((a) => a.id === id)) throw new Error('Unsupported agent: ' + id);
  return result;
}

export function resolveTargets(scope, agents, { cwd = process.cwd(), home = os.homedir(), env = process.env } = {}) {
  if (scope !== 'project' && scope !== 'global') throw new Error('Scope must be project or global.');
  const base = path.resolve(scope === 'global' ? home : cwd);
  const targets = new Map();
  for (const id of normalizeAgents(agents)) {
    const agent = AGENTS.find((item) => item.id === id);
    let targetBase = base;
    let root = path.join(base, ...agent[scope].split('/'));
    // XDG_CONFIG_HOME is specific to Unix-style config paths. Never assume
    // an external custom root is safe without using its own real base.
    if (scope === 'global' && ['opencode', 'amp'].includes(id) && env.XDG_CONFIG_HOME && path.isAbsolute(env.XDG_CONFIG_HOME)) {
      targetBase = path.resolve(env.XDG_CONFIG_HOME);
      root = path.join(targetBase, id === 'opencode' ? 'opencode' : 'agents', 'skills');
    }
    const key = process.platform === 'win32' ? root.toLowerCase() : root;
    if (!targets.has(key)) targets.set(key, { base: targetBase, skillsRoot: root, resourcesRoot: path.join(path.dirname(root), 'rangkai-resources'), agents: [] });
    targets.get(key).agents.push(id);
  }
  return [...targets.values()];
}

// Existing config directories are suggestions only. A shared root never
// proves a particular assistant is installed.
export function detectAgents(scope, { cwd = process.cwd(), home = os.homedir(), env = process.env } = {}) {
  if (!['project', 'global'].includes(scope)) throw new Error('Scope must be project or global.');
  const roots = {
    codex: '.codex', antigravity: scope === 'global' ? '.gemini/config' : '.agent',
    opencode: scope === 'global' ? '.config/opencode' : '.opencode',
    claude: '.claude', cursor: '.cursor', cline: '.cline', gemini: '.gemini',
    amp: scope === 'global' ? '.config/agents' : '.amp', hermes: '.hermes',
    copilot: '.github/skills', kimi: '.kimi-code', deepseek: '.dsh', muse: '.muse',
    kilo: '.kilo', qoder: '.qoder', pi: '.pi', qwen: '.qwen',
    agents: '.agents/skills',
  };
  const base = path.resolve(scope === 'global' ? home : cwd);
  return AGENTS.filter(({id}) => {
    const p = scope === 'global' && ['opencode', 'amp'].includes(id)
      && env.XDG_CONFIG_HOME && path.isAbsolute(env.XDG_CONFIG_HOME)
      ? path.join(env.XDG_CONFIG_HOME, id === 'opencode' ? 'opencode' : 'agents')
      : path.join(base, roots[id]);
    return Boolean(existing(p)?.isDirectory());
  }).map(({id}) => id);
}

// Inventory includes empty directories and file types, not just file bytes.
function inventory(directory, include = () => true) {
  if (!plainDirectory(directory)) return null;
  const result = Object.create(null);
  function visit(current, prefix = '') {
    for (const name of fs.readdirSync(current).sort()) {
      const file = path.join(current, name);
      const rel = prefix ? prefix + '/' + name : name;
      if (!include(rel)) continue;
      const info = fs.lstatSync(file);
      if (info.isSymbolicLink()) throw new Error('Symlink not supported in managed trees: ' + file);
      if (info.isDirectory()) {
        result[rel] = 'dir';
        visit(file, rel);
      } else if (info.isFile()) {
        result[rel] = 'sha256:' + hash(fs.readFileSync(file));
      } else throw new Error('Unsupported file type: ' + file);
    }
  }
  visit(directory);
  return result;
}

function sameInventory(a, b) {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keys = Object.keys(a).sort();
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && a[k] === b[k]);
}

function includeRuntime(relative) {
  return !relative.split('/').some((segment) => ['tests', 'test', '__tests__', '__pycache__'].includes(segment)
    || /\.(?:test|spec)\.[^.]+$/.test(segment));
}

function sourcePackage(packageRoot) {
  const skills = path.join(packageRoot, 'skills');
  if (!plainDirectory(skills)) throw new Error('Package is missing skills/.');
  const manifests = Object.create(null);
  for (const name of fs.readdirSync(skills).sort()) {
    const dir = path.join(skills, name);
    if (!existing(dir)?.isDirectory()) continue;
    if (!namePattern.test(name) || !existing(path.join(dir, 'SKILL.md'))?.isFile()) throw new Error('Invalid skill package: ' + name);
    manifests[name] = inventory(dir);
  }
  if (!Object.keys(manifests).length) throw new Error('Package contains no skills.');
  const vendor = path.join(packageRoot, 'vendor');
  const vendorFiles = inventory(vendor);
  if (!vendorFiles) throw new Error('Package is missing vendor/.');
  const resources = { vendor: 'dir' };
  for (const [k, v] of Object.entries(vendorFiles)) resources['vendor/' + k] = v;
  const runtimeArchive = loadRuntimeArchive(path.join(vendor, 'openspec'));
  if (runtimeArchive) {
    if (Object.hasOwn(vendorFiles, 'openspec/node_modules')) throw new Error('Bundled runtime archive must not coexist with a node_modules tree.');
    for (const [k, v] of Object.entries(runtimeArchive.tree)) resources['vendor/openspec/' + k] = v;
  }
  const libRoot = path.join(packageRoot, 'lib');
  const library = inventory(libRoot, includeRuntime);
  if (library) {
    resources.lib = 'dir';
    for (const [k, v] of Object.entries(library)) resources['lib/' + k] = v;
  }
  let version = 'development';
  if (existing(path.join(packageRoot, 'package.json'))?.isFile()) version = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).version ?? version;
  return { root: packageRoot, skills: manifests, resources, hasLibrary: Boolean(library), runtimeArchive, version };
}

function loadManifest(target) {
  if (!plainDirectory(target.resourcesRoot)) return null;
  const p = path.join(target.resourcesRoot, marker);
  if (!existing(p)?.isFile() || existing(p).isSymbolicLink()) throw new Error('Unmanaged resource directory: ' + target.resourcesRoot);
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { throw new Error('Invalid ownership manifest: ' + p); }
  if (manifest?.schema !== 1 || manifest.owner !== 'rangkai-skills' || typeof manifest.skills !== 'object' || !manifest.skills || typeof manifest.resources !== 'object' || !manifest.resources || !Array.isArray(manifest.agents) || Object.keys(manifest.skills).some((n) => !namePattern.test(n))) throw new Error('Invalid ownership manifest: ' + p);
  return manifest;
}

function inspect(target, pkg) {
  assertSafePath(target.base, target.skillsRoot);
  assertSafePath(target.base, target.resourcesRoot);
  const old = loadManifest(target);
  const conflicts = [];
  if (old) {
    const observed = inventory(target.resourcesRoot);
    delete observed[marker];
    if (!sameInventory(old.resources, observed)) conflicts.push('Resource tree modified: ' + target.resourcesRoot);
    for (const [name, expected] of Object.entries(old.skills)) {
      const p = path.join(target.skillsRoot, name);
      if (!sameInventory(expected, inventory(p))) conflicts.push('Owned skill missing or modified: ' + p);
    }
  }
  if (pkg) for (const name of Object.keys(pkg.skills)) {
    if (!old?.skills || !Object.hasOwn(old.skills, name)) {
      const p = path.join(target.skillsRoot, name);
      if (existing(p)) conflicts.push('Unmanaged skill exists: ' + p);
    }
  }
  return { old, conflicts };
}

function stageResources(pkg, stage, target, old) {
  fs.mkdirSync(stage);
  fs.cpSync(path.join(pkg.root, 'vendor'), path.join(stage, 'vendor'), { recursive: true, errorOnExist: true, force: false });
  if (pkg.runtimeArchive) extractRuntimeArchive(path.join(stage, 'vendor', 'openspec'), pkg.runtimeArchive);
  if (pkg.hasLibrary) {
    const lib = path.join(pkg.root, 'lib');
    fs.cpSync(lib, path.join(stage, 'lib'), {
      recursive: true, errorOnExist: true, force: false,
      filter: (src) => includeRuntime(path.relative(lib, src).split(path.sep).join('/')),
    });
  }
  if (!sameInventory(inventory(stage), pkg.resources)) throw new Error('Resources changed while staging.');
  const manifest = { owner: 'rangkai-skills', schema: 1, version: pkg.version, agents: [...new Set([...(old?.agents ?? []), ...target.agents])].sort(), skills: pkg.skills, resources: pkg.resources };
  fs.writeFileSync(path.join(stage, marker), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
}

function makeStage(target, pkg, old, operation, createdDirectories) {
  function ensureDir(dir) {
    if (plainDirectory(dir)) return;
    const missing = [];
    let current = dir;
    while (!plainDirectory(current)) { missing.push(current); current = path.dirname(current); }
    for (const p of missing.reverse()) { fs.mkdirSync(p); createdDirectories.push(p); }
  }
  ensureDir(path.dirname(target.skillsRoot));
  const work = fs.mkdtempSync(path.join(path.dirname(target.skillsRoot), '.rangkai-stage-'));
  try {
    const changes = [];
    if (operation !== 'uninstall') {
      ensureDir(target.skillsRoot);
      for (const name of Object.keys(pkg.skills)) {
        const stage = path.join(work, 'skill-' + name);
        fs.cpSync(path.join(pkg.root, 'skills', name), stage, { recursive: true, errorOnExist: true, force: false });
        if (!sameInventory(inventory(stage), pkg.skills[name])) throw new Error('Skill changed while staging: ' + name);
        changes.push({ destination: path.join(target.skillsRoot, name), stage, owned: Boolean(old?.skills && Object.hasOwn(old.skills, name)) });
      }
      const stage = path.join(work, 'resources');
      stageResources(pkg, stage, target, old);
      changes.push({ destination: target.resourcesRoot, stage, owned: Boolean(old) });
    }
    if (old) {
      for (const name of Object.keys(old.skills)) {
        if (operation === 'uninstall' || !Object.hasOwn(pkg.skills, name)) changes.push({ destination: path.join(target.skillsRoot, name), owned: true });
      }
      if (operation === 'uninstall') changes.push({ destination: target.resourcesRoot, owned: true });
    }
    return { work, changes };
  } catch (e) {
    fs.rmSync(work, { force: true, recursive: true });
    throw e;
  }
}

function signature(manifest) { return JSON.stringify(manifest); }

// All selected targets are preflighted and staged before any managed directory
// changes. A failed rename rolls back previously promoted trees in reverse order.
export function runOperation({ operation = 'install', scope, agents, packageRoot, dryRun = false, cwd, home, env, onBeforePromote } = {}) {
  if (!['install', 'update', 'status', 'uninstall'].includes(operation)) throw new Error('Unsupported operation: ' + operation);
  const targets = resolveTargets(scope, agents, { cwd, home, env });
  const pkg = operation === 'install' || operation === 'update' ? sourcePackage(packageRoot) : null;
  const plans = targets.map((target) => ({ target, ...inspect(target, pkg) }));
  for (const plan of plans) {
    if (operation === 'uninstall' && plan.old && plan.old.agents.some((id) => !plan.target.agents.includes(id))) plan.conflicts.push('Shared installation also serves ' + plan.old.agents.join(', ') + '; select all recorded agents to uninstall.');
    if (operation === 'update' && !plan.old) plan.conflicts.push('No managed installation to update: ' + plan.target.skillsRoot);
  }
  const output = plans.map(({ target, old, conflicts }) => ({
    ...target, version: old?.version ?? null, installedAgents: old?.agents ?? [],
    status: conflicts.length ? 'conflict' : old ? 'installed' : 'not-installed',
    conflicts,
  }));
  if (operation === 'status') return output;
  const conflicts = output.flatMap((row) => row.conflicts);
  if (conflicts.length) throw new Error(conflicts.join('\n'));
  if (dryRun) return output;
  const createdDirectories = [];
  const staged = [];
  const completed = [];
  const lockFiles = [];
  let successful = false;
  try {
    for (const plan of plans) {
      if (operation === 'uninstall' && !plan.old) continue;
      const stage = makeStage(plan.target, pkg, plan.old, operation, createdDirectories);
      staged.push({ ...stage, plan });
    }
    // Lock the managed resource parent, independently of any agent configuration.
    for (const { plan } of staged) {
      const lock = path.join(path.dirname(plan.target.resourcesRoot), '.rangkai-install.lock');
      const fd = fs.openSync(lock, 'wx');
      lockFiles.push(lock);
      fs.closeSync(fd);
    }
    for (const { plan } of staged) {
      const current = inspect(plan.target, pkg);
      if (current.conflicts.length || signature(current.old) !== signature(plan.old)) throw new Error('Installation changed during staging: ' + plan.target.skillsRoot);
    }
    for (const { work, changes } of staged) for (const change of changes) {
      const { destination, stage, owned } = change;
      const entry = { destination, backup: null, promoted: false };
      if (onBeforePromote) onBeforePromote(destination);
      completed.push(entry);
      if (owned) {
        entry.backup = path.join(work, 'backup-' + randomUUID());
        fs.renameSync(destination, entry.backup);
      } else if (existing(destination)) throw new Error('Destination appeared during staging: ' + destination);
      if (stage) {
        fs.renameSync(stage, destination);
        entry.promoted = true;
      }
    }
    successful = true;
  } catch (error) {
    const rollbackErrors = [];
    for (const entry of completed.reverse()) {
      try {
        if (entry.promoted) fs.rmSync(entry.destination, { recursive: true, force: true });
        if (entry.backup && existing(entry.backup)) fs.renameSync(entry.backup, entry.destination);
      } catch (e) { rollbackErrors.push(e.message); }
    }
    if (rollbackErrors.length) {
      // Preserve every staging backup instead of destroying recovery material.
      throw new Error(error.message + '\nRollback requires recovery: ' + rollbackErrors.join('; ') + '\nStaging: ' + staged.map((s) => s.work).join(', '));
    }
    throw error;
  } finally {
    for (const lock of lockFiles) { try { fs.unlinkSync(lock); } catch {} }
    if (successful || completed.every((e) => !e.backup || !existing(e.backup))) {
      for (const { work } of staged) fs.rmSync(work, { recursive: true, force: true });
      if (!successful) for (const dir of createdDirectories.reverse()) { try { fs.rmdirSync(dir); } catch {} }
    }
  }
  return output.map((row) => ({
    ...row,
    version: operation === 'uninstall' ? null : pkg.version,
    status: operation === 'uninstall' ? (row.status === 'not-installed' ? 'not-installed' : 'removed') : 'installed',
    installedAgents: operation === 'uninstall' ? [] : [...new Set([...row.installedAgents, ...row.agents])].sort(),
  }));
}
