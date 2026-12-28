import { DocumentSchema, TemplateSnapshotSchema, WorkspaceSchema, type Workspace, type Document, type TemplateSnapshot, type Answer, type Decision } from './schema'

const now=()=>new Date().toISOString()
const uid=()=>crypto.randomUUID()
const deep=<T>(v:T):T=>structuredClone(v)
export type CompletionCode='not-included'|'empty-content'|'unanswered-question'|'uncommitted-answer'|'stale-content'|'import-review-required'|'open-decision'|'not-approved'
export type CompletionReason={code:CompletionCode,message:string,questionId?:string,decisionId?:string}
export type Completion={eligible:boolean,canApprove:boolean,reasons:CompletionReason[]}
function doc(w:Workspace,id:string):Document{const d=w.documents.find(d=>d.id===id);if(!d)throw new Error('Document not found');return d}
function touch(d:Document){d.revision++;d.updatedAt=now()}
function invalidate(d:Document){d.approvedRevision=null;d.approvedAnswerRevision=null;d.status='draft'}
function mutate(w:Workspace,id:string,fn:(w:Workspace,d:Document)=>void):Workspace{const x=deep(w),d=doc(x,id);fn(x,d);touch(d);x.project.revision++;x.project.updatedAt=d.updatedAt;return WorkspaceSchema.parse(x)}
function makeAnswer(id:string,q:string):Answer{return {documentId:id,questionId:q,committed:{kind:'unanswered',text:'',reason:''},draftText:'',draftReason:'',draftDirty:false,revision:0}}
function answer(x:Workspace,id:string,q:string):Answer{const a=x.answers.find(v=>v.documentId===id&&v.questionId===q);if(a)return a;const created=makeAnswer(id,q);x.answers.push(created);return created}
function question(d:Document,id:string){const q=d.templateSnapshot.questions.find(q=>q.id===id);if(!q)throw new Error('Question not found');return q}
function snapshot(w:Workspace,d:Document,reason:'regenerate'|'restore'|'conflict'){w.documentRevisions.push({id:uid(),documentId:d.id,markdown:d.markdown,contentRevision:d.contentRevision,reason,createdAt:now()});const all=w.documentRevisions.filter(r=>r.documentId===d.id),remove=new Set(all.slice(0,Math.max(0,all.length-15)).map(r=>r.id));w.documentRevisions=w.documentRevisions.filter(r=>!remove.has(r.id))}
export function createDocument(w:Workspace,input:TemplateSnapshot,imported?:{markdown:string}):Workspace{
 const x=deep(w),template=TemplateSnapshotSchema.parse(input),date=now(),id=uid()
 const d:Document=DocumentSchema.parse({id,projectId:x.project.id,templateId:imported?null:template.id,templateSnapshot:imported?{...template,questions:[]}:template,filename:template.filename,title:template.title,origin:imported?'imported':'interview',included:true,position:(Math.max(-1,...x.documents.map(d=>d.position))+1),status:imported?'draft':'pending',markdown:imported?.markdown??'',contentRevision:0,answerRevision:0,generatedFromAnswerRevision:null,approvedRevision:null,approvedAnswerRevision:null,importReviewedRevision:null,manualEdited:false,createdAt:date,updatedAt:date,revision:0})
 x.documents.push(d);x.project.revision++;x.project.updatedAt=date;return WorkspaceSchema.parse(x)
}
export function editMarkdown(w:Workspace,id:string,markdown:string):Workspace{return mutate(w,id,(_,d)=>{if(d.markdown===markdown)return;d.markdown=markdown;d.contentRevision++;d.manualEdited=true;d.importReviewedRevision=null;invalidate(d)})}
export function saveAnswerDraft(w:Workspace,id:string,qid:string,text:string,reason:string):Workspace{
 return mutate(w,id,(x,d)=>{if(d.origin!=='interview')throw new Error('Imported Markdown has no interview');question(d,qid);const a=answer(x,id,qid);a.draftText=text;a.draftReason=reason;a.draftDirty=text!==a.committed.text||reason!==a.committed.reason;a.revision++;if(d.status==='pending')d.status='interview'})
}
export function commitAnswer(w:Workspace,id:string,qid:string,kind:'answered'|'deferred'):Workspace{
 return mutate(w,id,(x,d)=>{
  if(d.origin!=='interview')throw new Error('Imported Markdown has no interview')
  const q=question(d,qid),a=answer(x,id,qid)
  if(kind==='answered'&&!a.draftText.trim())throw new Error('Enter an answer or decide later')
  const next={kind,text:kind==='answered'?a.draftText.trim():'',reason:kind==='answered'?a.draftReason.trim():''} as const
  const changed=JSON.stringify(a.committed)!==JSON.stringify(next)
  a.committed=next;a.draftText=next.text;a.draftReason=next.reason;a.draftDirty=false;a.revision++
  if(changed){d.answerRevision++;d.approvedRevision=null;d.approvedAnswerRevision=null;d.status=d.markdown||d.contentRevision>0?'draft':'interview'}
  if(d.status==='pending')d.status='interview'
  let linked=x.decisions.find(v=>v.source==='interview'&&v.documentId===id&&v.questionId===qid)
  if(kind==='deferred'){
   if(!linked){linked={id:uid(),projectId:x.project.id,documentId:id,questionId:qid,source:'interview',title:q.title,detail:q.prompt,state:'open',revision:0,updatedAt:now()};x.decisions.push(linked)}
   else{linked.state='open';linked.detail=q.prompt;linked.revision++;linked.updatedAt=now()}
  }else if(linked&&(changed||linked.state==='open')){linked.state='resolved';linked.detail=next.text+(next.reason?' — '+next.reason:'');linked.revision++;linked.updatedAt=now()}
 })
}
export function getCompletion(w:Workspace,id:string):Completion{
 const d=doc(w,id),reasons:CompletionReason[]=[]
 if(!d.included)reasons.push({code:'not-included',message:'Enable the document in your checklist'})
 if(!d.markdown.trim())reasons.push({code:'empty-content',message:'Add or generate Markdown content'})
 if(d.origin==='interview'){
  for(const q of d.templateSnapshot.questions){const a=w.answers.find(v=>v.documentId===id&&v.questionId===q.id)
   if(a?.committed.kind!=='answered'||!a.committed.text.trim())reasons.push({code:'unanswered-question',message:q.title+' still needs an answer',questionId:q.id})
   if(a?.draftDirty)reasons.push({code:'uncommitted-answer',message:q.title+' has uncommitted edits',questionId:q.id})
  }
  if(d.generatedFromAnswerRevision!==d.answerRevision)reasons.push({code:'stale-content',message:'Regenerate or explicitly keep manual edits and mark synced'})
 }else if(d.importReviewedRevision!==d.contentRevision)reasons.push({code:'import-review-required',message:'Confirm the imported content is complete'})
 for(const v of w.decisions.filter(v=>v.documentId===id&&v.state==='open'))reasons.push({code:'open-decision',message:'Resolve or unlink: '+v.title,decisionId:v.id,questionId:v.questionId??undefined})
 const canApprove=reasons.length===0
 if(d.status!=='approved'||d.approvedRevision!==d.contentRevision||d.approvedAnswerRevision!==d.answerRevision)reasons.push({code:'not-approved',message:'Review and approve the current revision'})
 return {eligible:reasons.length===0,canApprove,reasons}
}
export function generateMarkdown(w:Workspace,id:string,confirmed=false):Workspace{return mutate(w,id,(x,d)=>{
 if(d.origin==='imported')throw new Error('Imported Markdown cannot be regenerated')
 if(d.manualEdited&&!confirmed)throw new Error('Confirm replacement of manual edits')
 if(d.markdown||d.contentRevision>0)snapshot(x,d,'regenerate')
 let md='# '+d.title+'\n\nProject: '+x.project.name+'\n\n## Project context\n'+x.project.description+'\n'
 for(const q of d.templateSnapshot.questions){const a=x.answers.find(a=>a.documentId===id&&a.questionId===q.id)?.committed;md+='\n## '+q.title+'\n'+(a?.kind==='answered'?a.text+(a.reason?'\n\nRationale: '+a.reason:''):'Open — not decided yet.')+'\n'}
 d.markdown=md;d.contentRevision++;d.generatedFromAnswerRevision=d.answerRevision;d.manualEdited=false;invalidate(d)
})}
export function markSynced(w:Workspace,id:string):Workspace{return mutate(w,id,(_,d)=>{if(d.origin!=='interview'||!d.markdown.trim()||!d.manualEdited)throw new Error('Review manual edits before marking synced');d.generatedFromAnswerRevision=d.answerRevision;invalidate(d)})}
export function reviewImport(w:Workspace,id:string,reviewed=true):Workspace{return mutate(w,id,(_,d)=>{if(d.origin!=='imported'||!d.markdown.trim())throw new Error('Review a nonempty imported document');d.importReviewedRevision=reviewed?d.contentRevision:null;if(!reviewed)invalidate(d)})}
export function approveDocument(w:Workspace,id:string):Workspace{
 const state=getCompletion(w,id);if(!state.canApprove)throw new Error(state.reasons.filter(r=>r.code!=='not-approved').map(r=>r.message).join('; '))
 return mutate(w,id,(_,d)=>{d.approvedRevision=d.contentRevision;d.approvedAnswerRevision=d.answerRevision;d.status='approved'})
}
export function reopenDocument(w:Workspace,id:string):Workspace{return mutate(w,id,(_,d)=>invalidate(d))}
export function restoreRevision(w:Workspace,id:string,rid:string):Workspace{return mutate(w,id,(x,d)=>{
 const r=x.documentRevisions.find(v=>v.id===rid&&v.documentId===id);if(!r)throw new Error('Revision not found')
 snapshot(x,d,'restore');d.markdown=r.markdown;d.contentRevision++;d.manualEdited=true;d.importReviewedRevision=null;if(d.origin==='interview')d.generatedFromAnswerRevision=null;invalidate(d)
})}
export function updateTemplateQuestions(w:Workspace,id:string,template:TemplateSnapshot):Workspace{return mutate(w,id,(x,d)=>{
 if(d.origin==='imported')throw new Error('Imported Markdown has no interview')
 const next=TemplateSnapshotSchema.parse(template),ids=new Set(next.questions.map(q=>q.id))
 x.answers=x.answers.filter(a=>a.documentId!==id||ids.has(a.questionId))
 // Retain decision record history when its question is intentionally removed, unlink it from the document.
 x.decisions=x.decisions.map((v):Decision=>v.documentId===id&&v.questionId&&!ids.has(v.questionId)?{...v,source:'manual',documentId:null,questionId:null,revision:v.revision+1,updatedAt:now()}:v)
 if(d.title===d.templateSnapshot.title)d.title=next.title;if(d.filename===d.templateSnapshot.filename)d.filename=next.filename;d.templateSnapshot=next;d.answerRevision++;d.approvedRevision=null;d.approvedAnswerRevision=null;d.status=d.markdown||d.contentRevision>0?'draft':'interview'
})}
export function saveWithExpectedRevision(w:Workspace,id:string,expectedRevision:number,markdown:string,choice:'reject'|'overwrite'='reject'):Workspace{
 const d=doc(w,id)
 if(d.revision!==expectedRevision){if(choice==='reject')throw new Error('Revision conflict: reload or overwrite explicitly');return mutate(w,id,(x,target)=>{snapshot(x,target,'conflict');target.markdown=markdown;target.contentRevision++;target.manualEdited=true;target.importReviewedRevision=null;invalidate(target)})}
 return editMarkdown(w,id,markdown)
}
