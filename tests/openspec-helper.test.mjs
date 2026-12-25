import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOpenSpecInvocation, findOpenSpecRuntime, runOpenSpec } from '../lib/openspec-helper.mjs';
import { extractRuntimeArchive, loadRuntimeArchive } from '../lib/archive.mjs';

const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rangkai-spec-test-'));
const runtimeFixture = temp();
const sourceRuntime = fileURLToPath(new URL('../vendor/openspec/', import.meta.url));
const fixtureRuntime = path.join(runtimeFixture, 'openspec');
fs.mkdirSync(fixtureRuntime);
let runtimeError;
try {
  for (const name of ['bin', 'dist', 'schemas', 'package.json']) {
    fs.cpSync(path.join(sourceRuntime, name), path.join(fixtureRuntime, name), { recursive: true });
  }
  const archive = loadRuntimeArchive(sourceRuntime);
  assert.ok(archive, 'Pinned runtime dependency archive is required');
  extractRuntimeArchive(fixtureRuntime, archive);
  findOpenSpecRuntime(runtimeFixture);
} catch (error) { runtimeError = error; }
after(() => fs.rmSync(runtimeFixture, { recursive: true, force: true }));
const fixtures = async body => {
  const base = temp(); const projectRoot = path.join(base, 'repo');
  fs.mkdirSync(projectRoot);
  const opts = { stateDir: path.join(base, 'state'), resourcesRoot: runtimeFixture };
  const run = patch => runOpenSpec({ projectRoot, ...patch }, opts);
  try { await body({ base, projectRoot, run }); }
  finally { fs.rmSync(base, { recursive: true, force: true }); }
};
const check = result => { assert.ok(result.ok, JSON.stringify(result)); return result.data; };
const write = (root, relative, content) => { const file = path.join(root, relative); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); return file; };
const proposal = '# Proposal\n\n## Why\n\nHelp readers continue their books without searching again.\n\n## What Changes\n\nAdd an explicit resume action.\n\n## Capabilities\n\n### New Capabilities\n\n- `reader`: resume and continue a book\n\n### Modified Capabilities\n\nNone.\n\n## Impact\n\nThe reader library and associated tests.\n';
const delta = suffix => `## Purpose\n\nEnable readers to continue a previously started book without searching for it again.\n\n## ADDED Requirements\n\n### Requirement: Resume reading${suffix ?? ''}\n\nThe application SHALL resume a book from its last saved position.\n\n#### Scenario: Saved position exists\n\n- **WHEN** the reader opens a previously started book\n- **THEN** the last saved position is shown\n`;
const changeFiles = (projectRoot, name, complete = true) => {
  const root = path.join(projectRoot, 'openspec', 'changes', name);
  write(root, 'proposal.md', proposal);
  write(root, 'design.md', '# Design\n\nUse the existing persisted position.\n');
  write(root, 'specs/reader/spec.md', delta());
  write(root, 'tasks.md', `## 1. Reader\n\n- [${complete ? 'x' : ' '}] 1.1 Implement and test resume.\n`);
  return root;
};

test('local init is confirmation-bound, idempotent and registers no upstream skills', async () => fixtures(async ({ projectRoot, run }) => {
  assert.equal((await run({ operation: 'init' })).code, 'confirmation_required');
  assert.equal(fs.existsSync(path.join(projectRoot, 'openspec')), false);
  const data = check(await run({ operation: 'init', confirmed: true, language: 'Bahasa Indonesia' }));
  assert.equal(data.created.length, 5);
  const config = path.join(projectRoot, 'openspec', 'config.yaml');
  assert.match(fs.readFileSync(config, 'utf8'), /Bahasa Indonesia/);
  assert.equal(fs.existsSync(path.join(projectRoot, '.agents')), false);
  assert.deepEqual(check(await run({ operation: 'init', confirmed: true })).created, []);
}));

