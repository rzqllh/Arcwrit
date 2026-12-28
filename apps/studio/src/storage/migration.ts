import { catalog } from '../catalog'
import { WorkspaceSchema, MAX_DOCUMENTS, MAX_BACKUP_BYTES, MAX_QUESTIONS, type Workspace, type Document, type Answer, type Decision, type CustomTemplate, type TemplateSnapshot } from '../domain/schema'

const MAX_PROJECTS = 100
const MAX_RECORDS = 500
const EPOCH = '1970-01-01T00:00:00.000Z'

type RecordValue = Record<string, unknown>
type Failure = {ok:false;error:string;raw:string}
type LegacySuccess = {ok:true;workspaces:Workspace[];fingerprint:string;warnings:string[];raw:string}
type BackupSuccess = {ok:true;workspace:Workspace;fingerprint:string;warnings:string[];raw:string}

function fail(message:string):never { throw new Error(message) }
function object(value:unknown, path:string):RecordValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path + ' must be an object')
  return value as RecordValue
}
function list(value:unknown, path:string, limit=MAX_RECORDS):unknown[] {
  if (!Array.isArray(value) || value.length > limit) fail(path + ' must be an array with at most ' + limit + ' entries')
  return value
}
function string(value:unknown,path:string):string {
  if(typeof value !== 'string') fail(path + ' must be a string')
  return value
}
function nonempty(value:unknown,path:string):string {
  const text=string(value,path).trim()
  if(!text) fail(path+' must not be blank')
  return text
}
function optionalString(value:unknown,path:string,fallback=''):string {
  return value===undefined ? fallback : string(value,path)
}
function date(value:unknown,path:string):string {
  if(value===undefined) return EPOCH
  const time=Date.parse(string(value,path))
  if(!Number.isFinite(time)) fail(path+' must contain a valid date')
  return new Date(time).toISOString()
}
function canonical(value:unknown):string {
  if(Array.isArray(value)) return '['+value.map(canonical).join(',')+']'
  if(value && typeof value==='object') {
    const obj=value as RecordValue
    return '{'+Object.keys(obj).sort().map(key=>JSON.stringify(key)+':'+canonical(obj[key])).join(',')+'}'
  }
  return JSON.stringify(value) ?? 'null'
}
function hash(value:string,seed:number):string {
  let h=seed|0
  for(let i=0;i<value.length;i++) { h=Math.imul(h^value.charCodeAt(i), 0x01000193) }
  return (h>>>0).toString(16).padStart(8,'0')
}
function fingerprintOf(value:string):string {
  return [0x811c9dc5,0x8cf46f4b,0xdabf6743,0xf230d12c].map(seed=>hash(value,seed)).join('')
}
function uuid(value:string):string {
  const h=fingerprintOf(value)
  return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20)
}

