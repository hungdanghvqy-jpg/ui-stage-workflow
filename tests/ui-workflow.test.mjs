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
import { compareWithReference } from '../scripts/inspect-stack.mjs';
import { validateDesignLockContent } from '../scripts/check-design-lock.mjs';
import { executeGate } from '../scripts/ui-gate.mjs';
import { syncSkillBundle } from '../scripts/sync-skill.mjs';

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
    'workflows/ui_stage_pipeline.py',
    'scripts/inspect-stack.mjs',
    'scripts/check-design-lock.mjs',
    'scripts/ui-gate.mjs',
    'scripts/sync-skill.mjs'
  ];
  for (const rel of expected) {
    await fs.access(path.join(ROOT, rel));
  }
});

test('inspect-stack detects Tailwind v3 vs v4 conflict and extracts reference CSS tokens', async () => {
  const tmpBase = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-stack-'));
  const targetDir = path.join(tmpBase, 'target');
  const refDir = path.join(tmpBase, 'ref');
  try {
    await fs.mkdir(path.join(targetDir, 'src'), { recursive: true });
    await fs.mkdir(path.join(refDir, 'src'), { recursive: true });
    await fs.writeFile(path.join(targetDir, 'package.json'), JSON.stringify({ dependencies: { react: '^18.0.0', tailwindcss: '^3.4.0' }, devDependencies: { vite: '^5.0.0' } }));
    await fs.writeFile(path.join(targetDir, 'src/index.css'), '@tailwind base;\n@tailwind utilities;\n');

    await fs.writeFile(path.join(refDir, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0', '@radix-ui/react-dialog': '^1.0.0' }, devDependencies: { vite: '^6.0.0', '@tailwindcss/vite': '^4.0.0' } }));
    await fs.writeFile(path.join(refDir, 'src/index.css'), '@import "tailwindcss";\n:root { --primary: #0F766E; --radius: 8px; }\n');

    const cmp = await compareWithReference(targetDir, refDir);
    assert.equal(cmp.compatible, false);
    assert.equal(cmp.conflicts.some((c) => /Tailwind mismatch/.test(c)), true);
    assert.equal(cmp.conflicts.some((c) => /shadcn\/radix/.test(c)), true);
    assert.equal(cmp.tokensToPort.cssVariables['--primary'], '#0F766E');
  } finally {
    await fs.rm(tmpBase, { recursive: true, force: true });
  }
});

test('check-design-lock rejects template placeholders and passes filled LOCKED DESIGN.md', () => {
  const unfilled = '# DESIGN LOCK — [Tên Dự Án]\n- **Trạng thái:** `DRAFT`\n*(ví dụ: React)*\n#F8FAFC #FFFFFF #0F766E';
  const bad = validateDesignLockContent(unfilled);
  assert.equal(bad.status, 'FAIL');
  assert.equal(bad.issues.some((i) => i.rule === 'unfilled_placeholders'), true);

  const filled = `# DESIGN LOCK — Quản lý CME
- **Trạng thái:** \`LOCKED\`
## Hướng thẩm mỹ & Điểm nhấn
Tối giản dữ liệu rõ ràng, điểm nhấn ở thanh hành động chính.
## Bảng màu
#F8FAFC #FFFFFF #0F172A #0F766E
## Typography
Font Be Vietnam Pro hỗ trợ tiếng Việt.
## Cấm dùng
Không card lồng card, không gradient thừa.`;
  const good = validateDesignLockContent(filled, { requireLocked: true });
  assert.equal(good.status, 'PASS');
  assert.equal(good.isLocked, true);
});

test('ui-gate executes stage 1, 2, 3 and sync-skill bundles files cleanly', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-gate-'));
  try {
    await fs.writeFile(path.join(tmpDir, 'package.json'), JSON.stringify({ name: 'demo', dependencies: { react: '^18.0.0' }, devDependencies: { vite: '^5.0.0' } }));
    await fs.writeFile(path.join(tmpDir, 'index.html'), '<!doctype html><html lang="vi"><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body></body></html>');
    await fs.writeFile(
      path.join(tmpDir, 'DESIGN.md'),
      `# DESIGN LOCK — Demo App\n- **Trạng thái:** \`LOCKED\`\n## Hướng thẩm mỹ & Điểm nhấn\nRõ nét.\n## Bảng màu\n#F8FAFC #FFFFFF #0F172A #0F766E\n## Typography\nBe Vietnam Pro\n## Cấm dùng\nKhông gradient.`
    );

    const g1 = await executeGate({ stage: '1', target: tmpDir });
    const g2 = await executeGate({ stage: '2', target: tmpDir, requireLocked: true });
    const g3 = await executeGate({ stage: '3', target: tmpDir, runBuild: false });
    assert.equal(g1.gate, 'PASS');
    assert.equal(g2.gate, 'PASS');
    assert.equal(g3.gate, 'PASS');

    const destSkill = path.join(tmpDir, 'installed-skill');
    const synced = await syncSkillBundle(destSkill);
    assert.equal(synced.status, 'SYNCED');
    await fs.access(path.join(destSkill, 'SKILL.md'));
    await fs.access(path.join(destSkill, 'scripts/ui-gate.mjs'));
    await fs.access(path.join(destSkill, 'templates/DESIGN.md'));
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
