import { MemoryRepository } from './memory'
import { StudioDatabase } from './indexed'
import { normalizeLegacy } from './migration'
import { saveWithExpectedRevision } from '../domain/document'
import type { Workspace } from '../domain/schema'
type SaveState='saved'|'saving'|'conflict'|'error'
export class DurableRepository extends MemoryRepository {
 private committed:Workspace[]
 private knownFingerprints:string[]
 private timer:ReturnType<typeof setTimeout>|undefined
 private inFlight:Promise<void>|undefined
 private channel=typeof BroadcastChannel==='undefined'?undefined:new BroadcastChannel('arcwrit-studio')
 private listeners=new Set<()=>void>()
 private resolving=false
 private ensureMutable(){if(this.resolving)throw Error('Wait for conflict recovery to finish.')}
 private async resolve<T>(operation:()=>Promise<T>):Promise<T>{this.ensureMutable();this.resolving=true;try{return await operation()}finally{this.resolving=false;this.emit()}}
 state:SaveState='saved'
 error=''
 constructor(private db:StudioDatabase,records:Workspace[],fingerprints:string[]){
  super(records,fingerprints);this.committed=records;this.knownFingerprints=fingerprints
  if(this.channel)this.channel.onmessage=()=>{if(this.state==='saved')void this.reload(false).catch(e=>this.fail(e))}
 }
 close(){clearTimeout(this.timer);this.channel?.close()}
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
 private emit(){for(const listener of this.listeners)listener()}
 private fail(e:unknown){this.error=e instanceof Error?e.message:String(e);this.state=this.error.includes('conflict')?'conflict':'error';this.emit()}
 private schedule(){if(this.state==='conflict'||this.state==='error'){this.emit();return}this.state='saving';clearTimeout(this.timer);this.timer=setTimeout(()=>{void this.flush().catch(e=>this.fail(e))},180);this.emit()}
 override save(next:Workspace,revision:number){this.ensureMutable();const result=super.save(next,revision);this.schedule();return result}
 override create(w:Workspace){this.ensureMutable();super.create(w);this.schedule()}
 override delete(id:string,confirmed:boolean){this.ensureMutable();super.delete(id,confirmed);this.schedule()}
 override importWorkspaces(w:readonly Workspace[],fingerprint:string){this.ensureMutable();super.importWorkspaces(w,fingerprint);this.schedule()}
 async flush(){
  clearTimeout(this.timer)
  while(this.inFlight)await this.inFlight
  if(this.state==='conflict'||this.state==='error')throw Error(this.error)
  if(this.state==='saved')return
  const next=this.list(),fp=this.importedFingerprints(),added=fp.filter(f=>!this.knownFingerprints.includes(f))
  const pending=this.db.commit(this.committed,next,added).then(()=>{this.committed=next;this.knownFingerprints=fp;this.channel?.postMessage('saved')})
  this.inFlight=pending
  try{await pending;this.state=JSON.stringify(next)===JSON.stringify(this.list())&&JSON.stringify(fp)===JSON.stringify(this.importedFingerprints())?'saved':'saving';this.error='';this.emit()}catch(e){this.fail(e);throw e}finally{this.inFlight=undefined}
  if(this.state==='saving')await this.flush()
 }
 async reload(explicit=true){if(!explicit&&(this.state!=='saved'||this.resolving))return;if(explicit)return this.resolve(()=>this.reloadUnlocked(true));return this.reloadUnlocked(false)}
 private async reloadUnlocked(explicit:boolean){if(!explicit&&this.state!=='saved')return;if(this.inFlight)await this.inFlight.catch(()=>undefined);const before=JSON.stringify(this.list());const next=await this.db.readAll(),fp=await this.db.fingerprints();if(!explicit&&(this.state!=='saved'||JSON.stringify(this.list())!==before))return;clearTimeout(this.timer);this.replaceAll(next,fp);this.committed=next;this.knownFingerprints=fp;this.state='saved';this.error='';this.emit()}
 async overwriteMarkdown(){return this.resolve(async()=>{
  const local=this.list(),disk=await this.db.readAll(),base=this.committed
  // Only a Markdown-only conflict may overwrite; otherwise all local edits need explicit recovery.
  const strip=(p:Workspace)=>({project:{...p.project,revision:0,updatedAt:''},documents:p.documents.map(d=>({...d,markdown:'',revision:0,updatedAt:'',contentRevision:0,status:'',approvedRevision:null,approvedAnswerRevision:null,manualEdited:false,importReviewedRevision:null})),answers:p.answers,decisions:p.decisions,customTemplates:p.customTemplates,documentRevisions:p.documentRevisions,exportExcludedIds:p.exportExcludedIds})
  if(JSON.stringify(local.map(strip))!==JSON.stringify(base.map(strip)))throw Error('Other unsaved changes exist. Download backups before reloading.')
  for(const draft of local){
   const original=base.find(p=>p.project.id===draft.project.id)
   const saved=disk.find(p=>p.project.id===draft.project.id)
   for(const doc of draft.documents){
    const prior=original?.documents.find(d=>d.id===doc.id)
    if(prior&&doc.markdown!==prior.markdown&&!saved?.documents.some(d=>d.id===doc.id))throw Error('A modified document was removed in another tab. Download this draft before reloading.')
   }
  }
  let changed=0
  const next=disk.map(w=>{
   const original=base.find(p=>p.project.id===w.project.id),draft=local.find(p=>p.project.id===w.project.id)
   if(!original||!draft)return w
   let updated=w
   for(const d of draft.documents){
    const prior=original.documents.find(x=>x.id===d.id)
    const current=updated.documents.find(x=>x.id===d.id)
    if(prior&&current&&d.markdown!==prior.markdown){updated=saveWithExpectedRevision(updated,d.id,-1,d.markdown,'overwrite');changed++}
   }
   return updated
  })
  if(!changed)throw Error('No changed Markdown can be overwritten. Download a backup before reloading.')
  if(JSON.stringify(this.list())!==JSON.stringify(local))throw Error('Draft changed while resolving. Try again.')
  await this.db.commit(disk,next,[])
  await this.reloadUnlocked(true);this.channel?.postMessage('saved')
 })}
}
export async function startDurable(demo:()=>Workspace){
 const db=new StudioDatabase()
 let records=await db.readAll(),fp=await db.fingerprints()
 const initialized=fp.includes('arcwrit-initialized')
 if(!initialized){
  const meta=localStorage.getItem('arcwrit-studio-v3')??localStorage.getItem('arcwrit-studio-v2')??localStorage.getItem('arcwrit-studio-v1')
  if(meta){const result=normalizeLegacy(meta,fp);if(!result.ok)throw Error(result.error+' — original browser data retained.');await db.commit(records,[...records,...result.workspaces],[result.fingerprint,'arcwrit-initialized'])}
  else await db.commit(records,records.length?records:[demo()],['arcwrit-initialized'])
  records=await db.readAll();fp=await db.fingerprints()
 }
 return new DurableRepository(db,records,fp)
}
