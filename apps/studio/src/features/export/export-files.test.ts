import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { buildExportEntries, createZip, detectSecretWarnings, selectExportable } from './export-files'

const doc = (id: string, filename = `${id}.md`, eligible = true, included = true) => ({
  id, filename, markdown: `# ${id}\n\nOriginal body.\n`, eligible, included,
})

describe('approved document export', () => {
  it('excludes incomplete, parked and opted-out documents while selecting newly eligible documents', () => {
    const first = doc('approved')
    const docs = [first, doc('draft', 'draft.md', false), doc('parked', 'parked.md', true, false), doc('optout')]
    expect(selectExportable(docs, ['optout'])).toEqual([first])
    const nowApproved = doc('new')
    expect(selectExportable([...docs, nowApproved], ['optout'])).toEqual([first, nowApproved])
  })
  it('preserves approved Markdown exactly and assigns only four root filenames', () => {
    const docs = ['agents', 'Readme', 'CONTRIBUTING', 'CHANGELOG', 'DECISIONS'].map((name) => doc(name))
    expect(buildExportEntries(docs, [])).toEqual([
      {path: 'AGENTS.md', content: docs[0]!.markdown},
      {path: 'README.md', content: docs[1]!.markdown},
      {path: 'CONTRIBUTING.md', content: docs[2]!.markdown},
      {path: 'CHANGELOG.md', content: docs[3]!.markdown},
      {path: 'docs/DECISIONS.md', content: docs[4]!.markdown},
    ])
  })
  it('normalizes path traversal, malformed names and controls and disambiguates case-insensitive collisions', () => {
    const docs = [doc('a','../../README.md'), doc('b','C:\\temp\\readme.MD'), doc('c','../report.md'), doc('d','report.MD'), doc('e','report-2.md'), doc('f','bad\u0000:?.md. '), doc('g','...')]
    const paths = buildExportEntries(docs, []).map((entry) => entry.path)
    expect(paths.slice(0,5)).toEqual(['README.md','README-2.md','docs/report.md','docs/report-2.md','docs/report-2-2.md'])
    expect(paths[5]).toBe('docs/bad---.md')
    expect(paths[6]).toBe('docs/DOCUMENT.md')
    expect(new Set(paths.map((p)=>p.toLowerCase())).size).toBe(paths.length)
  })
  it('neutralizes all Windows reserved base names even when followed by another extension', () => {
    const names = ['CON','PRN','AUX','NUL', ...Array.from({length:9},(_,i)=>`COM${i+1}`), ...Array.from({length:9},(_,i)=>`LPT${i+1}`)]
    const paths = buildExportEntries(names.map((name)=>doc(name, `${name.toLowerCase()}.txt.md`)), []).map((entry)=>entry.path)
    expect(paths).toEqual(names.map((name)=>`docs/_${name.toLowerCase()}.txt.md`))
  })
  it('ZIP contains only selected completed Markdown, never folder entries or auxiliary files', async () => {
    const docs = [doc('a','PRD.md'), doc('b','README.md'), doc('c','DRAFT.md',false), doc('d','OPT-OUT.md'), doc('e','PARKED.md',true,false)]
    const zip = await JSZip.loadAsync(await createZip(docs, ['d']))
    expect(Object.keys(zip.files)).toEqual(['docs/PRD.md', 'README.md'])
    expect(await zip.file('docs/PRD.md')!.async('string')).toBe(docs[0]!.markdown)
    expect(await zip.file('README.md')!.async('string')).toBe(docs[1]!.markdown)
  })
  it('rejects an empty eligible selection', async () => {
    await expect(createZip([doc('draft','DRAFT.md',false)], [])).rejects.toThrow('No completed documents selected')
  })
})

describe('secret warnings', () => {
  it('returns unique type labels rather than matched values and does not prohibit archive creation', async () => {
    const markdown = ['sk-'+'x'.repeat(24), 'ghp_'+'y'.repeat(36), 'AKIA'+'Z'.repeat(16), 'eyJ'+'a'.repeat(12)+'.'+'b'.repeat(15)+'.'+'c'.repeat(16)].join(' ')
    expect(detectSecretWarnings(markdown)).toEqual(['openai-key','github-token','aws-access-key','jwt'])
    expect(detectSecretWarnings(`${markdown} ${markdown}`)).toEqual(detectSecretWarnings(markdown))
    expect(detectSecretWarnings('API key: sk-...; AWS key: AKIA...; token placeholder')).toEqual([])
    await expect(createZip([{...doc('a'), markdown}], [])).resolves.toBeInstanceOf(Uint8Array)
  })
})
