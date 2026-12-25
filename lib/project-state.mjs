import { mkdirSync, lstatSync, readFileSync, writeFileSync, renameSync, unlinkSync, openSync, closeSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const statuses = new Set(['propose', 'confirm', 'revise', 'exception', 'withdraw']);
const modes = new Set(['fresh', 'existing']);

function noLink(p, kind) {
  try {
    const s = lstatSync(p);
    if (s.isSymbolicLink() || (kind === 'directory' ? !s.isDirectory() : !s.isFile())) throw new Error('Unsafe project state path: ' + p);
    return true;
  } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

function locations(root, create = false) {
  const base = realpathSync(root);
  // Keep the established state location so rebranding never starts a second decision history.
  const dir = join(base, '.rangkai');
  if (!noLink(base, 'directory')) throw new Error('Project root must be a directory.');
  if (!noLink(dir, 'directory') && create) {
    try { mkdirSync(dir, { mode: 0o700 }); } catch(error) { if (error.code !== 'EEXIST') throw error; }
    noLink(dir, 'directory');
  }
  return { dir, state: join(dir, 'decisions.json'), lock: join(dir, 'decisions.lock') };
}
const initial = () => ({ schemaVersion: 1, revision: 0, mode: null, modeHistory: [], decisions: [] });

export function readProjectState(root) {
  const { state } = locations(root);
  if (!noLink(state, 'file')) return initial();
  const data = JSON.parse(readFileSync(state, 'utf8'));
  if (data.schemaVersion !== 1 || !Number.isSafeInteger(data.revision) || !Array.isArray(data.decisions) || (data.mode !== null && !modes.has(data.mode))) throw new Error('Unsupported or invalid decision state.');
  return data;
}

/** Latest approved standing decision; proposals and scoped exceptions never silently replace it. */
export function standingDecision(data, key) {
  const latest = [...data.decisions].reverse().find(e => e.key === key && !e.scope && ['confirm','revise','withdraw'].includes(e.action));
  return latest?.action === 'withdraw' ? null : latest ?? null;
}

function scopedException(data, key, scope) {
  if (!scope) return null;
  const latest = [...data.decisions].reverse().find(e => e.key === key && e.scope === scope && ['exception','revise','withdraw'].includes(e.action));
  return latest?.action === 'withdraw' ? null : latest ?? null;
}

export function decisionContext(data, key, scope) {
  const standing = standingDecision(data, key);
  const exception = scopedException(data, key, scope);
  const exceptionNeedsReview = !!exception && exception.standingId !== (standing?.id ?? null);
  const proposals = data.decisions.filter(e => e.key === key && e.action === 'propose');
  return { standing, exception, exceptionNeedsReview, effective: exception ?? standing, proposals };
}

function mutate(root, expectedRevision, change) {
  const { dir, state, lock } = locations(root, true);
  let fd;
  try { fd = openSync(lock, 'wx', 0o600); }
  catch (error) { if (error.code === 'EEXIST') throw new Error('Project decisions are being edited; re-read before retrying.'); throw error; }
  const tmp = join(dir, 'decisions-' + randomUUID() + '.tmp');
  try {
    const data = readProjectState(root);
    if (data.revision !== expectedRevision) throw new Error('Decision state changed; re-read and confirm against current revision.');
    change(data);
    data.revision++;
    writeFileSync(tmp, JSON.stringify(data,null,2)+'\n', { flag: 'wx', mode: 0o600 });
    renameSync(tmp,state);
    return data;
  } finally {
    closeSync(fd);
    try { unlinkSync(tmp); } catch(error){ if(error.code !== 'ENOENT') throw error; }
    unlinkSync(lock);
  }
}

export function chooseProjectMode(root, { mode, confirmed, expectedRevision, reason }) {
  if (!modes.has(mode) || confirmed !== true) throw new Error('Explicitly choose fresh or existing mode.');
  return mutate(root, expectedRevision, data => {
    if (data.mode && data.mode !== mode && (typeof reason !== 'string' || !reason.trim())) throw new Error('A mode change needs a recorded reason and explicit confirmation; existing files are preserved.');
    if (data.mode !== mode) {
      (data.modeHistory ??= []).push({ previous: data.mode, mode, reason: reason ?? 'Initial explicit selection', createdAt: new Date().toISOString() });
      data.mode = mode;
    }
  });
}

export function recordDecision(root, { key, action, value, reason, scope, confirmed, expectedRevision }) {
  if (typeof key !== 'string' || !key.trim() || !statuses.has(action)) throw new Error('A named decision and valid action are required.');
  if (action !== 'withdraw' && (typeof value !== 'string' || !value.trim())) throw new Error('Decision value required.');
  if (typeof reason !== 'string' || !reason.trim()) throw new Error('Record reason or evidence.');
  if (action !== 'propose' && confirmed !== true) throw new Error('Standing decisions and exceptions require explicit confirmation.');
  const scoped = scope !== undefined && scope !== null;
  if ((scoped || action === 'exception') && (typeof scope !== 'string' || !scope.trim())) throw new Error('A concrete exception scope is required.');
  if (scoped && !['exception','revise','withdraw'].includes(action)) throw new Error('Use exception, revise or withdraw for a scoped decision.');
  return mutate(root, expectedRevision, data => {
    if (!data.mode) throw new Error('Choose project mode first.');
    const existing = standingDecision(data,key);
    if (action === 'confirm' && existing) throw new Error('Existing standing decision: discuss conflict, revise or make scoped exception.');
    if (scoped && ['revise','withdraw'].includes(action) && !scopedException(data,key,scope)) throw new Error('No scoped exception to change.');
    if ((!scoped && ['revise','withdraw'].includes(action) || action === 'exception') && !existing) throw new Error('No standing decision to change.');
    data.decisions.push({ id: randomUUID(), key, action, value: action === 'withdraw' ? null : value, reason, scope: scoped ? scope : null, standingId: existing?.id ?? null, createdAt: new Date().toISOString() });
  });
}
