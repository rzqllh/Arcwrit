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
