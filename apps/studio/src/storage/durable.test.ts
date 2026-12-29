import 'fake-indexeddb/auto'
import {describe,it,expect,vi} from 'vitest'
import { StudioDatabase } from './indexed'
import { DurableRepository } from './durable'
import { createWorkspace,renameProject } from '../domain/workspace'
import { normalizeBackup,serializeBackup } from './migration'
import { createDocument,editMarkdown } from '../domain/document'
const tpl={id:'x',title:'Imported',filename:'x.md',revision:0,questions:[]}
describe('two tab recovery',()=>{
 it('rejects stale edits then preserves displaced Markdown in a revision',async()=>{
  const db=new StudioDatabase(crypto.randomUUID())
  const initial=createDocument(createWorkspace('Alpha','','lean'),tpl,{markdown:'original'})
  await db.commit([], [initial], [])
  const a=new DurableRepository(db,[initial],[]),b=new DurableRepository(db,[initial],[])
  const id=initial.documents[0].id
  try{
   a.save(editMarkdown(initial,id,'tab A'),initial.project.revision)
   b.save(editMarkdown(initial,id,'tab B'),initial.project.revision)
   await Promise.all([a.flush(),a.flush(),a.flush()])
   await expect(b.flush()).rejects.toThrow(/conflict/i)
   expect(b.state).toBe('conflict')
   expect(b.list()[0].documents[0].markdown).toBe('tab B')
   const originalRead=db.readAll.bind(db)
   let resume!:()=>void
   const wait=new Promise<void>(r=>{resume=r})
   vi.spyOn(db,'readAll').mockImplementationOnce(async()=>{await wait;return originalRead()})
   const resolving=b.overwriteMarkdown()
   const current=b.list()[0]
   expect(()=>b.save(editMarkdown(current,id,'new keystroke'),current.project.revision)).toThrow(/wait for conflict recovery/i)
   resume()
   await resolving
   const stored=(await db.readAll())[0]
   expect(stored.documents[0].markdown).toBe('tab B')
   expect(stored.documentRevisions.at(-1)?.markdown).toBe('tab A')
  }finally{a.close();b.close();await db.delete()}
 })
})


describe('hostile recovery boundaries',()=>{
 it('keeps an unsaved draft recoverable when disk commit fails and requires explicit reload',async()=>{
  const db=new StudioDatabase(crypto.randomUUID())
  const original=createDocument(createWorkspace('Synthetic quota fixture','','lean'),tpl,{markdown:'Saved version'})
  await db.commit([], [original], [])
  const repo=new DurableRepository(db,[original],[]),id=original.documents[0].id
  try{
   const draft='Unsaved 日本語 🧭\n'+ 'x'.repeat(10000)
   vi.spyOn(db,'commit').mockRejectedValueOnce(new DOMException('Synthetic quota exceeded','QuotaExceededError'))
   repo.save(editMarkdown(original,id,draft),original.project.revision)
   await expect(repo.flush()).rejects.toThrow('Synthetic quota exceeded')
   expect(repo.state).toBe('error')
   expect(repo.list()[0].documents[0].markdown).toBe(draft)
   expect((await db.readAll())[0]).toEqual(original)
   const recovered=normalizeBackup(serializeBackup(repo.list()[0]))
   if(!recovered.ok)throw Error(recovered.error)
   expect(recovered.workspace.documents[0].markdown).toBe(draft)
   await expect(repo.flush()).rejects.toThrow('Synthetic quota exceeded')
   await repo.reload()
   expect(repo.state).toBe('saved')
   expect(repo.list()[0]).toEqual(original)
  }finally{repo.close();vi.restoreAllMocks();await db.delete()}
 })
 it('does not overwrite mixed project metadata and Markdown changes after conflict',async()=>{
  const db=new StudioDatabase(crypto.randomUUID())
  const original=createDocument(createWorkspace('Synthetic mixed conflict','','lean'),tpl,{markdown:'Saved version'})
  await db.commit([], [original], [])
  const repo=new DurableRepository(db,[original],[]),id=original.documents[0].id
  const remote=editMarkdown(original,id,'Other tab version')
  try{
   const local=editMarkdown(renameProject(original,'Local draft name',''),id,'Local Markdown')
   repo.save(local,original.project.revision)
   await db.commit([original],[remote],[])
   await expect(repo.flush()).rejects.toThrow(/conflict/i)
   await expect(repo.overwriteMarkdown()).rejects.toThrow(/other unsaved changes/i)
   expect(repo.state).toBe('conflict')
   expect(repo.list()[0]).toEqual(local)
   expect((await db.readAll())[0]).toEqual(remote)
  }finally{repo.close();await db.delete()}
 })
})
