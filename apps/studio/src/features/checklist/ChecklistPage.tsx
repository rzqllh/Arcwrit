import { catalog } from '../../catalog'
import { snapshot, customSnapshot } from '../../catalog/snapshot'
import type { Workspace, Document, TemplateSnapshot } from '../../domain/schema'
import type { ShowModal } from '../../app/contracts'
import type { View } from '../../app/router'
import { Page } from '../../app/ui'
export function ChecklistPage({w,included,showModal,navigate,filter,setFilter,query,setQuery,toggleTemplate}:{w:Workspace;included:Document[];showModal:ShowModal;navigate:(view:View)=>void;filter:'core'|'extra'|'all';setFilter:(f:'core'|'extra'|'all')=>void;query:string;setQuery:(q:string)=>void;toggleTemplate:(t:TemplateSnapshot)=>void}){
 return <Page title="Choose your documents" description="Start with essentials. Add only what your project needs.">
     {w.project.isDemo&&<div className="demo-label">Demo project <button onClick={()=>showModal({kind:'project'})}>Create your own</button></div>}
     <div className="summary"><strong>{included.length} selected</strong><span>{catalog.length} templates available</span><button className="primary" onClick={()=>navigate('interview')} disabled={!included.length}>Start interview</button></div>
     <div className="row filter"><div className="segmented">{([['core','Essentials'],['extra','Additional'],['all','All']] as const).map(([k,v])=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{v}</button>)}</div><input aria-label="Search templates" placeholder="Find a template…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
     {['Discovery','Product & experience','Engineering','Quality & delivery','Agent & project context'].map((label,i)=>{const items=catalog.filter(t=>t.group===i&&(filter==='all'||(filter==='core'?t.core:!t.core))&&(t.file+' '+t.name+' '+t.desc).toLowerCase().includes(query.toLowerCase()));return items.length>0&&<section key={i}><h2 className="group-title">{label}</h2><div className="entries">{items.map(t=><label key={t.key} className="check-row"><input type="checkbox" aria-label={'Include '+t.file} checked={included.some(d=>d.templateId===t.key)} onChange={()=>toggleTemplate(snapshot(t))}/><span><strong>{t.name}</strong><code>{t.file}</code><small>{t.desc}</small></span></label>)}</div></section>})}
     <h2 className="group-title">Custom templates</h2><div className="entries">{w.customTemplates.map(t=><article className="entry" key={t.id}><label className="row"><input type="checkbox" checked={included.some(d=>d.templateId===t.id)} onChange={()=>toggleTemplate(customSnapshot(t))} aria-label={'Include '+t.filename}/><span>{t.title} <code>{t.filename}</code></span></label><div className="row"><button onClick={()=>showModal({kind:'custom',item:t})}>Edit</button><button onClick={()=>showModal({kind:'delete-template',item:t})}>Delete</button></div></article>)}</div><button onClick={()=>showModal({kind:'custom'})}>Add custom template</button>
     </Page>
}
