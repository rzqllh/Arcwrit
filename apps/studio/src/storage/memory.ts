import { WorkspaceSchema, type Workspace } from '../domain/schema'
import { saveWithExpectedRevision } from '../domain/document'

/** F1 adapter: write operations validate before replacing any stored record. Dexie adapter in F3. */
export class MemoryRepository {
 private readonly records = new Map<string,Workspace>()
 private readonly fingerprints = new Set<string>()
 constructor(initial:readonly Workspace[]=[],fingerprints:readonly string[]=[]){for(const workspace of initial){const parsed=WorkspaceSchema.parse(workspace);if(this.records.has(parsed.project.id))throw new Error('Duplicate project identity');this.records.set(parsed.project.id,structuredClone(parsed))}for(const f of fingerprints)this.fingerprints.add(f)}
 protected replaceAll(records:readonly Workspace[],fingerprints:readonly string[]){this.records.clear();this.fingerprints.clear();for(const w of records)this.records.set(w.project.id,WorkspaceSchema.parse(w));for(const f of fingerprints)this.fingerprints.add(f)}
 list():Workspace[]{return Array.from(this.records.values(),v=>structuredClone(v))}
 read(id:string):Workspace{const w=this.records.get(id);if(!w)throw new Error('Project not found');return structuredClone(w)}
 save(next:Workspace,expectedRevision:number){const old=this.read(next.project.id);if(old.project.revision!==expectedRevision)throw new Error('Revision conflict: reload latest');const parsed=WorkspaceSchema.parse(next);this.records.set(next.project.id,structuredClone(parsed));return structuredClone(parsed)}
 create(workspace:Workspace){const next=WorkspaceSchema.parse(workspace);if(this.records.has(next.project.id))throw new Error('Project already exists');this.records.set(next.project.id,structuredClone(next))}
 delete(id:string,confirmed:boolean){if(!confirmed)throw new Error('Confirm project deletion');if(!this.records.delete(id))throw new Error('Project not found')}
 hasFingerprint(f:string){return this.fingerprints.has(f)}
 importedFingerprints(){return [...this.fingerprints]}
 importWorkspaces(values:readonly Workspace[],fingerprint:string){
  if(this.fingerprints.has(fingerprint))throw new Error('This backup was already imported')
  const parsed=values.map(v=>WorkspaceSchema.parse(v)),ids=new Set<string>()
  for(const w of parsed){if(this.records.has(w.project.id)||ids.has(w.project.id))throw new Error('Project identity already exists; existing data retained');ids.add(w.project.id)}
  for(const w of parsed)this.records.set(w.project.id,structuredClone(w))
  this.fingerprints.add(fingerprint)
 }
 saveMarkdown(projectId:string,docId:string,expectedRevision:number,markdown:string,choice:'reject'|'overwrite'='reject'){
  const w=this.read(projectId),next=saveWithExpectedRevision(w,docId,expectedRevision,markdown,choice)
  return this.save(next,w.project.revision)
 }
}
