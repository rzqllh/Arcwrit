// Internal skill adapter for the pinned OpenSpec engine. This is not a user CLI.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const OPEN_SPEC_PIN = '4f1cfc7be541eb04ecb11f4356d2642bdf6c9d17';
const HASH = value => createHash('sha256').update(value).digest('hex');
const json = value => JSON.stringify(value);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const exists = p => fs.existsSync(p);
const real = p => fs.realpathSync(p);
const localState = () => path.join(os.homedir(), '.rangkai', 'openspec-engine');

function fail(code, message, detail) {
  const error = new Error(message);
  error.code = code;
  if (detail !== undefined) error.detail = detail;
  throw error;
}

function text(value, field, optional = false) {
  if (optional && value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) fail('invalid_input', `${field} must be non-empty text.`);
  return value;
}

function id(value, field, optional = false, nested = false) {
  const result = text(value, field, optional);
  if (result === undefined) return undefined;
  const segments = result.split('/');
  if ((!nested && segments.length !== 1) || result.length > 240 || segments.some(part => !/^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u.test(part))) {
    fail('invalid_identifier', `Invalid ${field}: ${result}`);
  }
  return result;
}

function choice(value, field, allowed, fallback) {
  if (value === undefined && fallback !== undefined) return fallback;
  if (!allowed.includes(value)) fail('invalid_input', `${field} must be one of ${allowed.join(', ')}.`);
  return value;
}

