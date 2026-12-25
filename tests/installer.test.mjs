import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { detectAgents, resolveTargets, runOperation } from '../lib/install.mjs';
import { parseArgs } from '../bin/rangkai.mjs';
import { chooseProjectMode, recordDecision, readProjectState } from '../lib/project-state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rangkai-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pkg = path.join(dir, 'package');
  const cwd = path.join(dir, 'project');
  const home = path.join(dir, 'home');
  for (const folder of ['skills/rangkai-plan', 'skills/rangkai-review', 'vendor/bmad/skill', 'vendor/openspec', 'lib/runtime', 'lib/tests']) fs.mkdirSync(path.join(pkg, folder), { recursive: true });
  fs.mkdirSync(cwd); fs.mkdirSync(home);
  fs.writeFileSync(path.join(pkg, 'skills/rangkai-plan/SKILL.md'), '# Plan');
  fs.writeFileSync(path.join(pkg, 'skills/rangkai-review/SKILL.md'), '# Review');
  fs.writeFileSync(path.join(pkg, 'vendor/bmad/skill/SKILL.md'), '# Upstream');
  fs.writeFileSync(path.join(pkg, 'vendor/openspec/actual.md'), 'Reference');
  fs.writeFileSync(path.join(pkg, 'lib/catalog.json'), '{}');
  fs.writeFileSync(path.join(pkg, 'lib/project-state.mjs'), 'export const state = {};');
  fs.writeFileSync(path.join(pkg, 'lib/runtime/engine.mjs'), 'export const engine = true;');
  fs.writeFileSync(path.join(pkg, 'lib/tests/engine.test.mjs'), 'not runtime');
  fs.writeFileSync(path.join(pkg, 'package.json'), '{"version":"1.0.0"}');
  const config = { packageRoot: pkg, cwd, home, env: {}, scope: 'project', agents: ['codex', 'antigravity', 'opencode'] };
  return { dir, pkg, cwd, home, config, run: (args = {}) => runOperation({ ...config, ...args }) };
}

test('one shared project root, global roots follow host convention', (t) => {
  const f = fixture(t);
  const [project] = resolveTargets('project', 'codex,antigravity,opencode,github-copilot', f.config);
  assert.equal(project.skillsRoot, path.join(f.cwd, '.agents/skills'));
  assert.deepEqual(project.agents, ['codex', 'antigravity', 'opencode', 'copilot']);
  const global = resolveTargets('global', 'codex,gemini,antigravity,opencode', f.config);
  assert.deepEqual(global.map(r => r.skillsRoot), ['.agents/skills', '.gemini/skills', '.gemini/config/skills', '.config/opencode/skills'].map(d => path.join(f.home, d)));
  assert.equal(resolveTargets('global', 'opencode', {...f.config, env: {XDG_CONFIG_HOME: path.join(f.dir, 'xdg')}})[0].skillsRoot, path.join(f.dir, 'xdg/opencode/skills'));
});

test('detection never assumes a shared root means every host', (t) => {
  const f = fixture(t);
  fs.mkdirSync(path.join(f.cwd, '.agents/skills'), {recursive:true});
  fs.mkdirSync(path.join(f.cwd, '.codex'));
  assert.deepEqual(detectAgents('project', f.config), ['agents', 'codex']);
});

test('dry-run creates no directories; real install isolates vendor discovery, manifest and user configs', (t) => {
  const f = fixture(t);
  assert.equal(f.run({dryRun:true})[0].status, 'not-installed');
  assert.deepEqual(fs.readdirSync(f.cwd), []);
  fs.writeFileSync(path.join(f.cwd, 'AGENTS.md'), 'user configuration');
  const [row] = f.run();
  assert.equal(row.status, 'installed');
  assert.deepEqual(fs.readdirSync(row.skillsRoot).sort(), ['rangkai-plan', 'rangkai-review']);
  assert.equal(fs.readFileSync(path.join(row.skillsRoot, 'rangkai-plan/../../rangkai-resources/vendor/bmad/skill/SKILL.md'), 'utf8'), '# Upstream');
  assert.equal(fs.readFileSync(path.join(row.resourcesRoot, 'lib/catalog.json'), 'utf8'), '{}');
  assert.equal(fs.readFileSync(path.join(row.resourcesRoot, 'lib/runtime/engine.mjs'), 'utf8'), 'export const engine = true;');
  assert.equal(fs.existsSync(path.join(row.resourcesRoot, 'lib/tests')), false);
  assert.equal(fs.readFileSync(path.join(f.cwd, 'AGENTS.md'), 'utf8'), 'user configuration');
  const manifest = JSON.parse(fs.readFileSync(path.join(row.resourcesRoot, '.rangkai-install.json'), 'utf8'));
  assert.deepEqual(Object.keys(manifest.skills), ['rangkai-plan', 'rangkai-review']);
  assert.equal(f.run({operation:'status'})[0].version, '1.0.0');
});

