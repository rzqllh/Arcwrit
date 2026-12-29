import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import { StudioDatabase } from './indexed'
import { createWorkspace,renameProject } from '../domain/workspace'
import { createDocument,editMarkdown } from '../domain/document'
const tpl={id:'x',title:'Imported',filename:'x.md',revision:0,questions:[]}
describe('durable workspace transactions',()=>{
 it('round trips normalized records and refuses stale writes',async()=>{
  const db=new StudioDatabase(crypto.randomUUID());try {
   const w=createDocument(createWorkspace('Alpha','','lean'),tpl,{markdown:'original'})
   await db.commit([], [w], [])
   expect(await db.readAll()).toEqual([w])
   const next=editMarkdown(w,w.documents[0].id,'new')
   await db.commit([w],[next],[])
   await expect(db.commit([w],[renameProject(w,'Stale','')],[])).rejects.toThrow(/conflict/i)
   expect(await db.readAll()).toEqual([next])
  }finally{await db.delete()}
 })
 it('keeps import fingerprint atomic with imported rows',async()=>{
  const db=new StudioDatabase(crypto.randomUUID());try{
   const w=createWorkspace('Alpha','','lean')
   await db.commit([], [w], ['backup'])
   expect(await db.fingerprints()).toEqual(['backup'])
   await expect(db.commit([w],[w],['backup'])).rejects.toThrow(/already/i)
   expect(await db.readAll()).toEqual([w])
  }finally{await db.delete()}
 })
})

it('rolls back all earlier project writes and the import fingerprint when the later project conflicts',async()=>{
 const db=new StudioDatabase(crypto.randomUUID())
 try{
  const a=createDocument(createWorkspace('Synthetic A','','lean'),tpl,{markdown:'A saved'})
  const b=createDocument(createWorkspace('Synthetic B','','lean'),tpl,{markdown:'B saved'})
  await db.commit([], [a,b], [])
  const remoteB=editMarkdown(b,b.documents[0].id,'Another tab B')
  await db.commit([a,b],[a,remoteB],[])
  const nextA=editMarkdown(a,a.documents[0].id,'Must not survive rollback')
  const nextB=editMarkdown(b,b.documents[0].id,'Stale B')
  await expect(db.commit([a,b],[nextA,nextB],['stale-import'])).rejects.toThrow(/conflict/i)
  const stored=await db.readAll()
  expect(stored.find(w=>w.project.id===a.project.id)).toEqual(a)
  expect(stored.find(w=>w.project.id===b.project.id)).toEqual(remoteB)
  expect(await db.fingerprints()).not.toContain('stale-import')
 }finally{await db.delete()}
})
