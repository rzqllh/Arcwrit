// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { useState } from 'react'
import '@testing-library/jest-dom/vitest'
import { createDocument } from '../../domain/document'
import { createWorkspace } from '../../domain/workspace'
import { InterviewPanel } from './InterviewPanel'
afterEach(cleanup)
it('preserves uncommitted answer drafts across question and view navigation',()=>{
 const initial=createDocument(createWorkspace('Project','Description','lean'),{id:'brief',title:'Brief',filename:'BRIEF.md',revision:0,questions:[{id:'q1',title:'Problem',prompt:'What problem?',options:[],example:'Example response'},{id:'q2',title:'Goal',prompt:'What goal?',options:[],example:'Second example'}]})
 function Harness(){const [w,setW]=useState(initial);const [view,setView]=useState(true);return <><button onClick={()=>setView(!view)}>Toggle view</button>{view&&<InterviewPanel workspace={w} documentId={w.documents[0].id} onChange={setW} onReview={()=>setView(false)}/>}</>}
 render(<Harness/>)
 fireEvent.change(screen.getByRole('textbox',{name:'Answer'}),{target:{value:'Draft not committed'}})
 fireEvent.change(screen.getByRole('textbox',{name:'Reason (optional)'}),{target:{value:'My rationale'}})
 fireEvent.click(screen.getByRole('button',{name:'Next question'}))
 fireEvent.click(screen.getByRole('button',{name:'Previous question'}))
 expect((screen.getByRole('textbox',{name:'Answer'}) as HTMLTextAreaElement).value).toBe('Draft not committed')
 fireEvent.click(screen.getByRole('button',{name:'Toggle view'}));fireEvent.click(screen.getByRole('button',{name:'Toggle view'}))
 expect((screen.getByRole('textbox',{name:'Reason (optional)'}) as HTMLTextAreaElement).value).toBe('My rationale')
})
it('uses an example only as an editable unconfirmed answer',()=>{
 const initial=createDocument(createWorkspace('Project','Description','lean'),{id:'brief',title:'Brief',filename:'BRIEF.md',revision:0,questions:[{id:'q1',title:'Problem',prompt:'What problem?',options:[],example:'Example response'}]})
 function Harness(){const [w,setW]=useState(initial);return <InterviewPanel workspace={w} documentId={w.documents[0].id} onChange={setW} onReview={()=>{}}/>}
 render(<Harness/>)
 fireEvent.click(screen.getByRole('button',{name:'Use example'}))
 expect(screen.getByRole('textbox',{name:'Answer'})).toHaveValue('Example response')
 expect(screen.getByText('0 of 1 answered')).toBeInTheDocument()
 expect(screen.getByText('Draft saved. Submit to confirm your answer.')).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'Use example'})).toBeDisabled()
 fireEvent.change(screen.getByRole('textbox',{name:'Answer'}),{target:{value:'My answer'}})
 expect(screen.getByRole('button',{name:'Use example'})).toBeDisabled()
 expect(screen.getByRole('textbox',{name:'Answer'})).toHaveValue('My answer')
})
