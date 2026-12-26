/**
 * Browser-side DOM & visual geometry audit payload.
 * Zero external dependencies: works in Playwright `page.evaluate`,
 * Browser Automation MCP evaluate, or DevTools console.
 *
 * Returns:
 *   { status: 'PASS' | 'FAIL', summary: { p0, p1, p2, total }, metrics: {...}, issues: [...] }
 */
export function runBrowserAudit(options = {}) {
  const maxIssuesPerRule = options.maxIssuesPerRule ?? 10;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const issues = [];
  const countsByRule = Object.create(null);

  function addIssue(priority, rule, message, selector = null, extra = {}) {
    countsByRule[rule] = (countsByRule[rule] || 0) + 1;
    if (countsByRule[rule] > maxIssuesPerRule) return;
    issues.push({ priority, rule, message, selector, ...extra });
  }

  function buildSelector(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.id) return `#${el.id}`;
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && parts.length < 4) {
      let seg = cur.tagName.toLowerCase();
      if (typeof cur.className === 'string' && cur.className.trim()) {
        const cls = cur.className.trim().split(/\s+/).slice(0, 2).join('.');
        if (cls) seg += `.${cls}`;
      }
      parts.unshift(seg);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0.5 && rect.height > 0.5;
  }

  function parseRgba(colorStr) {
    if (!colorStr || colorStr === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const m = colorStr.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
  }

  function blendOver(fg, bg) {
    const a = fg.a;
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1
    };
  }

  function getEffectiveBackground(el) {
    const layers = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const parsed = parseRgba(getComputedStyle(cur).backgroundColor);
      if (parsed && parsed.a > 0) layers.unshift(parsed);
      cur = cur.parentElement;
    }
    let acc = { r: 255, g: 255, b: 255, a: 1 };
    for (const layer of layers) {
      acc = blendOver(layer, acc);
    }
    return acc;
  }

  function relativeLuminance({ r, g, b }) {
    const toLin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  }

  function contrastRatio(fg, bg) {
    const l1 = relativeLuminance(fg);
    const l2 = relativeLuminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  // 1. Horizontal overflow check (P1)
  const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (docOverflow > 1) {
    addIssue('P1', 'horizontal_overflow', `Page overflows horizontally by ${Math.round(docOverflow)}px at viewport ${vw}px`, 'html', { overflowPx: Math.round(docOverflow) });
  }

  const allElements = Array.from(document.querySelectorAll('body *'));
  for (const el of allElements) {
    if (!isVisible(el)) continue;
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);

    if (rect.right > vw + 2 && !el.closest('[style*="overflow-x"], .overflow-x-auto, .overflow-x-scroll')) {
      const parentStyle = el.parentElement ? getComputedStyle(el.parentElement) : null;
      if (!parentStyle || (parentStyle.overflowX !== 'auto' && parentStyle.overflowX !== 'scroll')) {
        addIssue('P1', 'horizontal_overflow', `Element extends ${Math.round(rect.right - vw)}px past right viewport edge`, buildSelector(el));
      }
    }

    // 2. Clipped text check (P1)
    const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (hasDirectText && (style.overflowY === 'hidden' || style.overflowY === 'clip')) {
      if (el.scrollHeight > el.clientHeight + 3 && el.clientHeight > 0) {
        addIssue('P1', 'clipped_text', `Text clipped vertically (scrollHeight=${el.scrollHeight} > clientHeight=${el.clientHeight})`, buildSelector(el));
      }
    }
    if (hasDirectText && (style.overflowX === 'hidden' || style.overflowX === 'clip') && style.textOverflow !== 'ellipsis') {
      if (el.scrollWidth > el.clientWidth + 3 && el.clientWidth > 0) {
        addIssue('P1', 'clipped_text', `Text clipped horizontally without ellipsis (scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth})`, buildSelector(el));
      }
    }

    // 3. Contrast, Vietnamese line-height, & line-length checks on visible text nodes (P2)
    if (hasDirectText) {
      const fontSize = parseFloat(style.fontSize) || 14;
      const lineHeightPx = parseFloat(style.lineHeight);
      if (el.scrollHeight > fontSize * 1.9 && Number.isFinite(lineHeightPx) && lineHeightPx / fontSize < 1.22) {
        addIssue('P2', 'cramped_line_height', `Line height ${(lineHeightPx / fontSize).toFixed(2)}x is cramped for Vietnamese diacritics`, buildSelector(el));
      }
      if ((el.tagName === 'P' || el.tagName === 'LI') && el.textContent.trim().length > 100 && rect.width > fontSize * 55) {
        addIssue('P2', 'long_line_length', `Paragraph line width (${Math.round(rect.width)}px) is overly wide; consider max-width ~65-75ch`, buildSelector(el));
      }
      const fg = parseRgba(style.color);
      if (fg && fg.a > 0.1) {
        const bg = getEffectiveBackground(el);
        const compositeFg = fg.a < 1 ? blendOver(fg, bg) : fg;
        const ratio = contrastRatio(compositeFg, bg);
        const fontWeight = parseInt(style.fontWeight, 10) || 400;
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
        const minRatio = isLarge ? 3.0 : 4.5;
        if (ratio < minRatio) {
          addIssue('P2', 'low_contrast', `Contrast ${ratio.toFixed(2)}:1 below ${minRatio}:1`, buildSelector(el), { ratio: Number(ratio.toFixed(2)) });
        }
      }
    }

    // 3b. Oversized sticky/fixed bars on mobile (P1)
    if (vw <= 480 && (style.position === 'fixed' || style.position === 'sticky') && rect.width > vw * 0.7 && rect.height > vh * 0.35) {
      addIssue('P1', 'sticky_header_overlap', `Fixed/sticky element uses ${Math.round((rect.height / vh) * 100)}% of mobile viewport height`, buildSelector(el));
    }
  }

  // 3c. Broken images check (P1)
  for (const img of Array.from(document.querySelectorAll('img'))) {
    if (!isVisible(img)) continue;
    if (img.complete && img.naturalWidth === 0) {
      addIssue('P1', 'broken_image', `Visible <img> failed to load (naturalWidth=0): ${img.getAttribute('src') || 'no src'}`, buildSelector(img));
    }
  }

  // 4. Interactive element checks: obscured (P0) & touch targets (P2)
  const interactive = Array.from(document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"]'));
  for (const el of interactive) {
    if (!isVisible(el) || el.disabled) continue;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (cx >= 0 && cx <= vw && cy >= 0 && cy <= vh) {
      const hit = document.elementFromPoint(cx, cy);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
        addIssue('P0', 'obscured_interactive', `Interactive control center is covered by ${buildSelector(hit)}`, buildSelector(el));
      }
    }
    if (vw <= 480 && (rect.width < 36 || rect.height < 36)) {
      addIssue('P2', 'small_touch_target', `Touch target ${Math.round(rect.width)}x${Math.round(rect.height)}px is smaller than 36x36px`, buildSelector(el));
    }
  }

  // 5. Form accessibility check (P1)
  const fields = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea'));
  for (const field of fields) {
    if (!isVisible(field)) continue;
    const id = field.id;
    const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
    const hasWrappingLabel = Boolean(field.closest('label'));
    const hasAria = Boolean(field.getAttribute('aria-label') || field.getAttribute('aria-labelledby') || field.getAttribute('title'));
    if (!hasForLabel && !hasWrappingLabel && !hasAria) {
      addIssue('P1', 'form_missing_label', 'Form field lacks an associated <label> or aria-label', buildSelector(field));
    }
  }

  // 6. Table structure & mobile overflow check (P1 / P2)
  const tables = Array.from(document.querySelectorAll('table'));
  for (const table of tables) {
    if (!isVisible(table)) continue;
    const rect = table.getBoundingClientRect();
    let cur = table.parentElement;
    let hasScrollWrapper = false;
    while (cur && cur !== document.body) {
      const ox = getComputedStyle(cur).overflowX;
      if (ox === 'auto' || ox === 'scroll') {
        hasScrollWrapper = true;
        break;
      }
      cur = cur.parentElement;
    }
    if (rect.width > vw && !hasScrollWrapper) {
      addIssue('P1', 'table_responsive_risk', `Table width (${Math.round(rect.width)}px) exceeds viewport (${vw}px) without an overflow-x scroll wrapper`, buildSelector(table));
    }
    if (!table.querySelector('th')) {
      addIssue('P2', 'table_missing_header', 'Table has no <th> header cells', buildSelector(table));
    }
  }

  const p0 = issues.filter((i) => i.priority === 'P0').length;
  const p1 = issues.filter((i) => i.priority === 'P1').length;
  const p2 = issues.filter((i) => i.priority === 'P2').length;

  return {
    status: p0 === 0 && p1 === 0 ? 'PASS' : 'FAIL',
    viewport: { width: vw, height: vh },
    summary: { p0, p1, p2, total: issues.length },
    metrics: {
      docOverflowPx: Math.round(docOverflow),
      interactiveCount: interactive.length,
      fieldCount: fields.length,
      tableCount: tables.length
    },
    issues
  };
}
