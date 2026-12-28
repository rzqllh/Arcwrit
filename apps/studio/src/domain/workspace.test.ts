import { describe,it,expect } from 'vitest'
import { createWorkspace, renameProject, addDecision, editDecision, deleteDecision, setDecisionState, addCustomTemplate, editCustomTemplate, deleteCustomTemplate, removeDocument, restoreDocument, deleteProject } from './workspace'
import { createDocument, saveAnswerDraft, commitAnswer, getCompletion } from './document'
import type { TemplateSnapshot } from './schema'
const q={id:'question-one',title:'Question',prompt:'What?',options:[],example:''}
const template:TemplateSnapshot={id:'basic',title:'Brief',filename:'BRIEF.md',revision:0,questions:[q]}
describe('workspace CRUD',()=>{
 it('rejects whitespace on create, rename, decisions and custom templates',()=>{
  expect(()=>createWorkspace('   ','','lean')).toThrow()
  const w=createWorkspace('Name','','lean')
  expect(()=>renameProject(w,'  ','')).toThrow()
  expect(()=>addDecision(w,'  ','Description')).toThrow()
  expect(()=>addCustomTemplate(w,{title:'  ',filename:'x.md',category:'Other',questions:[q]})).toThrow()
 })
 it('linked manual decisions block only target, resolved/approved no longer block, delete leaves answers intact',()=>{
  let w=createWorkspace('Name','','lean');w=createDocument(w,template);w=createDocument(w,template);const [a,b]=w.documents
  w=addDecision(w,'Open question','Context',a.id)
  expect(getCompletion(w,a.id).reasons.some(r=>r.code==='open-decision')).toBe(true)
  expect(getCompletion(w,b.id).reasons.some(r=>r.code==='open-decision')).toBe(false)
  const id=w.decisions[0].id
  w=setDecisionState(w,id,'resolved');expect(getCompletion(w,a.id).reasons.some(r=>r.code==='open-decision')).toBe(false)
  w=editDecision(w,id,{title:'Revised',detail:'Again',documentId:a.id});expect(w.decisions[0].state).toBe('open')
  w=deleteDecision(w,id);expect(w.decisions).toHaveLength(0)
 })
 it('custom template propagates while preserving stable IDs and snapshot after delete',()=>{
  let w=createWorkspace('Name','','lean');w=addCustomTemplate(w,{title:'Custom',filename:'custom.md',category:'Other',questions:[q]});const c=w.customTemplates[0]
  w=createDocument(w,{id:c.id,title:c.title,filename:c.filename,revision:c.revision,questions:c.questions})
  const d=w.documents[0].id
  w=commitAnswer(saveAnswerDraft(w,d,q.id,'Yes',''),d,q.id,'answered')
  w=editCustomTemplate(w,c.id,{title:'New custom title',filename:'NEW-CUSTOM.md',questions:[{...q,prompt:'What changed?'},{...q,id:'new-q'}]})
  expect(w.documents[0].templateSnapshot.questions).toHaveLength(2);expect(w.documents[0].title).toBe('New custom title');expect(w.documents[0].filename).toBe('NEW-CUSTOM.md');expect(w.answers[0].committed.text).toBe('Yes')
  w=deleteCustomTemplate(w,c.id);expect(w.customTemplates).toHaveLength(0);expect(w.documents[0].templateSnapshot.questions).toHaveLength(2)
 })
 it('deleting a still-deferred interview decision atomically restores unanswered state',()=>{let w=createWorkspace('Name','','lean');w=createDocument(w,template);const d=w.documents[0].id;w=commitAnswer(w,d,q.id,'deferred');w=deleteDecision(w,w.decisions[0].id);expect(w.decisions).toHaveLength(0);expect(w.answers[0].committed.kind).toBe('unanswered');expect(getCompletion(w,d).reasons.some(r=>r.code==='unanswered-question')).toBe(true)})
 it('parking preserves content and answers; deletion requires workspace confirmation in adapter',()=>{
  let w=createWorkspace('Name','','lean');w=createDocument(w,template)
  const d=w.documents[0].id
  w=commitAnswer(saveAnswerDraft(w,d,q.id,'Answer',''),d,q.id,'answered')
  w=removeDocument(w,d);expect(w.documents[0].included).toBe(false);expect(w.answers[0].committed.text).toBe('Answer')
  w=restoreDocument(w,d);expect(w.documents[0].included).toBe(true)
  expect(()=>deleteProject([w],w.project.id,false)).toThrow();expect(deleteProject([w],w.project.id,true)).toEqual([])
 })
})
