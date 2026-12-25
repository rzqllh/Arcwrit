import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const routing = read('skills/rangkai/references/routing.md');
const entries = [...routing.matchAll(/^\| ([a-z][a-z0-9-]+) \| (rangkai[a-z-]*) \| ([^|]+) \|$/gm)]
  .map(([,alias,owner,source]) => ({alias,owner,source:source.trim()}));
const enumerate = (dir, exclude = /^$/) => fs.readdirSync(path.join(root,dir),{withFileTypes:true})
 .filter(d=>d.isDirectory() && !exclude.test(d.name) && fs.existsSync(path.join(root,dir,d.name,'SKILL.md')))
 .map(d=>d.name);
test('every actual public upstream entrypoint has one merged route, no vendor skill registration', () => {
  const expected = [
    ...enumerate('vendor/openspec/skills'),
    ...enumerate('vendor/anti-slop/skills'),
    ...['core-tools','method','founder','creative','toolsmith'].flatMap(group=>enumerate('vendor/bmad/skills/'+group,/^bmod-/)),
    'bmad-help','bmad-ticket','bmad-checkpoint-preview','bmad-eval-runner'
  ].sort();
  assert.deepEqual(entries.map(e=>e.alias).sort(), expected);
  assert.equal(new Set(entries.map(e=>e.alias)).size, entries.length);
  for(const e of entries){
    assert.ok(fs.existsSync(path.join(root,'skills',e.owner,'SKILL.md')), e.owner);
    if(e.source!=='migration alias'){
      assert.ok(fs.existsSync(path.join(root,e.source)),e.source);
      assert.ok(read('skills/'+e.owner+'/SKILL.md').includes(e.source),e.source);
    }
  }
});
test('merged wrappers have matching names, descriptions and existing reference paths', () => {
  for(const name of enumerate('skills')){
    assert.match(name,/^rangkai(?:-[a-z0-9-]+)?$/);
    const skill = read('skills/'+name+'/SKILL.md');
    assert.ok(skill.startsWith('---\nname: '+name+'\n'),name);
    assert.match(skill,/^description: .+/m);
    for(const [,ref] of skill.matchAll(/^\s*- `(vendor\/[^\x60]+)`\s*$/gm)){
      assert.ok(fs.existsSync(path.join(root,ref)),name+': '+ref);
    }
  }
});
