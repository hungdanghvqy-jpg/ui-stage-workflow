#!/usr/bin/env node
/**
 * Gate 1 helper: Inspect target frontend project stack (and optional reference repo)
 * to detect framework, Tailwind version, UI libraries, fonts, CSS variables, and conflicts
 * BEFORE copying any UI code.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage']);

async function readJsonIfExists(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return null;
  }
}

async function findFilesByName(rootDir, maxDepth = 4) {
  const found = { css: [], html: [], tailwindConfigs: [] };
  async function walk(dir, depth) {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full, depth + 1);
      } else if (/^tailwind\.config\.(js|cjs|mjs|ts)$/.test(entry.name)) {
        found.tailwindConfigs.push(path.relative(rootDir, full));
      } else if (/\.(css|scss)$/.test(entry.name)) {
        found.css.push(path.relative(rootDir, full));
      } else if (entry.name === 'index.html' || entry.name === 'layout.tsx' || entry.name === 'layout.jsx') {
        found.html.push(path.relative(rootDir, full));
      }
    }
  }
  await walk(rootDir, 0);
  return found;
}

function detectFramework(deps) {
  if (deps.next) return 'next';
  if (deps.nuxt) return 'nuxt';
  if (deps['@sveltejs/kit'] || deps.svelte) return 'svelte';
  if (deps.vue) return 'vue';
  if (deps.react && deps.vite) return 'react-vite';
  if (deps.react) return 'react';
  return 'static-or-unknown';
}

function detectUiLibraries(deps) {
  const libs = [];
  const checks = [
    ['shadcn/radix', (d) => Object.keys(d).some((k) => k.startsWith('@radix-ui/'))],
    ['lucide-react', (d) => Boolean(d['lucide-react'])],
    ['mui', (d) => Boolean(d['@mui/material'])],
    ['antd', (d) => Boolean(d.antd)],
    ['chakra-ui', (d) => Boolean(d['@chakra-ui/react'])],
    ['bootstrap', (d) => Boolean(d.bootstrap)],
    ['daisyui', (d) => Boolean(d.daisyui)]
  ];
  for (const [name, fn] of checks) {
    if (fn(deps)) libs.push(name);
  }
  return libs;
}

function extractCssTokensAndFonts(cssText) {
  const vars = {};
  const varRegex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);/g;
  let m;
  while ((m = varRegex.exec(cssText)) !== null) {
    if (Object.keys(vars).length < 60) {
      vars[m[1]] = m[2].trim();
    }
  }
  const fontImports = [];
  const importRegex = /@import\s+url\(['"]?([^'")]+)['"]?\)/g;
  while ((m = importRegex.exec(cssText)) !== null) {
    fontImports.push(m[1]);
  }
  return { vars, fontImports };
}

/** Inspect a single project directory and summarize its frontend stack & tokens. */
export async function inspectProjectStack(projectDir) {
  const rootDir = path.resolve(projectDir);
  const pkg = await readJsonIfExists(path.join(rootDir, 'package.json'));
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const files = await findFilesByName(rootDir);

  let tailwindVersion = 'none';
  if (deps['@tailwindcss/vite'] || deps['@tailwindcss/postcss'] || /^[\^~]?4\./.test(deps.tailwindcss || '')) {
    tailwindVersion = 'v4';
  } else if (deps.tailwindcss || files.tailwindConfigs.length > 0) {
    tailwindVersion = 'v3';
  }

  const cssVariables = {};
  const fontImports = new Set();
  const cssDirectives = new Set();

  for (const relCss of files.css.slice(0, 8)) {
    const content = await fs.readFile(path.join(rootDir, relCss), 'utf8');
    if (/@import\s+['"]tailwindcss['"]/.test(content)) {
      tailwindVersion = 'v4';
      cssDirectives.add('@import "tailwindcss"');
    }
    if (/@tailwind\s+base/.test(content)) {
      if (tailwindVersion === 'none') tailwindVersion = 'v3';
      cssDirectives.add('@tailwind base/components/utilities');
    }
    const extracted = extractCssTokensAndFonts(content);
    Object.assign(cssVariables, extracted.vars);
    extracted.fontImports.forEach((u) => fontImports.add(u));
  }

  for (const relEntry of files.html.slice(0, 4)) {
    const content = await fs.readFile(path.join(rootDir, relEntry), 'utf8');
    const linkMatches = content.match(/https:\/\/fonts\.googleapis\.com[^"'\s>]+/g) || [];
    linkMatches.forEach((u) => fontImports.add(u));
  }

  let hasDesignLock = false;
  try {
    await fs.access(path.join(rootDir, 'DESIGN.md'));
    hasDesignLock = true;
  } catch {
    hasDesignLock = false;
  }

  return {
    rootDir,
    hasPackageJson: Boolean(pkg),
    packageName: pkg?.name || path.basename(rootDir),
    framework: detectFramework(deps),
    tailwindVersion,
    tailwindConfigs: files.tailwindConfigs,
    cssFiles: files.css,
    cssDirectives: [...cssDirectives],
    uiLibraries: detectUiLibraries(deps),
    fontImports: [...fontImports],
    cssVariableCount: Object.keys(cssVariables).length,
    cssVariables,
    hasDesignLock,
    scripts: Object.keys(pkg?.scripts || {})
  };
}

/** Compare target project stack against a reference UI repo and report conflicts + portable tokens. */
export async function compareWithReference(targetDir, referenceDir) {
  const target = await inspectProjectStack(targetDir);
  const reference = await inspectProjectStack(referenceDir);
  const conflicts = [];

  if (target.tailwindVersion !== reference.tailwindVersion) {
    conflicts.push(
      `Tailwind mismatch: target uses "${target.tailwindVersion}" while reference uses "${reference.tailwindVersion}". Port CSS variables/tokens manually into target syntax instead of copying global CSS verbatim.`
    );
  }
  if (target.framework !== reference.framework) {
    conflicts.push(
      `Framework difference: target is "${target.framework}" vs reference "${reference.framework}". Translate layout structure & tokens only.`
    );
  }
  const missingUiLibs = reference.uiLibraries.filter((lib) => !target.uiLibraries.includes(lib));
  if (missingUiLibs.length > 0) {
    conflicts.push(
      `Reference uses UI libraries not installed in target: ${missingUiLibs.join(', ')}. Rebuild those primitives with target's existing stack or ask before installing.`
    );
  }

  return {
    compatible: conflicts.length === 0,
    target,
    reference,
    conflicts,
    tokensToPort: {
      fontImports: reference.fontImports,
      cssVariables: reference.cssVariables
    }
  };
}

function parseArgs(argv) {
  const opts = { target: process.cwd(), ref: '', json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--target' && argv[i + 1]) opts.target = argv[++i];
    else if (a === '--ref' && argv[i + 1]) opts.ref = argv[++i];
  }
  return opts;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: node scripts/inspect-stack.mjs --target <dir> [--ref <reference_repo_dir>] [--json]');
    process.exit(0);
  }
  const result = opts.ref
    ? await compareWithReference(opts.target, opts.ref)
    : await inspectProjectStack(opts.target);
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (opts.ref) {
    console.log(`[STACK COMPARE] compatible=${result.compatible} | target=${result.target.framework}/${result.target.tailwindVersion} | ref=${result.reference.framework}/${result.reference.tailwindVersion}`);
    for (const c of result.conflicts) console.log(`- [CONFLICT] ${c}`);
    console.log(`- Portable CSS vars: ${Object.keys(result.tokensToPort.cssVariables).length}, fonts: ${result.tokensToPort.fontImports.length}`);
  } else {
    console.log(`[STACK INSPECT] ${result.packageName} | framework=${result.framework} | tailwind=${result.tailwindVersion} | designLock=${result.hasDesignLock}`);
    console.log(`- UI libs: ${result.uiLibraries.join(', ') || 'none'} | CSS files: ${result.cssFiles.length} | CSS vars: ${result.cssVariableCount}`);
  }
}
