import 'fake-indexeddb/auto'
import {describe,it,expect,vi} from 'vitest'
import { StudioDatabase } from './indexed'
import { DurableRepository } from './durable'
import { createWorkspace } from '../domain/workspace'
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
