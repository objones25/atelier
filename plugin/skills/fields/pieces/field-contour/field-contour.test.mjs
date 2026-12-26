// Run: node --test plugin/skills/fields/pieces/field-contour/field-contour.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

test('contour lines are joined curves with no sharp corners', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const out = await page.evaluate(() => [...document.querySelectorAll('field-contour:not([elevation]):not(#load)')].map((el) => {
      const g = el.canvas.getContext('2d');
      const lines = [];
      const real = { moveTo: g.moveTo, lineTo: g.lineTo, quadraticCurveTo: g.quadraticCurveTo };
      g.moveTo = (x, y) => lines.push([[x, y]]);
      g.lineTo = (x, y) => lines.at(-1).push([x, y]);
      g.quadraticCurveTo = (cx, cy, x, y) => {
        const [px, py] = lines.at(-1).at(-1);
        for (const t of [0.25, 0.5, 0.75, 1]) lines.at(-1).push([(1 - t) ** 2 * px + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * py + 2 * t * (1 - t) * cy + t * t * y]);
      };
      el.draw(el.time_s);
      Object.assign(g, real);
      let worst = 0, length = 0;
      for (const line of lines) {
        const p = line.filter((q, i) => !i || Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) > 0.5);
        for (let i = 1; i < p.length; i++) length += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        for (let i = 2; i < p.length; i++) {
          let turn = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) - Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]);
          turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180 / Math.PI;
          worst = Math.max(worst, turn);
        }
      }
      return { lines: lines.length, mean: length / lines.length, worst };
    }));
    for (const f of out) {
      assert.ok(f.mean > 60, `segments are not joined: mean line ${f.mean.toFixed(0)}px over ${f.lines} lines`);
      assert.ok(f.worst < 35, `corner of ${f.worst.toFixed(0)} degrees`);
    }
  } finally { await browser.close(); }
});