function migrateProject(input:unknown,namespace:string,warnings:string[]):Workspace {
  const p=object(input,'Project')
  const projectId=uuid(namespace+'/project')
  const name=nonempty(p.name,'Project name')
  const description=optionalString(p.idea,'Project idea',optionalString(p.description,'Project description'))
  const audience=optionalString(p.audience,'Project audience')
  const timestamp=date(p.created,'Project creation time')
  if(p.created===undefined) warnings.push(name+': original creation date unavailable; using unknown-date marker')
  const rawDocs=list(p.docs,'Project documents',MAX_DOCUMENTS)
  const rawDecisions=list(p.decisions??[],'Project decisions')
  const allDocs: {record:RecordValue;included:boolean}[]=[]
  const oldDocs=new Map<string, {record:RecordValue;included:boolean}>()
  const addDoc=(raw:unknown,included:boolean)=>{
    const record=object(raw,'Legacy document')
    const oldId=record.id===undefined ? null : nonempty(record.id,'Document ID')
    if(oldId){
      const existing=oldDocs.get(oldId)
      if(existing) {
        if(canonical(existing.record)!==canonical(record)) fail('Conflicting legacy document ID: '+oldId)
        if(existing.included===included) fail('Repeated legacy document ID: '+oldId)
        warnings.push('Identical restored document '+oldId+' merged with its parked copy')
        return
      }
    }
    const entry={record,included}
    allDocs.push(entry)
    if(oldId) oldDocs.set(oldId,entry)
  }
  rawDocs.forEach(raw=>addDoc(raw,true))
  if(p.parked!==undefined) Object.values(object(p.parked,'Parked documents')).forEach(raw=>addDoc(raw,false))
  if(allDocs.length>MAX_DOCUMENTS) fail('Too many documents in project')
  const documents:Document[]=[]
  const answers:Answer[]=[]
  const decisions:Decision[]=[]
  const customTemplates:CustomTemplate[]=[]
  const idMap=new Map<string,string>()
  const previouslyApproved=new Set<string>()

  allDocs.forEach(({record:d,included},position)=>{
    const docId=uuid(namespace+'/document/'+position)
    if(d.id!==undefined) idMap.set(nonempty(d.id,'Document ID'),docId)
    const oldKey=optionalString(d.key,'Document key','custom')
    const key=oldKey==='ux'?'flow':oldKey
    const builtin=catalog.find(template=>template.key===key)
    const title=nonempty(d.name,'Document name')
    const filename=nonempty(d.file??builtin?.file??(title.toUpperCase().replace(/[^A-Z0-9]+/g,'-')+'.md'),'Document filename')
    const markdown=string(d.text,'Document Markdown')
    const oldStatus=optionalString(d.status,'Document status','pending')
    if(!['pending','interview','draft','approved','skipped'].includes(oldStatus)) fail('Unknown legacy document status: '+oldStatus)
    if(oldStatus==='approved') {previouslyApproved.add(docId); warnings.push(title+': approval requires a new review')}
    const rawAnswers=object(d.answers??{},'Interview answers')
    const entries=Object.entries(rawAnswers)
    if(entries.length>MAX_QUESTIONS) fail('Too many answers in '+title)
    const isCustom=d.questions!==undefined
    const isImported=markdown.trim().length>0 && entries.length===0 && !isCustom
    const templateId=isCustom?uuid(namespace+'/custom/'+position):builtin?.key??null
    let questions:TemplateSnapshot['questions']=[]
    if(isCustom){
      const templateQuestions=list(d.questions,'Custom template questions',MAX_QUESTIONS)
      questions=templateQuestions.map((value,index)=>{
        const q=object(value,'Custom question')
        return {id:docId+'-q'+(index+1),title:nonempty(q.title,'Question title'),prompt:nonempty(q.prompt,'Question prompt'),options:list(q.options??[],'Question options',MAX_QUESTIONS).map(v=>string(v,'Question option')),example:optionalString(q.example,'Question example')}
      })
      customTemplates.push({id:templateId!,projectId,title,filename,category:'custom',questions,revision:0})
    } else if(!isImported){
      questions=builtin ? builtin.qs.map(q=>({...q,options:[...q.options]})) : [
        {id:docId+'-q1',title:'Purpose',prompt:'What should this document establish?',options:[],example:''},
        {id:docId+'-q2',title:'Details',prompt:'What requirements or decisions belong in it?',options:[],example:''},
        {id:docId+'-q3',title:'Open questions',prompt:'Which questions remain unresolved?',options:[],example:''}
      ]
      if(!builtin) warnings.push(title+': recovered using a generic interview template')
    }
    const snapshot = {id:templateId??docId,title,filename,revision:0,questions}
    entries.forEach(([index,rawAnswer])=>{
      if(!/^(0|[1-9]\d*)$/.test(index) || Number(index)>=questions.length) fail('Unknown interview question index in '+title+': '+index)
      const q=questions[Number(index)]!
      const answer=object(rawAnswer,'Interview answer')
      let committed:Answer['committed']
      if(answer.kind==='answer'){
        committed={kind:'answered',text:nonempty(answer.text,'Interview answer text'),reason:optionalString(answer.reason,'Interview rationale')}
      }else if(answer.kind==='deferred'){
        committed={kind:'deferred',text:'',reason:''}
        decisions.push({id:uuid(namespace+'/deferred/'+position+'/'+index),projectId,documentId:docId,questionId:q.id,source:'interview',title:q.title,detail:q.prompt,state:'open',revision:0,updatedAt:timestamp})
      }else fail('Unknown interview answer kind')
      const draftText=committed.kind==='deferred'?optionalString(answer.text,'Deferred answer text'):committed.text
      const draftReason=committed.kind==='deferred'?optionalString(answer.reason,'Deferred rationale'):committed.reason
      answers.push({documentId:docId,questionId:q.id,committed,draftText,draftReason,draftDirty:draftText!==committed.text||draftReason!==committed.reason,revision:0})
    })
    const actualOrigin=isImported?'imported':'interview'
    const status=markdown.trim()?'draft':oldStatus==='interview'||entries.length?'interview':'pending'
    documents.push({id:docId,projectId,templateId,templateSnapshot:snapshot,filename,title,origin:actualOrigin,included:included&&oldStatus!=='skipped',position,status,markdown,contentRevision:markdown.length ? 1:0,answerRevision:entries.length ? 1:0,generatedFromAnswerRevision:null,approvedRevision:null,approvedAnswerRevision:null,importReviewedRevision:null,manualEdited:markdown.length>0,createdAt:timestamp,updatedAt:timestamp,revision:0})
  })
  const oldDecisionIds=new Set<string>()
  rawDecisions.forEach((value,index)=>{
    const d=object(value,'Legacy decision')
    if(d.id!==undefined){
      const id=nonempty(d.id,'Decision ID')
      if(oldDecisionIds.has(id)) fail('Duplicate decision ID: '+id)
      oldDecisionIds.add(id)
    }
    const state=d.state??'open'
    if(state!=='open'&&state!=='approved'&&state!=='resolved') fail('Unknown legacy decision state')
    const legacyDoc=d.doc??d.documentId
    let documentId:string|null=null
    if(legacyDoc!==undefined&&legacyDoc!==null&&legacyDoc!==''){
      const ref=nonempty(legacyDoc,'Decision document reference')
      documentId=idMap.get(ref)??fail('Decision refers to missing legacy document: '+ref)
    }
    decisions.push({id:uuid(namespace+'/decision/'+index),projectId,documentId,questionId:null,source:'manual',title:nonempty(d.title,'Decision title'),detail:optionalString(d.detail,'Decision detail'),state,revision:0,updatedAt:timestamp})
  })
  const exportExcludedIds:string[]=[]
  if(p.exportSelection!==undefined){
    const selected=new Set(list(p.exportSelection,'Export selection').map(id=>{
      const ref=nonempty(id,'Export document ID')
      return idMap.get(ref)??fail('Export selection refers to missing legacy document: '+ref)
    }))
    previouslyApproved.forEach(id=>{if(!selected.has(id)&&documents.some(d=>d.id===id&&d.included)) exportExcludedIds.push(id)})
  }
  return WorkspaceSchema.parse({schemaVersion:1,project:{id:projectId,name,description:description+(audience?'\n\nAudience: '+audience:''),preset:optionalString(p.preset,'Project preset','custom'),isDemo:name==='Fieldnotes'&&(description==='Help independent designers turn scattered client feedback into clear, traceable revision tasks.'||description==='Help independent designers capture client feedback, turn it into actionable revisions, and keep decisions in one place.'),createdAt:timestamp,updatedAt:timestamp,revision:0},documents,answers,decisions,customTemplates,documentRevisions:[],exportExcludedIds})
}

