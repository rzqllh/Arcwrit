// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { App } from './App'

beforeEach(()=>window.history.replaceState(null,'','/'))
afterEach(()=>{cleanup();window.history.replaceState(null,'','/')})
function restore(path:string){act(()=>{window.history.replaceState(null,'',path);window.dispatchEvent(new PopStateEvent('popstate'))})}
it('addresses each view and opens exact interview questions while retaining drafts on history navigation',()=>{
 render(<App/>)
 const initial=location.pathname
 expect(initial).toMatch(/^\/projects\/[^/]+\/checklist$/)
 fireEvent.click(screen.getByRole('button',{name:'Start interview'}))
 const first=location.pathname
 expect(first).toMatch(/\/interview\/[^/]+\/[^/]+$/)
 fireEvent.change(screen.getByRole('textbox',{name:'Answer'}),{target:{value:'Uncommitted but retained'}})
 fireEvent.click(screen.getByRole('button',{name:'Next question'}))
 const second=location.pathname
 expect(second).not.toBe(first)
 restore(first)
 expect(screen.getByRole('textbox',{name:'Answer'})).toHaveValue('Uncommitted but retained')
 restore(second)
 expect(screen.getByRole('textbox',{name:'Answer'})).not.toHaveValue('Uncommitted but retained')
 restore(initial)
 expect(screen.getByRole('heading',{name:'Choose your documents'})).toBeInTheDocument()
 fireEvent.click(within(screen.getByRole('complementary',{name:'Project navigation'})).getByRole('button',{name:'Export'}))
 expect(location.pathname).toMatch(/\/export$/)
 expect(screen.getByRole('button',{name:'Download ZIP'})).toBeDisabled()
})
it('recovers impossible project or document deep links to an available page',()=>{
 render(<App/>)
 const initial=location.pathname
 restore('/projects/foreign/checklist')
 expect(location.pathname).toBe('/projects')
 expect(screen.getByRole('heading',{name:'Projects'})).toBeInTheDocument()
 restore(initial.replace('/checklist','/documents/foreign'))
 expect(location.pathname).toBe(initial.replace('/checklist','/documents'))
 expect(screen.getByRole('heading',{name:'Documents'})).toBeInTheDocument()
})
it('keeps selected workspace context when opening the global projects list',()=>{
 render(<App/>)
 fireEvent.click(screen.getByRole('button',{name:'Projects'}))
 fireEvent.click(screen.getByRole('button',{name:'New project'}))
 const dialog=screen.getByRole('dialog')
 fireEvent.change(within(dialog).getByLabelText('Project name'),{target:{value:'Second workspace'}})
 fireEvent.change(within(dialog).getByLabelText('Description'),{target:{value:'Separate context'}})
 fireEvent.submit(within(dialog).getByRole('button',{name:'Create project'}).closest('form')!)
 const secondRoot=location.pathname.replace('/checklist','')
 fireEvent.click(screen.getByRole('button',{name:'Projects'}))
 fireEvent.click(screen.getByRole('button',{name:'Settings'}))
 expect(location.pathname).toBe(secondRoot+'/settings')
 expect(screen.getByRole('button',{name:'Second workspace'})).toBeInTheDocument()
})
it('resumes the previous document when returning to Interview from Documents',()=>{
 render(<App/>)
 const nav=within(screen.getByRole('complementary',{name:'Project navigation'}))
 fireEvent.click(nav.getByRole('button',{name:'PRD.md'}))
 const original=location.pathname.split('/').slice(0,-1).join('/')
 fireEvent.click(nav.getByRole('button',{name:'Documents'}))
 fireEvent.click(nav.getByRole('button',{name:'Interview'}))
 expect(location.pathname.split('/').slice(0,-1).join('/')).toBe(original)
})
it('can resolve a linked decision from a skipped document without making it exportable',()=>{
 render(<App/>)
 fireEvent.click(screen.getByRole('button',{name:'Start interview'}))
 fireEvent.click(screen.getByRole('button',{name:'Decide later'}))
 const nav=within(screen.getByRole('complementary',{name:'Project navigation'}))
 fireEvent.click(nav.getByRole('button',{name:'Checklist'}))
 fireEvent.click(screen.getByRole('checkbox',{name:'Include BRIEF.md'}))
 fireEvent.click(nav.getByRole('button',{name:'Decisions'}))
 fireEvent.click(screen.getByRole('button',{name:'Resolve'}))
 expect(location.pathname).toMatch(/\/interview\//)
 expect(screen.getByRole('textbox',{name:'Answer'})).toBeInTheDocument()
 fireEvent.click(nav.getByRole('button',{name:'Export'}))
 expect(screen.queryByRole('checkbox',{name:'Export BRIEF.md'})).not.toBeInTheDocument()
})
