// Run: node --test plugin/skills/dataviz/pieces/line-chart/line-chart.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './line-chart.js']) await import(f);
const v = globalThis.atelierViz;

let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('no two end labels overlap, whatever the series do', () => {
  for (let run = 0; run < 500; run++) {
    const n = 1 + Math.floor(rnd() * 12), len = 2 + Math.floor(rnd() * 30);
    const tight = rnd() < 0.5; // half the runs end almost on top of each other
    const series = Array.from({ length: n }, (_, i) => ({ name: `s${i}`, values: Array.from({ length: len }, (_, k) => (tight && k === len - 1 ? 50 + rnd() : rnd() * 100)) }));
    const H = 120 + Math.floor(rnd() * 300);
    const { ends, height } = v.lineLayout(series, H);
    const ys = ends.map((e) => e.label).sort((a, b) => a - b);
    for (let i = 1; i < n; i++) assert.ok(ys[i] - ys[i - 1] >= 16 - 1e-9, `run ${run}: ${ys[i - 1]} and ${ys[i]}`);
    assert.ok(ys[0] >= 0 && ys.at(-1) <= height);
  }
});

test('labels keep the order of the values and stay put when there is room', () => {
  const { ends } = v.lineLayout([{ name: 'a', values: [0, 10] }, { name: 'b', values: [0, 90] }], 200);
  assert.ok(ends[0].label > ends[1].label);
  for (const e of ends) assert.equal(e.label, e.y);
});

test('a series with no value at the last time is refused', () => {
  assert.throws(() => v.lineLayout([{ name: 'a', values: [1, null] }], 200), /last/);
});

test('with one plot, up and down move the cursor like right and left', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', './line-chart.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => document.body.append(atelierViz.lineChart([{ name: 'a', values: [0.001, 0.004, 0.003] }], { times: ['x', 'y', 'z'] })));
    const slider = page.locator('[role=slider]');
    await slider.focus();
    const seen = [];
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
      await page.keyboard.press(key);
      seen.push(await slider.getAttribute('aria-valuenow'));
    }
    assert.deepEqual(seen, ['1', '0', '1']);
    assert.deepEqual(await page.locator('tbody td').allTextContents(), ['0.001', '0.004', '0.003']);
  } finally { await browser.close(); }
});
