import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App,demo } from './app/App'
import { ErrorBoundary } from './app/ErrorBoundary'
import { startDurable } from './storage/durable'
const root=document.getElementById('root')
if(!root)throw new Error('Missing application root')
const ui=createRoot(root)
ui.render(<p role="status">Opening workspace…</p>)
void startDurable(demo).then(repository=>{
 ui.render(<StrictMode><ErrorBoundary><App persistent={repository}/></ErrorBoundary></StrictMode>)
 window.addEventListener('pagehide',()=>{void repository.flush().catch(()=>undefined)})
 window.addEventListener('beforeunload',event=>{if(repository.state!=='saved'){event.preventDefault();event.returnValue=''}})
}).catch(error=>ui.render(<main role="alert"><h1>Workspace could not be opened</h1><p>{String(error)}</p><p>Existing browser data was not removed. Try again or recover the original backup.</p><button onClick={()=>location.reload()}>Try again</button></main>))
if(import.meta.env.PROD&&'serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js')
