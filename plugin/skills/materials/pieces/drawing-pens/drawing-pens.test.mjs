// Run: node --test plugin/skills/materials/pieces/drawing-pens/drawing-pens.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const file = (n) => fileURLToPath(new URL(n, import.meta.url));

test('four weights that step down, in every theme border width, and survive forced colours', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>:root{--ink:#111;--ink-2:#333;--border-w:1px}</style><svg>
      ${['cut', 'edge', 'detail', 'hatch', 'hidden', 'centre'].map((p) => `<path id="${p}" class="drawing-pens drawing-pens--${p}" d="M0 0H9"/>`).join('')}</svg>`);
    await page.addStyleTag({ path: file('drawing-pens.css') });
    const read = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('path')].map((p) => {
      const s = getComputedStyle(p);
      return [p.id, { w: parseFloat(s.strokeWidth), dash: s.strokeDasharray, stroke: s.stroke }];
    })));
    for (const w of ['1px', '2px', '3px']) {
      await page.evaluate((v) => document.documentElement.style.setProperty('--border-w', v), w);
      const r = await read();
      assert.ok(r.cut.w > r.edge.w && r.edge.w > r.detail.w && r.detail.w > r.hatch.w, `${w}: ${[r.cut.w, r.edge.w, r.detail.w, r.hatch.w]}`);
      assert.ok(r.cut.w <= 4.5, `${w}: cut pen ${r.cut.w}px is a slab`);
      assert.notEqual(r.hidden.dash, 'none');
      assert.notEqual(r.centre.dash, r.hidden.dash);
    }
    await page.emulateMedia({ forcedColors: 'active' });
    assert.notEqual((await read()).edge.stroke, 'rgb(17, 17, 17)');
  } finally { await browser.close(); }
});
