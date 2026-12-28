import { useState } from 'react'
import * as RadioGroup from '@radix-ui/react-radio-group'
import { commitAnswer, generateMarkdown, saveAnswerDraft } from '../../domain/document'
import type { Workspace } from '../../domain/schema'
import '../../styles/editor-interview.css'

export interface InterviewPanelProps {
 workspace: Workspace
 documentId: string
 questionId?: string
 onQuestionChange?:(id:string)=>void
 onChange:(workspace:Workspace)=>void
 onReview:()=>void
}
export function InterviewPanel({workspace,documentId,onChange,onReview,questionId,onQuestionChange}:InterviewPanelProps){
 const document=workspace.documents.find(d=>d.id===documentId)
 const [currentId,setCurrentId]=useState(questionId)
 const [error,setError]=useState('')
 if(!document)return <p role="alert">This document is no longer available.</p>
 const doc=document
 const questions=doc.templateSnapshot.questions
 const currentIndex=Math.max(0,questions.findIndex(q=>q.id===(onQuestionChange?questionId:currentId)))
 const q=questions[currentIndex]
 if(!q)return <section className="studio-document"><p>This document does not need an interview.</p><button onClick={onReview}>Review document</button></section>
 const answer=workspace.answers.find(a=>a.documentId===doc.id&&a.questionId===q.id)
 const text=answer?.draftText??answer?.committed.text??''
 const reason=answer?.draftReason??answer?.committed.reason??''
 const answered=workspace.answers.filter(a=>a.documentId===doc.id&&a.committed.kind==='answered').length
 function process(operation:()=>Workspace){try{onChange(operation());setError('');return true}catch(err){setError(err instanceof Error?err.message:'Could not save answer.');return false}}
 function save(nextText:string,nextReason:string){process(()=>saveAnswerDraft(workspace,doc.id,q.id,nextText,nextReason))}
 function move(index:number){if(questions[index]){if(onQuestionChange)onQuestionChange(questions[index].id);else setCurrentId(questions[index].id);setError('')}}
 function commit(kind:'answered'|'deferred'){if(process(()=>commitAnswer(workspace,doc.id,q.id,kind))&&currentIndex<questions.length-1)move(currentIndex+1)}
 function review(){if(doc.manualEdited){onReview();return}if(process(()=>generateMarkdown(workspace,doc.id,false)))onReview()}
 return <section className="studio-document studio-interview" aria-label="Interview">
   <header className="studio-feature-header"><div><span className="studio-eyebrow">{doc.filename} · Question {currentIndex+1} of {questions.length}</span><h2>{q.title}</h2></div><button type="button" onClick={onReview}>Review document</button></header>
   <progress aria-label="Questions answered" max={questions.length} value={answered}/><p className="studio-help">{answered} of {questions.length} answered</p>
   <nav className="studio-question-nav" aria-label="Questions">{questions.map((question,index)=><button type="button" key={question.id} aria-current={index===currentIndex?'step':undefined} onClick={()=>move(index)}>{index+1}</button>)}</nav>
   <p className="studio-prompt">{q.prompt}</p>
   {q.example&&<details className="studio-example" open><summary>Example answer</summary><p>{q.example}</p><button type="button" disabled={!!text.trim()} onClick={()=>save(q.example,reason)}>Use example</button></details>}
   {q.options.length>0&&<RadioGroup.Root value={q.options.includes(text)?text:''} onValueChange={value=>save(value,reason)} aria-label="Suggested answers" className="studio-options">{q.options.map((option,index)=><label key={option}><RadioGroup.Item className="studio-radio" value={option} id={q.id+'-option-'+index}><RadioGroup.Indicator>●</RadioGroup.Indicator></RadioGroup.Item>{option}</label>)}</RadioGroup.Root>}
   <label className="studio-field">Answer<textarea value={text} onChange={event=>save(event.currentTarget.value,reason)} rows={5}/></label>
   <label className="studio-field">Reason (optional)<textarea value={reason} onChange={event=>save(text,event.currentTarget.value)} rows={2}/></label>
   <span className="studio-help">{answer?.draftDirty?'Draft saved. Submit to confirm your answer.':answer?.committed.kind==='deferred'?'Decision deferred.':answer?.committed.kind==='answered'?'Answer confirmed.':'Answer not confirmed.'}</span>
   <div className="studio-action-row"><button className="studio-primary" type="button" disabled={!text.trim()} onClick={()=>commit('answered')}>Confirm answer</button><button type="button" onClick={()=>commit('deferred')}>Decide later</button></div>
   <div className="studio-action-row"><button type="button" disabled={currentIndex===0} onClick={()=>move(currentIndex-1)}>Previous question</button><button type="button" disabled={currentIndex===questions.length-1} onClick={()=>move(currentIndex+1)}>Next question</button><button type="button" onClick={review}>{doc.manualEdited?'Review manual draft':'Generate Markdown draft'}</button></div>
   <p role="status" aria-live="polite" className="studio-field-error">{error}</p>
 </section>
}
