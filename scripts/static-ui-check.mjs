#!/usr/bin/env node
/**
 * Zero-dependency static UI scanner for React/Vite/Next/HTML projects.
 * Catches common layout, Tailwind conflict, form/table, and webview pitfalls
 * before needing a headless browser.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SOURCE_EXTS = new Set(['.html', '.htm', '.css', '.scss', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte']);
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage', '.turbo']);

/** Analyze a single source file's text and return structured UI issues. */
export function analyzeFileContent(relPath, content) {
  const issues = [];
  const ext = path.extname(relPath).toLowerCase();

  // 1. Tailwind v3 + v4 mixing in CSS
  if (ext === '.css' || ext === '.scss') {
    const hasV4 = /@import\s+['"]tailwindcss['"]/.test(content);
    const hasV3 = /@tailwind\s+(base|components|utilities)\b/.test(content);
    if (hasV4 && hasV3) {
      issues.push({ priority: 'P1', rule: 'tailwind_version_conflict', file: relPath, message: 'Mixes Tailwind v4 (@import "tailwindcss") and v3 (@tailwind ...) directives in the same CSS file.' });
    }
  }

  // 2. Oversized fixed pixel widths in utility classes (risk of mobile horizontal overflow)
  if (['.jsx', '.tsx', '.html', '.htm', '.vue', '.svelte'].includes(ext)) {
    const fixedMatch = content.match(/\b(?:min-w|w)-\[(\d{3,4})px\]/g) || [];
    for (const token of fixedMatch) {
      const px = Number(token.match(/(\d+)/)[1]);
      if (px >= 420) {
        issues.push({ priority: 'P1', rule: 'fixed_wide_width', file: relPath, message: `Fixed width "${token}" can cause horizontal overflow on 360px-390px mobile screens unless scoped to md:/lg:.` });
      }
    }

    // 3. Browser blocking dialogs (break embedded webviews / AntiGem)
    if (/\b(?:window\.)?(alert|confirm|prompt)\s*\(/.test(content)) {
      issues.push({ priority: 'P1', rule: 'blocking_browser_dialog', file: relPath, message: 'Uses native alert/confirm/prompt; replace with an inline modal or banner.' });
    }

    // 4. Placeholder copy left in code
    if (/\blorem\s+ipsum\b/i.test(content)) {
      issues.push({ priority: 'P2', rule: 'placeholder_copy', file: relPath, message: 'Contains "Lorem ipsum" placeholder text instead of real domain copy.' });
    }

    // 5. Table without overflow wrapper nearby (heuristic)
    if (/<table\b/i.test(content) && !/overflow-x-auto|overflow-auto|table-responsive/i.test(content)) {
      issues.push({ priority: 'P2', rule: 'table_missing_scroll_wrapper', file: relPath, message: 'File renders <table> without an obvious overflow-x-auto/overflow-auto wrapper in the same file.' });
    }
  }

  // 6. HTML document basics
  if (ext === '.html' || ext === '.htm') {
    if (/<html\b/i.test(content) && !/<meta[^>]+name=["']viewport["']/i.test(content)) {
      issues.push({ priority: 'P1', rule: 'missing_viewport_meta', file: relPath, message: 'Missing <meta name="viewport"> tag; mobile layout will render zoomed out.' });
    }
    if (/<html\b(?![^>]*\blang=)/i.test(content)) {
      issues.push({ priority: 'P2', rule: 'missing_html_lang', file: relPath, message: 'Missing lang attribute on <html> (e.g. lang="vi").' });
    }
  }

  return issues;
}

/** Recursively walk a directory and analyze supported frontend files. */
export async function scanDirectory(rootDir) {
  const issues = [];
  let filesScanned = 0;
  let hasTailwindV4 = false;
  let hasTailwindV3Config = false;

  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
        continue;
      }
      const rel = path.relative(rootDir, fullPath);
      if (/^tailwind\.config\.(js|cjs|mjs|ts)$/.test(entry.name)) {
        hasTailwindV3Config = true;
      }
      if (!SOURCE_EXTS.has(path.extname(entry.name).toLowerCase())) continue;
      filesScanned += 1;
      const text = await fs.readFile(fullPath, 'utf8');
      if (entry.name.endsWith('.css') && /@import\s+['"]tailwindcss['"]/.test(text)) {
        hasTailwindV4 = true;
      }
      issues.push(...analyzeFileContent(rel, text));
    }
  }

  await walk(rootDir);

  if (hasTailwindV4 && hasTailwindV3Config) {
    issues.push({ priority: 'P2', rule: 'tailwind_config_v4_mismatch', file: 'tailwind.config.*', message: 'Detected both @import "tailwindcss" (v4) and legacy tailwind.config.* (v3); verify @config compatibility.' });
  }

  const p0 = issues.filter((i) => i.priority === 'P0').length;
  const p1 = issues.filter((i) => i.priority === 'P1').length;
  const p2 = issues.filter((i) => i.priority === 'P2').length;

  return {
    status: p0 === 0 && p1 === 0 ? 'PASS' : 'FAIL',
    rootDir: path.resolve(rootDir),
    filesScanned,
    summary: { p0, p1, p2, total: issues.length },
    issues
  };
}

function parseArgs(argv) {
  const opts = { src: process.cwd(), json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--src' && argv[i + 1]) opts.src = argv[++i];
  }
  return opts;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: node scripts/static-ui-check.mjs --src <dir> [--json]');
    process.exit(0);
  }
  const result = await scanDirectory(opts.src);
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`[STATIC UI CHECK] ${result.status} | files=${result.filesScanned} | P0=${result.summary.p0} P1=${result.summary.p1} P2=${result.summary.p2}`);
    for (const issue of result.issues) {
      console.log(`- [${issue.priority}] ${issue.rule} (${issue.file}): ${issue.message}`);
    }
  }
  process.exit(result.status === 'PASS' ? 0 : 1);
}
