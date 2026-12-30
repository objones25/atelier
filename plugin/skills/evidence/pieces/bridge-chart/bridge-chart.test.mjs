// Run: node --test plugin/skills/evidence/pieces/bridge-chart/bridge-chart.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const FILES = ['../../../dataviz/assets/viz-core.js', './bridge-chart.js'];
for (const f of FILES) await import(f);
const v = globalThis.atelierViz;

const VERALLIA = 'https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free';
const OBR = 'https://obr.uk/forecast-evaluation-report-june-2026/';
const make = (from, to, steps) => ({ start: { label: 'start', value: from }, end: { label: 'end', value: to }, steps: steps.map((value, i) => ({ label: `s${i + 1}`, value })) });
const revenue = make(3456.1, 3331.5, [71.3, -167.3, -78.0, 49.4]);
const obr = { start: { label: 'March 2023 forecast', value: 85 }, end: { label: 'Outturn', value: 152 }, steps: [{ label: 'Spending', value: 101 }, { label: 'Receipts', value: -35 }] };

test(`Verallia 2025 revenue closes with no tolerance, despite float noise (${VERALLIA})`, () => {
  const b = v.bridge(revenue);
  assert.equal(b.residual, 0);
  assert.equal(b.state, 'quiet');
  assert.equal(b.largestRise.label, 's1');
  assert.equal(b.largestFall.label, 's2');
});

test(`Verallia 2025 adjusted EBITDA: 842.5 and five steps give 692.2 (${VERALLIA})`, () => {
  const b = v.bridge(make(842.5, 692.2, [57.6, -240.8, 47.7, -23.9, 9.1]));
  assert.equal(b.residual, 0);
  assert.equal(b.state, 'quiet');
});

test(`OBR borrowing 85 to 152 leaves 1: look at tolerance 0, quiet at 1, never absorbed (${OBR})`, () => {
  const b = v.bridge(obr);
  assert.equal(b.residual, 1);
  assert.equal(b.state, 'look');
  assert.deepEqual(b.rows.map((r) => r.kind), ['start', 'step', 'step', 'residual', 'end']);
  assert.deepEqual(b.rows.map((r) => r.value), [85, 101, -35, 1, 152]);
  const gap = b.rows[3];
  assert.deepEqual([gap.from, gap.to], [151, 152]);
  const within = v.bridge(obr, { tolerance: 1 });
  assert.equal(within.state, 'quiet');
  assert.equal(within.residual, 1);
  assert.match(within.text, /\+1.*unexplained.*within the tolerance of 1/);
  assert.match(b.text, /unexplained/);
  assert.doesNotMatch(b.text + within.text, /because of/);
});

test('subtotals are the running total of the steps so far and do not count as steps', () => {
  const b = v.bridge({ start: { label: 'a', value: 100 }, end: { label: 'b', value: 90 }, steps: [{ label: 'x', value: 20 }, { label: 'mid', subtotal: true }, { label: 'y', value: -30 }] });
  assert.equal(b.rows[2].kind, 'subtotal');
  assert.equal(b.rows[2].value, 120);
  assert.equal(b.residual, 0);
});

test('direction: good overall and per step', () => {
  const b = v.bridge({ start: { label: 'a', value: 10 }, end: { label: 'b', value: 12 }, steps: [{ label: 'cost', value: 4 }, { label: 'rebate', value: -2, good: 'up' }] }, { good: 'down' });
  assert.deepEqual(b.rows.slice(1, 3).map((r) => r.better), [false, false]);
  assert.equal(v.bridge(revenue).rows[1].better, true);
});

test('a null step is a gap: cannot tell, no residual, later steps are not placed', () => {
  const b = v.bridge(make(10, 20, [2, null, 3]));
  assert.equal(b.state, 'cannot-tell');
  assert.equal(b.residual, null);
  assert.deepEqual(b.rows.map((r) => r.kind), ['start', 'step', 'step', 'step', 'end']);
  assert.deepEqual([b.rows[1].to, b.rows[2].to, b.rows[3].to], [12, null, null]);
  assert.match(b.text, /s2.*no data|no data.*s2/);
});

