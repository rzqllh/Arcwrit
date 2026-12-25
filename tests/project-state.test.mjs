import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readProjectState, chooseProjectMode, recordDecision, standingDecision, decisionContext } from '../lib/project-state.mjs';

test('unsettled proposals stay open; explicit confirmation and scoped changes preserve history', () => {
  const root = mkdtempSync(join(tmpdir(),'rangkai-state-'));
  try {
    assert.equal(readProjectState(root).revision,0);
    assert.equal(existsSync(join(root,'.rangkai')),false);
    assert.throws(() => chooseProjectMode(root,{mode:'fresh',confirmed:false,expectedRevision:0}),/Explicitly/);
    chooseProjectMode(root,{mode:'existing',confirmed:true,expectedRevision:0});
    let data = recordDecision(root,{key:'db',action:'propose',value:'SQLite',reason:'free tier',expectedRevision:1});
    assert.equal(standingDecision(data,'db'),null);
    assert.throws(() => recordDecision(root,{key:'db',action:'confirm',value:'SQLite',reason:'test',expectedRevision:2}),/confirmation/);
    data = recordDecision(root,{key:'db',action:'confirm',value:'SQLite',reason:'owner agreed',confirmed:true,expectedRevision:2});
    assert.throws(() => recordDecision(root,{key:'db',action:'confirm',value:'Postgres',reason:'different',confirmed:true,expectedRevision:3}),/Existing standing/);
    data = recordDecision(root,{key:'db',action:'exception',value:'Postgres',reason:'benchmark only',scope:'bench-1',confirmed:true,expectedRevision:3});
    assert.equal(decisionContext(data,'db','bench-1').effective.value,'Postgres');
    assert.equal(decisionContext(data,'db','bench-2').effective.value,'SQLite');
    data = recordDecision(root,{key:'db',action:'revise',value:'Firestore',reason:'owner change',confirmed:true,expectedRevision:4});
    assert.equal(decisionContext(data,'db','bench-1').effective.value,'Postgres');
    assert.equal(decisionContext(data,'db','bench-1').exceptionNeedsReview,true);
    assert.equal(decisionContext(data,'db','bench-2').effective.value,'Firestore');
    assert.equal(decisionContext(data,'db','bench-2').exceptionNeedsReview,false);
    assert.equal(data.decisions.length,4);
    assert.throws(() => recordDecision(root,{key:'db',action:'withdraw',reason:'no longer needed',confirmed:true,expectedRevision:4}),/changed/);
    data = recordDecision(root,{key:'db',action:'withdraw',reason:'no longer needed',confirmed:true,expectedRevision:5});
    assert.equal(standingDecision(data,'db'),null);
    assert.throws(() => chooseProjectMode(root,{mode:'fresh',confirmed:true,expectedRevision:6}),/recorded reason/);
    data = chooseProjectMode(root,{mode:'fresh',confirmed:true,expectedRevision:6,reason:'new draft without deleting prior docs'});
    assert.equal(data.mode,'fresh');
    assert.equal(data.modeHistory.length,2);
    assert.equal(data.decisions.length,5);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

test('explicit scoped revision and withdrawal affect only the selected scope, preserving history', () => {
  const root = mkdtempSync(join(tmpdir(),'rangkai-state-'));
  try {
    chooseProjectMode(root,{mode:'existing',confirmed:true,expectedRevision:0});
    const record = (action, value, scope, expectedRevision, confirmed=true) =>
      recordDecision(root,{key:'db',action,value,reason:'reviewed decision',scope,expectedRevision,confirmed});
    record('confirm','SQLite',undefined,1);
    record('exception','Postgres','bench-1',2);
    record('exception','MySQL','bench-2',3);
    const before = readProjectState(root);
    record('revise','Firestore',undefined,4);
    assert.throws(() => record('revise','DuckDB','bench-1',4),/changed/);
    assert.throws(() => record('revise','DuckDB','bench-1',5,false),/confirmation/);
    assert.throws(() => record('withdraw',undefined,'bench-3',5),/scoped exception/);
    let data = record('revise','DuckDB','bench-1',5);
    assert.equal(standingDecision(data,'db').value,'Firestore');
    assert.equal(decisionContext(data,'db','bench-1').effective.value,'DuckDB');
    assert.equal(decisionContext(data,'db','bench-1').exceptionNeedsReview,false);
    assert.equal(decisionContext(data,'db','bench-2').effective.value,'MySQL');
    assert.equal(decisionContext(data,'db','bench-2').exceptionNeedsReview,true);
    data = record('withdraw',undefined,'bench-1',6);
    assert.equal(decisionContext(data,'db','bench-1').exception,null);
    assert.equal(decisionContext(data,'db','bench-1').effective.value,'Firestore');
    assert.equal(decisionContext(data,'db','bench-2').effective.value,'MySQL');
    assert.equal(data.revision,7);
    assert.deepEqual(data.decisions.slice(0,before.decisions.length),before.decisions);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

test('rejects redirected state directory', () => {
  const root = mkdtempSync(join(tmpdir(),'rangkai-state-')), external = mkdtempSync(join(tmpdir(),'rangkai-external-'));
  try {
    symlinkSync(external,join(root,'.rangkai'),'dir');
    assert.throws(() => chooseProjectMode(root,{mode:'fresh',confirmed:true,expectedRevision:0}),/Unsafe/);
    assert.equal(existsSync(join(external,'decisions.json')),false);
  } finally { rmSync(root,{recursive:true,force:true}); rmSync(external,{recursive:true,force:true}); }
});
