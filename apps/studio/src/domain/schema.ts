import { z } from 'zod'

export const SCHEMA_VERSION = 1 as const
export const MAX_DOCUMENTS = 200
export const MAX_QUESTIONS = 100
export const MAX_TEXT = 1_000_000
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024
const id = z.uuid()
const date = z.iso.datetime()
const rev = z.number().int().nonnegative()
const short = z.string().trim().min(1).max(200)
const text = z.string().max(MAX_TEXT)
const nullableRev = rev.nullable()
const metadata = {revision:rev,updatedAt:date}

export const QuestionSchema = z.object({id:short,title:short,prompt:z.string().trim().min(1).max(5000),options:z.array(z.string().trim().min(1).max(1000)).max(30),example:z.string().max(5000)}).strict()
const questionList = z.array(QuestionSchema).max(MAX_QUESTIONS).refine(questions=>new Set(questions.map(q=>q.id)).size===questions.length,'Duplicate question IDs')
export const TemplateSnapshotSchema = z.object({id:short,title:short,filename:short,revision:rev,questions:questionList}).strict()
export const ProjectSchema = z.object({id,name:short,description:text,preset:short,isDemo:z.boolean(),createdAt:date,...metadata}).strict()
export const DocumentSchema = z.object({
 id,projectId:id,templateId:short.nullable(),templateSnapshot:TemplateSnapshotSchema,filename:short,title:short,
 origin:z.enum(['interview','imported']),included:z.boolean(),position:rev,status:z.enum(['pending','interview','draft','approved']),markdown:text,
 contentRevision:rev,answerRevision:rev,generatedFromAnswerRevision:nullableRev,approvedRevision:nullableRev,approvedAnswerRevision:nullableRev,
 importReviewedRevision:nullableRev,manualEdited:z.boolean(),createdAt:date,...metadata,
}).strict().superRefine((v,ctx)=>{
 if(v.origin==='imported'&&v.templateSnapshot.questions.length)ctx.addIssue({code:'custom',path:['templateSnapshot','questions'],message:'Imported Markdown uses explicit review, not interview questions'})
 if(v.status==='approved'&&(v.approvedRevision!==v.contentRevision||v.approvedAnswerRevision!==v.answerRevision||!v.markdown.trim()))ctx.addIssue({code:'custom',path:['status'],message:'Approval revision must match current content and answers'})
 if(v.status!=='approved'&&(v.approvedRevision!==null||v.approvedAnswerRevision!==null))ctx.addIssue({code:'custom',path:['approvedRevision'],message:'Only approved documents retain approval markers'})
 if(v.generatedFromAnswerRevision!==null&&v.generatedFromAnswerRevision>v.answerRevision)ctx.addIssue({code:'custom',path:['generatedFromAnswerRevision'],message:'Generation cannot refer to future answers'})
 if(v.importReviewedRevision!==null&&v.importReviewedRevision>v.contentRevision)ctx.addIssue({code:'custom',path:['importReviewedRevision'],message:'Review cannot refer to future content'})
 if(v.origin==='imported'&&v.status==='approved'&&v.importReviewedRevision!==v.contentRevision)ctx.addIssue({code:'custom',path:['importReviewedRevision'],message:'Imported content must be reviewed at current revision'})
})
export const AnswerSchema=z.object({
 documentId:id,questionId:short,committed:z.object({kind:z.enum(['unanswered','deferred','answered']),text,reason:text}).strict(),draftText:text,draftReason:text,draftDirty:z.boolean(),revision:rev
}).strict().superRefine((a,ctx)=>{
 if(a.committed.kind==='answered'&&!a.committed.text.trim())ctx.addIssue({code:'custom',path:['committed','text'],message:'An answered question requires text'})
 if(a.committed.kind!=='answered'&&(a.committed.text||a.committed.reason))ctx.addIssue({code:'custom',path:['committed'],message:'Only answered questions retain committed content'})
})
export const DecisionSchema=z.object({id,projectId:id,documentId:id.nullable(),questionId:short.nullable(),source:z.enum(['manual','interview']),title:short,detail:text,state:z.enum(['open','resolved','approved']),...metadata}).strict().superRefine((d,ctx)=>{
 if(d.source==='interview'&&(!d.documentId||!d.questionId))ctx.addIssue({code:'custom',path:['documentId'],message:'Interview decisions require a document and question'})
 if(d.questionId&&!d.documentId)ctx.addIssue({code:'custom',path:['questionId'],message:'Question reference requires document'})
})
export const CustomTemplateSchema=z.object({id,projectId:id,title:short,filename:short,category:short,questions:questionList,revision:rev}).strict()
export const DocumentRevisionSchema=z.object({id,documentId:id,markdown:text,contentRevision:rev,reason:z.enum(['regenerate','conflict','restore']),createdAt:date}).strict()
export const WorkspaceSchema=z.object({schemaVersion:z.literal(SCHEMA_VERSION),project:ProjectSchema,documents:z.array(DocumentSchema).max(MAX_DOCUMENTS),answers:z.array(AnswerSchema).max(MAX_DOCUMENTS*MAX_QUESTIONS),decisions:z.array(DecisionSchema).max(5000),customTemplates:z.array(CustomTemplateSchema).max(MAX_DOCUMENTS),documentRevisions:z.array(DocumentRevisionSchema).max(MAX_DOCUMENTS*15),exportExcludedIds:z.array(id).max(MAX_DOCUMENTS)}).strict().superRefine((w,ctx)=>{
 const docs=new Map(w.documents.map(d=>[d.id,d]))
 const questionIds=(docId:string,qid:string)=>docs.get(docId)?.templateSnapshot.questions.some(q=>q.id===qid)
 const issue=(path:(string|number)[],message:string)=>ctx.addIssue({code:'custom',path,message})
 const unique=(xs:string[],key:string)=>{if(new Set(xs).size!==xs.length)issue([key],'Duplicate record identity')}
 unique(w.documents.map(d=>d.id),'documents')
 unique(w.answers.map(a=>a.documentId+'|'+a.questionId),'answers')
 unique(w.decisions.map(d=>d.id),'decisions')
 unique(w.decisions.filter(d=>d.source==='interview').map(d=>d.documentId+'|'+d.questionId),'decisions')
 unique(w.customTemplates.map(t=>t.id),'customTemplates')
 unique(w.documentRevisions.map(r=>r.id),'documentRevisions')
 unique(w.exportExcludedIds,'exportExcludedIds')
 w.documents.forEach((d,i)=>{if(d.projectId!==w.project.id)issue(['documents',i,'projectId'],'Foreign document')})
 w.answers.forEach((a,i)=>{if(!questionIds(a.documentId,a.questionId))issue(['answers',i],'Unknown document question')})
 w.decisions.forEach((d,i)=>{if(d.projectId!==w.project.id||d.documentId&&!docs.has(d.documentId)||d.questionId&&(!d.documentId||!questionIds(d.documentId,d.questionId)))issue(['decisions',i],'Unknown decision reference')})
 w.customTemplates.forEach((t,i)=>{if(t.projectId!==w.project.id)issue(['customTemplates',i],'Foreign template')})
 const counts=new Map<string,number>()
 w.documentRevisions.forEach((r,i)=>{if(!docs.has(r.documentId))issue(['documentRevisions',i],'Unknown document');const n=(counts.get(r.documentId)||0)+1;counts.set(r.documentId,n);if(n>15)issue(['documentRevisions',i],'Too many snapshots for document')})
 for(const [i,d] of w.documents.entries()){
  if(d.status!=='approved')continue
  if(d.origin==='interview'&&(d.generatedFromAnswerRevision!==d.answerRevision||d.templateSnapshot.questions.some(q=>!w.answers.some(a=>a.documentId===d.id&&a.questionId===q.id&&a.committed.kind==='answered'&&a.committed.text.trim()))))issue(['documents',i,'status'],'Approved document must have current generated content and answered questions')
  if(w.decisions.some(x=>x.documentId===d.id&&x.state==='open'))issue(['documents',i,'status'],'Approved document cannot have an open linked decision')
 }
 w.exportExcludedIds.forEach((d,i)=>{if(!docs.has(d))issue(['exportExcludedIds',i],'Unknown export document')})
})
export type Question=z.infer<typeof QuestionSchema>
export type TemplateSnapshot=z.infer<typeof TemplateSnapshotSchema>
export type Project=z.infer<typeof ProjectSchema>
export type Document=z.infer<typeof DocumentSchema>
export type Answer=z.infer<typeof AnswerSchema>
export type Decision=z.infer<typeof DecisionSchema>
export type CustomTemplate=z.infer<typeof CustomTemplateSchema>
export type DocumentRevision=z.infer<typeof DocumentRevisionSchema>
export type Workspace=z.infer<typeof WorkspaceSchema>
