
import { Page } from '../../app/ui'
export function SettingsPage({theme,setTheme,accent,setAccent,density,setDensity,backup}:{theme:string;setTheme:(v:string)=>void;accent:string;setAccent:(v:string)=>void;density:string;setDensity:(v:string)=>void;backup:()=>void}){
 return <Page title="Settings" description="Personalize the workspace. Backup JSON retains editable project data."><div className="settings-list"><label className="field">Theme<select value={theme} onChange={e=>setTheme(e.target.value)}><option>light</option><option>dark</option></select></label><label className="field">Accent<select value={accent} onChange={e=>setAccent(e.target.value)}><option>green</option><option>indigo</option><option>terracotta</option></select></label><label className="field">Density<select value={density} onChange={e=>setDensity(e.target.value)}><option>comfortable</option><option>compact</option></select></label></div><button onClick={backup}>Backup workspace JSON</button></Page>
}
