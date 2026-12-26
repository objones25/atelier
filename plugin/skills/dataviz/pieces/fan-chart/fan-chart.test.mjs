// Run: node --test plugin/skills/dataviz/pieces/fan-chart/fan-chart.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', '../line-chart/line-chart.js', './fan-chart.js']) await import(f);
const v = globalThis.atelierViz;
const data = () => ({ history: [{ t: 'Jan', value: 10 }, { t: 'Feb', value: 11 }], forecast: [{ t: 'Mar', mid: 12, bands: [[11, 13], [10, 14]] }] });
const opts = { method: 'Quantiles of past one-month errors.', levels: [50, 90] };

test('refuses to render without a method', () => {
  for (const method of [undefined, '', '   ', 42]) {
    assert.throws(() => v.fanChart(data(), { ...opts, method }), /method/);
    assert.throws(() => v.fanData(data(), { ...opts, method }), /method/);
  }
  assert.doesNotThrow(() => v.fanData(data(), opts));
});

test('every band has a stated level, and bands nest around the central value', () => {
  assert.throws(() => v.fanData(data(), { method: 'm' }), /levels/);
  assert.throws(() => v.fanData(data(), { ...opts, levels: [90, 50] }), /levels/);
  const bad = data(); bad.forecast[0].bands = [[11, 13], [11.5, 14]];
  assert.throws(() => v.fanData(bad, opts), RangeError);
  const off = data(); off.forecast[0].mid = 20;
  assert.throws(() => v.fanData(off, opts), RangeError);
});

test('the scale covers every bound and scenario', () => {
  const d = data(); d.scenarios = [{ name: 'Shock', values: [30] }];
  const { min, max } = v.fanData(d, opts);
  assert.deepEqual([min, max], [10, 30]);
  d.scenarios[0].values = [1, 2];
  assert.throws(() => v.fanData(d, opts), /Shock/);
});

test('in a browser: an unknown series is refused, and a short chart grows to fit its labels', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', '../line-chart/line-chart.js', './fan-chart.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const got = await page.evaluate(([d, o]) => {
      const frame = atelierViz.fanChart(d, o).chartFrame;
      let typo;
      try { typo = frame.value('observd', 'Mar'); } catch (e) { typo = e.message; }
      d.scenarios = ['a', 'b', 'c'].map((name) => ({ name, values: [12] }));
      const short = atelierViz.fanChart(d, { ...o, height: 60 });
      return { typo, known: [frame.value('observed', 'Jan'), frame.value('central', 'Mar')], height: Number(short.querySelector('.viz__plot').getAttribute('height')) };
    }, [data(), opts]);
    assert.match(String(got.typo), /series is 'observed' or 'central'/);
    assert.deepEqual(got.known, [10, 12]);
    assert.equal(got.height, 96, '6 labels, 16px apart, 8px above and below');
  } finally { await browser.close(); }
});
