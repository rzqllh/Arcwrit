import {useRef, useState, type TouchEvent} from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {FileText, ListChecks, MessagesSquare, Download, PanelRightOpen, X, Search, CircleHelp, Check, FolderOpen, Settings2} from 'lucide-react'
import type {Document, Workspace} from '../domain/schema'
import type {View} from './router'
import {showStatus} from './ui'

const steps=[{label:'Checklist',view:'checklist',Icon:ListChecks},{label:'Interview',view:'interview',Icon:MessagesSquare},{label:'Documents',view:'documents',Icon:FileText},{label:'Export',view:'export',Icon:Download}] as const
const active=(view:View,step:View)=>view===step||(view==='review'&&step==='documents')
const names:Record<View,string>={projects:'Projects',checklist:'Checklist',interview:'Interview',documents:'Documents',review:'Review document',decisions:'Decisions',export:'Export bundle',settings:'Settings'}

export function Header({navigate,w,view}:{navigate:(v:View)=>void;w?:Workspace;view:View}){
 return <header className="topbar">
  <div className="workspace-heading"><p className="workspace-crumb">Arcwrit Studio / {w?.project.name||'Workspace'}</p><strong>{names[view]}</strong></div>
  <div className="header-actions"><button aria-label="Projects" title="Projects" onClick={()=>navigate('projects')}><FolderOpen aria-hidden="true" size={18}/><span>Projects</span></button><button onClick={()=>navigate('decisions')} aria-label="Project decisions" title="Decisions"><CircleHelp aria-hidden="true" size={18}/><span>Decisions</span></button><button aria-label="Settings" title="Settings" onClick={()=>navigate('settings')}><Settings2 aria-hidden="true" size={18}/><span>Settings</span></button><Dialog.Trigger asChild><button className="context-toggle" aria-label="Open project context" title="Open project context"><PanelRightOpen aria-hidden="true" size={20}/></button></Dialog.Trigger></div>
 </header>
}

export function Sidebar({w,view,included,docId,navigate,openDoc}:{w?:Workspace;view:View;included:Document[];docId:string;navigate:(v:View)=>void;openDoc:(d:Document)=>void}){
 const [query,setQuery]=useState('');const visible=included.filter(d=>`${d.filename} ${d.title}`.toLowerCase().includes(query.toLowerCase()))
 return <aside aria-label="Project navigation" className="sidebar">
  <nav aria-label="Desktop project flow" className="studio-rail"><div className="brand-mark" aria-label="Arcwrit Studio">A</div>{steps.map(({label,view:step,Icon})=><button key={step} title={label} aria-label={label} aria-current={active(view,step)?'page':undefined} className={active(view,step)?'active':''} onClick={()=>navigate(step)}><Icon aria-hidden="true" size={21}/></button>)}<button className={view==='decisions'?'active':''} title="Decisions" aria-label="Decisions" onClick={()=>navigate('decisions')}><CircleHelp aria-hidden="true" size={21}/></button></nav>
  <div className="studio-document-list"><button className="project-switch" onClick={()=>navigate('projects')}>{w?.project.name||'Choose project'}</button><div className="document-list-head"><strong>Documents</strong><span>{included.length} selected</span></div><label className="document-search"><Search size={16} aria-hidden="true"/><input aria-label="Filter selected documents" placeholder="Find a document" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="document-items">{visible.map(d=><button key={d.id} onClick={()=>openDoc(d)} aria-label={d.filename} aria-current={docId===d.id?'page':undefined} aria-description={d.title+' · '+showStatus(d)} className={'document-item '+(docId===d.id?'active':'')}><span className="document-glyph"><FileText aria-hidden="true" size={18}/></span><span className="document-label"><strong>{d.filename}</strong><small>{d.title}</small></span><span className={'document-status '+(d.status==='approved'?'is-approved':'')} title={showStatus(d)}>{d.status==='approved'?<Check aria-hidden="true" size={14}/>:<span aria-hidden="true">{d.status==='pending'?'○':'·'}</span>}</span></button>)}{!visible.length&&<p className="document-empty">{included.length?'No matching documents':'No selected documents yet'}</p>}</div></div>
 </aside>
}

