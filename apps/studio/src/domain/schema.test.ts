import { describe, it, expect } from 'vitest'
import { WorkspaceSchema, QuestionSchema, ProjectSchema, DocumentSchema, DecisionSchema } from './schema'

const date = '2026-12-28T00:00:00.000Z'
const pid = '11111111-1111-4111-8111-111111111111'
const did = '22222222-2222-4222-8222-222222222222'
const project = {id:pid,name:'Fieldnotes',description:'Feedback workflow',preset:'app',isDemo:false,createdAt:date,updatedAt:date,revision:0}
const q = {id:'brief.problem',title:'Problem',prompt:'What problem?',options:[],example:'Feedback is scattered'}
const doc = {id:did,projectId:pid,templateId:'brief',templateSnapshot:{id:'brief',title:'Brief',filename:'BRIEF.md',revision:0,questions:[q]},filename:'BRIEF.md',title:'Brief',origin:'interview',included:true,position:0,status:'pending',markdown:'',contentRevision:0,answerRevision:0,generatedFromAnswerRevision:null,approvedRevision:null,approvedAnswerRevision:null,importReviewedRevision:null,manualEdited:false,createdAt:date,updatedAt:date,revision:0}
const ws = {schemaVersion:1,project,documents:[doc],answers:[],decisions:[],customTemplates:[],documentRevisions:[],exportExcludedIds:[]}

describe('versioned domain schema',()=>{
 it('accepts a valid minimal workspace and normalizes whitespace',()=>{
  expect(WorkspaceSchema.parse({...ws,project:{...project,name:'  Fieldnotes  '}}).project.name).toBe('Fieldnotes')
 })
 it('rejects blank or missing project data and unknown schema versions',()=>{
  expect(ProjectSchema.safeParse({...project,name:'   '}).success).toBe(false)
  expect(WorkspaceSchema.safeParse({...ws,schemaVersion:8}).success).toBe(false)
  expect(WorkspaceSchema.safeParse({...ws,documents:null}).success).toBe(false)
 })
 it('rejects inconsistent approvals and duplicate document IDs',()=>{
  expect(DocumentSchema.safeParse({...doc,status:'approved'}).success).toBe(false)
  expect(WorkspaceSchema.safeParse({...ws,documents:[doc,doc]}).success).toBe(false)
 })
 it('rejects approved interview documents with unanswered questions or linked open decisions',()=>{const approved={...doc,status:'approved',markdown:'Test',contentRevision:1,approvedRevision:1,approvedAnswerRevision:0,generatedFromAnswerRevision:0};expect(WorkspaceSchema.safeParse({...ws,documents:[approved]}).success).toBe(false);const answer={documentId:did,questionId:q.id,committed:{kind:'answered',text:'Done',reason:''},draftText:'Done',draftReason:'',draftDirty:false,revision:0};const decision={id:'33333333-3333-4333-8333-333333333333',projectId:pid,documentId:did,questionId:null,source:'manual',title:'Open',detail:'Context',state:'open',revision:0,updatedAt:date};expect(WorkspaceSchema.safeParse({...ws,documents:[approved],answers:[answer],decisions:[decision]}).success).toBe(false)})
 it('rejects invalid and globally unscoped interview decisions',()=>{
  expect(DecisionSchema.safeParse({id:did,projectId:pid,title:'X',detail:'Y',source:'interview',state:'approved',documentId:null,questionId:null,revision:0,updatedAt:date}).success).toBe(false)
 })
 it('requires stable nonblank question IDs and prompts',()=>{
  expect(QuestionSchema.safeParse({...q,id:'  '}).success).toBe(false)
  expect(QuestionSchema.safeParse({...q,prompt:'  '}).success).toBe(false)
 })
 it('rejects foreign document and unknown linked question IDs',()=>{
  expect(WorkspaceSchema.safeParse({...ws,documents:[{...doc,projectId:did}]}).success).toBe(false)
  const answer={documentId:did,questionId:'missing',committed:{kind:'unanswered',text:'',reason:''},draftText:'',draftReason:'',draftDirty:false,revision:0}
  expect(WorkspaceSchema.safeParse({...ws,answers:[answer]}).success).toBe(false)
 })
})