function within(root, item) {
  const relative = path.relative(root, item);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

// Resolve existing ancestors even when the target is not yet present. A
// pre-existing link must not turn approval of a local path into a remote write.
function canonicalFuture(target) {
  const absolute = path.resolve(target);
  if (exists(absolute)) return real(absolute);
  try { if (fs.lstatSync(absolute).isSymbolicLink()) fail('unsafe_path', `Broken link: ${absolute}`); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const parent = path.dirname(absolute);
  if (parent === absolute) return absolute;
  return path.join(canonicalFuture(parent), path.basename(absolute));
}

function scopedPath(raw, cwd, field, approvedRoot = cwd) {
  const target = path.resolve(cwd, text(raw, field));
  if (!within(canonicalFuture(approvedRoot), canonicalFuture(target))) fail('outside_approved_root', `${field} resolves outside approved root: ${target}`);
  return target;
}

function confirmed(request, what, flag = 'confirmed') {
  if (request[flag] !== true) fail('confirmation_required', `Explicit confirmation required for ${what}.`);
}

function option(args, flag, value) {
  if (value !== undefined) args.push(`--${flag}=${String(value)}`);
}

function storeOption(args, request) { option(args, 'store', id(request.store, 'store', true)); return args; }

export function findOpenSpecRuntime(resourcesRoot) {
  const roots = resourcesRoot ? [path.resolve(resourcesRoot)] : [path.resolve(HERE, '..'), path.resolve(HERE, '../../rangkai-resources')];
  const candidates = roots.flatMap(root => [path.join(root, 'vendor', 'openspec', 'runtime'), path.join(root, 'vendor', 'openspec'), path.join(root, 'openspec', 'runtime'), path.join(root, 'openspec')]);
  for (const candidate of candidates) {
    if (exists(path.join(candidate, 'dist', 'cli', 'index.js')) && exists(path.join(candidate, 'bin', 'openspec.js')) && exists(path.join(candidate, 'schemas', 'spec-driven', 'schema.yaml')) && exists(path.join(candidate, 'package.json'))) return real(candidate);
  }
  fail('engine_missing', 'Pinned local OpenSpec runtime is missing. Repair/reinstall the Arcwrit resources; never fetch or execute an upstream CLI on demand.');
}

function engineEnv(request, options) {
  const state = path.resolve(options.stateDir ?? localState());
  return {
    ...process.env,
    // Keep the merged package's store/preset state separate from the user's
    // existing OpenSpec install and do not ask npm for version information.
    XDG_CONFIG_HOME: path.join(state, 'config'),
    XDG_DATA_HOME: path.join(state, 'data'),
    OPENSPEC_TELEMETRY: '0',
    DO_NOT_TRACK: '1',
    OPENSPEC_NO_UPDATE_CHECK: '1',
    NO_COLOR: '1',
    GIT_TERMINAL_PROMPT: '0',
    // A linked remote preset can otherwise trigger git while reading context.
    // Git's transport allowlist is inherited by child git calls. A remote
    // operation still needs explicit user-approved network access.
    GIT_ALLOW_PROTOCOL: request.networkConfirmed === true ? 'https:ssh:file' : 'file',
  };
}

function execute(runtime, args, cwd, request, options, expectsJson = true) {
  const result = spawnSync(process.execPath, [path.join(runtime, 'bin', 'openspec.js'), '--no-color', ...args], {
    cwd, env: engineEnv(request, options), encoding: 'utf8', shell: false,
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
    timeout: request.networkConfirmed === true ? 180000 : 60000,
    maxBuffer: 16 * 1024 * 1024,
  });
  const stdout = String(result.stdout ?? '');
  const stderr = String(result.stderr ?? '');
  let data = null;
  if (expectsJson && stdout.trim()) {
    try { data = JSON.parse(stdout); } catch { /* Preserve the engine's actual diagnostic. */ }
  }
  const ok = result.status === 0 && !result.error && (!expectsJson || data !== null);
  return { ok, exitCode: result.status, signal: result.signal ?? null, data, stdout, stderr, ...(result.error ? { error: result.error.message } : {}), ...(expectsJson && data === null ? { code: 'engine_invalid_output' } : {}), ...(result.status !== 0 ? { code: 'engine_failed' } : {}) };
}

function requireSuccess(result, message) {
  if (!result.ok) fail(result.code ?? 'engine_failed', message, result);
  return result.data;
}

function resolvedRoot(runtime, cwd, request, options, write = false) {
  const result = execute(runtime, storeOption(['context', '--json'], request), cwd, request, options);
  const data = requireSuccess(result, 'OpenSpec could not resolve project or planning store. Inspect the diagnostic before continuing.');
  if (!data?.root?.path) fail('root_missing', 'No authoritative planning root. Initialize or select one first.', result);
  const root = real(data.root.path);
  if (write && root !== cwd && (!request.approvedRoot || real(request.approvedRoot) !== root)) {
    fail('outside_approved_root', `Resolved planning root is ${root}. Obtain explicit approval of that root before writing.`, { root });
  }
  return root;
}

// Project setup deliberately creates planning directories only. No upstream
// init/update installer is called, so duplicate vendor skills cannot register.
function initialize(cwd, request) {
  confirmed(request, 'initializing planning files');
  const root = scopedPath('openspec', cwd, 'planning root');
  const config = ['config.yaml', 'config.yml'].map(name => path.join(root, name)).find(exists);
  if (config && !exists(path.join(root, 'specs')) && !exists(path.join(root, 'changes'))) {
    fail('config_only_root', 'Existing config-only root may declare a planning store. Inspect context and resolve the declaration instead of silently creating a local root.');
  }
  const created = [];
  for (const relative of ['openspec', 'openspec/specs', 'openspec/changes', 'openspec/changes/archive']) {
    const folder = scopedPath(relative, cwd, 'planning directory');
    if (!exists(folder)) { fs.mkdirSync(folder); created.push(folder); }
    else if (!fs.statSync(folder).isDirectory()) fail('not_directory', `${folder} is not a directory.`);
  }
  if (!config) {
    const language = text(request.language, 'language', true);
    const file = scopedPath('openspec/config.yaml', cwd, 'project config');
    const content = 'schema: spec-driven\n' + (language ? `context: ${json(`Write planning artifacts in ${language}.`)}\n` : '');
    fs.writeFileSync(file, content, { flag: 'wx' }); created.push(file);
  }
  return { ok: true, exitCode: 0, data: { root, created, existingConfig: config ?? null }, stdout: '', stderr: '' };
}

// The typed request map prevents arbitrary command/flag forwarding. The only
// public npm entry is the package installer; agents call this module internally.
export function buildOpenSpecInvocation(request, cwd) {
  let args;
  let expectsJson = true;
  const change = () => id(request.change, 'change');
  const schema = () => id(request.schema, 'schema', true);
  const item = () => id(request.item, 'item', false, true);
  const addChange = a => { option(a, 'change', change()); option(a, 'schema', schema()); return storeOption(a, request); };
  const mutation = what => confirmed(request, what);
  const remote = what => confirmed(request, what, 'networkConfirmed');
  switch (request.operation) {
    case 'context': args = storeOption(['context', '--json'], request); break;
    case 'context.export': {
      mutation('exporting the working set'); args = storeOption(['context', '--json'], request);
      option(args, 'code-workspace', scopedPath(request.output, cwd, 'workspace output', request.approvedRoot ?? cwd));
      if (request.overwriteConfirmed === true) args.push('--force'); break;
    }
    case 'doctor': args = storeOption(['doctor', '--json'], request); break;
    case 'list': {
      args = storeOption(['list', '--json'], request);
      const target = choice(request.target, 'target', ['changes', 'specs'], 'changes');
      const scope = choice(request.scope, 'scope', ['active', 'archived', 'all'], 'active');
      if (target === 'specs' && scope !== 'active') fail('invalid_input', 'Archive filters only apply to changes.');
      if (target === 'specs') args.push('--specs');
      if (scope !== 'active') args.push(`--${scope}`);
      option(args, 'sort', choice(request.sort, 'sort', ['recent', 'name'], 'recent')); break;
    }
    case 'show': {
      args = storeOption(['show', item(), '--json', '--no-interactive'], request);
      if (request.type !== undefined) option(args, 'type', choice(request.type, 'type', ['change', 'spec']));
      for (const [key, flag] of [['diff', 'diff'], ['deltasOnly', 'deltas-only'], ['requirementsOnly', 'requirements'], ['noScenarios', 'no-scenarios']]) if (request[key] === true) args.push(`--${flag}`);
      if (request.requirement !== undefined) { if (!Number.isInteger(request.requirement) || request.requirement < 1) fail('invalid_input', 'requirement must be positive integer.'); option(args, 'requirement', request.requirement); } break;
    }
    case 'status': args = request.change === undefined ? storeOption(['status', '--all', '--json'], request) : addChange(['status', '--json']); break;
    case 'instructions.create': args = storeOption(['instructions', 'create', '--json'], request); option(args, 'schema', schema()); option(args, 'preset', id(request.preset, 'preset', true)); break;
    case 'instructions.artifact': {
      const artifact = id(request.artifact, 'artifact');
      if (artifact === 'apply' || artifact === 'archive') fail('invalid_input', 'Use the operation-specific instructions request.');
      args = addChange(['instructions', artifact, '--json']); break;
    }
    case 'instructions.apply': args = addChange(['instructions', 'apply', '--json']); break;
    case 'instructions.archive': args = addChange(['instructions', 'archive', '--json']); break;
    case 'lifecycle.actions': args = storeOption(['lifecycle', 'actions', '--json'], request); option(args, 'at', id(request.hook, 'hook', true)); break;
    case 'templates': args = ['templates', '--json']; option(args, 'schema', schema()); break;
    case 'schema.list': args = storeOption(['schemas', '--json'], request); break;
    case 'schema.which': args = ['schema', 'which', '--json']; if (request.schema === undefined) args.push('--all'); else args.push(schema()); break;
    case 'schema.validate': args = ['schema', 'validate', '--json']; if (request.schema !== undefined) args.push(schema()); if (request.verbose === true) args.push('--verbose'); break;
    case 'schema.fork': mutation('forking a schema'); args = ['schema', 'fork', id(request.source, 'source schema'), id(request.name, 'new schema'), '--json']; if (request.overwriteConfirmed === true) args.push('--force'); break;
    case 'schema.init': {
      mutation('creating a schema'); args = ['schema', 'init', id(request.name, 'schema name'), '--json'];
      option(args, 'description', text(request.description, 'description', true));
      if (request.artifacts !== undefined) {
        if (!Array.isArray(request.artifacts) || !request.artifacts.length) fail('invalid_input', 'artifacts must be a non-empty list.');
        option(args, 'artifacts', request.artifacts.map(a => id(a, 'artifact')).join(','));
      }
      args.push(request.makeDefault === true ? '--default' : '--no-default'); if (request.overwriteConfirmed === true) args.push('--force'); break;
    }
    case 'change.create': mutation('creating a change'); args = storeOption(['new', 'change', change(), '--json'], request); option(args, 'schema', schema()); option(args, 'preset', id(request.preset, 'preset', true)); option(args, 'goal', text(request.goal, 'goal', true)); option(args, 'description', text(request.description, 'description', true)); break;
    case 'validate': {
      args = storeOption(['validate', '--json', '--no-interactive'], request);
      if (request.item !== undefined) {
        args.push(item()); if (request.type !== undefined) option(args, 'type', choice(request.type, 'type', ['change', 'spec']));
      } else args.push(`--${choice(request.target, 'target', ['all', 'changes', 'specs', 'archived'], 'all')}`);
      if (request.strict === true) args.push('--strict');
      if (request.report !== undefined) option(args, 'report', choice(request.report, 'report', ['full', 'findings'])); break;
    }
    case 'archive': mutation('archiving the change'); args = storeOption(['archive', change(), '--json', '--yes'], request); if (request.skipSpecs === true) args.push('--skip-specs'); if (request.skipValidationConfirmed === true) args.push('--no-validate'); break;
    case 'store.list': args = ['store', 'list', '--json']; break;
    case 'store.doctor': args = ['store', 'doctor', '--json']; if (request.store !== undefined) args.push(id(request.store, 'store')); break;
    case 'store.setup': {
      mutation('creating a local planning store'); args = ['store', 'setup', id(request.name, 'store'), '--json', request.gitConfirmed === true ? '--init-git' : '--no-init-git'];
      // A separate root approval must identify the containing directory.
      if (!request.approvedRoot) fail('confirmation_required', 'Specify the approved store parent directory.');
      option(args, 'path', scopedPath(request.path, cwd, 'store path', request.approvedRoot));
      if (request.remote !== undefined) option(args, 'remote', text(request.remote, 'remote')); break;
    }
    case 'store.register': mutation('registering a local planning store'); if (!request.approvedRoot) fail('confirmation_required', 'Specify the approved registered store root.'); args = ['store', 'register', scopedPath(request.path, cwd, 'store path', request.approvedRoot), '--json']; option(args, 'id', id(request.name, 'store', true)); if (request.metadataConfirmed === true) args.push('--yes'); break;
    case 'store.bind': mutation('binding a store checkout'); if (!request.approvedRoot) fail('confirmation_required', 'Specify the approved checkout root.'); args = ['store', 'bind', scopedPath(request.path, cwd, 'checkout path', request.approvedRoot), '--json']; break;
    case 'store.unbind': mutation('unbinding a store checkout'); args = ['store', 'unbind', '--json']; break;
    case 'store.unregister': mutation('unregistering a store without deleting it'); args = ['store', 'unregister', id(request.store, 'store'), '--json']; break;
    case 'store.remove': mutation('permanently deleting a store'); confirmed(request, 'deleting the registered local folder', 'deleteConfirmed'); args = ['store', 'remove', id(request.store, 'store'), '--json', '--yes']; break;
    case 'preset.add': {
      mutation('linking presets'); if (!Array.isArray(request.names) || !request.names.length) fail('invalid_input', 'names must be a non-empty preset list.');
      let source = text(request.source, 'preset source');
      if (!exists(path.resolve(cwd, source))) remote('downloading a remote preset');
      else source = path.resolve(cwd, source);
      if (source.startsWith('-')) fail('invalid_input', 'Invalid preset source.');
      args = ['preset', 'add', ...request.names.map(name => id(name, 'preset')), source]; expectsJson = false; break;
    }
    case 'preset.update': mutation('updating pinned remote presets'); remote('fetching updated preset revisions'); args = ['preset', 'update']; if (request.source !== undefined) { const source = text(request.source, 'preset repository'); if (source.startsWith('-')) fail('invalid_input', 'Invalid preset repository.'); args.push(source); } expectsJson = false; break;
    case 'preset.extract': mutation('extracting and linking a local preset'); args = ['preset', 'extract', id(request.name, 'preset'), scopedPath(request.path, cwd, 'preset output', request.approvedRoot ?? cwd)]; expectsJson = false; break;
    case 'workset.list': args = ['workset', 'list', '--json']; break;
    case 'workset.create': {
      mutation('saving a local workset'); args = ['workset', 'create', id(request.name, 'workset'), '--json'];
      if (!Array.isArray(request.members) || !request.members.length) fail('invalid_input', 'members must identify existing folders.');
      for (const member of request.members) {
        if (!member || typeof member !== 'object') fail('invalid_input', 'member must be an object with path and optional name.');
        const folder = real(path.resolve(cwd, text(member.path, 'member path')));
        option(args, 'member', member.name ? `${id(member.name, 'member label')}=${folder}` : folder);
      }
      option(args, 'tool', id(request.tool, 'editor')); break;
    }
    case 'workset.remove': mutation('deleting a saved workset (not its member directories)'); args = ['workset', 'remove', id(request.name, 'workset'), '--json', '--yes']; break;
    case 'workset.open': mutation('launching the selected editor'); args = ['workset', 'open', id(request.name, 'workset')]; option(args, 'tool', id(request.tool, 'editor')); expectsJson = false; break;
    case 'config.list': args = ['config', 'list', '--json']; break;
    case 'config.get': args = ['config', 'get', id(request.key, 'config key')]; expectsJson = false; break;
    case 'config.set': mutation('updating isolated global OpenSpec state'); args = ['config', 'set']; if (request.asString === true) args.push('--string'); if (request.allowUnknown === true) args.push('--allow-unknown'); args.push('--', id(request.key, 'config key'), text(request.value, 'config value')); expectsJson = false; break;
    case 'config.unset': mutation('resetting a global setting'); args = ['config', 'unset', id(request.key, 'config key')]; expectsJson = false; break;
    case 'config.reset': mutation('resetting all isolated global settings'); confirmed(request, 'resetting all settings', 'deleteConfirmed'); args = ['config', 'reset', '--all', '--yes']; expectsJson = false; break;
    default: fail('unsupported_operation', `Unsupported internal OpenSpec operation: ${request.operation}`);
  }
  return { args, expectsJson };
}

const ROOT_MUTATIONS = new Set(['change.create', 'archive', 'preset.add', 'preset.update', 'preset.extract']);

async function archive(runtime, cwd, request, options) {
  confirmed(request, 'archiving the change');
  const exception = request.exceptionalArchive === true;
  if (exception) {
    text(request.reason, 'archive exception reason');
    if (request.skipSpecs !== true) fail('unsafe_archive', 'An incomplete or unverified exception must not update canonical behavior. Explicitly skip spec updates.');
  } else {
    if (request.verified !== true) fail('verification_required', 'Archive requires implementation verification before updating canonical specs.');
    if (request.skipValidationConfirmed === true) fail('unsafe_archive', 'Do not skip validation for an ordinary verified archive.');
    const apply = buildOpenSpecInvocation({ ...request, operation: 'instructions.apply' }, cwd);
    const data = requireSuccess(execute(runtime, apply.args, cwd, request, options), 'Could not inspect tracked implementation state.');
    if (data.state === 'blocked' || (data.taskTrackingConfigured && data.state !== 'all_done')) {
      fail('implementation_incomplete', 'Implementation is blocked or has unchecked or unavailable tasks; do not archive as complete.', data);
    }
  }
  const cmd = buildOpenSpecInvocation(request, cwd);
  const result = execute(runtime, cmd.args, cwd, request, options, cmd.expectsJson);
  return { ...result, ...(exception ? { exceptionalArchive: true, reason: request.reason, verified: false } : { verified: result.ok }) };
}

// The deterministic engine is also used directly to preview and sync a
// reviewed subset of deltas without archiving the active change.
async function deltaPlan(runtime, root, request) {
  const change = id(request.change, 'change');
  const changeDir = scopedPath(path.join('openspec', 'changes', change), root, 'change directory');
  const specsDir = scopedPath(path.join('openspec', 'specs'), root, 'main specs');
  if (!exists(changeDir) || !fs.statSync(changeDir).isDirectory()) fail('change_not_found', `Active change ${change} does not exist.`);
  if (fs.lstatSync(changeDir).isSymbolicLink()) fail('unsafe_path', 'A linked change directory is not accepted for delta sync.');
  const module = name => import(pathToFileURL(path.join(runtime, 'dist', name)).href);
  const [engine, validators, metadata, archiveApi, endings] = await Promise.all([
    module('core/specs-apply.js'), module('core/validation/validator.js'), module('utils/change-metadata.js'), module('core/archive.js'), module('utils/line-endings.js'),
  ]);
  const updates = await engine.findSpecUpdates(changeDir, specsDir);
  let selected = updates;
  if (request.capabilities !== undefined) {
    if (!Array.isArray(request.capabilities) || !request.capabilities.length) fail('invalid_input', 'capabilities must be a non-empty list.');
    const requested = new Set(request.capabilities.map(cap => id(cap, 'capability', false, true)));
    selected = updates.filter(update => requested.has(update.id));
    if (selected.length !== requested.size) fail('delta_not_found', 'One or more selected capability deltas do not exist.');
  }
  if (!selected.length) fail('delta_not_found', 'No selected delta specifications.');
  const read = filename => exists(filename) ? fs.readFileSync(filename) : null;
  const metadataFile = path.join(changeDir, '.openspec.yaml');
  const metadataHash = HASH(read(metadataFile) ?? '');
  if (metadata.readSkipSpecsMarker(changeDir).declared) fail('skip_specs_conflict', 'This change declares skip_specs but contains delta specs.');
  const retirementDeclared = metadata.readRetireCapabilitiesMarker(changeDir).declared;
  const entries = [];
  for (const update of selected) {
    const source = real(update.source);
    const target = canonicalFuture(update.target);
    if (!within(root, source) || !within(root, target)) fail('outside_approved_root', `Delta ${update.id} resolves outside the approved root.`);
    const previous = read(target), sourceHash = HASH(fs.readFileSync(source));
    const built = await engine.buildUpdatedSpec(update, change, { silent: true });
    const report = await new validators.Validator(request.strict === true).validateSpecContent(update.id, built.rebuilt);
    let retirement = false;
    if (!report.valid) {
      retirement = retirementDeclared && update.exists && built.noRequirementBlocks && built.unaccountedContent.length === 0 && await archiveApi.isRetirableSpec(update.id, built.rebuilt);
      if (!retirement) fail('delta_validation_failed', `Rebuilt specification ${update.id} is invalid.`, { report, warnings: built.warnings });
    }
    if (retirement && !within(canonicalFuture(specsDir), target)) fail('unsafe_retirement', `Retiring ${update.id} would delete a linked file outside the specs root.`);
    entries.push({ update, source, target, previous, sourceHash, built, retirement, validation: report });
  }
  const signature = HASH(json({ root, change, metadataHash, entries: entries.map(e => ({ id: e.update.id, sourceHash: e.sourceHash, target: e.target, baselineHash: e.previous === null ? null : HASH(e.previous), rebuiltHash: HASH(e.built.rebuilt), retirement: e.retirement })) }));
  return { engine, endings, root, change, changeDir, specsDir, entries, metadataFile, metadataHash, signature };
}

function deltaSummary(plan, showContent = true) {
  return { root: plan.root, change: plan.change, reviewToken: plan.signature, entries: plan.entries.map(e => ({ id: e.update.id, operation: e.retirement ? 'retire' : e.previous === null ? 'create' : 'update', target: e.target, counts: e.built.counts, warnings: e.built.warnings, validation: e.validation, ...(showContent ? { before: e.previous?.toString('utf8') ?? null, after: e.retirement ? null : e.built.rebuilt } : {}) })) };
}

function bytesAt(filename) { try { return fs.readFileSync(filename); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } }
function sameBytes(a, b) { return a === null || b === null ? a === b : a.equals(b); }

async function syncDelta(runtime, root, request) {
  confirmed(request, 'syncing reviewed delta specifications');
  const token = text(request.reviewToken, 'reviewToken');
  const lock = scopedPath('openspec/.rangkai-spec-sync.lock', root, 'sync lock');
  let handle;
  try { handle = fs.openSync(lock, 'wx'); } catch (error) { if (error.code === 'EEXIST') fail('sync_locked', 'Another delta sync owns the local lock. Inspect it before taking further action.'); throw error; }
  const completed = [];
  let plan;
  const assertCurrent = entry => {
    if (canonicalFuture(entry.update.target) !== entry.target || real(entry.update.source) !== entry.source || HASH(fs.readFileSync(entry.source)) !== entry.sourceHash || !sameBytes(bytesAt(entry.target), entry.previous) || HASH(bytesAt(plan.metadataFile) ?? '') !== plan.metadataHash) fail('stale_delta_review', `The reviewed files changed before writing ${entry.update.id}. Preview them again.`);
  };
  try {
    plan = await deltaPlan(runtime, root, request);
    if (plan.signature !== token) fail('stale_delta_review', 'The reviewed preview is stale. Generate and review a new preview.');
    if (plan.entries.some(e => e.retirement)) confirmed(request, 'retiring capabilities', 'deleteConfirmed');
    for (const entry of plan.entries) {
      assertCurrent(entry);
      if (entry.retirement) {
        const result = await plan.engine.retireSpec(entry.update, plan.specsDir, {
          silent: true, deferDelete: true, beforeMutate: async () => assertCurrent(entry),
          verifyDisplaced: async p => { if (!sameBytes(bytesAt(p), entry.previous)) fail('stale_delta_review', `Retirement target changed: ${entry.update.id}`); },
        });
        if (!result.retired || !result.displacedPath) fail('retirement_failed', `Could not safely retire ${entry.update.id}.`);
        completed.push({ entry, displaced: result.displacedPath });
      } else {
        // Register the expected bytes before a possible partial write, but
        // roll back only when the target still matches our expected result.
        const priorText = entry.previous?.toString('utf8');
        const written = Buffer.from(priorText === undefined ? entry.built.rebuilt : plan.endings.matchLineEnding(entry.built.rebuilt, priorText));
        try {
          await plan.engine.writeUpdatedSpec(entry.update, entry.built.rebuilt, entry.built.counts, { silent: true, beforeMutate: async () => assertCurrent(entry) });
        } catch (error) {
          const current = bytesAt(entry.target);
          if (sameBytes(current, written)) completed.push({ entry, written });
          else if (!sameBytes(current, entry.previous)) {
            completed.push({ entry, written }); // rollback refuses altered bytes
          }
          throw error;
        }
        completed.push({ entry, written });
        if (!sameBytes(bytesAt(entry.target), written)) fail('concurrent_delta_edit', `Unexpected bytes after writing ${entry.update.id}; inspect files before retrying.`);
      }
    }
  } catch (error) {
    const rollbackFailures = [];
    for (const item of completed.reverse()) {
      const { entry } = item;
      try {
        if (canonicalFuture(entry.update.target) !== entry.target) throw new Error('Path changed; left it untouched.');
        if (item.displaced) {
          if (exists(entry.target) || !sameBytes(bytesAt(item.displaced), entry.previous)) throw new Error(`Concurrent edit; recovery copy remains at ${item.displaced}.`);
          fs.renameSync(item.displaced, entry.target);
        } else {
          if (!sameBytes(bytesAt(entry.target), item.written)) throw new Error('Concurrent edit; left it untouched.');
          if (entry.previous === null) fs.unlinkSync(entry.target); else fs.writeFileSync(entry.target, entry.previous);
        }
      } catch (rollbackError) { rollbackFailures.push({ id: entry.update.id, message: rollbackError.message }); }
    }
    if (rollbackFailures.length) fail('sync_rollback_incomplete', error.message, { rollbackFailures });
    throw error;
  } finally {
    try {
      const owned = fs.fstatSync(handle), current = fs.lstatSync(lock);
      if (owned.dev === current.dev && owned.ino === current.ino) fs.unlinkSync(lock);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    finally { fs.closeSync(handle); }
  }
  // All content changes succeeded. Finalize displaced files only after the
  // transaction passes, and preserve a recovery copy when cleanup fails.
  const cleanupWarnings = [];
  for (const item of completed) if (item.displaced) {
    try { await plan.engine.finalizeRetiredSpec(item.entry.target, item.displaced, plan.specsDir); }
    catch (error) { cleanupWarnings.push({ id: item.entry.update.id, recoveryPath: item.displaced, message: error.message }); }
  }
  return { ...deltaSummary(plan, false), synced: true, cleanupWarnings };
}

export async function runOpenSpec(request, options = {}) {
  try {
    if (!request || typeof request !== 'object' || Array.isArray(request)) fail('invalid_input', 'OpenSpec request must be an object.');
    const cwd = real(path.resolve(text(request.projectRoot, 'projectRoot')));
    if (!fs.statSync(cwd).isDirectory()) fail('not_directory', 'projectRoot must be an existing directory.');
    if (request.operation === 'init') return initialize(cwd, request);
    // Validate before engine resolution, so bad/unauthorized requests guarantee
    // no child process starts even if the package is not yet built.
    if (request.operation === 'delta.sync') confirmed(request, 'syncing reviewed delta specifications');
    if (request.operation === 'archive.bulk') confirmed(request, 'archiving a reviewed batch');
    const special = ['delta.preview', 'delta.sync', 'archive.bulk'].includes(request.operation);
    const cmd = special ? null : buildOpenSpecInvocation(request, cwd);
    const runtime = findOpenSpecRuntime(options.resourcesRoot);
    if (request.operation === 'delta.preview' || request.operation === 'delta.sync') {
      const root = resolvedRoot(runtime, cwd, request, options, request.operation === 'delta.sync');
      const data = request.operation === 'delta.preview' ? deltaSummary(await deltaPlan(runtime, root, request)) : await syncDelta(runtime, root, request);
      return { ok: true, exitCode: 0, data, stdout: '', stderr: '' };
    }
    if (request.operation === 'archive.bulk') {
      // Preserve the caller-reviewed order, especially where several changes
      // touch the same spec; no unsafe implicit sorting or continue-on-error.
      if (!Array.isArray(request.changes) || !request.changes.length || new Set(request.changes).size !== request.changes.length) fail('invalid_input', 'Provide a unique, reviewed list of changes in archive order.');
      resolvedRoot(runtime, cwd, request, options, true);
      const results = [];
      for (const change of request.changes) {
        let result;
        try { result = await archive(runtime, cwd, { ...request, operation: 'archive', change }, options); }
        catch (error) { result = { ok: false, exitCode: 1, code: error.code ?? 'helper_error', error: error.message, detail: error.detail }; }
        results.push({ change, ...result });
        if (!result.ok) return { ok: false, exitCode: result.exitCode, code: 'batch_incomplete', data: { results, pending: request.changes.slice(results.length) }, stdout: '', stderr: '' };
      }
      return { ok: true, exitCode: 0, data: { results, pending: [] }, stdout: '', stderr: '' };
    }
    if (ROOT_MUTATIONS.has(request.operation)) resolvedRoot(runtime, cwd, request, options, true);
    if (request.operation === 'archive') return await archive(runtime, cwd, request, options);
    if (request.operation === 'store.remove') {
      const data = requireSuccess(execute(runtime, ['store', 'list', '--json'], cwd, request, options), 'Could not inspect the registered store.');
      const target = data?.stores?.find(store => store.id === request.store);
      if (!target || !request.approvedRoot || canonicalFuture(target.root) !== canonicalFuture(request.approvedRoot)) fail('confirmation_required', 'Verify and explicitly approve the exact registered store folder before deletion.', target);
    }
    return execute(runtime, cmd.args, cwd, request, options, cmd.expectsJson);
  } catch (error) {
    return { ok: false, exitCode: 1, code: error.code ?? 'helper_error', error: error.message, ...(error.detail === undefined ? {} : { detail: error.detail }), stdout: '', stderr: '' };
  }
}

// An agent may invoke the installed helper with a JSON request on stdin. It
// is intentionally not exported as an npm bin, and accepts no raw CLI tokens.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    const request = JSON.parse(raw);
    const result = await runOpenSpec(request);
    process.stdout.write(`${json(result)}\n`); process.exitCode = result.ok ? 0 : 1;
  } catch (error) { process.stdout.write(`${json({ ok: false, code: 'invalid_json_request', error: error.message })}\n`); process.exitCode = 1; }
}
