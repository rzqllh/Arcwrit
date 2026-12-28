import { useEffect, useSyncExternalStore } from 'react'
import type { Workspace } from '../domain/schema'

export type View='projects'|'checklist'|'interview'|'documents'|'review'|'decisions'|'export'|'settings'
export type Route={view:'projects';projectId?:string}|{view:'checklist'|'documents'|'export'|'settings';projectId:string}|{view:'interview';projectId:string;docId:string;questionId?:string}|{view:'review';projectId:string;docId:string}|{view:'decisions';projectId:string;decisionId?:string}
const globalRoute:Route={view:'projects'}
const enc=encodeURIComponent
export function routePath(route:Route):string{
 if(route.view==='projects')return '/projects'+(route.projectId?'?active='+enc(route.projectId):'')
 const base='/projects/'+enc(route.projectId)
 if(route.view==='review')return base+'/documents/'+enc(route.docId)
 if(route.view==='interview')return base+'/interview/'+enc(route.docId)+(route.questionId?'/'+enc(route.questionId):'')
 if(route.view==='decisions')return base+'/decisions'+(route.decisionId?'/'+enc(route.decisionId):'')
 return base+'/'+route.view
}
export function resolveRoute(url:string,projects:readonly Workspace[]):Route{
 const [path,search]=url.split('?',2)
 if(path==='/projects'){const id=new URLSearchParams(search).get('active');return projects.some(w=>w.project.id===id)?{view:'projects',projectId:id!}:globalRoute}
 if(path==='/settings'&&projects[0])return {view:'settings',projectId:projects[0].project.id}
 if(path==='/')return projects[0]?{view:'checklist',projectId:projects[0].project.id}:globalRoute
 let parts:string[]
 try{parts=path.split('/').slice(1).map(decodeURIComponent)}catch{return globalRoute}
 if(parts[0]!=='projects'||parts.length===1)return globalRoute
 const projectId=parts[1],w=projects.find(x=>x.project.id===projectId),view=parts[2]
 if(!w)return globalRoute
 if(parts.length===2)return {view:'checklist',projectId}
 if(view==='interview'||view==='documents'){
  if(parts.length===3)return {view:'documents',projectId}
  const doc=w.documents.find(d=>d.id===parts[3])
  if(!doc||parts.length>(view==='interview'?5:4))return {view:'documents',projectId}
  if(view==='documents'||doc.origin==='imported'||!doc.templateSnapshot.questions.length)return {view:'review',projectId,docId:doc.id}
  const questionId=doc.templateSnapshot.questions.find(q=>q.id===parts[4])?.id??doc.templateSnapshot.questions[0]?.id
  return {view:'interview',projectId,docId:doc.id,questionId}
 }
 if(view==='decisions'&&parts.length<=4)return {view,projectId,decisionId:w.decisions.find(d=>d.id===parts[3])?.id}
 if(parts.length===3&&(view==='checklist'||view==='export'||view==='settings'))return {view,projectId}
 return {view:'checklist',projectId}
}
const navigationEvent='arcwrit:navigation'
function subscribe(notify:()=>void){window.addEventListener('popstate',notify);window.addEventListener(navigationEvent,notify);return()=>{window.removeEventListener('popstate',notify);window.removeEventListener(navigationEvent,notify)}}
const getPath=()=>window.location.pathname+window.location.search
export function go(route:Route,replace=false){
 const path=routePath(route)
 if(getPath()===path)return
 window.history[replace?'replaceState':'pushState'](null,'',path)
 if(!replace&&window.scrollY>0)window.scrollTo({top:0,behavior:'instant'})
 window.dispatchEvent(new Event(navigationEvent))
}
export function useRoute(projects:readonly Workspace[]){
 const path=useSyncExternalStore(subscribe,getPath)
 const route=resolveRoute(path,projects),canonical=routePath(route)
 useEffect(()=>{if(path!==canonical){window.history.replaceState(null,'',canonical);window.dispatchEvent(new Event(navigationEvent))}},[path,canonical])
 return route
}
