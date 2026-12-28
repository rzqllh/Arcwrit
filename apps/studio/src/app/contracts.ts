import type { Workspace, Decision, CustomTemplate, Document } from '../domain/schema'
export type Modal={kind:'project';item?:Workspace}|{kind:'delete-project';item:Workspace}|{kind:'decision';item?:Decision}|{kind:'delete-decision';item:Decision}|{kind:'custom';item?:CustomTemplate}|{kind:'delete-template';item:CustomTemplate}
export type ShowModal=(modal:Modal)=>void
export type Safe=(fn:()=>void)=>boolean
export type ExportDocument=Document & {eligible:boolean}
