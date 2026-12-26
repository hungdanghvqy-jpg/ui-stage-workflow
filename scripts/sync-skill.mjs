#!/usr/bin/env node
/**
 * Syncs the upgraded ui-ux-master skill (plus scripts/ and templates/DESIGN.md)
 * into the live AntiGem skills directory (~/.gemini/config/skills/ui-ux-master)
 * without touching AI-PROJECT-HUB.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_DEST = path.join(os.homedir(), '.gemini', 'config', 'skills', 'ui-ux-master');

export async function syncSkillBundle(destDir = DEFAULT_DEST) {
  await fs.mkdir(destDir, { recursive: true });
  const copies = [
    ['skills/ui-ux-master/SKILL.md', 'SKILL.md'],
    ['skills/ui-ux-master/references', 'references'],
    ['scripts', 'scripts'],
    ['templates', 'templates']
  ];
  for (const [srcRel, destRel] of copies) {
    await fs.cp(path.join(REPO_ROOT, srcRel), path.join(destDir, destRel), { recursive: true, force: true });
  }
  return { status: 'SYNCED', source: REPO_ROOT, destination: destDir, items: copies.map(([, d]) => d) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const destArgIdx = process.argv.indexOf('--dest');
  const dest = destArgIdx !== -1 && process.argv[destArgIdx + 1] ? path.resolve(process.argv[destArgIdx + 1]) : DEFAULT_DEST;
  const result = await syncSkillBundle(dest);
  console.log(JSON.stringify(result, null, 2));
}
