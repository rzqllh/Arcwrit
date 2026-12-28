// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useState } from 'react'
import type { Workspace, TemplateSnapshot } from '../../domain/schema'
import { createWorkspace } from '../../domain/workspace'
import { createDocument, saveAnswerDraft, commitAnswer, generateMarkdown, editMarkdown } from '../../domain/document'
import { DocumentEditor } from './DocumentEditor'

afterEach(cleanup)
const template: TemplateSnapshot = {id:'brief',title:'Brief',filename:'BRIEF.md',revision:0,questions:[{id:'q1',title:'Goal',prompt:'What goal?',options:[],example:'Example'}]}
function fixture(imported=false) {
 const w=createDocument(createWorkspace('Project','Description','lean'), template, imported?{markdown:'# Original'}:undefined)
 const id=w.documents[0].id
 return imported?w:generateMarkdown(commitAnswer(saveAnswerDraft(w,id,'q1','Initial',''),id,'q1','answered'),id,false)
}
function mount(initial:Workspace){
 function Harness(){const [workspace,setWorkspace]=useState(initial);return <DocumentEditor workspace={workspace} documentId={workspace.documents[0].id} onChange={setWorkspace} onInterview={()=>{}}/>}
 return render(<Harness/>)
}
describe('document review behavior',()=>{
 it('keeps editing when all content is removed',()=>{mount(fixture());fireEvent.mouseDown(screen.getByRole('tab',{name:'Edit'}),{button:0,ctrlKey:false});const editor=screen.getByRole('textbox',{name:'Markdown'});fireEvent.change(editor,{target:{value:''}});expect(screen.getByRole('textbox',{name:'Markdown'})).toBe(editor)})
 it('requires an explicit review for imported text and resets review on edit',()=>{mount(fixture(true));expect((screen.getByRole('button',{name:'Approve'}) as HTMLButtonElement).disabled).toBe(true);fireEvent.click(screen.getByRole('checkbox',{name:/reviewed/i}));expect((screen.getByRole('button',{name:'Approve'}) as HTMLButtonElement).disabled).toBe(false);fireEvent.mouseDown(screen.getByRole('tab',{name:'Edit'}),{button:0,ctrlKey:false});fireEvent.change(screen.getByRole('textbox',{name:'Markdown'}),{target:{value:'# Changed'}});expect((screen.getByRole('button',{name:'Approve'}) as HTMLButtonElement).disabled).toBe(true)})
 it('confirms replacement and allows restoring a previous manual revision',async()=>{const w=fixture(),id=w.documents[0].id;mount(editMarkdown(w,id,'# Manual'));fireEvent.click(screen.getByRole('button',{name:/regenerate/i}));expect(screen.getByRole('alertdialog')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Cancel'}));expect(screen.getByRole('heading',{name:'Manual'})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:/regenerate/i}));await act(async()=>fireEvent.click(screen.getByRole('button',{name:'Replace draft'})));expect(screen.getByText(/Initial/)).toBeTruthy();fireEvent.click(screen.getByText(/Previous revisions/));fireEvent.click(screen.getByRole('button',{name:/restore/i}));expect(screen.getByRole('heading',{name:'Manual'})).toBeTruthy()})
 it('can keep manual edits after revising answers instead of forcing regeneration',()=>{const w=fixture(),id=w.documents[0].id;const manual=editMarkdown(w,id,'# Keep this');mount(commitAnswer(saveAnswerDraft(manual,id,'q1','Updated',''),id,'q1','answered'));expect((screen.getByRole('button',{name:'Approve'}) as HTMLButtonElement).disabled).toBe(true);fireEvent.click(screen.getByRole('button',{name:/mark synced/i}));expect(screen.getByRole('heading',{name:'Keep this'})).toBeTruthy();expect((screen.getByRole('button',{name:'Approve'}) as HTMLButtonElement).disabled).toBe(false)})

})
