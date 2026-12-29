// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react'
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
it('dismisses the read-only project context only after an intentional downward handle swipe',async()=>{
 render(<App/>)
 const trigger=screen.getByRole('button',{name:'Open project context'})
 fireEvent.click(trigger)
 const sheet=screen.getByRole('dialog',{name:'Project context'})
 const grip=sheet.querySelector('.context-sheet-grip')!
 expect(grip).toBeInTheDocument()
 const touch=(clientX:number,clientY:number)=>({identifier:1,clientX,clientY})
 const swipe=(clientX:number,clientY:number)=>{
  fireEvent.touchStart(grip,{touches:[touch(100,100)],changedTouches:[touch(100,100)]})
  fireEvent.touchMove(grip,{touches:[touch(clientX,clientY)],changedTouches:[touch(clientX,clientY)]})
  fireEvent.touchEnd(grip,{changedTouches:[touch(clientX,clientY)]})
 }
 swipe(100,140)
 expect(sheet).toBeInTheDocument()
 swipe(220,120)
 expect(sheet).toBeInTheDocument()
 fireEvent.touchStart(grip,{touches:[touch(100,100)],changedTouches:[touch(100,100)]})
 fireEvent.touchMove(grip,{touches:[touch(100,220)],changedTouches:[touch(100,220)]})
 fireEvent.touchCancel(grip)
 expect(sheet).toBeInTheDocument()
 expect(sheet.style.getPropertyValue('--sheet-drag-offset')).toBe('')
 swipe(100,220)
 expect(screen.queryByRole('dialog',{name:'Project context'})).not.toBeInTheDocument()
 await waitFor(()=>expect(trigger).toHaveFocus())
})
