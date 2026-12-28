import type { CatalogTemplate } from './index'
import type { CustomTemplate, TemplateSnapshot } from '../domain/schema'
export const snapshot=(t:CatalogTemplate):TemplateSnapshot=>({id:t.key,title:t.name,filename:t.file,revision:0,questions:t.qs.map(q=>({...q,options:[...q.options]}))})
export const customSnapshot=(t:CustomTemplate):TemplateSnapshot=>({id:t.id,title:t.title,filename:t.filename,revision:t.revision,questions:t.questions})