test('config-only roots and symlink escapes cannot silently become local planning roots', async () => fixtures(async ({ base, projectRoot, run }) => {
  write(projectRoot, 'openspec/config.yaml', 'store: shared\n');
  assert.equal((await run({ operation: 'init', confirmed: true })).code, 'config_only_root');
  assert.equal(fs.existsSync(path.join(projectRoot, 'openspec', 'changes')), false);
  fs.rmSync(path.join(projectRoot, 'openspec'), { recursive: true });
  const outside = path.join(base, 'outside'); fs.mkdirSync(outside);
  fs.symlinkSync(outside, path.join(projectRoot, 'openspec'), 'dir');
  assert.equal((await run({ operation: 'init', confirmed: true })).code, 'outside_approved_root');
  assert.deepEqual(fs.readdirSync(outside), []);
}));

test('typed helper requests reject command injection, unsupported workflow CLI, and unapproved external actions', async () => fixtures(async ({ projectRoot, run }) => {
  assert.equal((await run({ operation: 'feedback', message: 'external' })).code, 'unsupported_operation');
  assert.equal((await run({ operation: 'change.create', confirmed: true, change: '--help' })).code, 'invalid_identifier');
  assert.equal((await run({ operation: 'change.create', change: 'example' })).code, 'confirmation_required');
  assert.equal((await run({ operation: 'preset.add', confirmed: true, names: ['foo'], source: 'https://example.invalid/presets.git' })).code, 'confirmation_required');
  assert.equal((await run({ operation: 'store.remove', confirmed: true, store: 'example' })).code, 'confirmation_required');
  assert.equal((await run({ operation: 'delta.sync' })).code, 'confirmation_required');
  assert.deepEqual(buildOpenSpecInvocation({ operation: 'status' }, projectRoot).args, ['status', '--all', '--json']);
}));

test('the distributed runtime archive extracts into an independent local engine', () => {
  if (runtimeError) throw runtimeError;
  assert.equal(findOpenSpecRuntime(runtimeFixture), fs.realpathSync(fixtureRuntime));
});
const engineTest = (name, fn) => test(name, fn);

engineTest('real engine: change creation, dependency-driven status, validation, apply gate and canonical archive', async () => fixtures(async ({ projectRoot, run }) => {
  check(await run({ operation: 'init', confirmed: true }));
  const context = check(await run({ operation: 'context' }));
  assert.equal(context.root.path, fs.realpathSync(projectRoot));
  check(await run({ operation: 'change.create', change: 'reader-resume', confirmed: true }));
  const status = check(await run({ operation: 'status', change: 'reader-resume' }));
  assert.equal(status.isComplete, false);
  assert.equal(status.artifacts.find(artifact => artifact.id === 'proposal').status, 'ready');
  assert.equal(check(await run({ operation: 'instructions.apply', change: 'reader-resume' })).state, 'blocked');
  const root = changeFiles(projectRoot, 'reader-resume', false);
  assert.equal(check(await run({ operation: 'instructions.apply', change: 'reader-resume' })).state, 'ready');
  assert.equal((await run({ operation: 'archive', change: 'reader-resume', confirmed: true, verified: true })).code, 'implementation_incomplete');
  write(root, 'tasks.md', '## 1. Reader\n\n- [x] 1.1 Implement and test resume.\n');
  check(await run({ operation: 'validate', item: 'reader-resume', type: 'change', strict: true }));
  assert.equal(check(await run({ operation: 'instructions.apply', change: 'reader-resume' })).state, 'all_done');
  const archived = check(await run({ operation: 'archive', change: 'reader-resume', confirmed: true, verified: true }));
  assert.ok(archived.archive);
  assert.equal(fs.existsSync(root), false);
  assert.match(fs.readFileSync(path.join(projectRoot, 'openspec/specs/reader/spec.md'), 'utf8'), /Resume reading/);
  assert.equal(fs.existsSync(archived.archive.path), true);
}));

