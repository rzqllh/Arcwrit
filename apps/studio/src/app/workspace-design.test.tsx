// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it} from 'vitest'
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {App} from './App'

beforeEach(()=>window.history.replaceState(null,'','/'))
afterEach(()=>{cleanup();window.history.replaceState(null,'','/')})
it('opens project readiness from header and navigating from drawer closes context',()=>{
 render(<App/>)
 fireEvent.click(screen.getByRole('button',{name:'Open project context'}))
 const drawer=screen.getByRole('dialog',{name:'Project context'})
 expect(within(drawer).getByRole('progressbar',{name:'Project readiness'})).toBeInTheDocument()
 fireEvent.click(within(drawer).getByRole('button',{name:'Decision log'}))
 expect(screen.queryByRole('dialog',{name:'Project context'})).not.toBeInTheDocument()
 expect(screen.getByRole('heading',{name:'Decisions'})).toBeInTheDocument()
})
it('filters the real selected document navigation without mutating the checklist',()=>{
 render(<App/>)
 const nav=within(screen.getByRole('complementary',{name:'Project navigation'}))
 fireEvent.change(nav.getByRole('textbox',{name:'Filter selected documents'}),{target:{value:'PRD'}})
 expect(nav.getByRole('button',{name:'PRD.md'})).toBeInTheDocument()
 expect(nav.queryByRole('button',{name:'BRIEF.md'})).not.toBeInTheDocument()
 expect(screen.getByRole('checkbox',{name:'Include BRIEF.md'})).toBeChecked()
})
