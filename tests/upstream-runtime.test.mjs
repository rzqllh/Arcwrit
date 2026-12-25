import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { generateDocument } from '../lib/document-catalog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const python = ['python3','python'].find(p => spawnSync(p, ['--version'], {encoding:'utf8'}).status === 0);
const run = (script, args=[]) => spawnSync(python, [path.join(root,script), ...args], {encoding:'utf8'});
const pyCheck = code => python && spawnSync(python,['-c', code],{encoding:'utf8'}).status === 0;

test('BMAD real method catalog and founder arithmetic', {skip: python ? false : 'Python unavailable'}, () => {
  const methods = run('vendor/bmad/skills/core-tools/bmad-advanced-elicitation/scripts/pick_methods.py',['--json','list','--all']);
  assert.equal(methods.status, 0, methods.stderr);
  const entries = JSON.parse(methods.stdout);
  assert.equal(entries.length, 48);
  assert.ok(entries.some(e=>e.method_name === 'Critique and Refine' && e.form));
  const founder = run('vendor/bmad/skills/founder/bmad-founder-agent-advisor/scripts/founder_numbers.py',['unit-economics','--arpa','50','--gross-margin','80','--cac','200','--churn','4']);
  assert.equal(founder.status, 0, founder.stderr);
  const numbers = JSON.parse(founder.stdout);
  assert.equal(numbers.ltv,1000);
  assert.equal(numbers.ltv_to_cac,5);
  assert.equal(numbers.cac_payback_months,5);
});

test('BMAD native progress does not settle unreviewed generated sections', {skip: !pyCheck('import yaml') && 'Python/PyYAML unavailable'}, async t => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(),'rangkai-progress-'));
  t.after(()=>fs.rmSync(projectRoot,{recursive:true,force:true}));
  const draft = await generateDocument({id:'creative/character',action:'generate',mode:'fresh',confirmed:true,projectRoot,outputPath:'character.md'});
  const progress = run('vendor/bmad/skills/core-tools/bmad-facilitate/scripts/progress.py',[draft.path,path.join(root,'vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-character.md')]);
  assert.equal(progress.status,0,progress.stderr);
  const output = JSON.parse(progress.stdout);
  assert.equal(output.settled,0);
  assert.equal(output.open.length,9);
  assert.deepEqual(output.missing,[]);
  assert.deepEqual(output.extra,[]);
});

test('Anti-Slop contrast reference selftest', {skip: python ? false : 'Python unavailable'}, () => {
  const result = run('vendor/anti-slop/skills/antislop-human/contrast-check.py',['--selftest']);
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/9 reference pairs OK/);
});
test('Anti-Slop pixel gate passes identical and fails altered synthetic fixture', {skip: !pyCheck('import PIL, numpy, scipy') && 'Python pixel dependencies unavailable'}, t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rangkai-pixel-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const gen=spawnSync(python,['-c','from PIL import Image,ImageDraw\na=Image.new("RGB",(120,100),"white");a.save("a.png");a.save("same.png");b=a.copy();ImageDraw.Draw(b).rectangle((0,0,59,49),fill="black");b.save("changed.png")'],{cwd:dir,encoding:'utf8'});
  assert.equal(gen.status,0,gen.stderr);
  const same=run('vendor/anti-slop/skills/antislop-pixel/scripts/diff.py',[path.join(dir,'a.png'),path.join(dir,'same.png'),'--target','1','--fail-exit']);
  assert.equal(same.status,0,same.stderr);
  assert.match(same.stdout,/masked 0\.00%/);
  const changed=run('vendor/anti-slop/skills/antislop-pixel/scripts/diff.py',[path.join(dir,'a.png'),path.join(dir,'changed.png'),'--target','1','--fail-exit']);
  assert.equal(changed.status,1,changed.stderr);
  assert.match(changed.stdout,/masked 25\.00%/);
});