engineTest('real engine: review token protects selective spec sync and keeps change active', async () => fixtures(async ({ projectRoot, run }) => {
  check(await run({ operation: 'init', confirmed: true }));
  check(await run({ operation: 'change.create', change: 'reader-resume', confirmed: true }));
  const root = changeFiles(projectRoot, 'reader-resume');
  write(root, 'specs/catalog/spec.md', delta(' in catalog'));
  const preview = check(await run({ operation: 'delta.preview', change: 'reader-resume', capabilities: ['reader'], strict: true }));
  assert.equal(preview.entries.length, 1);
  assert.equal(preview.entries[0].counts.added, 1);
  assert.equal(preview.entries[0].before, null);
  assert.equal(fs.existsSync(path.join(projectRoot, 'openspec/specs/reader')), false);
  write(root, 'specs/reader/spec.md', delta(' updated'));
  const stale = await run({ operation: 'delta.sync', change: 'reader-resume', capabilities: ['reader'], strict: true, confirmed: true, reviewToken: preview.reviewToken });
  assert.equal(stale.code, 'stale_delta_review');
  assert.equal(fs.existsSync(path.join(projectRoot, 'openspec/specs/reader')), false);
  const reviewed = check(await run({ operation: 'delta.preview', change: 'reader-resume', capabilities: ['reader'], strict: true }));
  assert.equal(check(await run({ operation: 'delta.sync', change: 'reader-resume', capabilities: ['reader'], strict: true, confirmed: true, reviewToken: reviewed.reviewToken })).synced, true);
  assert.match(fs.readFileSync(path.join(projectRoot, 'openspec/specs/reader/spec.md'), 'utf8'), /Resume reading updated/);
  assert.equal(fs.existsSync(path.join(projectRoot, 'openspec/specs/catalog')), false);
  assert.ok(fs.existsSync(root));
}));

engineTest('real engine: schema fork and invalid delta refusal preserve existing specs', async () => fixtures(async ({ projectRoot, run }) => {
  check(await run({ operation: 'init', confirmed: true }));
  check(await run({ operation: 'schema.fork', source: 'spec-driven', name: 'team-flow', confirmed: true }));
  check(await run({ operation: 'schema.validate', schema: 'team-flow' }));
  check(await run({ operation: 'change.create', change: 'reader-resume', schema: 'team-flow', confirmed: true }));
  const root = changeFiles(projectRoot, 'reader-resume');
  let baseline = '# Reader\n\n## Purpose\n\nEnable readers to continue a previously started book without searching for it again.\n\n## Requirements\n\n### Requirement: Resume reading\n\nThe application SHALL resume a book from its last saved position.\n\n#### Scenario: Saved position exists\n\n- **WHEN** the reader opens a previously started book\n- **THEN** the last saved position is shown\n\n#### Scenario: No saved position\n\n- **WHEN** there is no saved position\n- **THEN** the first page is shown\n';
  const baselineFile = write(projectRoot, 'openspec/specs/reader/spec.md', baseline);
  write(root, 'specs/reader/spec.md', delta().replace('## ADDED Requirements', '## MODIFIED Requirements'));
  const invalid = await run({ operation: 'delta.preview', change: 'reader-resume' });
  assert.equal(invalid.ok, false, JSON.stringify(invalid));
  assert.equal(fs.readFileSync(baselineFile, 'utf8'), baseline);
}));

engineTest('real engine: store-only project resolves externally but writes require exact planning root approval', async () => fixtures(async ({ base, projectRoot, run }) => {
  const store = path.join(base, 'shared-plans');
  check(await run({ operation: 'store.setup', path: store, name: 'shared-plans', confirmed: true, approvedRoot: base }));
  write(projectRoot, 'openspec/config.yaml', 'store: shared-plans\n');
  const context = check(await run({ operation: 'context' }));
  assert.equal(context.root.path, fs.realpathSync(store));
  const denied = await run({ operation: 'change.create', change: 'new-feature', confirmed: true });
  assert.equal(denied.code, 'outside_approved_root');
  check(await run({ operation: 'change.create', change: 'new-feature', confirmed: true, approvedRoot: store }));
  assert.ok(fs.existsSync(path.join(store, 'openspec/changes/new-feature')));
  assert.equal(fs.existsSync(path.join(projectRoot, 'openspec/changes')), false);
}));
