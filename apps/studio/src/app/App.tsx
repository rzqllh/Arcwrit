import { useState, type FormEvent, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { catalog, type CatalogTemplate } from '../catalog'
import { createWorkspace, renameProject, addDecision, editDecision, deleteDecision, unlinkDecision, setDecisionState, addCustomTemplate, editCustomTemplate, deleteCustomTemplate, removeDocument, restoreDocument, reorderDocument, setExportExcluded } from '../domain/workspace'
import { createDocument, getCompletion } from '../domain/document'
import type { Workspace, Document, Decision, TemplateSnapshot, Question, CustomTemplate } from '../domain/schema'
import { MemoryRepository } from '../storage/memory'
import { normalizeLegacy, serializeBackup } from '../storage/migration'
import { createZip, detectSecretWarnings, selectExportable } from '../features/export/export-files'
import { DocumentEditor } from '../features/editor/DocumentEditor'
import { InterviewPanel } from '../features/interview/InterviewPanel'
import '../styles/studio.css'

type View='projects'|'checklist'|'interview'|'documents'|'review'|'decisions'|'export'|'settings'
type Modal={kind:'project';item?:Workspace}|{kind:'delete-project';item:Workspace}|{kind:'decision';item?:Decision}|{kind:'delete-decision';item:Decision}|{kind:'custom';item?:CustomTemplate}|{kind:'delete-template';item:CustomTemplate}
const snapshot=(t:CatalogTemplate):TemplateSnapshot=>({id:t.key,title:t.name,filename:t.file,revision:0,questions:t.qs.map(q=>({...q,options:[...q.options]}))})
const customSnapshot=(t:CustomTemplate):TemplateSnapshot=>({id:t.id,title:t.title,filename:t.filename,revision:t.revision,questions:t.questions})
const freshQuestion=():Question=>({id:crypto.randomUUID(),title:'',prompt:'',options:[],example:''})
function makeProject(name:string,description:string,preset:string){
 let w=createWorkspace(name,description,preset)
 for(const t of catalog.filter(t=>preset==='lean'?['brief','prd','plan','agents'].includes(t.key):preset==='frontend'?t.core&&t.key!=='db':t.core))w=createDocument(w,snapshot(t))
 return w
}
function demo(){const w=makeProject('Fieldnotes','Help independent designers turn scattered client feedback into traceable revision tasks.','app');return {...w,project:{...w.project,isDemo:true}}}
function triggerDownload(name:string,blob:Blob){const url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function defaultName(w:Workspace){return w.project.name.normalize('NFC').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'arcwrit-project'}
const BUTTONS=['Checklist','Interview','Documents','Export'] as const
const VIEWS:Record<typeof BUTTONS[number],View>={Checklist:'checklist',Interview:'interview',Documents:'documents',Export:'export'}
const showStatus=(d:Document)=>({pending:'To interview',interview:'In progress',draft:'Draft',approved:'Approved'})[d.status]
const showError=(e:unknown)=>e instanceof Error?e.message:'Unable to complete action'
function Field({label,name,defaultValue='',multi=false,required=true}:{label:string;name:string;defaultValue?:string;multi?:boolean;required?:boolean}){return <label className="field">{label}{multi?<textarea name={name} defaultValue={defaultValue} required={required}/>:<input name={name} defaultValue={defaultValue} required={required}/>}</label>}
function Page({title,description,children}:{title:string;description:string;children:ReactNode}){return <section className="page"><h1>{title}</h1><p className="subtle">{description}</p>{children}</section>}
export function App(){
 const [repository]=useState(()=>new MemoryRepository([demo()]))
 const [projects,setProjects]=useState(()=>repository.list())
 const [active,setActive]=useState(projects[0]?.project.id??'')
 const w=projects.find(x=>x.project.id===active)
 const [view,setView]=useState<View>('checklist')
 const [docId,setDocId]=useState('')
 const [questionId,setQuestionId]=useState<string>()
 const [focusDecision,setFocusDecision]=useState<string>()
 const [filter,setFilter]=useState<'core'|'extra'|'all'>('core')
 const [query,setQuery]=useState('')
 const [modal,setModal]=useState<Modal|null>(null)
 const [error,setError]=useState('')
 const [toast,setToast]=useState('')
 const [recoverRaw,setRecoverRaw]=useState('')
 const [theme,setTheme]=useState('light')
 const [accent,setAccent]=useState('green')
 const [density,setDensity]=useState('comfortable')
 const [questions,setQuestions]=useState<Question[]>([])
 const [busy,setBusy]=useState(false)
 function refresh(){setProjects(repository.list())}
 function update(next:Workspace){if(!w)throw new Error('Select a project');repository.save(next,w.project.revision);refresh()}
 function safe(fn:()=>void){try{fn();setError('');return true}catch(e){setError(showError(e));return false}}
 function showModal(next:Modal){setError('');setModal(next);if(next.kind==='custom')setQuestions(next.item?structuredClone(next.item.questions):[freshQuestion()])}
 function closeModal(){setModal(null);setError('')}
 function activate(x:Workspace){setActive(x.project.id);setView('checklist');setDocId('');setQuestionId(undefined);setError('')}
 function openDoc(d:Document,interview=false,q?:string){setDocId(d.id);setQuestionId(q);setView(interview||d.status==='pending'||d.status==='interview'?'interview':'review')}
 function finish(d:Document){if(!w)return;const c=getCompletion(w,d.id);const q=c.reasons.find(r=>r.code==='unanswered-question'||r.code==='uncommitted-answer');const linked=c.reasons.find(r=>r.code==='open-decision');if(q)openDoc(d,true,q.questionId);else if(linked){setFocusDecision(linked.decisionId);setView('decisions')}else openDoc(d,d.origin==='interview'&&!d.markdown)}
 function navigate(next:View){setError('');if(next==='interview'&&w){const d=w.documents.find(d=>d.id===docId&&d.included&&d.origin==='interview')||w.documents.find(d=>d.included&&d.origin==='interview'&&d.status==='interview')||w.documents.find(d=>d.included&&d.origin==='interview'&&d.status==='pending');if(d){const q=getCompletion(w,d.id).reasons.find(r=>r.questionId);openDoc(d,true,q?.questionId);return}}setView(next)}
 function toggleTemplate(t:TemplateSnapshot){if(!w)return;const d=w.documents.find(d=>d.templateId===t.id);safe(()=>update(d?d.included?removeDocument(w,d.id):restoreDocument(w,d.id):createDocument(w,t)))}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!modal)return;const data=new FormData(e.currentTarget),str=(k:string)=>String(data.get(k)||'')
 if(safe(()=>{
  if(modal.kind==='project'){
   if(modal.item){update(renameProject(modal.item,str('name'),str('description')))}
   else{const x=makeProject(str('name'),str('description'),str('preset'));repository.create(x);refresh();activate(x)}
  }else if(modal.kind==='delete-project'){
   repository.delete(modal.item.project.id,true);refresh();const next=repository.list()[0];if(next)activate(next);else{setActive('');setView('projects')}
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
  setToast('Changes saved for this session')
 }))closeModal()
 }
 async function importBackup(file:File){setError('');if(file.size>10*1024*1024)return setError('Backup is larger than 10 MiB');const raw=await file.text(),r=normalizeLegacy(raw,repository.importedFingerprints());if(!r.ok){setError(r.error);setRecoverRaw(r.raw);return}if(safe(()=>{repository.importWorkspaces(r.workspaces,r.fingerprint);refresh();activate(r.workspaces[0]!);setToast(r.warnings.length?'Workspace imported with review warnings':'Workspace imported')})){setRecoverRaw('')}}
 async function importMarkdown(file:File){if(!w)return;if(file.size>1_000_000){setError('Markdown is larger than 1 MB');return}try{const contents=await file.text();const name=file.name.replace(/\.md$/i,'')||'Imported document',next=createDocument(w,{id:'import-'+crypto.randomUUID(),title:name,filename:file.name,revision:0,questions:[]},{markdown:contents});update(next);const d=next.documents.at(-1)!;setDocId(d.id);setView('review');setToast('Imported. Review the original content before approval.');setError('')}catch(e){setError(showError(e))}}
 const included=w?.documents.filter(d=>d.included).sort((a,b)=>a.position-b.position)||[]
 const docs=w?included.map(d=>({...d,eligible:getCompletion(w,d.id).eligible})):[]
 const downloadable=selectExportable(docs,w?.exportExcludedIds||[])
 const selected=downloadable.length
 const complete=docs.filter(d=>d.eligible).length
 const openDecisions=w?.decisions.filter(d=>d.state==='open').length||0
 const doc=w?.documents.find(d=>d.id===docId)
 async function downloadZip(){if(!w||busy)return;setBusy(true);try{const current=repository.read(w.project.id),eligible=current.documents.filter(d=>d.included).map(d=>({...d,eligible:getCompletion(current,d.id).eligible})),zip=await createZip(eligible,current.exportExcludedIds);triggerDownload(defaultName(current)+'-documents.zip',new Blob([new Uint8Array(zip)],{type:'application/zip'}));setToast('ZIP downloaded')}catch(e){setError(showError(e))}finally{setBusy(false)}}
 function exportToggle(id:string,checked:boolean){if(!w)return;const eligible=docs.find(d=>d.id===id)?.eligible;if(!eligible)return;safe(()=>update(setExportExcluded(w,checked?w.exportExcludedIds.filter(x=>x!==id):[...w.exportExcludedIds,id])))}
 function customField(i:number,key:'title'|'prompt'|'example',value:string){setQuestions(qs=>qs.map((q,j)=>i===j?{...q,[key]:value}:q))}
 function moveQuestion(i:number,delta:number){setQuestions(qs=>{const j=i+delta;if(j<0||j>=qs.length)return qs;const next=[...qs];[next[i],next[j]]=[next[j],next[i]];return next})}
 const dialogTitle=modal?.kind==='project'?(modal.item?'Edit project':'New project'):modal?.kind==='decision'?(modal.item?'Edit decision':'New decision'):modal?.kind==='custom'?(modal.item?'Edit custom template':'New custom template'):modal?.kind==='delete-project'?'Delete project?':modal?.kind==='delete-decision'?'Delete decision?':'Delete custom template?'
 return <div className="studio-shell" data-theme={theme} data-accent={accent} data-density={density}>
  <header className="topbar"><div className="wordmark"><span className="brand-mark">A</span> arcwrit <span>studio</span><small> F1</small></div><div className="header-actions"><button aria-label="Projects" onClick={()=>navigate('projects')} title="Projects">Projects</button><button onClick={()=>navigate('decisions')} title="Decisions" aria-label="Project decisions">Decisions</button><button onClick={()=>navigate('settings')} title="Settings">Settings</button></div></header>
  <div className="harness-notice">Phase 1 verification workspace · Changes are held in memory during this session. Offline storage and routing are later phases.</div>
  <div className="workspace-board">
   <aside aria-label="Project navigation" className="sidebar">
    <button className="project-switch" onClick={()=>navigate('projects')}>{w?.project.name||'Choose project'}</button>
    <small>PROJECT FLOW</small>
    {BUTTONS.map(name=><button key={name} className={view===VIEWS[name]||(view==='review'&&name==='Documents')?'active':''} onClick={()=>navigate(VIEWS[name])}>{name}</button>)}
    <small>WORKSPACE</small><button onClick={()=>navigate('decisions')}>Decisions</button>
    <small>DOCUMENTS</small>
    {included.map(d=><button key={d.id} onClick={()=>openDoc(d)} className={docId===d.id?'active':''}>{d.filename}<span>{d.status==='approved'?'✓':''}</span></button>)}
   </aside>
   <main className="main">
    {error&&!modal&&<div className="error" role="alert">{error}{recoverRaw&&<button onClick={()=>triggerDownload('arcwrit-recovery.json',new Blob([recoverRaw],{type:'application/json'}))}>Download original backup</button>}</div>}
    {view==='projects'||!w?<Page title="Projects" description="A separate workspace for every idea."><div className="row"><button className="primary" onClick={()=>showModal({kind:'project'})}>New project</button><label className="file-button">Import backup<input type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void importBackup(f);e.target.value=''}}/></label></div><div className="entries">{projects.map(x=><article className="entry" key={x.project.id}><div><h3>{x.project.name}</h3><p>{x.project.description}</p>{x.project.isDemo&&<small>Demo project</small>}</div><div className="row"><button onClick={()=>activate(x)}>Open</button><button onClick={()=>{activate(x);showModal({kind:'project',item:x})}}>Edit</button><button onClick={()=>showModal({kind:'delete-project',item:x})}>Delete</button></div></article>)}</div></Page>:
    view==='checklist'?<Page title="Choose your documents" description="Start with essentials. Add only what your project needs.">
     {w.project.isDemo&&<div className="demo-label">Demo project <button onClick={()=>showModal({kind:'project'})}>Create your own</button></div>}
     <div className="summary"><strong>{included.length} selected</strong><span>{catalog.length} templates available</span><button className="primary" onClick={()=>navigate('interview')} disabled={!included.length}>Start interview</button></div>
     <div className="row filter"><div className="segmented">{([['core','Essentials'],['extra','Additional'],['all','All']] as const).map(([k,v])=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{v}</button>)}</div><input aria-label="Search templates" placeholder="Find a template…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
     {['Discovery','Product & experience','Engineering','Quality & delivery','Agent & project context'].map((label,i)=>{const items=catalog.filter(t=>t.group===i&&(filter==='all'||(filter==='core'?t.core:!t.core))&&(t.file+' '+t.name+' '+t.desc).toLowerCase().includes(query.toLowerCase()));return items.length>0&&<section key={i}><h2 className="group-title">{label}</h2><div className="entries">{items.map(t=><label key={t.key} className="check-row"><input type="checkbox" aria-label={'Include '+t.file} checked={included.some(d=>d.templateId===t.key)} onChange={()=>toggleTemplate(snapshot(t))}/><span><strong>{t.name}</strong><code>{t.file}</code><small>{t.desc}</small></span></label>)}</div></section>})}
     <h2 className="group-title">Custom templates</h2><div className="entries">{w.customTemplates.map(t=><article className="entry" key={t.id}><label className="row"><input type="checkbox" checked={included.some(d=>d.templateId===t.id)} onChange={()=>toggleTemplate(customSnapshot(t))} aria-label={'Include '+t.filename}/><span>{t.title} <code>{t.filename}</code></span></label><div className="row"><button onClick={()=>showModal({kind:'custom',item:t})}>Edit</button><button onClick={()=>showModal({kind:'delete-template',item:t})}>Delete</button></div></article>)}</div><button onClick={()=>showModal({kind:'custom'})}>Add custom template</button>
     </Page>:
    view==='interview'&&doc?<InterviewPanel key={doc.id+':'+(questionId||'')} workspace={w} documentId={doc.id} questionId={questionId} onChange={update} onReview={()=>setView('review')}/>:
    view==='review'&&doc?<DocumentEditor key={doc.id} workspace={w} documentId={doc.id} onChange={update} onInterview={q=>openDoc(doc,true,q)} onDecision={id=>{setFocusDecision(id);setView('decisions')}}/>:
    view==='documents'||view==='interview'||view==='review'?<Page title="Documents" description="Resume interviews, review Markdown or import an existing document."><label className="file-button">Import Markdown<input type="file" accept=".md,.markdown,text/markdown" onChange={e=>{const f=e.target.files?.[0];if(f)void importMarkdown(f);e.target.value=''}}/></label><div className="entries">{included.map((d,i)=><article className="entry" key={d.id}><div><strong>{d.title}</strong><code>{d.filename}</code><small>{showStatus(d)}</small></div><div className="row"><button onClick={()=>openDoc(d)}>Open</button><button disabled={i===0} onClick={()=>safe(()=>update(reorderDocument(w,d.id,-1)))} aria-label={'Move '+d.filename+' up'}>↑</button><button disabled={i===included.length-1} onClick={()=>safe(()=>update(reorderDocument(w,d.id,1)))} aria-label={'Move '+d.filename+' down'}>↓</button><button onClick={()=>safe(()=>update(removeDocument(w,d.id)))}>Skip</button></div></article>)}</div><h2 className="group-title">Skipped documents</h2>{w.documents.filter(d=>!d.included).map(d=><article className="entry" key={d.id}><span>{d.filename}</span><button onClick={()=>safe(()=>update(restoreDocument(w,d.id)))}>Restore</button></article>)}</Page>:
    view==='decisions'?<Page title="Decisions" description="Open linked decisions block completion until resolved."><button className="primary" onClick={()=>showModal({kind:'decision'})}>New decision</button><div className="entries">{w.decisions.map(d=><article className={'entry decision '+(focusDecision===d.id?'highlight':'')} key={d.id}><div><small>{d.state} · {d.source}</small><h3>{d.title}</h3><p>{d.detail}</p><small>{w.documents.find(x=>x.id===d.documentId)?.filename||'Project-wide'}</small></div><div className="row"><button onClick={()=>showModal({kind:'decision',item:d})}>Edit</button><button onClick={()=>showModal({kind:'delete-decision',item:d})}>Delete</button>{d.source==='manual'&&d.documentId&&<button onClick={()=>safe(()=>update(unlinkDecision(w,d.id)))}>Unlink</button>}{d.state==='open'?<button onClick={()=>{if(d.source==='interview'&&d.documentId){const linked=w.documents.find(x=>x.id===d.documentId);if(linked)openDoc(linked,true,d.questionId??undefined)}else safe(()=>update(setDecisionState(w,d.id,'resolved')))}}>Resolve</button>:<><button onClick={()=>safe(()=>update(setDecisionState(w,d.id,'open')))}>Reopen</button>{d.state==='resolved'&&<button onClick={()=>safe(()=>update(setDecisionState(w,d.id,'approved')))}>Approve decision</button>}</>}</div></article>)}</div></Page>:
    view==='export'?<Page title="Export documents" description="Only complete, approved documents can be selected."><div className="summary"><strong>{complete} / {included.length} complete</strong><span>{selected} selected</span><progress aria-label="Readiness" max={included.length||1} value={complete}/><button className="primary" disabled={!selected||busy} onClick={()=>void downloadZip()}>Download ZIP</button></div>{downloadable.some(d=>detectSecretWarnings(d.markdown).length>0)&&<p className="warning" role="status">Possible credential patterns in selected files. Review before sharing. Export is not blocked.</p>}<div className="entries">{docs.map(d=><article className="entry" key={d.id}><label className="row"><input type="checkbox" aria-label={'Export '+d.filename} disabled={!d.eligible} checked={d.eligible&&!w.exportExcludedIds.includes(d.id)} onChange={e=>exportToggle(d.id,e.target.checked)}/><span><strong>{d.title}</strong><code>{d.filename}</code><small>{d.eligible?'Complete and approved':getCompletion(w,d.id).reasons[0]?.message}</small></span></label>{!d.eligible&&<button onClick={()=>finish(d)}>Complete</button>}</article>)}</div></Page>:
    <Page title="Settings" description="Personalize the workspace. Backup JSON retains editable project data."><div className="settings-list"><label className="field">Theme<select value={theme} onChange={e=>setTheme(e.target.value)}><option>light</option><option>dark</option></select></label><label className="field">Accent<select value={accent} onChange={e=>setAccent(e.target.value)}><option>green</option><option>indigo</option><option>terracotta</option></select></label><label className="field">Density<select value={density} onChange={e=>setDensity(e.target.value)}><option>comfortable</option><option>compact</option></select></label></div><button onClick={()=>triggerDownload(defaultName(w)+'-workspace.json',new Blob([serializeBackup(w)],{type:'application/json'}))}>Backup workspace JSON</button></Page>}
   </main>
   <aside aria-label="Project readiness" className="inspector"><h2>Project readiness</h2><strong className="metric">{included.length?Math.round(complete/included.length*100):0}%</strong><small>{complete} of {included.length} complete</small><progress aria-label="Project readiness" max={included.length||1} value={complete}/><h3>Decisions</h3><p>{openDecisions} open</p><button onClick={()=>navigate('decisions')}>Decision log</button><h3>Checklist</h3>{included.map(d=><button key={d.id} onClick={()=>openDoc(d)}>{d.filename}<small>{showStatus(d)}</small></button>)}</aside>
  </div>
  <nav className="mobile-nav" aria-label="Project flow">{BUTTONS.map(name=><button key={name} aria-current={view===VIEWS[name]||(view==='review'&&name==='Documents')?'page':undefined} onClick={()=>navigate(VIEWS[name])}>{name}</button>)}</nav>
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
