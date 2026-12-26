#!/usr/bin/env node
/**
 * Prints a self-contained IIFE wrapping runBrowserAudit() so agents can pass it
 * directly to AntiGem `browser_eval_js` without ES module syntax errors.
 */
import { pathToFileURL } from 'node:url';
import { runBrowserAudit } from './audit-payload.js';

export function buildMcpEvalSnippet(options = {}) {
  return `(${runBrowserAudit.toString()})(${JSON.stringify(options)})`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(buildMcpEvalSnippet());
}
