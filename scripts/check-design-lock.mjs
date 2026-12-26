#!/usr/bin/env node
/**
 * Gate 2 validator: Verifies DESIGN.md exists, is filled out (not left as placeholder template),
 * and defines required color, typography, focal point, and anti-generic constraints.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** Validate DESIGN.md text and return structured Gate 2 pass/fail details. */
export function validateDesignLockContent(content, { requireLocked = false } = {}) {
  const issues = [];

  if (!content || content.trim().length < 120) {
    issues.push({ rule: 'design_lock_too_short', message: 'DESIGN.md is missing or too sparse to govern UI consistency.' });
  }

  if (/\[Tên Dự Án\]|\*\(ví dụ:/i.test(content)) {
    issues.push({ rule: 'unfilled_placeholders', message: 'DESIGN.md still contains unfilled template placeholders ([Tên Dự Án] or *(ví dụ:...)*).' });
  }

  const hexMatches = content.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  if (new Set(hexMatches.map((h) => h.toLowerCase())).size < 3) {
    issues.push({ rule: 'missing_palette_tokens', message: 'DESIGN.md must define at least 3 distinct hex colors for role-based palette.' });
  }

  if (!/font|typography|chữ/i.test(content)) {
    issues.push({ rule: 'missing_typography', message: 'DESIGN.md must define typography / Vietnamese-compatible fonts.' });
  }

  if (!/điểm nhấn|focal point|thẩm mỹ/i.test(content)) {
    issues.push({ rule: 'missing_visual_direction', message: 'DESIGN.md must state the visual direction and single focal point.' });
  }

  if (!/cấm|anti-generic|không dùng/i.test(content)) {
    issues.push({ rule: 'missing_anti_generic_bans', message: 'DESIGN.md must list anti-generic constraints.' });
  }

  const isLocked = /trạng thái\*{0,2}:\*{0,2}\s*`?LOCKED`?/i.test(content) || /\bstatus\*{0,2}:\*{0,2}\s*`?LOCKED`?/i.test(content);
  if (requireLocked && !isLocked) {
    issues.push({ rule: 'not_locked', message: 'DESIGN.md is not marked LOCKED yet.' });
  }

  return {
    status: issues.length === 0 ? 'PASS' : 'FAIL',
    isLocked,
    hexCount: new Set(hexMatches.map((h) => h.toLowerCase())).size,
    issues
  };
}

export async function checkDesignLockFile(filePath, options = {}) {
  try {
    const text = await fs.readFile(filePath, 'utf8');
    return { exists: true, filePath, ...validateDesignLockContent(text, options) };
  } catch {
    return {
      exists: false,
      filePath,
      status: 'FAIL',
      isLocked: false,
      hexCount: 0,
      issues: [{ rule: 'missing_design_lock', message: `File not found: ${filePath}` }]
    };
  }
}

function parseArgs(argv) {
  const opts = { file: '', target: process.cwd(), requireLocked: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--require-locked') opts.requireLocked = true;
    else if (a === '--file' && argv[i + 1]) opts.file = argv[++i];
    else if (a === '--target' && argv[i + 1]) opts.target = argv[++i];
  }
  if (!opts.file) opts.file = path.join(opts.target, 'DESIGN.md');
  return opts;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: node scripts/check-design-lock.mjs --target <dir> [--file path/to/DESIGN.md] [--require-locked] [--json]');
    process.exit(0);
  }
  const result = await checkDesignLockFile(opts.file, { requireLocked: opts.requireLocked });
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`[DESIGN LOCK CHECK] ${result.status} | locked=${result.isLocked} | colors=${result.hexCount}`);
    for (const issue of result.issues) console.log(`- [${issue.rule}] ${issue.message}`);
  }
  process.exit(result.status === 'PASS' ? 0 : 1);
}
