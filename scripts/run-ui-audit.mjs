#!/usr/bin/env node
/**
 * Automated multi-viewport UI audit runner using Playwright + audit-payload.js.
 * Gracefully reports RUNTIME_PENDING (exit code 2) when no browser runtime is installed
 * (e.g., Termux without Chromium) instead of crashing or faking PASS.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runBrowserAudit } from './audit-payload.js';

export const VIEWPORTS = {
  desktop: { width: 1440, height: 1000 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
  narrow: { width: 360, height: 800 }
};

function parseArgs(argv) {
  const opts = { url: '', out: './ui-audit-report', viewports: ['desktop', 'mobile'], help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--url' && argv[i + 1]) opts.url = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (a === '--viewports' && argv[i + 1]) {
      opts.viewports = argv[++i].split(',').map((s) => s.trim()).filter((v) => VIEWPORTS[v]);
    }
  }
  return opts;
}

async function loadPlaywright() {
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      return await import(pkg);
    } catch {
      // Try next package
    }
  }
  return null;
}

async function findSystemBrowserExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Keep searching
    }
  }
  return undefined;
}

function formatMarkdownReport(report) {
  const lines = [
    `# UI Audit Report — ${report.status}`,
    `- URL: ${report.url}`,
    `- Timestamp: ${report.timestamp}`,
    ''
  ];
  for (const view of report.views) {
    lines.push(`## ${view.name} (${view.viewport.width}x${view.viewport.height}) — ${view.status}`);
    lines.push(`- P0: ${view.summary.p0} | P1: ${view.summary.p1} | P2: ${view.summary.p2}`);
    lines.push(`- Console errors: ${view.consoleErrors.length} | Page errors: ${view.pageErrors.length} | Failed requests: ${view.failedRequests.length}`);
    for (const issue of view.issues) {
      lines.push(`  - [${issue.priority}] ${issue.rule} (${issue.selector || 'page'}): ${issue.message}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export async function runAudit({ url, out, viewports }) {
  const pw = await loadPlaywright();
  if (!pw) {
    return {
      status: 'RUNTIME_PENDING',
      reason: 'Neither playwright nor playwright-core is installed in this environment. Use Browser Automation MCP or run on PC with Playwright.',
      url
    };
  }

  const executablePath = await findSystemBrowserExecutable();
  let browser;
  try {
    browser = await pw.chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  } catch (err) {
    return {
      status: 'RUNTIME_PENDING',
      reason: `Unable to launch Chromium (${err.message}). Enable Browser Automation MCP or install Chromium on PC.`,
      url
    };
  }

  await fs.mkdir(out, { recursive: true });
  const views = [];

  try {
    for (const name of viewports) {
      const vp = VIEWPORTS[name];
      const context = await browser.newContext({ viewport: vp });
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedRequests.push({ status: res.status(), url: res.url() });
      });

      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      const audit = await page.evaluate(runBrowserAudit);
      const screenshotPath = path.join(out, `${name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      const extraP0 = pageErrors.length > 0 ? 1 : 0;
      const extraP1 = consoleErrors.length > 0 || failedRequests.length > 0 ? 1 : 0;
      const status = audit.status === 'PASS' && extraP0 === 0 && extraP1 === 0 ? 'PASS' : 'FAIL';

      views.push({
        name,
        status,
        screenshot: screenshotPath,
        ...audit,
        consoleErrors,
        pageErrors,
        failedRequests
      });
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const overallPass = views.every((v) => v.status === 'PASS');
  const report = {
    status: overallPass ? 'PASS' : 'FAIL',
    url,
    timestamp: new Date().toISOString(),
    views
  };

  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
  await fs.writeFile(path.join(out, 'report.md'), formatMarkdownReport(report), 'utf8');
  return report;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.url) {
    console.log('Usage: node scripts/run-ui-audit.mjs --url http://localhost:5173 [--out ./ui-audit-report] [--viewports desktop,mobile,narrow]');
    process.exit(opts.help ? 0 : 1);
  }
  const result = await runAudit(opts);
  console.log(JSON.stringify(result, null, 2));
  if (result.status === 'RUNTIME_PENDING') process.exit(2);
  process.exit(result.status === 'PASS' ? 0 : 1);
}