export function WorkflowSteps({view}:{view:View}){
 if(view==='projects'||view==='settings'||view==='decisions')return null
 return <ol className="workflow-steps" aria-label="Document flow">{steps.map(({label,view:step},i)=><li key={step} aria-current={active(view,step)?'step':undefined}><span>{i+1}.</span> {label==='Documents'?'Review':label}</li>)}</ol>
}

export function Inspector({w,doc,included,complete,openDecisions,navigate,openDoc,onDismiss,theme,accent,density}:{w?:Workspace;doc?:Document;included:Document[];complete:number;openDecisions:number;navigate:(v:View)=>void;openDoc:(d:Document)=>void;onDismiss:()=>void;theme:string;accent:string;density:string}){
 const sheet=useRef<HTMLDivElement>(null)
 const gesture=useRef<{id:number;x:number;y:number}|null>(null)
 const resetGesture=()=>{gesture.current=null;sheet.current?.style.removeProperty('--sheet-drag-offset')}
 function startDrag(e:TouchEvent<HTMLDivElement>){
  resetGesture()
  if(e.touches.length!==1)return
  const touch=e.touches[0]
  gesture.current={id:touch.identifier,x:touch.clientX,y:touch.clientY}
 }
 function moveDrag(e:TouchEvent<HTMLDivElement>){
  const start=gesture.current
  const touch=e.touches[0]
  if(!start||e.touches.length!==1||touch.identifier!==start.id){resetGesture();return}
  const dy=touch.clientY-start.y,dx=Math.abs(touch.clientX-start.x)
  sheet.current?.style.setProperty('--sheet-drag-offset',dy>dx?`${dy}px`:'0px')
 }
 function endDrag(e:TouchEvent<HTMLDivElement>){
  const start=gesture.current
  const touch=start&&Array.from(e.changedTouches).find(t=>t.identifier===start.id)
  const dismiss=start&&touch&&touch.clientY-start.y>=80&&touch.clientY-start.y>1.5*Math.abs(touch.clientX-start.x)
  resetGesture()
  if(dismiss)onDismiss()
 }
 const details=<><div className="inspector-heading"><div className="document-glyph">{(w?.project.name||'A').slice(0,1).toUpperCase()}</div><div><h2>{w?.project.name||'Workspace'}</h2><small>Project readiness</small></div></div><section><h3>Complete and approved</h3><strong className="metric">{complete} / {included.length}</strong><progress aria-label="Project readiness" max={included.length||1} value={complete}/><div className="context-detail"><span>Open decisions</span><strong>{openDecisions}</strong></div><button onClick={()=>navigate('decisions')}>Decision log</button></section><section><h3>Selected document</h3>{doc?<><strong>{doc.filename}</strong><p className="context-detail">{showStatus(doc)}</p></>:<p className="context-detail">Choose a document to start.</p>}</section><section><h3>Export boundary</h3><p className="context-detail">Explicit approval. Only complete and approved documents can be included.</p><button onClick={()=>navigate('export')}>Review export</button></section><section><h3>Checklist</h3>{included.map(d=><button key={d.id} onClick={()=>openDoc(d)}><span>{d.filename}</span><small>{showStatus(d)}</small></button>)}</section></>
 return <><aside aria-label="Project readiness" className="inspector">{details}</aside><Dialog.Portal><Dialog.Overlay className="studio-dialog-overlay"/><Dialog.Content ref={sheet} className="studio-dialog studio-context-sheet studio-shell" data-theme={theme} data-accent={accent} data-density={density}><div className="context-sheet-grip" aria-hidden="true" onTouchStart={startDrag} onTouchMove={moveDrag} onTouchEnd={endDrag} onTouchCancel={resetGesture}/><div className="context-sheet-title"><Dialog.Title>Project context</Dialog.Title><Dialog.Close asChild><button aria-label="Close project context"><X aria-hidden="true" size={20}/></button></Dialog.Close></div><Dialog.Description>Approval readiness, decisions and document shortcuts.</Dialog.Description>{details}</Dialog.Content></Dialog.Portal></>
}

export function MobileNav({view,navigate}:{view:View;navigate:(v:View)=>void}){
 return <nav className="mobile-nav" aria-label="Project flow">{steps.map(({label,view:step,Icon})=><button key={step} aria-current={active(view,step)?'page':undefined} onClick={()=>navigate(step)}><Icon aria-hidden="true" size={20}/><span>{label}</span></button>)}</nav>
}