test('ties for the largest rise are named together', () => {
  assert.match(v.bridge(make(0, 10, [5, 5])).text, /s1 and s2/);
});

test('bad input is refused with the row and the reason', () => {
  assert.throws(() => v.bridge(make(1, 2, [1, 'x'])), /step 2 \(s2\)/);
  assert.throws(() => v.bridge(make(null, 2, [1])), /start/);
  assert.throws(() => v.bridge(make(1, 2, [])), /step/);
  assert.throws(() => v.bridge(obr, { tolerance: -1 }), /tolerance/);
  assert.throws(() => v.bridge(obr, { good: 'left' }), /good/);
});

test('totals that dwarf the steps can break the axis; others cannot', () => {
  const a = v.bridgeAxis(v.bridge(revenue).rows);
  assert.ok(a.breakAt > 0 && a.breakAt < 3331.5);
  assert.equal(v.bridgeAxis(v.bridge(obr).rows).breakAt, null);
});

test('drawn: the gap is its own mark before the end, a broken axis is drawn and named, narrow columns become rows', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../../dataviz/assets/viz-core.css', './bridge-chart.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.bridgeChart(d, { layout: 'columns' })), { ...revenue, end: { label: 'end', value: 3332.5 } });
    assert.equal(await page.locator('.bridge__item[data-kind=residual] + .bridge__item[data-kind=end]').count(), 1);
    assert.match(await page.locator('.bridge__note').textContent(), /broken.*not at zero/i);
    assert.ok(await page.locator('.bridge__cut').count() >= 2);
    const tops = () => page.locator('.bridge__item').evaluateAll((n) => n.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(new Set(await tops()).size, 1);
    await page.getByRole('button', { name: /from zero/i }).click();
    assert.equal(await page.locator('.bridge__cut').count(), 0);
    assert.doesNotMatch(await page.locator('.bridge__note').textContent(), /broken/i);
    await page.setViewportSize({ width: 390, height: 800 });
    assert.equal(new Set(await tops()).size, 7);
  } finally { await browser.close(); }
});

test('drawn: a step with no data, and each step that cannot be placed, shows a placeholder', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.bridgeChart(d)), make(10, 20, [2, null, 3]));
    assert.equal(await page.locator('.bridge__missing').count(), 2);
  } finally { await browser.close(); }
});

test('over tolerance the unexplained amount leads the finding, and the two sums are in the caption', async () => {
  assert.match(v.bridge(obr).text, /^\+1 unexplained\./);
  assert.doesNotMatch(v.bridge(obr).text, /start plus steps/i);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.bridgeChart(d)), obr);
    assert.match(await page.locator('.bridge__note').textContent(), /Start plus steps is 151; the end total is 152\./);
  } finally { await browser.close(); }
});

test('a row can carry a note (a ledger entry) that sits with its own bar, is in the table, and stacks when narrow', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../../dataviz/assets/viz-core.css', './bridge-chart.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.bridgeChart(d)), { ...obr, steps: [{ ...obr.steps[0], note: 'VO-1, ward grants' }, obr.steps[1]] });
    assert.equal(await page.locator('.bridge__item[data-kind=step]').first().locator('.bridge__entry').textContent(), 'VO-1, ward grants');
    assert.match(await page.locator('.bridge__item[data-kind=residual] .bridge__entry').textContent(), /no step/i);
    assert.match(await page.locator('table').textContent(), /VO-1, ward grants/);
    // keyboard: either arrow pair walks the rows
    await page.locator('.bridge__item').first().focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^Receipts/);
    await page.setViewportSize({ width: 390, height: 800 });
    const row = page.locator('.bridge__item[data-kind=step]').first();
    const [label, track] = await Promise.all(['.bridge__label', '.bridge__track'].map((s) => row.locator(s).boundingBox()));
    assert.ok(label.width > 300 && track.y >= label.y + label.height - 1, `label ${label.width}px, track at ${track.y}`);
  } finally { await browser.close(); }
});

