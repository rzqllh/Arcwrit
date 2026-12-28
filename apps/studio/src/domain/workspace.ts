import { WorkspaceSchema, ProjectSchema, DecisionSchema, CustomTemplateSchema, type Workspace, type Decision, type CustomTemplate } from './schema'
import { updateTemplateQuestions } from './document'
const uid=()=>crypto.randomUUID()
const now=()=>new Date().toISOString()
const copied=(w:Workspace)=>structuredClone(w)
function update(w:Workspace,fn:(x:Workspace)=>void):Workspace{const x=copied(w);fn(x);x.project.revision++;x.project.updatedAt=now();return WorkspaceSchema.parse(x)}
function invalidateLinked(x:Workspace,id:string|null){if(!id)return;const d=x.documents.find(v=>v.id===id);if(d?.status==='approved'){d.status='draft';d.approvedRevision=null;d.approvedAnswerRevision=null;d.revision++;d.updatedAt=now()}}
export function createWorkspace(name:string,description:string,preset:string):Workspace{
 const date=now(),project=ProjectSchema.parse({id:uid(),name,description,preset,isDemo:false,createdAt:date,updatedAt:date,revision:0})
 return WorkspaceSchema.parse({schemaVersion:1,project,documents:[],answers:[],decisions:[],customTemplates:[],documentRevisions:[],exportExcludedIds:[]})
}
export function renameProject(w:Workspace,name:string,description:string){return update(w,x=>{x.project=ProjectSchema.parse({...x.project,name,description})})}
export function addDecision(w:Workspace,title:string,detail:string,documentId:string|null=null){return update(w,x=>{const d=DecisionSchema.parse({id:uid(),projectId:x.project.id,documentId,questionId:null,source:'manual',title,detail,state:'open',revision:0,updatedAt:now()});x.decisions.push(d);invalidateLinked(x,documentId)})}
export function editDecision(w:Workspace,id:string,fields:Pick<Decision,'title'|'detail'|'documentId'>){return update(w,x=>{
 const v=x.decisions.find(d=>d.id===id);if(!v)throw new Error('Decision not found')
 if(v.source==='interview'&&fields.documentId!==v.documentId)throw new Error('Interview decision cannot be moved to another document')
 const prev=v.documentId;Object.assign(v,fields,{state:'open',updatedAt:now(),revision:v.revision+1});invalidateLinked(x,prev);invalidateLinked(x,v.documentId)
})}
export function deleteDecision(w:Workspace,id:string){return update(w,x=>{
 const v=x.decisions.find(d=>d.id===id);if(!v)throw new Error('Decision not found')
 if(v.source==='interview'&&v.documentId&&v.questionId){
  const a=x.answers.find(a=>a.documentId===v.documentId&&a.questionId===v.questionId)
  if(a?.committed.kind==='deferred'){a.committed={kind:'unanswered',text:'',reason:''};a.draftDirty=!!(a.draftText||a.draftReason);a.revision++;const d=x.documents.find(d=>d.id===v.documentId)!;d.answerRevision++;d.status=d.markdown||d.contentRevision>0?'draft':'interview';d.approvedRevision=null;d.approvedAnswerRevision=null;d.revision++;d.updatedAt=now()}
 }
 x.decisions=x.decisions.filter(d=>d.id!==id)
})}
export function setDecisionState(w:Workspace,id:string,state:Decision['state']){return update(w,x=>{
 const v=x.decisions.find(d=>d.id===id);if(!v)throw new Error('Decision not found')
 if(state!=='open'&&v.source==='interview'&&!x.answers.some(a=>a.documentId===v.documentId&&a.questionId===v.questionId&&a.committed.kind==='answered'))throw new Error('Answer the deferred question first')
 v.state=state;v.revision++;v.updatedAt=now();if(state==='open')invalidateLinked(x,v.documentId)
})}
export function unlinkDecision(w:Workspace,id:string){return update(w,x=>{const v=x.decisions.find(d=>d.id===id);if(!v)throw new Error('Decision not found');if(v.source==='interview')throw new Error('Resolve the linked interview question instead');v.documentId=null;v.questionId=null;v.revision++;v.updatedAt=now()})}
type TemplateFields=Pick<CustomTemplate,'title'|'filename'|'category'|'questions'>
export function addCustomTemplate(w:Workspace,fields:TemplateFields){return update(w,x=>{x.customTemplates.push(CustomTemplateSchema.parse({id:uid(),projectId:x.project.id,...fields,revision:0}))})}
export function editCustomTemplate(w:Workspace,id:string,fields:Partial<TemplateFields>){
 const x=update(w,x=>{const i=x.customTemplates.findIndex(t=>t.id===id);if(i<0)throw new Error('Template not found');x.customTemplates[i]=CustomTemplateSchema.parse({...x.customTemplates[i],...fields,revision:x.customTemplates[i].revision+1})})
 const t=x.customTemplates.find(t=>t.id===id)!;let result=x
 for(const d of x.documents.filter(d=>d.templateId===id)){result=updateTemplateQuestions(result,d.id,{id:t.id,title:t.title,filename:t.filename,revision:t.revision,questions:t.questions})}
 return result
}
export function deleteCustomTemplate(w:Workspace,id:string){return update(w,x=>{if(!x.customTemplates.some(t=>t.id===id))throw new Error('Template not found');x.customTemplates=x.customTemplates.filter(t=>t.id!==id);x.documents=x.documents.map(d=>d.templateId===id?{...d,templateId:null,revision:d.revision+1,updatedAt:now()}:d)})}
export function removeDocument(w:Workspace,id:string){return setIncluded(w,id,false)}
export function restoreDocument(w:Workspace,id:string){return setIncluded(w,id,true)}
function setIncluded(w:Workspace,id:string,included:boolean){return update(w,x=>{const d=x.documents.find(d=>d.id===id);if(!d)throw new Error('Document not found');d.included=included;d.revision++;d.updatedAt=now()})}
export function reorderDocument(w:Workspace,id:string,delta:-1|1){return update(w,x=>{const docs=x.documents.filter(d=>d.included).sort((a,b)=>a.position-b.position);const i=docs.findIndex(d=>d.id===id),j=i+delta;if(i<0||j<0||j>=docs.length)return;const a=docs[i],b=docs[j];[a.position,b.position]=[b.position,a.position];a.revision++;b.revision++;a.updatedAt=b.updatedAt=now()})}
export function deleteProject(workspaces:Workspace[],id:string,confirmed:boolean){if(!confirmed)throw new Error('Confirm permanent project deletion');return workspaces.filter(w=>w.project.id!==id)}
export function setExportExcluded(w:Workspace,ids:string[]){return update(w,x=>{x.exportExcludedIds=[...new Set(ids)].filter(id=>x.documents.some(d=>d.id===id))})}