test('reinstall, update and uninstall preserve unrelated skill directories', (t) => {
  const f = fixture(t);
  const [row] = f.run();
  const custom = path.join(row.skillsRoot, 'user-skill');
  fs.mkdirSync(custom); fs.writeFileSync(path.join(custom, 'SKILL.md'), '# Mine');
  f.run();
  fs.writeFileSync(path.join(f.pkg, 'package.json'), '{"version":"2.0.0"}');
  fs.writeFileSync(path.join(f.pkg, 'skills/rangkai-plan/SKILL.md'), '# Updated');
  fs.rmSync(path.join(f.pkg, 'skills/rangkai-review'), {recursive:true});
  f.run({operation:'update',dryRun:true});
  assert.equal(fs.readFileSync(path.join(row.skillsRoot, 'rangkai-plan/SKILL.md'), 'utf8'), '# Plan');
  f.run({operation:'update'});
  assert.equal(fs.readFileSync(path.join(row.skillsRoot, 'rangkai-plan/SKILL.md'), 'utf8'), '# Updated');
  assert.equal(fs.existsSync(path.join(row.skillsRoot, 'rangkai-review')), false);
  assert.equal(f.run({operation:'status'})[0].version, '2.0.0');
  f.run({operation:'uninstall'});
  assert.equal(fs.existsSync(row.resourcesRoot), false);
  assert.deepEqual(fs.readdirSync(row.skillsRoot), ['user-skill']);
  assert.equal(f.run({operation:'status'})[0].status, 'not-installed');
});

test('conflicts preserve unmanaged and modified content, including extras', (t) => {
  const f = fixture(t);
  const p = path.join(f.cwd, '.agents/skills/rangkai-plan');
  fs.mkdirSync(p, {recursive:true}); fs.writeFileSync(path.join(p,'SKILL.md'),'user-owned');
  assert.throws(() => f.run(), /Unmanaged skill exists/);
  assert.equal(fs.readFileSync(path.join(p,'SKILL.md'),'utf8'), 'user-owned');
  fs.rmSync(p,{recursive:true});
  const [row] = f.run();
  fs.writeFileSync(path.join(row.skillsRoot,'rangkai-plan/SKILL.md'),'edited');
  assert.throws(() => f.run({operation:'update'}), /modified/);
  assert.throws(() => f.run({operation:'uninstall'}), /modified/);
  assert.equal(f.run({operation:'status'})[0].status,'conflict');
  assert.equal(fs.readFileSync(path.join(row.skillsRoot,'rangkai-plan/SKILL.md'),'utf8'),'edited');
  fs.writeFileSync(path.join(row.skillsRoot,'rangkai-plan/SKILL.md'),'# Plan');
  fs.writeFileSync(path.join(row.resourcesRoot,'personal.txt'),'do not delete');
  assert.throws(() => f.run(), /Resource tree modified/);
  assert.equal(fs.readFileSync(path.join(row.resourcesRoot,'personal.txt'),'utf8'),'do not delete');
});

test('multi-target rollback restores old data and removes newly staged directories', (t) => {
  const f = fixture(t);
  const [row] = f.run({agents:['codex']});
  fs.writeFileSync(path.join(f.pkg,'skills/rangkai-plan/SKILL.md'),'# New');
  assert.throws(() => f.run({agents:['codex','gemini'], onBeforePromote(dest) {
    if (dest.includes(path.join('.gemini','skills'))) throw new Error('simulated failure');
  }}), /simulated failure/);
  assert.equal(fs.readFileSync(path.join(row.skillsRoot,'rangkai-plan/SKILL.md'),'utf8'),'# Plan');
  assert.equal(fs.existsSync(path.join(f.cwd,'.gemini')),false);
  assert.equal(f.run({agents:['codex'],operation:'status'})[0].status,'installed');
  assert.equal(fs.readdirSync(path.dirname(row.skillsRoot)).some(n => n.startsWith('.rangkai-')), false);
});