test('bars and the gap are drawn where the axis ticks put their values, in rows and columns, broken or from zero', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    await page.setContent('<!doctype html><meta charset="utf-8"><div id="slot"></div>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './bridge-chart.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const data = { ...revenue, end: { label: 'end', value: 3370 } };
    // from and to of every row, by hand: 3456.1 +71.3 -167.3 -78.0 +49.4 reaches 3331.5, the end total is 3370
    const spans = [[null, 3456.1], [3456.1, 3527.4], [3527.4, 3360.1], [3360.1, 3282.1], [3282.1, 3331.5], [3331.5, 3370], [null, 3370]];
    for (const [layout, broken] of [['rows', true], ['rows', false], ['columns', true], ['columns', false]]) {
      await page.evaluate(([d, o]) => document.getElementById('slot').replaceChildren(atelierViz.bridgeChart(d, o)), [data, { layout, broken }]);
      const got = await page.evaluate((columns) => {
        // the first and last tick mark the ends of the axis: their outer edges in rows, their centres in columns
        const ticks = [...document.querySelectorAll('.bridge__tick')];
        const [first, last] = [ticks[0], ticks.at(-1)].map((t) => ({ value: Number(t.textContent.replaceAll(',', '')), r: t.getBoundingClientRect() }));
        const p0 = columns ? first.r.y + first.r.height / 2 : first.r.left, p1 = columns ? last.r.y + last.r.height / 2 : last.r.right;
        const value = (px) => first.value + ((px - p0) / (p1 - p0)) * (last.value - first.value);
        return { low: first.value, perPx: Math.abs((last.value - first.value) / (p1 - p0)), spans: [...document.querySelectorAll('.bridge__item')].map((item) => {
          const r = item.querySelector('.bridge__bar, .bridge__dim').getBoundingClientRect();
          return (columns ? [value(r.bottom), value(r.top)] : [value(r.left), value(r.right)]);
        }) };
      }, layout === 'columns');
      assert.equal(got.low > 0, broken);
      spans.forEach(([from, to], i) => {
        const want = [from ?? got.low, to].sort((a, b) => a - b);
        want.forEach((x, k) => assert.ok(Math.abs(got.spans[i][k] - x) <= 1.5 * got.perPx, `${layout}${broken ? ' broken' : ''} row ${i}: ${got.spans[i]}, want ${want}`));
      });
    }
  } finally { await browser.close(); }
});

test('stacked with notes, nothing drawn for the gap crosses a label or note', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
    await page.setContent('<!doctype html><meta charset="utf-8"><div id="slot"></div>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './bridge-chart.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.bridgeChart(d)), { ...obr, end: { ...obr.end, value: 170, note: 'as published' } });
    const hits = await page.evaluate(() => {
      const texts = [...document.querySelectorAll('.bridge__label')].map((n) => n.getBoundingClientRect());
      const dim = document.querySelector('.bridge__dim');
      const inset = getComputedStyle(dim, '::before'), at = dim.getBoundingClientRect();
      const boxes = [...document.querySelectorAll('.bridge__witness, .bridge__arrow')].map((n) => n.getBoundingClientRect());
      if (inset.display !== 'none') boxes.push({ top: at.top + parseFloat(inset.top), bottom: at.bottom - parseFloat(inset.bottom) });
      return boxes.flatMap((b) => texts.filter((t) => b.top < t.bottom - 0.5 && b.bottom > t.top + 0.5).map((t) => `${Math.round(b.top)}..${Math.round(b.bottom)} over ${Math.round(t.top)}..${Math.round(t.bottom)}`));
    });
    assert.deepEqual(hits, []);
  } finally { await browser.close(); }
});

test('in print the axis button, which cannot be pressed, is gone and the broken-axis note stays', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><div id="slot"></div>');
    await page.addStyleTag({ path: fileURLToPath(new URL('./bridge-chart.css', import.meta.url)) });
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.bridgeChart(d)), revenue);
    assert.equal(await page.locator('.bridge__toggle').isVisible(), true);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('.bridge__toggle').isVisible(), false);
    assert.match(await page.locator('.bridge__note').textContent(), /axis is broken/);
  } finally { await browser.close(); }
});
