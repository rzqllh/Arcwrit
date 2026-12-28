import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Tabs from '@radix-ui/react-tabs'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeSanitize from 'rehype-sanitize'
import type { Workspace } from '../../domain/schema'
import { approveDocument, editMarkdown, generateMarkdown, getCompletion, markSynced, reopenDocument, restoreRevision, reviewImport } from '../../domain/document'
import '../../styles/editor-interview.css'

export interface DocumentEditorProps {
 workspace: Workspace
 documentId: string
 onChange: (workspace:Workspace)=>void
 onInterview: (questionId?:string)=>void
 onDecision?: (decisionId:string)=>void
}

export function DocumentEditor({workspace,documentId,onChange,onInterview,onDecision}:DocumentEditorProps) {
 const document=workspace.documents.find(d=>d.id===documentId)
 const [confirm,setConfirm]=useState(false)
 const [error,setError]=useState('')
 if(!document) return <p role="alert">This document is no longer available.</p>
 const doc=document
 const completion=getCompletion(workspace,doc.id)
 const revisions=workspace.documentRevisions.filter(x=>x.documentId===doc.id).slice().reverse()
 const approved=doc.status==='approved'
 const reviewed=doc.importReviewedRevision!==null&&doc.importReviewedRevision===doc.contentRevision
 function change(operation:()=>Workspace) {
   try {onChange(operation());setError('');return true}
   catch(err){setError(err instanceof Error?err.message:'Could not update this document.');return false}
 }
 return <section className="studio-document" aria-label="Document editor">
   <header className="studio-feature-header"><div><span className="studio-eyebrow">{doc.filename} · {doc.status}</span><h2>{doc.title}</h2></div>
   {!approved&&doc.origin==='interview'&&<button type="button" onClick={()=>onInterview()}>Interview</button>}</header>
   <Tabs.Root defaultValue="preview" key={doc.id}>
    <Tabs.List aria-label="Document view" className="studio-segmented">
     <Tabs.Trigger value="preview">Preview</Tabs.Trigger><Tabs.Trigger value="edit">Edit</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="preview" className="studio-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{doc.markdown||''}</ReactMarkdown>{!doc.markdown.trim()&&<p className="studio-help">The document is empty. Edit the Markdown to add content.</p>}</Tabs.Content>
    <Tabs.Content value="edit"><label className="studio-field">Markdown<textarea className="studio-editor" value={doc.markdown} onChange={event=>change(()=>editMarkdown(workspace,doc.id,event.currentTarget.value))} spellCheck={false}/></label>{approved&&<p className="studio-help">Editing this document will revoke its approval.</p>}</Tabs.Content>
   </Tabs.Root>
   {!approved&&doc.origin==='imported'&&<label className="studio-review-check"><input type="checkbox" checked={reviewed} onChange={event=>change(()=>reviewImport(workspace,doc.id,event.currentTarget.checked))}/>I have reviewed this document and confirmed it is complete.</label>}
   {!approved&&doc.origin==='interview'&&<div className="studio-action-row">
      <button type="button" onClick={()=>{if(doc.manualEdited)setConfirm(true);else change(()=>generateMarkdown(workspace,doc.id,false))}}>Regenerate Markdown draft</button>
      {doc.manualEdited&&doc.answerRevision!==doc.generatedFromAnswerRevision&&<button type="button" onClick={()=>change(()=>markSynced(workspace,doc.id))}>Keep manual edits / Mark synced</button>}
   </div>}
   {!approved&&!completion.canApprove&&<section className="studio-completion" aria-label="Approval requirements"><h3>Before approval</h3><ul>{completion.reasons.filter(reason=>reason.code!=='not-approved').map((reason,index)=><li key={reason.code+':'+index}>{reason.message}{reason.questionId&&<button type="button" className="studio-inline-button" onClick={()=>onInterview(reason.questionId)}>Open question</button>}{reason.decisionId&&onDecision&&<button type="button" className="studio-inline-button" onClick={()=>onDecision(reason.decisionId!)}>Open decision</button>}</li>)}</ul></section>}
   <div className="studio-action-row"><button className="studio-primary" type="button" onClick={()=>change(()=>approved?reopenDocument(workspace,doc.id):approveDocument(workspace,doc.id))} disabled={!approved&&!completion.canApprove}>{approved?'Reopen':'Approve'}</button></div>
   {revisions.length>0&&<details className="studio-revisions"><summary>Previous revisions ({revisions.length})</summary><ul>{revisions.map((revision,index)=><li key={revision.id}><span>{index===0?'Latest previous version':new Date(revision.createdAt).toLocaleString()}</span><button type="button" disabled={approved} onClick={()=>change(()=>restoreRevision(workspace,doc.id,revision.id))}>Restore</button></li>)}</ul></details>}
   <p className="studio-field-error" role="status" aria-live="polite">{error}</p>
   <Dialog.Root open={confirm} onOpenChange={setConfirm}>
    <Dialog.Portal><Dialog.Overlay className="studio-dialog-overlay"/><Dialog.Content className="studio-dialog" role="alertdialog">
      <Dialog.Title>Replace manual edits?</Dialog.Title>
      <Dialog.Description>Generating a new draft will replace the current Markdown. The previous version will remain available to restore.</Dialog.Description>
      <div className="studio-action-row"><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" className="studio-primary" onClick={()=>{if(change(()=>generateMarkdown(workspace,doc.id,true)))setConfirm(false)}}>Replace draft</button></div>
    </Dialog.Content></Dialog.Portal>
   </Dialog.Root>
 </section>
}
