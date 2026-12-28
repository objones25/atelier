// Run: node --test plugin/skills/dataviz/pieces/interval-plot/interval-plot.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

let browser, page;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  for (const f of ['../../assets/viz-core.js', './interval-plot.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
});
after(() => browser.close());

const BCG = 'BCG trials, https://www.metafor-project.org/doku.php/plots:forest_plot';
const first = { label: 'Aronson 1948', value: 0.41, lo: 0.13, hi: 1.26 };
const pooled = { value: 0.49, lo: 0.34, hi: 0.70, note: 'I² 92.2%' };
const draw = (rows, opts) => page.evaluate(([rows, opts]) => {
  const fig = atelierViz.intervalPlot(rows, { interval: '95% CI', ...opts });
  const pct = (n, a) => parseFloat(n.getAttribute(a));
  return {
    text: fig.textContent,
    ticks: [...fig.querySelectorAll('.interval__axis text')].map((t) => [t.textContent, pct(t, 'x')]),
    dots: [...fig.querySelectorAll('.interval__dot')].map((c) => pct(c, 'cx')),
    arrows: [...fig.querySelectorAll('.interval__rows > svg:not(.interval__axis)')].map((s) => [...s.querySelectorAll('.interval__arrow')].map((a) => a.dataset.side)),
    diamonds: fig.querySelectorAll('.interval__diamond').length,
    rows: [...fig.querySelectorAll('tbody tr')].map((r) => [...r.cells].map((c) => c.textContent)),
  };
}, [rows, opts]);
const refused = (rows, opts) => page.evaluate(([rows, opts]) => {
  try { atelierViz.intervalPlot(rows, { interval: '95% CI', ...opts }); return ''; } catch (e) { return e.message; }
}, [rows, opts]);

test(`log axis puts equal ratios equal distances from 1 (${BCG})`, async () => {
  const { ticks, dots } = await draw([first], { scale: 'log', baseline: 1, domain: [0.1, 10], pooled });
  const at = Object.fromEntries(ticks);
  assert.ok(Math.abs((at['1'] - at['0.5']) - (at['2'] - at['1'])) < 1e-6, JSON.stringify(ticks));
  assert.ok(Math.abs(dots[0] - (Math.log10(0.41 / 0.1) / 2) * 100) < 1e-6, String(dots[0]));
});

test(`the first row and the pooled diamond print their published numbers (${BCG})`, async () => {
  const fig = await draw([first], { scale: 'log', baseline: 1, pooled });
  assert.equal(fig.diamonds, 1);
  assert.deepEqual(fig.rows.map((r) => r.slice(0, 4)), [['Aronson 1948', '0.41', '0.13', '1.26'], ['Pooled', '0.49', '0.34', '0.7']]);
  assert.match(fig.text, /I² 92\.2%/);
  assert.deepEqual(fig.arrows, [[], []]);
});

test(`an interval past the given domain gets an arrow and keeps its numbers (${BCG})`, async () => {
  const fig = await draw([first], { scale: 'log', baseline: 1, domain: [0.2, 2], pooled });
  assert.deepEqual(fig.arrows, [['left'], []]);
  assert.match(fig.text, /0\.13 to 1\.26/);
  const off = await draw([{ label: 'far', value: 30, lo: 20, hi: 40 }], { domain: [0, 10] });
  assert.deepEqual(off.arrows, [['right']]);
  assert.deepEqual(off.dots, [], 'no dot where the estimate is not on the axis');
});

test('a log axis refuses values at or below 0, naming the row', async () => {
  assert.match(await refused([{ label: 'r1', value: 1, lo: 0, hi: 2 }], { scale: 'log' }), /r1.*above 0/);
  assert.match(await refused([first], { scale: 'log', baseline: 0 }), /baseline.*above 0/);
  assert.match(await refused([first], { scale: 'log', domain: [0, 2] }), /domain.*above 0/);
  assert.match(await refused([first], { scale: 'log', pooled: { value: 1, lo: -1, hi: 2 } }), /Pooled.*above 0/);
  assert.match(await refused([first], { scale: 'ln' }), /scale/);
});

test('a pooled row is never sorted into the rows, and the baseline still has to be on the axis', async () => {
  const fig = await draw([{ label: 'a', value: 1, lo: 0, hi: 2 }, { label: 'b', value: 3, lo: 2, hi: 4 }], { sort: true, pooled: { value: 2, lo: 1, hi: 3 } });
  assert.deepEqual(fig.rows.map((r) => r[0]), ['b', 'a', 'Pooled']);
  assert.match(await refused([first], { baseline: 5, domain: [0, 2] }), /baseline/);
});

test('the pooled note has its own space above the axis, at any width', async () => {
  for (const f of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', './interval-plot.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
  for (const width of [700, 340]) {
    const gap = await page.evaluate(([first, pooled, width]) => {
      const fig = atelierViz.intervalPlot([first], { interval: '95% CI', scale: 'log', baseline: 1, pooled });
      document.body.style.width = `${width}px`;
      document.body.replaceChildren(fig);
      return fig.querySelector('.interval__axis line').getBoundingClientRect().top - fig.querySelector('.interval__foot').getBoundingClientRect().bottom;
    }, [first, pooled, width]);
    assert.ok(gap >= 6, `${width}px wide: ${gap}px between the note and the axis`);
  }
});
