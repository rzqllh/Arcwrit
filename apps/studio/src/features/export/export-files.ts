import JSZip from 'jszip'

export type ExportDocument = {
  id: string
  filename: string
  markdown: string
  eligible: boolean
  included: boolean
}

export type ExportEntry = { path: string; content: string }
export type SecretWarning = 'openai-key' | 'github-token' | 'aws-access-key' | 'jwt'

const ROOT_FILES = new Set(['AGENTS', 'README', 'CONTRIBUTING', 'CHANGELOG'])
const RESERVED_NAME = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i

export function selectExportable(docs: readonly ExportDocument[], excludedIds: readonly string[]): ExportDocument[] {
  const excluded = new Set(excludedIds)
  return docs.filter((doc) => doc.eligible && doc.included && !excluded.has(doc.id))
}

function cleanBase(filename: string): string {
  const segment = filename.normalize('NFC').split(/[\\/]/).at(-1) ?? ''
  const characters = Array.from(segment, (character) => {
    const code = character.codePointAt(0) ?? 0
    return code < 32 || (code >= 127 && code <= 159) || /[<>:"|?*]/.test(character) ? '-' : character
  }).join('')
  const base = characters.trim().replace(/[. ]+$/g, '').replace(/\.md$/i, '').trim().replace(/[. ]+$/g, '') || 'DOCUMENT'
  const safeBase = RESERVED_NAME.test(base) ? `_${base}` : base
  return Array.from(safeBase).slice(0, 100).join('').replace(/[. ]+$/g, '') || 'DOCUMENT'
}

export function buildExportEntries(docs: readonly ExportDocument[], excludedIds: readonly string[]): ExportEntry[] {
  const used = new Set<string>()
  return selectExportable(docs, excludedIds).map((doc) => {
    const safeBase = cleanBase(doc.filename)
    const rootFile = ROOT_FILES.has(safeBase.toUpperCase())
    const base = rootFile ? safeBase.toUpperCase() : safeBase
    const directory = rootFile ? '' : 'docs/'
    let path = `${directory}${base}.md`
    for (let index = 2; used.has(path.toLowerCase()); index += 1) {
      path = `${directory}${base}-${index}.md`
    }
    used.add(path.toLowerCase())
    return { path, content: doc.markdown }
  })
}

const SECRET_PATTERNS: ReadonlyArray<readonly [SecretWarning, RegExp]> = [
  ['openai-key', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['github-token', /\bghp_[A-Za-z0-9]{20,}\b/],
  ['aws-access-key', /\bAKIA[A-Z0-9]{16}\b/],
  ['jwt', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/],
]

export function detectSecretWarnings(markdown: string): SecretWarning[] {
  return SECRET_PATTERNS.filter(([, pattern]) => pattern.test(markdown)).map(([warning]) => warning)
}

export async function createZip(docs: readonly ExportDocument[], excludedIds: readonly string[]): Promise<Uint8Array> {
  const entries = buildExportEntries(docs, excludedIds)
  if (entries.length === 0) throw new Error('No completed documents selected')
  const zip = new JSZip()
  for (const {path, content} of entries) zip.file(path, content, {createFolders: false})
  return zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'})
}
