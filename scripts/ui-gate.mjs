#!/usr/bin/env node
/**
 * Unified Stage-Gate CLI runner for ui-stage-workflow.
 * Provides one memorable entrypoint for Stage 1 (intake), Stage 2 (Design Lock),
 * Stage 3 (static + build check), and Stage 4 (runtime DOM/visual audit).
 */
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { inspectProjectStack, compareWithReference } from './inspect-stack.mjs';
import { checkDesignLockFile } from './check-design-lock.mjs';
import { scanDirectory } from './static-ui-check.mjs';
import { runAudit } from './run-ui-audit.mjs';
import { buildMcpEvalSnippet } from './print-mcp-eval.mjs';

const execFileAsync = promisify(execFile);

function parseArgs(argv) {
  const opts = { stage: '', target: process.cwd(), ref: '', url: '', out: './ui-audit-report', requireLocked: false, runBuild: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--require-locked') opts.requireLocked = true;
    else if (a === '--run-build') opts.runBuild = true;
    else if (a === '--stage' && argv[i + 1]) opts.stage = argv[++i];
    else if (a === '--target' && argv[i + 1]) opts.target = argv[++i];
    else if (a === '--ref' && argv[i + 1]) opts.ref = argv[++i];
    else if (a === '--url' && argv[i + 1]) opts.url = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.out = argv[++i];
  }
  return opts;
}

async function runBuildIfRequested(targetDir, scripts) {
  const cmd = scripts.includes('build') ? 'build' : scripts.includes('typecheck') ? 'typecheck' : null;
  if (!cmd) return { status: 'SKIPPED', reason: 'No build or typecheck script in package.json' };
  const pm = await execFileAsync('which', ['pnpm']).then(() => 'pnpm').catch(() => 'npm');
  try {
    const { stdout, stderr } = await execFileAsync(pm, ['run', cmd], { cwd: targetDir, timeout: 120000 });
    return { status: 'PASS', command: `${pm} run ${cmd}`, outputTail: (stdout + '\n' + stderr).trim().slice(-600) };
  } catch (err) {
    return { status: 'FAIL', command: `${pm} run ${cmd}`, error: err.message };
  }
}

export async function executeGate(opts) {
  const targetDir = path.resolve(opts.target);
  if (opts.stage === '1') {
    const data = opts.ref ? await compareWithReference(targetDir, opts.ref) : await inspectProjectStack(targetDir);
    return { stage: 1, gate: 'PASS', data };
  }
  if (opts.stage === '2') {
    const data = await checkDesignLockFile(path.join(targetDir, 'DESIGN.md'), { requireLocked: opts.requireLocked });
    return { stage: 2, gate: data.status, data };
  }
  if (opts.stage === '3') {
    const staticReport = await scanDirectory(targetDir);
    let buildReport = { status: 'NOT_RUN' };
    if (opts.runBuild) {
      const stack = await inspectProjectStack(targetDir);
      buildReport = await runBuildIfRequested(targetDir, stack.scripts);
    }
    const gate = staticReport.status === 'PASS' && buildReport.status !== 'FAIL' ? 'PASS' : 'FAIL';
    return { stage: 3, gate, data: { staticReport, buildReport } };
  }
  if (opts.stage === '4') {
    const staticReport = await scanDirectory(targetDir);
    let runtimeReport = { status: 'RUNTIME_PENDING', reason: 'No --url passed; provide --url or run browser_mcp with buildMcpEvalSnippet().' };
    if (opts.url) {
      runtimeReport = await runAudit({ url: opts.url, out: opts.out, viewports: ['desktop', 'mobile', 'narrow'] });
    }
    const gate = staticReport.status === 'PASS' && runtimeReport.status === 'PASS'
      ? 'PASS'
      : runtimeReport.status === 'RUNTIME_PENDING' && staticReport.status === 'PASS'
        ? 'RUNTIME_PENDING'
        : 'FAIL';
    return {
      stage: 4,
      gate,
      data: {
        staticReport,
        runtimeReport,
        mcpEvalHelperAvailable: typeof buildMcpEvalSnippet === 'function'
      }
    };
  }
  throw new Error(`Unsupported stage "${opts.stage}". Expected 1, 2, 3, or 4.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !['1', '2', '3', '4'].includes(opts.stage)) {
    console.log('Usage: node scripts/ui-gate.mjs --stage <1|2|3|4> --target <dir> [--ref <dir>] [--url <http://...>] [--require-locked] [--run-build] [--json]');
    process.exit(opts.help ? 0 : 1);
  }
  const result = await executeGate(opts);
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`[UI GATE ${result.stage}] ${result.gate}`);
    console.log(JSON.stringify(result.data, null, 2));
  }
  if (result.gate === 'RUNTIME_PENDING') process.exit(2);
  process.exit(result.gate === 'PASS' ? 0 : 1);
}
