// Run: node --test plugin/skills/dataviz/pieces/chart-notes/chart-notes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './chart-notes.js']) await import(f);
const v = globalThis.atelierViz;

test('a note must be exactly one kind and carry text', () => {
  assert.equal(v.noteKind({ at: 'Mar', series: 'a', text: 'x' }), 'point');
  assert.equal(v.noteKind({ from: 'Mar', to: 'Apr', text: 'x' }), 'range');
  assert.equal(v.noteKind({ y: 3, text: 'x' }), 'line');
  assert.equal(v.noteKind({ band: [1, 2], text: 'x' }), 'band');
  for (const bad of [{ text: 'x' }, { y: 3 }, { at: 'Mar', text: 'x' }, { y: 3, band: [1, 2], text: 'x' }, { from: 'Mar', text: 'x' }]) assert.throws(() => v.noteKind(bad), TypeError);
});

test('markers that would sit on each other are moved apart', () => {
  const out = v.noteMarkers([[50, 50], [52, 51], [50, 50], [200, 50]], 20);
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    assert.ok(Math.abs(out[i][0] - out[j][0]) >= 20 || Math.abs(out[i][1] - out[j][1]) >= 20, `${i} and ${j}`);
  }
  assert.deepEqual(out[3], [200, 50]);
});

test('a second call on the same figure is refused and leaves it as it was', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', '../line-chart/line-chart.js', './chart-notes.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const got = await page.evaluate(() => {
      const fig = atelierViz.lineChart([{ name: 'a', values: [1, 2] }], { times: ['x', 'y'] });
      document.body.append(fig);
      atelierViz.chartNotes(fig, [{ at: 'x', series: 'a', text: 'one' }]);
      let error = '';
      try { atelierViz.chartNotes(fig, [{ at: 'y', series: 'a', text: 'two' }]); } catch (e) { error = e.message; }
      return { error, counts: ['.chart-notes__list', '.chart-notes__over', '.chart-notes__marks'].map((s) => fig.querySelectorAll(s).length) };
    });
    assert.match(got.error, /already has notes/);
    assert.deepEqual(got.counts, [1, 1, 1]);
  } finally { await browser.close(); }
});
