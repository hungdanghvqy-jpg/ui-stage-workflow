import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { analyzeFileContent, scanDirectory } from '../scripts/static-ui-check.mjs';
import { runBrowserAudit } from '../scripts/audit-payload.js';
import { buildMcpEvalSnippet } from '../scripts/print-mcp-eval.mjs';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');

test('static analyzer flags Tailwind v3/v4 conflict, wide fixed width, alert(), lorem ipsum, and missing viewport', () => {
  const cssIssues = analyzeFileContent('src/index.css', '@import "tailwindcss";\n@tailwind base;\n');
  assert.equal(cssIssues.some((i) => i.rule === 'tailwind_version_conflict' && i.priority === 'P1'), true);

  const tsxIssues = analyzeFileContent(
    'src/App.tsx',
    '<div className="w-[960px]"><button onClick={() => alert("hi")}>Lorem ipsum</button><table><tbody><tr><td>1</td></tr></tbody></table></div>'
  );
  const rules = new Set(tsxIssues.map((i) => i.rule));
  assert.equal(rules.has('fixed_wide_width'), true);
  assert.equal(rules.has('blocking_browser_dialog'), true);
  assert.equal(rules.has('placeholder_copy'), true);
  assert.equal(rules.has('table_missing_scroll_wrapper'), true);

  const htmlIssues = analyzeFileContent('index.html', '<html lang="vi"><head><title>App</title></head><body></body></html>');
  assert.equal(htmlIssues.some((i) => i.rule === 'missing_viewport_meta'), true);
});

test('scanDirectory passes clean responsive form + table project', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-stage-clean-'));
  try {
    await fs.writeFile(
      path.join(tmpDir, 'index.html'),
      '<!doctype html><html lang="vi"><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body></body></html>'
    );
    await fs.writeFile(
      path.join(tmpDir, 'UsersPage.tsx'),
      `<section>
        <label htmlFor="name">Họ tên</label>
        <input id="name" type="text" />
        <div className="overflow-x-auto"><table><thead><tr><th>Tên</th></tr></thead><tbody><tr><td>An</td></tr></tbody></table></div>
      </section>`
    );
    const report = await scanDirectory(tmpDir);
    assert.equal(report.status, 'PASS');
    assert.equal(report.summary.p0, 0);
    assert.equal(report.summary.p1, 0);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('run-ui-audit.mjs CLI prints help cleanly', async () => {
  const { stdout } = await execFileAsync('node', [path.join(ROOT, 'scripts/run-ui-audit.mjs'), '--help']);
  assert.match(stdout, /Usage: node scripts\/run-ui-audit\.mjs/);
});

test('audit-payload exports runBrowserAudit function', () => {
  assert.equal(typeof runBrowserAudit, 'function');
});

test('print-mcp-eval builds a valid IIFE without ES export keyword', () => {
  const snippet = buildMcpEvalSnippet({ maxIssuesPerRule: 5 });
  assert.equal(snippet.startsWith('('), true);
  assert.equal(snippet.includes('export function'), false);
  assert.doesNotThrow(() => new Function(snippet));
});

test('required 5-stage skill, template, and workflow files exist', async () => {
  const expected = [
    'README.md',
    'templates/DESIGN.md',
    'skills/ui-ux-master/SKILL.md',
    'skills/ui-ux-master/references/STAGE_GATES.md',
    'skills/ui-ux-master/references/ROUTING.md',
    'workflows/ui_stage_pipeline.py'
  ];
  for (const rel of expected) {
    await fs.access(path.join(ROOT, rel));
  }
});