export function normalizeLegacy(raw:string,existingFingerprints:readonly string[]=[]):LegacySuccess|Failure {
  try {
    if(new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES) fail('Backup exceeds the 10 MiB recovery limit')
    const value=object(JSON.parse(raw),'Backup')
    const fingerprint=fingerprintOf(canonical(value))
    if(existingFingerprints.includes(fingerprint)) fail('This backup has already been imported')
    const warnings:string[]=[]
    let workspaces:Workspace[]
    if(value.schemaVersion!==undefined){
      if(value.schemaVersion!==1) fail('Unsupported backup schema version')
      workspaces=[WorkspaceSchema.parse(value)]
    }else{
      const projects=value.projects!==undefined?list(value.projects,'Legacy projects',MAX_PROJECTS):[value]
      if(!projects.length) fail('Backup contains no projects')
      const oldProjectIds=new Set<string>()
      workspaces=projects.map((project,index)=>{
        const p=object(project,'Legacy project')
        if(p.id!==undefined){
          const id=nonempty(p.id,'Project ID')
          if(oldProjectIds.has(id)) fail('Duplicate project ID: '+id)
          oldProjectIds.add(id)
        }
        return migrateProject(p,fingerprint+'/'+index,warnings)
      })
    }
    return {ok:true,workspaces,fingerprint,warnings,raw}
  }catch(error){
    return {ok:false,error:error instanceof Error?error.message:'Invalid backup',raw}
  }
}

export function normalizeBackup(raw:string,existingFingerprints:readonly string[]=[]):BackupSuccess|Failure {
  const result=normalizeLegacy(raw,existingFingerprints)
  if(!result.ok) return result
  if(result.workspaces.length!==1) return {ok:false,error:'Expected a single-project backup; use legacy workspace recovery for multiple projects',raw}
  return {ok:true,workspace:result.workspaces[0]!,fingerprint:result.fingerprint,warnings:result.warnings,raw}
}

export function serializeBackup(workspace:Workspace):string {
  return JSON.stringify(WorkspaceSchema.parse(workspace),null,2)
}
