import { useEffect, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { catalog } from '../catalog'
import { createWorkspace, renameProject, addDecision, editDecision, deleteDecision, addCustomTemplate, editCustomTemplate, deleteCustomTemplate, removeDocument, restoreDocument, setExportExcluded } from '../domain/workspace'
import { createDocument, getCompletion } from '../domain/document'
import type { Workspace, Document, TemplateSnapshot, Question } from '../domain/schema'
import { MemoryRepository } from '../storage/memory'
import { DurableRepository } from '../storage/durable'
import { normalizeLegacy, serializeBackup } from '../storage/migration'
import { createZip, selectExportable } from '../features/export/export-files'
import { DocumentEditor } from '../features/editor/DocumentEditor'
import { InterviewPanel } from '../features/interview/InterviewPanel'
import { go, useRoute, type View } from './router'
import { snapshot, customSnapshot } from '../catalog/snapshot'
import type { Modal } from './contracts'
import { Field } from './ui'
import { Header, Sidebar, Inspector, MobileNav, WorkflowSteps } from './WorkspaceShell'
import { ProjectsPage } from '../features/projects/ProjectsPage'
import { ChecklistPage } from '../features/checklist/ChecklistPage'
import { DocumentsPage } from '../features/documents/DocumentsPage'
import { DecisionsPage } from '../features/decisions/DecisionsPage'
import { ExportPage } from '../features/export/ExportPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import '../styles/studio.css'
import '../styles/workspace-design.css'

const freshQuestion=():Question=>({id:crypto.randomUUID(),title:'',prompt:'',options:[],example:''})
function makeProject(name:string,description:string,preset:string){
 let w=createWorkspace(name,description,preset)
 for(const t of catalog.filter(t=>preset==='lean'?['brief','prd','plan','agents'].includes(t.key):preset==='frontend'?t.core&&t.key!=='db':t.core))w=createDocument(w,snapshot(t))
 return w
}
export function demo(){const w=makeProject('Fieldnotes','Help independent designers turn scattered client feedback into traceable revision tasks.','app');return {...w,project:{...w.project,isDemo:true}}}
function triggerDownload(name:string,blob:Blob){const url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function defaultName(w:Workspace){return w.project.name.normalize('NFC').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'arcwrit-project'}
const showError=(e:unknown)=>e instanceof Error?e.message:'Unable to complete action'

export function App({persistent}:{persistent?:DurableRepository}={}){
 const [repository]=useState(()=>persistent??new MemoryRepository([demo()]))
 const [projects,setProjects]=useState(()=>repository.list())
 useEffect(()=>persistent?.subscribe(()=>setProjects(persistent.list())),[persistent])
 const route=useRoute(projects),view=route.view
 const w=projects.find(x=>x.project.id===route.projectId)??(route.view==='projects'?projects[0]:undefined)
 const docId='docId' in route?route.docId:''
 const questionId=route.view==='interview'?route.questionId:undefined
 const focusDecision=route.view==='decisions'?route.decisionId:undefined
 const [resumeDocs,setResumeDocs]=useState<Record<string,string>>({})
 const [filter,setFilter]=useState<'core'|'extra'|'all'>('core')
 const [query,setQuery]=useState('')
 const [modal,setModal]=useState<Modal|null>(null)
 const [error,setError]=useState('')
 const [toast,setToast]=useState('')
 useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),4000);return()=>clearTimeout(timer)},[toast])
 const [recoverRaw,setRecoverRaw]=useState('')
 const [theme,setTheme]=useState('light')
 const [accent,setAccent]=useState('green')
 const [density,setDensity]=useState('comfortable')
 const [questions,setQuestions]=useState<Question[]>([])
 const [busy,setBusy]=useState(false)
 const [contextOpen,setContextOpen]=useState(false)
 useEffect(()=>{const clear=()=>{setModal(null);setContextOpen(false);setError('')};window.addEventListener('popstate',clear);return()=>window.removeEventListener('popstate',clear)},[])
 function refresh(){setProjects(repository.list())}
 function update(next:Workspace){if(!w)throw new Error('Select a project');repository.save(next,w.project.revision);refresh()}
 function safe(fn:()=>void){try{fn();setError('');return true}catch(e){setError(showError(e));return false}}
 function showModal(next:Modal){setError('');setModal(next);if(next.kind==='custom')setQuestions(next.item?structuredClone(next.item.questions):[freshQuestion()])}
 function closeModal(){setModal(null);setError('')}
 function activate(x:Workspace){go({view:'checklist',projectId:x.project.id});setError('')}
 function rememberDoc(d:Document){setResumeDocs(prev=>prev[d.projectId]===d.id?prev:{...prev,[d.projectId]:d.id})}
 function openDoc(d:Document,interview=false,q?:string){rememberDoc(d);if(d.origin==='interview'&&d.templateSnapshot.questions.length&&(interview||d.status==='pending'||d.status==='interview'))go({view:'interview',projectId:d.projectId,docId:d.id,questionId:q??d.templateSnapshot.questions[0]?.id});else reviewDoc(d)}
 function reviewDoc(d:Document){rememberDoc(d);go({view:'review',projectId:d.projectId,docId:d.id})}
 function focus(id?:string){if(w)go({view:'decisions',projectId:w.project.id,decisionId:id})}
 function finish(d:Document){if(!w)return;const c=getCompletion(w,d.id);const q=c.reasons.find(r=>r.code==='unanswered-question'||r.code==='uncommitted-answer');const linked=c.reasons.find(r=>r.code==='open-decision');if(q)openDoc(d,true,q.questionId);else if(linked){focus(linked.decisionId)}else openDoc(d,d.origin==='interview'&&!d.markdown)}
 function navigate(next:View){setError('');if(doc)rememberDoc(doc);if(next==='interview'&&w){const d=w.documents.find(d=>d.id===(docId||resumeDocs[w.project.id])&&d.included&&d.origin==='interview')||w.documents.find(d=>d.included&&d.origin==='interview'&&d.status==='interview')||w.documents.find(d=>d.included&&d.origin==='interview'&&d.status==='pending');if(d){const q=getCompletion(w,d.id).reasons.find(r=>r.questionId);openDoc(d,true,q?.questionId);return}}if(next==='projects'||!w)go({view:'projects',projectId:w?.project.id});else if(next==='decisions')focus();else if(next==='interview'||next==='review')go({view:'documents',projectId:w.project.id});else go({view:next,projectId:w.project.id})}
 function toggleTemplate(t:TemplateSnapshot){if(!w)return;const d=w.documents.find(d=>d.templateId===t.id);safe(()=>update(d?d.included?removeDocument(w,d.id):restoreDocument(w,d.id):createDocument(w,t)))}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!modal)return;const data=new FormData(e.currentTarget),str=(k:string)=>String(data.get(k)||'')
 if(safe(()=>{
  if(modal.kind==='project'){
   if(modal.item){if(!w||w.project.id!==modal.item.project.id||w.project.revision!==modal.item.project.revision)throw Error('Project changed while this form was open. Reopen the form to edit the latest version.');update(renameProject(w,str('name'),str('description')))}
   else{const x=makeProject(str('name'),str('description'),str('preset'));repository.create(x);refresh();activate(x)}
  }else if(modal.kind==='delete-project'){
   if(repository.read(modal.item.project.id).project.revision!==modal.item.project.revision)throw Error('Project changed while this confirmation was open. Reopen the confirmation.');repository.delete(modal.item.project.id,true);refresh();const next=repository.list()[0];if(next)activate(next);else go({view:'projects'})
  }else{if(!w)throw new Error('Select a project first')
   if(modal.kind==='decision'){
    const linked=modal.item?.source==='interview'?modal.item.documentId:str('document')||null
    if(modal.item)update(editDecision(w,modal.item.id,{title:str('title'),detail:str('detail'),documentId:linked}))
    else update(addDecision(w,str('title'),str('detail'),linked))
   }else if(modal.kind==='delete-decision'){update(deleteDecision(w,modal.item.id))}
   else if(modal.kind==='custom'){
    const fields={title:str('title'),filename:str('filename'),category:'Custom',questions}
    if(modal.item)update(editCustomTemplate(w,modal.item.id,fields))
    else{const next=addCustomTemplate(w,fields),t=next.customTemplates.at(-1)!;update(createDocument(next,customSnapshot(t)))}
   }else if(modal.kind==='delete-template'){update(deleteCustomTemplate(w,modal.item.id))}
  }
  setToast(persistent?'Changes queued for local save':'Changes saved for this session')
 }))closeModal()
 }
 async function importBackup(file:File){setError('');if(file.size>10*1024*1024)return setError('Backup is larger than 10 MiB');const raw=await file.text(),r=normalizeLegacy(raw,repository.importedFingerprints());if(!r.ok){setError(r.error);setRecoverRaw(r.raw);return}if(safe(()=>{repository.importWorkspaces(r.workspaces,r.fingerprint);refresh();activate(r.workspaces[0]!);setToast(r.warnings.length?'Workspace imported with review warnings':'Workspace imported')})){setRecoverRaw('')}}
 async function importMarkdown(file:File){if(!w)return;if(file.size>1_000_000){setError('Markdown is larger than 1 MB');return}try{const contents=await file.text();const name=file.name.replace(/\.md$/i,'')||'Imported document',next=createDocument(w,{id:'import-'+crypto.randomUUID(),title:name,filename:file.name,revision:0,questions:[]},{markdown:contents});update(next);const d=next.documents.at(-1)!;reviewDoc(d);setToast('Imported. Review the original content before approval.');setError('')}catch(e){setError(showError(e))}}
 const included=w?.documents.filter(d=>d.included).sort((a,b)=>a.position-b.position)||[]
 const docs=w?included.map(d=>({...d,eligible:getCompletion(w,d.id).eligible})):[]
 const downloadable=selectExportable(docs,w?.exportExcludedIds||[])
 const selected=downloadable.length
 const complete=docs.filter(d=>d.eligible).length
 const openDecisions=w?.decisions.filter(d=>d.state==='open').length||0
 const doc=w?.documents.find(d=>d.id===docId)
 async function downloadZip(){if(!w||busy)return;setBusy(true);try{if(persistent)await persistent.flush();const current=repository.read(w.project.id),eligible=current.documents.filter(d=>d.included).map(d=>({...d,eligible:getCompletion(current,d.id).eligible})),zip=await createZip(eligible,current.exportExcludedIds);triggerDownload(defaultName(current)+'-documents.zip',new Blob([new Uint8Array(zip)],{type:'application/zip'}));setToast('ZIP downloaded')}catch(e){setError(showError(e))}finally{setBusy(false)}}
 function exportToggle(id:string,checked:boolean){if(!w)return;const eligible=docs.find(d=>d.id===id)?.eligible;if(!eligible)return;safe(()=>update(setExportExcluded(w,checked?w.exportExcludedIds.filter(x=>x!==id):[...w.exportExcludedIds,id])))}
 function customField(i:number,key:'title'|'prompt'|'example',value:string){setQuestions(qs=>qs.map((q,j)=>i===j?{...q,[key]:value}:q))}
 function moveQuestion(i:number,delta:number){setQuestions(qs=>{const j=i+delta;if(j<0||j>=qs.length)return qs;const next=[...qs];[next[i],next[j]]=[next[j],next[i]];return next})}
 const dialogTitle=modal?.kind==='project'?(modal.item?'Edit project':'New project'):modal?.kind==='decision'?(modal.item?'Edit decision':'New decision'):modal?.kind==='custom'?(modal.item?'Edit custom template':'New custom template'):modal?.kind==='delete-project'?'Delete project?':modal?.kind==='delete-decision'?'Delete decision?':'Delete custom template?'
 return <div className="studio-shell" data-theme={theme} data-accent={accent} data-density={density}>
  <div className="harness-notice" role="status">{persistent?(persistent.state==='saved'?'Saved on this device':persistent.state==='saving'?'Saving on this device…':persistent.error):'Session preview · Changes reset on reload.'}{persistent&&(persistent.state==='conflict'||persistent.state==='error')&&<><button onClick={()=>{if(w)triggerDownload(defaultName(w)+'-unsaved.json',new Blob([serializeBackup(w)],{type:'application/json'}))}}>Download current draft</button><button onClick={()=>{if(window.confirm('Reload saved version? Download unsaved work first.'))void persistent.reload().catch(e=>setError(showError(e)))}}>Reload latest</button>{persistent.state==='conflict'&&<button onClick={()=>{if(window.confirm('Overwrite changed Markdown only? Other unsaved edits require a backup.'))void persistent.overwriteMarkdown().catch(e=>setError(showError(e)))}}>Overwrite Markdown</button>}</>}</div>
  <Dialog.Root open={contextOpen} onOpenChange={setContextOpen}>
  <div className="workspace-board">
   <Sidebar w={w} view={view} included={included} docId={docId} navigate={navigate} openDoc={openDoc}/>
   <Header navigate={navigate} w={w} view={view}/>
   <main className="main">
    <WorkflowSteps view={view}/>
    {error&&!modal&&<div className="error" role="alert">{error}{recoverRaw&&<button onClick={()=>triggerDownload('arcwrit-recovery.json',new Blob([recoverRaw],{type:'application/json'}))}>Download original backup</button>}</div>}
    {view==='projects'||!w?<ProjectsPage projects={projects} showModal={showModal} importBackup={importBackup} activate={activate}/>:
    view==='checklist'?<ChecklistPage w={w} included={included} showModal={showModal} navigate={navigate} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} toggleTemplate={toggleTemplate}/>:
    view==='interview'&&doc?<InterviewPanel key={doc.id+':'+(questionId||'')} workspace={w} documentId={doc.id} questionId={questionId} onChange={update} onQuestionChange={q=>openDoc(doc,true,q)} onReview={()=>reviewDoc(doc)}/>:
    view==='review'&&doc?<DocumentEditor key={doc.id} workspace={w} documentId={doc.id} onChange={update} onInterview={q=>openDoc(doc,true,q)} onDecision={focus}/>:
    view==='documents'||view==='interview'||view==='review'?<DocumentsPage w={w} included={included} importMarkdown={importMarkdown} openDoc={openDoc} safe={safe} update={update}/>:
    view==='decisions'?<DecisionsPage w={w} focusDecision={focusDecision} showModal={showModal} safe={safe} update={update} openDoc={openDoc}/>:
    view==='export'?<ExportPage w={w} complete={complete} included={included} selected={selected} busy={busy} downloadZip={downloadZip} downloadable={downloadable} docs={docs} exportToggle={exportToggle} finish={finish}/>:
    <SettingsPage theme={theme} setTheme={setTheme} accent={accent} setAccent={setAccent} density={density} setDensity={setDensity} backup={()=>triggerDownload(defaultName(w)+'-workspace.json',new Blob([serializeBackup(w)],{type:'application/json'}))}/>}
   </main>
   <Inspector w={w} doc={doc} included={included} complete={complete} openDecisions={openDecisions} navigate={v=>{setContextOpen(false);navigate(v)}} openDoc={d=>{setContextOpen(false);openDoc(d)}} onDismiss={()=>setContextOpen(false)} theme={theme} accent={accent} density={density}/>
  </div>
  </Dialog.Root>
  <MobileNav view={view} navigate={navigate}/>
  <div className="toast" role="status" aria-live="polite">{toast}</div>
  <Dialog.Root open={!!modal} onOpenChange={open=>{if(!open)closeModal()}}>
  {modal&&<Dialog.Portal><Dialog.Overlay className="studio-dialog-overlay"/><Dialog.Content className="studio-dialog"><Dialog.Title>{dialogTitle}</Dialog.Title><Dialog.Description>{modal.kind.startsWith('delete')?'This action cannot be undone.':'Complete the fields. Nothing is auto-approved.'}</Dialog.Description>
  <form onSubmit={submit}>
  {modal.kind==='project'&&<><Field label="Project name" name="name" defaultValue={modal.item?.project.name}/><Field label="Description" name="description" defaultValue={modal.item?.project.description} multi/>{!modal.item&&<label className="field">Starting preset<select name="preset"><option value="app">Application</option><option value="frontend">Frontend</option><option value="lean">Lean</option></select></label>}</>}
  {modal.kind==='decision'&&<><Field label="Decision title" name="title" defaultValue={modal.item?.title}/><Field label="Context" name="detail" defaultValue={modal.item?.detail} multi/><label className="field">Related document<select name="document" defaultValue={modal.item?.documentId||''} disabled={modal.item?.source==='interview'}><option value="">Project-wide</option>{w?.documents.map(d=><option key={d.id} value={d.id}>{d.filename}</option>)}</select>{modal.item?.source==='interview'&&<input type="hidden" name="document" value={modal.item.documentId||''}/>}</label></>}
  {modal.kind==='custom'&&<><Field label="Template title" name="title" defaultValue={modal.item?.title}/><Field label="Filename" name="filename" defaultValue={modal.item?.filename}/>{questions.map((q,i)=><fieldset key={q.id}><legend>Question {i+1}</legend><label className="field">Title<input value={q.title} onChange={e=>customField(i,'title',e.target.value)} required/></label><label className="field">Prompt<textarea value={q.prompt} onChange={e=>customField(i,'prompt',e.target.value)} required/></label><label className="field">Example<input value={q.example} onChange={e=>customField(i,'example',e.target.value)}/></label><div className="row"><button type="button" disabled={i===0} onClick={()=>moveQuestion(i,-1)}>Move up</button><button type="button" disabled={i===questions.length-1} onClick={()=>moveQuestion(i,1)}>Move down</button><button type="button" onClick={()=>setQuestions(qs=>qs.filter(v=>v.id!==q.id))}>Remove question</button></div></fieldset>)}<button type="button" onClick={()=>setQuestions(q=>[...q,freshQuestion()])}>Add question</button></>}
  {modal.kind==='delete-project'&&<p>Delete {modal.item.project.name} and its documents, decisions and local revisions?</p>}
  {modal.kind==='delete-decision'&&<p>Delete {modal.item.title}? An unanswered interview question remains unresolved.</p>}
  {modal.kind==='delete-template'&&<p>Delete {modal.item.title}? Existing document snapshots and answers will remain.</p>}
  <p className="error" role="alert">{error}</p><div className="row"><button type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">{modal.kind.startsWith('delete')?'Delete permanently':modal.kind==='project'&&!modal.item?'Create project':'Save'}</button></div></form></Dialog.Content></Dialog.Portal>}
  </Dialog.Root>
 </div>
}
