import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const ARCHIVE = 'runtime-dependencies.tar.gz';
const MANIFEST = 'runtime-dependencies.sha256.json';
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024;
const MAX_TAR_BYTES = 256 * 1024 * 1024;
const MAX_FILE_BYTES = 64 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 8 * 1024 * 1024;
const MAX_ENTRIES = 60000;
const digestPattern = /^[0-9a-f]{64}$/;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const decoder = new TextDecoder('utf-8', { fatal: true });
const zeros = (bytes) => bytes.every((n) => n === 0);

function readRegular(file, limit) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > limit) throw new Error('Invalid runtime archive file: ' + file);
  return fs.readFileSync(file);
}
function textField(bytes) {
  const end = bytes.indexOf(0);
  if (end !== -1 && !zeros(bytes.subarray(end))) throw new Error('Invalid USTAR text field.');
  return decoder.decode(end === -1 ? bytes : bytes.subarray(0, end));
}
function octal(bytes) {
  if (bytes.some((n) => n !== 0 && n !== 32 && (n < 48 || n > 55))) throw new Error('Invalid USTAR numeric field.');
  const raw = bytes.toString('ascii').replace(/[\0 ]+$/g, '').trimStart();
  if (!/^[0-7]+$/.test(raw)) throw new Error('Invalid USTAR numeric field.');
  const result = Number.parseInt(raw, 8);
  if (!Number.isSafeInteger(result)) throw new Error('USTAR integer exceeds safe bounds.');
  return result;
}
function safeName(value, directory) {
  if (directory && value.endsWith('/')) value = value.slice(0, -1);
  const parts = value.split('/');
  if (parts[0] !== 'node_modules' || (!directory && parts.length < 2)) throw new Error('Unsafe runtime archive path: ' + value);
  for (const part of parts) {
    if (!part || part === '.' || part === '..'
      || /[\x00-\x1f\x7f<>:"\\|?*]/.test(part)
      || /[. ]$/.test(part)
      || /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part)) {
      throw new Error('Unsafe runtime archive path: ' + value);
    }
  }
  return value;
}

function parseTar(tar, fileHashes) {
  const tree = Object.create(null);
  const files = new Map();
  const archiveNames = new Set();
  const caseNames = new Map();
  let offset = 0;
  let entryCount = 0;
  let fileBytes = 0;
  let terminated = false;
  function add(name, kind) {
    const caseKey = name.normalize('NFC').toLowerCase();
    if (caseNames.has(caseKey) && caseNames.get(caseKey) !== name) throw new Error('Case-insensitive runtime archive collision: ' + name);
    caseNames.set(caseKey, name);
    if (Object.hasOwn(tree, name) && tree[name] !== kind) throw new Error('Runtime archive file/directory conflict: ' + name);
    tree[name] = kind;
  }
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (zeros(header)) {
      if (offset + 1024 > tar.length || !zeros(tar.subarray(offset))) throw new Error('Invalid USTAR end-of-archive padding.');
      terminated = true;
      break;
    }
    if (++entryCount > MAX_ENTRIES) throw new Error('Runtime archive has too many entries.');
    let checksum = 0;
    for (let i = 0; i < 512; i++) checksum += i >= 148 && i < 156 ? 32 : header[i];
    if (checksum !== octal(header.subarray(148, 156))) throw new Error('USTAR header checksum mismatch.');
    if (!header.subarray(257, 263).equals(Buffer.from('ustar\0')) || header.subarray(263, 265).toString('ascii') !== '00') throw new Error('Runtime archive must use USTAR format.');
    const type = header[156];
    const directory = type === 53;
    if (type !== 0 && type !== 48 && !directory) throw new Error('Unsupported runtime archive entry type: ' + type);
    if (!zeros(header.subarray(157, 257))) throw new Error('Runtime archive contains a link target.');
    const prefix = textField(header.subarray(345, 500));
    const base = textField(header.subarray(0, 100));
    const name = safeName(prefix ? prefix + '/' + base : base, directory);
    const folded = name.normalize('NFC').toLowerCase();
    if (archiveNames.has(folded)) throw new Error('Duplicate runtime archive entry: ' + name);
    archiveNames.add(folded);
    const size = octal(header.subarray(124, 136));
    if (size > MAX_FILE_BYTES || (directory && size !== 0)) throw new Error('Runtime archive entry exceeds file bounds.');
    const begin = offset + 512;
    const end = begin + size;
    const next = begin + Math.ceil(size / 512) * 512;
    if (end > tar.length || next > tar.length) throw new Error('Truncated runtime archive entry.');
    if (!zeros(tar.subarray(end, next))) throw new Error('Invalid USTAR entry padding.');
    const parts = name.split('/');
    for (let i = 1; i < parts.length; i++) add(parts.slice(0, i).join('/'), 'dir');
    if (directory) {
      add(name, 'dir');
    } else {
      const data = tar.subarray(begin, end);
      const fileHash = sha(data);
      if (!Object.hasOwn(fileHashes, name) || fileHashes[name] !== fileHash) throw new Error('Runtime archive file checksum mismatch: ' + name);
      add(name, 'sha256:' + fileHash);
      files.set(name, data);
      fileBytes += size;
    }
    offset = next;
  }
  if (!terminated) throw new Error('Runtime archive lacks a complete USTAR end marker.');
  if (!files.size || files.size !== Object.keys(fileHashes).length) throw new Error('Runtime archive file inventory mismatch.');
  return { tree, files, fileBytes };
}

