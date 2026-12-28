// @vitest-environment jsdom
import { describe,it,expect,afterEach,beforeEach } from 'vitest'
import { render,screen,within,fireEvent,cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { App } from './App'
beforeEach(()=>window.history.replaceState(null,'','/'))
afterEach(()=>{cleanup();window.history.replaceState(null,'','/')})
describe('F1 workspace UI',()=>{
 it('shows the demo checklist and prevents incomplete exports',()=>{
  render(<App/>)
  expect(screen.getByText('Demo project')).toBeInTheDocument()
  expect(screen.getByRole('checkbox',{name:'Include BRIEF.md'})).toBeChecked()
  fireEvent.click(within(screen.getByRole('complementary',{name:'Project navigation'})).getByRole('button',{name:'Export'}))
  expect(screen.getByRole('checkbox',{name:'Export BRIEF.md'})).toBeDisabled()
  expect(screen.getByRole('button',{name:'Download ZIP'})).toBeDisabled()
 })
 it('rejects whitespace project names with visible feedback, not a crash',()=>{
  render(<App/>)
  fireEvent.click(screen.getByRole('button',{name:'Projects'}))
  fireEvent.click(screen.getByRole('button',{name:'New project'}))
  const dialog=screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText('Project name'),{target:{value:'   '}})
  fireEvent.change(within(dialog).getByLabelText('Description'),{target:{value:'Idea'}})
  fireEvent.submit(within(dialog).getByRole('button',{name:'Create project'}).closest('form')!)
  expect(within(dialog).getByRole('alert')).not.toBeEmptyDOMElement()
 })
 it('edits an interview-linked decision without losing the document link',()=>{
  render(<App/>)
  fireEvent.click(screen.getByRole('button',{name:'Start interview'}))
  fireEvent.click(screen.getByRole('button',{name:'Decide later'}))
  fireEvent.click(within(screen.getByRole('complementary',{name:'Project navigation'})).getByRole('button',{name:'Decisions'}))
  fireEvent.click(screen.getByRole('button',{name:'Edit'}))
  const dialog=screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText('Decision title'),{target:{value:'Clarify problem'}})
  fireEvent.submit(within(dialog).getByRole('button',{name:'Save'}).closest('form')!)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading',{name:'Clarify problem'})).toBeInTheDocument()
  expect(screen.getAllByText('BRIEF.md').length).toBeGreaterThan(1)
 })
})
