#!/usr/bin/env node
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { AGENTS, detectAgents, normalizeAgents, runOperation } from '../lib/install.mjs';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const usage = `Arcwrit skills installer

Usage:
  arcwrit [install|update|status|uninstall] --scope project|global --agents codex,gemini [--dry-run]
  arcwrit [install|update|status|uninstall]   # interactive selection in a terminal
  arcwrit --help

  rangkai remains a compatible command alias.

Only selected skill/resource directories are managed. Shared roots may
also be discovered by other agents. No project configuration is edited.
Update uses the version of the package you invoke, without downloading
or executing an additional updater.

Agents:
${AGENTS.map(a => '  ' + a.id.padEnd(14) + a.label).join('\n')}
`;

export function parseArgs(args) {
  const config = { operation: 'install', dryRun: false };
  let commandSeen = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--dry-run') { config.dryRun = true; continue; }
    if (arg === '--scope' || arg === '--agents') {
      const key = arg.slice(2);
      if (Object.hasOwn(config, key)) throw new Error('Repeated option: ' + arg);
      if (!args[i + 1] || args[i + 1].startsWith('-')) throw new Error('Missing value for ' + arg);
      config[key] = args[++i];
      continue;
    }
    if (!commandSeen && ['install', 'update', 'status', 'uninstall', 'remove'].includes(arg)) {
      config.operation = arg === 'remove' ? 'uninstall' : arg;
      commandSeen = true;
      continue;
    }
    throw new Error('Unknown argument: ' + arg);
  }
  return config;
}

async function choose(config) {
  if (config.scope && config.agents) return config;
  if (!stdin.isTTY || !stdout.isTTY) throw new Error('Non-interactive usage requires explicit --scope and --agents. Use --help.');
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    while (!config.scope) {
      const value = (await prompt.question('Install scope (project/global): ')).trim().toLowerCase();
      if (['project', 'global'].includes(value)) config.scope = value;
      else stdout.write('Choose project or global.\n');
    }
    if (!config.agents) {
      const detected = detectAgents(config.scope);
      if (detected.length) stdout.write('Existing config directories: ' + detected.join(', ') + ' (suggestions only).\n');
      stdout.write(AGENTS.map(a => a.id + ' (' + a.label + ')').join(', ') + '\n');
    }
    while (!config.agents) {
      const value = await prompt.question('Agents (comma-separated IDs): ');
      try { config.agents = normalizeAgents(value); }
      catch (error) { stdout.write(error.message + '\n'); }
    }
  } finally { prompt.close(); }
  return config;
}

export async function main(args = process.argv.slice(2)) {
  try {
    const config = parseArgs(args);
    if (config.help) { stdout.write(usage); return 0; }
    await choose(config);
    const rows = runOperation({ ...config, packageRoot });
    const prefix = config.dryRun ? 'DRY RUN — no changes made\n' : '';
    stdout.write(prefix);
    for (const row of rows) {
      stdout.write(row.agents.join(', ') + ': ' + row.status + (row.version ? ' (v' + row.version + ')' : '') + '\n');
      stdout.write('  Skills: ' + row.skillsRoot + '\n  Resources: ' + row.resourcesRoot + '\n');
      for (const conflict of row.conflicts) stdout.write('  Conflict: ' + conflict + '\n');
    }
    if (config.operation !== 'status' && !config.dryRun && config.operation !== 'uninstall') stdout.write('Restart your agent if needed for skill discovery. Invoke the skills through your agent normally.\n');
    return rows.some((row) => row.conflicts.length) ? 1 : 0;
  } catch (error) {
    process.stderr.write('Arcwrit: ' + error.message + '\n');
    return 1;
  }
}

function isMain() {
  try { return process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return false; }
}
if (isMain()) process.exitCode = await main();