/** Validates the full archive, before any target directory is changed. */
export function loadRuntimeArchive(openspecRoot) {
  const archivePath = path.join(openspecRoot, ARCHIVE);
  const manifestPath = path.join(openspecRoot, MANIFEST);
  const present = (name) => { try { fs.lstatSync(name); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; } };
  const hasArchive = present(archivePath);
  const hasManifest = present(manifestPath);
  if (!hasArchive && !hasManifest) return null;
  if (!hasArchive || !hasManifest) throw new Error('Runtime archive and checksum manifest must be bundled together.');
  const compressed = readRegular(archivePath, MAX_ARCHIVE_BYTES);
  const manifest = JSON.parse(readRegular(manifestPath, MAX_MANIFEST_BYTES).toString('utf8'));
  if (typeof manifest !== 'object' || !manifest || !digestPattern.test(manifest.archiveSha256 ?? '')
    || typeof manifest.files !== 'object' || !manifest.files || Array.isArray(manifest.files)
    || Object.keys(manifest.files).length > MAX_ENTRIES
    || !Number.isSafeInteger(manifest.uncompressedBytes) || manifest.uncompressedBytes < 0 || manifest.uncompressedBytes > MAX_TAR_BYTES) throw new Error('Invalid runtime archive checksum manifest.');
  for (const [name, value] of Object.entries(manifest.files)) {
    safeName(name, false);
    if (!digestPattern.test(value)) throw new Error('Invalid file checksum: ' + name);
  }
  if (sha(compressed) !== manifest.archiveSha256) throw new Error('Runtime compressed archive checksum mismatch.');
  const tar = gunzipSync(compressed, { maxOutputLength: MAX_TAR_BYTES });
  if (tar.length !== manifest.uncompressedBytes) throw new Error('Runtime archive uncompressed size mismatch.');
  return parseTar(tar, manifest.files);
}

/** Destination must be a fresh, privately staged resource directory. Never
 * extracts into an existing project tree or uses executable tar utilities. */
export function extractRuntimeArchive(openspecRoot, archive) {
  fs.mkdirSync(path.join(openspecRoot, 'node_modules'));
  const dirs = Object.entries(archive.tree).filter(([, kind]) => kind === 'dir').map(([name]) => name).sort((a, b) => a.split('/').length - b.split('/').length);
  for (const dir of dirs) {
    if (dir !== 'node_modules') fs.mkdirSync(path.join(openspecRoot, ...dir.split('/')));
  }
  for (const [name, bytes] of archive.files) {
    const dest = path.join(openspecRoot, ...name.split('/'));
    fs.writeFileSync(dest, bytes, { flag: 'wx' });
  }
}