test('shared roots require every recorded agent to remove, without changing configs', (t) => {
  const f = fixture(t);
  f.run();
  assert.throws(() => f.run({operation:'uninstall',agents:['codex']}), /select all recorded agents/);
  assert.equal(f.run({operation:'status',agents:['codex']})[0].status,'installed');
});

test('symlink targets and upstream symlinks rejected fail-closed', (t) => {
  const f = fixture(t);
  const outside = path.join(f.dir,'outside');
  fs.mkdirSync(outside);
  try { fs.symlinkSync(outside,path.join(f.cwd,'.agents'),'junction'); }
  catch (e) { if (['EPERM','EACCES','ENOSYS'].includes(e.code)) return t.skip('symlinks unavailable'); throw e; }
  assert.throws(() => f.run(), /Unsafe\/non-directory/);
  assert.deepEqual(fs.readdirSync(outside),[]);
  fs.unlinkSync(path.join(f.cwd,'.agents'));
  fs.symlinkSync(outside,path.join(f.pkg,'vendor/unsafe'),'junction');
  assert.throws(() => f.run(), /Symlink not supported/);
});

test('non-interactive CLI refuses implicit selection and supports explicit status', t => {
  const cli = path.join(ROOT,'bin/rangkai.mjs');
  const fail = spawnSync(process.execPath,[cli],{encoding:'utf8'});
  assert.equal(fail.status,1);
  assert.match(fail.stderr,/requires explicit/);
  assert.deepEqual(parseArgs(['remove','--scope','project','--agents','codex','--dry-run']),{operation:'uninstall',dryRun:true,scope:'project',agents:'codex'});
  const version = spawnSync(process.execPath,[cli,'--help'],{encoding:'utf8'});
  assert.equal(version.status,0);
  assert.match(version.stdout,/Arcwrit skills installer/);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rangkai-cli-status-'));
  t.after(() => fs.rmSync(cwd, { recursive:true, force:true }));
  for (const args of [[], ['--dry-run']]) {
    const status = spawnSync(process.execPath, [cli, 'status', '--scope', 'project', '--agents', 'codex', ...args], { cwd, encoding:'utf8' });
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /codex: not-installed/);
    assert.deepEqual(fs.readdirSync(cwd), []);
  }
});

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
function tarFixture(entries) {
  const blocks = [];
  for (const entry of entries) {
    const data = Buffer.from(entry.data ?? '');
    const header = Buffer.alloc(512);
    const octal = (value, size) => value.toString(8).padStart(size - 1, '0') + '\0';
    header.write(entry.name, 0, 100, 'utf8');
    header.write(octal(0o644, 8), 100, 8, 'ascii');
    header.write(octal(0, 8), 108, 8, 'ascii');
    header.write(octal(0, 8), 116, 8, 'ascii');
    header.write(octal(data.length, 12), 124, 12, 'ascii');
    header.write(octal(0, 12), 136, 12, 'ascii');
    header.fill(32, 148, 156);
    header.write(entry.type ?? '0', 156, 1, 'ascii');
    if (entry.link) header.write(entry.link, 157, 100, 'utf8');
    header.write('ustar\0', 257, 6, 'ascii');
    header.write('00', 263, 2, 'ascii');
    const sum = header.reduce((a, b) => a + b, 0);
    header.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii');
    blocks.push(header, data, Buffer.alloc((512 - data.length % 512) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
}

function runtimeFixture(f, entries, mutate = () => {}) {
  const dir = path.join(f.pkg, 'vendor', 'openspec');
  const tar = tarFixture(entries);
  const manifest = { archiveSha256: '', uncompressedBytes: tar.length,
    files: Object.fromEntries(entries.filter(e => !e.type || e.type === '0').map(e => [e.name, sha256(Buffer.from(e.data ?? ''))])) };
  mutate(manifest, tar);
  const gzip = gzipSync(tar);
  manifest.archiveSha256 ||= sha256(gzip);
  fs.writeFileSync(path.join(dir, 'runtime-dependencies.tar.gz'), gzip);
  fs.writeFileSync(path.join(dir, 'runtime-dependencies.sha256.json'), JSON.stringify(manifest));
}

test('runtime dependency archive extracts only into staged resources and is ownership-tracked', (t) => {
  const f = fixture(t);
  runtimeFixture(f, [
    {name:'node_modules/dep/package.json', data:'{"type":"module"}'},
    {name:'node_modules/dep/index.mjs', data:'export const fixture = 1;'},
    {name:'node_modules/@scope/dep/data.txt', data:'Scoped'},
  ]);
  const [row] = f.run();
  const modulePath = path.join(row.resourcesRoot,'vendor/openspec/node_modules/dep/index.mjs');
  assert.equal(fs.readFileSync(modulePath,'utf8'), 'export const fixture = 1;');
  const ownership = JSON.parse(fs.readFileSync(path.join(row.resourcesRoot,'.rangkai-install.json'),'utf8'));
  assert.equal(ownership.resources['vendor/openspec/node_modules/dep/index.mjs'], 'sha256:' + sha256(Buffer.from('export const fixture = 1;')));
  assert.equal(f.run({operation:'status'})[0].status, 'installed');
  f.run({operation:'update'});
  assert.equal(fs.readFileSync(modulePath,'utf8'), 'export const fixture = 1;');
  fs.writeFileSync(modulePath,'changed');
  assert.throws(() => f.run({operation:'uninstall'}), /Resource tree modified/);
  fs.writeFileSync(modulePath,'export const fixture = 1;');
  f.run({operation:'uninstall'});
  assert.equal(fs.existsSync(modulePath), false);
});

test('runtime archive fails closed on traversal, duplicates, unsafe types, checksums and bounds', async (t) => {
  const cases = [
    ['traversal', [{name:'node_modules/../../escape', data:'bad'}], (_, __) => {}, /Unsafe runtime archive path/],
    ['absolute', [{name:'/node_modules/escape', data:'bad'}], (_, __) => {}, /Unsafe runtime archive path/],
    ['windows path', [{name:'node_modules/aux.txt', data:'bad'}], (_, __) => {}, /Unsafe runtime archive path/],
    ['duplicates', [{name:'node_modules/a',data:'a'}, {name:'node_modules/a',data:'a'}], (_, __) => {}, /Duplicate runtime archive entry/],
    ['case aliases', [{name:'node_modules/A/file',data:'a'}, {name:'node_modules/a/file',data:'b'}], (_, __) => {}, /Case-insensitive runtime archive collision|Duplicate runtime archive entry/],
    ['symlink', [{name:'node_modules/a',type:'2',link:'../../escape'}], (_, __) => {}, /Unsupported runtime archive entry type/],
    ['hardlink', [{name:'node_modules/a',type:'1',link:'../../escape'}], (_, __) => {}, /Unsupported runtime archive entry type/],
    ['archive digest', [{name:'node_modules/a',data:'a'}], m => { m.archiveSha256 = '0'.repeat(64); }, /compressed archive checksum mismatch/],
    ['file digest', [{name:'node_modules/a',data:'a'}], m => { m.files['node_modules/a'] = '0'.repeat(64); }, /file checksum mismatch/],
    ['header digest', [{name:'node_modules/a',data:'a'}], (_,tar) => {tar[1] = 88;}, /header checksum mismatch/],
    ['bounds', [{name:'node_modules/a',data:'a'}], m => { m.uncompressedBytes = 300*1024*1024; }, /Invalid runtime archive checksum manifest/],
    ['file-dir conflict', [{name:'node_modules/a',data:'a'},{name:'node_modules/a/b',data:'b'}], (_, __) => {}, /file\/directory conflict/],
  ];
  for (const [name, entries, mutate, error] of cases) await t.test(name, (subtest) => {
    const f = fixture(subtest);
    runtimeFixture(f, entries, mutate);
    assert.throws(() => f.run({dryRun:true}), error);
    assert.throws(() => f.run(), error);
    assert.deepEqual(fs.readdirSync(f.cwd), []);
  });
});


test('Arcwrit package exposes one canonical implementation through both CLI names', (t) => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
  assert.equal(pkg.name, 'arcwrit');
  assert.equal(pkg.private, true);
  assert.equal(pkg.bin.arcwrit, './bin/arcwrit.mjs');
  assert.equal(pkg.bin.rangkai, pkg.bin.arcwrit);
  assert.equal(lock.packages[''].name, pkg.name);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.deepEqual(lock.packages[''].bin, { arcwrit: 'bin/arcwrit.mjs', rangkai: 'bin/arcwrit.mjs' });
  const f = fixture(t);
  for (const name of ['arcwrit', 'rangkai']) {
    const result = spawnSync(process.execPath, [path.join(ROOT, `bin/${name}.mjs`), '--help'], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Arcwrit skills installer/);
    assert.match(result.stdout, /rangkai remains a compatible command alias/);
    const status = spawnSync(process.execPath, [path.join(ROOT, `bin/${name}.mjs`), 'status', '--scope', 'project', '--agents', 'codex'], { cwd: f.cwd, encoding: 'utf8' });
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /codex: not-installed/);
  }
});

test('Arcwrit upgrades and removes legacy schema-1 project and global installs without renaming skills or user state', (t) => {
  const f = fixture(t);
  const agents = ['codex', 'gemini'];
  fs.writeFileSync(path.join(f.pkg, 'package.json'), JSON.stringify({ name: 'rangkai-skills', version: '0.1.0' }));
  const installed = ['project', 'global'].flatMap(scope => f.run({ scope, agents }));
  chooseProjectMode(f.cwd, { mode: 'existing', confirmed: true, expectedRevision: 0 });
  recordDecision(f.cwd, { key: 'database', action: 'confirm', value: 'SQLite', reason: 'Legacy fixture', confirmed: true, expectedRevision: 1 });
  const originalState = readProjectState(f.cwd);
  const statePath = path.join(f.cwd, '.rangkai/decisions.json');
  const originalBytes = fs.readFileSync(statePath);
  for (const row of installed) {
    const manifest = JSON.parse(fs.readFileSync(path.join(row.resourcesRoot, '.rangkai-install.json'), 'utf8'));
    assert.equal(manifest.owner, 'rangkai-skills');
    assert.equal(manifest.schema, 1);
    assert.equal(manifest.version, '0.1.0');
    const custom = path.join(row.skillsRoot, 'user-owned');
    fs.mkdirSync(custom);
    fs.writeFileSync(path.join(custom, 'SKILL.md'), '# user-owned');
  }
  fs.writeFileSync(path.join(f.pkg, 'package.json'), JSON.stringify({ name: 'arcwrit', version: '0.1.1' }));
  fs.writeFileSync(path.join(f.pkg, 'skills/rangkai-plan/SKILL.md'), '# Arcwrit plan');
  for (const scope of ['project', 'global']) {
    assert.ok(f.run({ scope, agents, operation: 'status' }).every(row => row.version === '0.1.0'));
    f.run({ scope, agents, operation: 'update' });
    for (const row of f.run({ scope, agents, operation: 'status' })) {
      assert.equal(row.version, '0.1.1');
      assert.deepEqual(fs.readdirSync(row.skillsRoot).sort(), ['rangkai-plan', 'rangkai-review', 'user-owned']);
      assert.equal(fs.readFileSync(path.join(row.skillsRoot, 'rangkai-plan/SKILL.md'), 'utf8'), '# Arcwrit plan');
      assert.equal(path.basename(row.resourcesRoot), 'rangkai-resources');
      assert.equal(JSON.parse(fs.readFileSync(path.join(row.resourcesRoot, '.rangkai-install.json'), 'utf8')).owner, 'rangkai-skills');
    }
    f.run({ scope, agents, operation: 'uninstall' });
    for (const row of f.run({ scope, agents, operation: 'status' })) {
      assert.equal(row.status, 'not-installed');
      assert.equal(fs.readFileSync(path.join(row.skillsRoot, 'user-owned/SKILL.md'), 'utf8'), '# user-owned');
    }
  }
  assert.deepEqual(readProjectState(f.cwd), originalState);
  assert.deepEqual(fs.readFileSync(statePath), originalBytes);
  assert.equal(fs.existsSync(path.join(f.cwd, '.arcwrit')), false);
});
