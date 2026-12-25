#!/usr/bin/env node
// Legacy direct entrypoint. Both installed commands share the canonical implementation.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { main } from './arcwrit.mjs';
export { main, parseArgs } from './arcwrit.mjs';

function isMain() {
  try { return process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return false; }
}
if (isMain()) process.exitCode = await main();
