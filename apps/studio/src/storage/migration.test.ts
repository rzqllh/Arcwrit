import { describe, expect, it } from 'vitest'
import { normalizeBackup, normalizeLegacy, serializeBackup } from './migration'
import { WorkspaceSchema } from '../domain/schema'

const date = '2026-12-28T00:00:00.000Z'
const legacyProject = {
  id: 'old-project', name: 'Fieldnotes', idea: 'Client feedback', preset: 'app', created: date,
  docs: [
    { id: 'brief-old', key: 'brief', name: 'Brief', file: 'BRIEF.md', text: '# Brief\nOriginal', answers: { 0: {kind:'answer',text:'Problem',reason:'Evidence'}, 1: {kind:'deferred'} },status:'approved' },
    { id: 'custom-a', key:'custom', name:'Custom A',file:'A.md',questions:[{title:'Question 1',prompt:'First?',options:[]}],answers:{},text:'',status:'pending' },
    { id: 'custom-b', key:'custom', name:'Custom B',file:'B.md',questions:[{title:'Question 1',prompt:'Second?',options:[]}],answers:{},text:'',status:'pending' },
    { id: 'imported',key:'custom',name:'Imported',file:'IMPORTED.md',answers:{},text:'# Imported\nOriginal text',status:'draft' },
  ],
  decisions:[{id:'old-decision',title:'A decision',detail:'A detail',state:'open',doc:'brief-old'}],
  parked:{research:{id:'parked',key:'research',name:'Research',file:'RESEARCH.md',answers:{},text:'',status:'pending'}},
  exportSelection:['brief-old']
}

describe('legacy and versioned backups', () => {
  it('keeps markdown, answers, linked decisions, distinct custom docs and parked documents', () => {
    const result = normalizeBackup(JSON.stringify(legacyProject))
    expect(result.ok).toBe(true)
    if (!result.ok) throw Error(result.error)
    const w = result.workspace
    expect(WorkspaceSchema.safeParse(w).success).toBe(true)
    expect(w.documents).toHaveLength(5)
    expect(new Set(w.documents.map(d => d.id)).size).toBe(5)
    expect(w.documents[0]).toMatchObject({status:'draft',markdown:'# Brief\nOriginal',manualEdited:true,approvedRevision:null})
    expect(w.answers.find(a => a.questionId === 'brief-1')?.committed).toEqual({kind:'answered',text:'Problem',reason:'Evidence'})
    expect(w.decisions.some(d => d.source === 'interview' && d.questionId === 'brief-2' && d.state === 'open')).toBe(true)
    expect(w.decisions.some(d => d.source === 'manual' && d.documentId === w.documents[0]?.id)).toBe(true)
    expect(w.documents.find(d => d.title === 'Imported')).toMatchObject({origin:'imported',status:'draft',importReviewedRevision:null})
    expect(w.documents.find(d => d.title === 'Research')?.included).toBe(false)
    expect(w.customTemplates).toHaveLength(2)
    expect(new Set(w.customTemplates.map(t=>t.id)).size).toBe(2)
    expect(result.raw).toBe(JSON.stringify(legacyProject))
  })
  it('roundtrips a full versioned workspace and rejects duplicate fingerprints and unsupported versions', () => {
    const legacy = normalizeBackup(JSON.stringify(legacyProject))
    if (!legacy.ok) throw Error(legacy.error)
    const raw = JSON.stringify(legacy.workspace)
    const restored = normalizeBackup(raw)
    if (!restored.ok) throw Error(restored.error)
    expect(restored.workspace).toEqual(legacy.workspace)
    expect(normalizeBackup(raw, [restored.fingerprint]).ok).toBe(false)
    expect(normalizeBackup(JSON.stringify({...legacy.workspace,schemaVersion:99})).ok).toBe(false)
  })
  it('migrates a V1 project without changing its Markdown and retains a legacy UX mapping', () => {
    const raw = JSON.stringify({projects:[{id:'old',name:'Legacy',idea:'Idea',docs:[{id:'doc',key:'ux',name:'User flow',text:'# UX',status:'approved'}],decisions:[{id:'v1-open',title:'Unlinked',detail:'No document',doc:'',state:'open'}]}]})
    const result = normalizeLegacy(raw)
    if (!result.ok) throw Error(result.error)
    expect(result.workspaces[0]?.documents[0]).toMatchObject({origin:'imported',status:'draft',markdown:'# UX',filename:'APP-FLOW.md'})
    expect(result.workspaces[0]?.decisions[0]?.documentId).toBeNull()
    expect(normalizeLegacy(raw,[result.fingerprint]).ok).toBe(false)
  })
  it('preserves versioned approval markers, snapshots and draft state in a full backup', () => {
    const input = normalizeBackup(JSON.stringify(legacyProject))
    if (!input.ok) throw Error(input.error)
    const workspace = input.workspace
    const imported = workspace.documents.find(d => d.origin==='imported')!
    imported.status='approved'
    imported.approvedRevision=imported.contentRevision
    imported.approvedAnswerRevision=imported.answerRevision
    imported.importReviewedRevision=imported.contentRevision
    workspace.documentRevisions.push({id:'11111111-1111-4111-8111-111111111111',documentId:imported.id,markdown:'# Before',contentRevision:0,createdAt:date,reason:'regenerate'})
    workspace.answers[0]!.draftText='Unsaved draft'
    workspace.answers[0]!.draftDirty=true
    workspace.exportExcludedIds=[imported.id]
    const result=normalizeBackup(serializeBackup(workspace))
    expect(result.ok).toBe(true)
    if(!result.ok) throw Error(result.error)
    expect(result.workspace).toEqual(workspace)
  })
  it('returns stable identifiers and fingerprint when JSON whitespace or key order changes', () => {
    const first=normalizeBackup(JSON.stringify(legacyProject))
    const second=normalizeBackup(JSON.stringify(legacyProject,null,2))
    if(!first.ok||!second.ok) throw Error('Unexpected invalid fixture')
    expect(second.fingerprint).toBe(first.fingerprint)
    expect(second.workspace).toEqual(first.workspace)
  })
  it('rejects malformed records with recoverable original input', () => {
    for(const project of [
      {...legacyProject,name:'   '},
      {...legacyProject,docs:null},
      {...legacyProject,docs:[{...legacyProject.docs[0],text:undefined}]},
      {...legacyProject,docs:[{...legacyProject.docs[0],answers:{99:{kind:'answer',text:'lost'}}}]},
      {...legacyProject,decisions:[{...legacyProject.decisions[0],doc:'missing'}]},
    ]) {
      const raw = JSON.stringify(project)
      const result = normalizeBackup(raw)
      expect(result).toMatchObject({ok:false,raw})
    }
  })
  it('deduplicates identical restored parked docs but rejects conflicting records', () => {
    const d = legacyProject.docs[0]!
    const result = normalizeBackup(JSON.stringify({...legacyProject,parked:{brief:d}}))
    if (!result.ok) throw Error(result.error)
    expect(result.workspace.documents).toHaveLength(4)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(normalizeBackup(JSON.stringify({...legacyProject,parked:{brief:{...d,text:'conflict'}}})).ok).toBe(false)
  })
})
