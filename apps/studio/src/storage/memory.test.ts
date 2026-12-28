import { describe,it,expect } from 'vitest'
import { MemoryRepository } from './memory'
import { createWorkspace, renameProject } from '../domain/workspace'
import { createDocument, editMarkdown } from '../domain/document'
const template={id:'brief',title:'Brief',filename:'BRIEF.md',revision:0,questions:[]}
describe('in-memory transaction seam',()=>{
 it('does not expose mutable references; rejects stale workspace revisions and invalid all-or-none imports',()=>{
  const w=createWorkspace('First','','lean'),r=new MemoryRepository([w])
  const read=r.list()[0];read.project.name='Mutated';expect(r.list()[0].project.name).toBe('First')
  const changed=renameProject(w,'New','');r.save(changed,w.project.revision)
  expect(()=>r.save(renameProject(w,'Stale',''),w.project.revision)).toThrow(/conflict/i)
  expect(()=>r.importWorkspaces([createWorkspace('Second','','lean'),{...w,project:{...w.project,name:' '}}],'f1')).toThrow()
  expect(r.list()).toHaveLength(1);expect(r.hasFingerprint('f1')).toBe(false)
 })
 it('retains both text versions when stale overwrite explicitly approved',()=>{
  let w=createWorkspace('Project','','lean');w=createDocument(w,template,{markdown:'Original'});const d=w.documents[0],r=new MemoryRepository([w])
  const newer=editMarkdown(w,d.id,'Other tab');r.save(newer,w.project.revision)
  expect(()=>r.saveMarkdown(w.project.id,d.id,d.revision,'This tab','reject')).toThrow(/conflict/i)
  const saved=r.saveMarkdown(w.project.id,d.id,d.revision,'This tab','overwrite')
  expect(saved.documents[0].markdown).toBe('This tab');expect(saved.documentRevisions.at(-1)?.markdown).toBe('Other tab')
 })
 it('idempotently refuses exact same import fingerprint',()=>{
  const r=new MemoryRepository(),w=createWorkspace('Import','','lean')
  r.importWorkspaces([w],'fingerprint');expect(r.hasFingerprint('fingerprint')).toBe(true)
  expect(()=>r.importWorkspaces([w],'fingerprint')).toThrow(/already/i);expect(r.list()).toHaveLength(1)
 })
})
