import Dexie,{type Table} from 'dexie'
import { WorkspaceSchema,type Workspace } from '../domain/schema'
type Row={key:string;projectId:string;order:number;value:unknown}
const sections=['documents','answers','decisions','customTemplates','documentRevisions'] as const
type Section=typeof sections[number]
type ProjectRow={id:string;value:Workspace['project'];exportExcludedIds:string[]}
const eq=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
function key(record:Workspace[Section][number]){
 return 'id' in record?record.id:record.documentId+'|'+record.questionId
}
export class StudioDatabase extends Dexie {
 projects!:Table<ProjectRow,string>
 fingerprintsTable!:Table<{id:string},string>
 constructor(name='arcwrit-studio'){
  super(name)
  this.version(1).stores({projects:'id',documents:'key,projectId',answers:'key,projectId',decisions:'key,projectId',customTemplates:'key,projectId',documentRevisions:'key,projectId',fingerprintsTable:'id'})
 }
 private rows(section:Section){return this.table<Row,string>(section)}
 async readAll():Promise<Workspace[]>{
  return this.transaction('r',this.tables,async()=>{
   const projects=await this.projects.toArray()
   return Promise.all(projects.map(async p=>{
    const values=Object.fromEntries(await Promise.all(sections.map(async s=>[s,(await this.rows(s).where('projectId').equals(p.id).toArray()).sort((a,b)=>a.order-b.order).map(r=>r.value)])))
    return WorkspaceSchema.parse({schemaVersion:1,project:p.value,exportExcludedIds:p.exportExcludedIds,...values})
   }))
  })
 }
 async fingerprints(){return(await this.fingerprintsTable.toArray()).map(v=>v.id)}
 async commit(previous:readonly Workspace[],next:readonly Workspace[],newFingerprints:readonly string[]){
  const old=new Map(previous.map(w=>[w.project.id,w])),valid=next.map(w=>WorkspaceSchema.parse(w)),fresh=new Map(valid.map(w=>[w.project.id,w]))
  const ids=new Set([...old.keys(),...fresh.keys()])
  await this.transaction('rw',this.tables,async()=>{
   for(const f of newFingerprints){if(await this.fingerprintsTable.get(f))throw Error('Backup already imported');await this.fingerprintsTable.add({id:f})}
   for(const id of ids){
    const a=old.get(id),b=fresh.get(id)
    if(eq(a,b))continue
    const disk=await this.projects.get(id)
    if(disk?.value.revision!==a?.project.revision)throw Error('Revision conflict: another tab saved this workspace.')
    if(!b){await this.projects.delete(id);for(const s of sections)await this.rows(s).where('projectId').equals(id).delete();continue}
    await this.projects.put({id,value:b.project,exportExcludedIds:b.exportExcludedIds})
    for(const s of sections){
     const before=new Map((a?.[s]??[]).map((v,i)=>[id+"|"+key(v),{value:v,order:i}]))
     const after=b[s].map((v,i)=>({key:id+"|"+key(v),projectId:id,order:i,value:v}))
     const removed=[...before.keys()].filter(k=>!after.some(r=>r.key===k))
     if(removed.length)await this.rows(s).bulkDelete(removed)
     const changed=after.filter(r=>!eq(before.get(r.key),{value:r.value,order:r.order}))
     if(changed.length)await this.rows(s).bulkPut(changed)
    }
   }
  })
 }
}
