import type { ReactNode } from 'react'
import type { Document } from '../domain/schema'
export const showStatus=(d:Document)=>({pending:'To interview',interview:'In progress',draft:'Draft',approved:'Approved'})[d.status]
export function Field({label,name,defaultValue='',multi=false,required=true}:{label:string;name:string;defaultValue?:string;multi?:boolean;required?:boolean}){return <label className="field">{label}{multi?<textarea name={name} defaultValue={defaultValue} required={required}/>:<input name={name} defaultValue={defaultValue} required={required}/>}</label>}
export function Page({title,description,children}:{title:string;description:string;children:ReactNode}){return <section className="page"><h1>{title}</h1><p className="subtle">{description}</p>{children}</section>}
