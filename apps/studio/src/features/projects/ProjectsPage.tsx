import type { Workspace } from '../../domain/schema'
import type { ShowModal } from '../../app/contracts'
import { Page } from '../../app/ui'
export function ProjectsPage({projects,showModal,importBackup,activate}:{projects:Workspace[];showModal:ShowModal;importBackup:(file:File)=>Promise<void>;activate:(x:Workspace)=>void}){
 return <Page title="Projects" description="A separate workspace for every idea."><div className="row"><button className="primary" onClick={()=>showModal({kind:'project'})}>New project</button><label className="file-button">Import backup<input type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void importBackup(f);e.target.value=''}}/></label></div><div className="entries">{projects.map(x=><article className="entry" key={x.project.id}><div><h3>{x.project.name}</h3><p>{x.project.description}</p>{x.project.isDemo&&<small>Demo project</small>}</div><div className="row"><button onClick={()=>activate(x)}>Open</button><button onClick={()=>{activate(x);showModal({kind:'project',item:x})}}>Edit</button><button onClick={()=>showModal({kind:'delete-project',item:x})}>Delete</button></div></article>)}</div></Page>
}
