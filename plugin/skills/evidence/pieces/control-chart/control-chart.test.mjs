// Run: node --test plugin/skills/evidence/pieces/control-chart/control-chart.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const FILES = ['../../../dataviz/assets/viz-core.js', './control-chart.js'];
for (const f of FILES) await import(f);
const v = globalThis.atelierViz;

const rows = (values) => values.map((value, i) => ({ at: `p${i + 1}`, value }));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
// alternates around 100 so the baseline breaks no rule: centre 100, mean moving range 2
const calm = (n) => Array.from({ length: n }, (_, i) => (i % 2 ? 99 : 101));
const runs = (r) => r.signals.filter((s) => s.rule === 'run').map((s) => [s.from, s.to, s.side]);

test('NIST individuals example: https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm', () => {
  const r = v.controlLimits(rows([49.6, 47.6, 49.9, 51.3, 47.8, 51.2, 52.6, 52.4, 53.6, 52.1]));
  const s = r.segments[0];
  near(s.centre, 50.81, 5e-4);
  near(s.mr, 1.8778, 5e-5);
  near(s.upper[0], 55.8041, 5e-3);
  near(s.lower[0], 45.8159, 5e-3);
  assert.deepEqual(r.signals, []);
  assert.equal(r.state, 'quiet');
});

test('Mohammed et al. blood pressures, reading 6 below the limit: https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf', () => {
  const r = v.controlLimits(rows([169, 172, 175, 174, 161, 142, 174, 171, 168, 174, 180, 194, 161, 181, 175, 176, 186, 166, 157, 183, 177, 171, 185, 176, 181, 174]));
  const s = r.segments[0];
  near(s.centre, 173.2, 0.05);
  near(s.mr, 11, 1e-9);
  near(s.lower[0], 143.9, 0.06); // the paper rounds 3/1.128 to 2.66
  near(s.upper[0], 202.5, 0.06);
  assert.deepEqual(r.signals.map((x) => [x.rule, x.from, x.to, x.side]), [['beyond', 5, 5, 'below']]);
  assert.equal(r.state, 'look');
  assert.equal(s.provisional, false);
});

test('Mohammed et al. p-chart limits for n = 56 with p = 345/1406: https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf', () => {
  // only the totals and quarter 1's n are used by the paper's limits; the other quarters are a split made up here
  const rest = Array.from({ length: 9 }, (_, i) => ({ at: `q${i + 2}`, count: i ? 37 : 33, n: 150 }));
  const r = v.controlLimits([{ at: 'q1', count: 345 - 329, n: 56 }, ...rest], { chart: 'p' });
  const s = r.segments[0];
  near(s.centre, 345 / 1406, 1e-12);
  near(s.lower[0], 0.07, 0.005);
  near(s.upper[0], 0.42, 0.005);
  assert.ok(s.upper[1] < s.upper[0], 'a larger denominator has tighter limits');
});

test('hand case: 7 on one side is quiet at the default 8, flagged at runLength 7; 8 is flagged', () => {
  const opts = { baseline: ['p1', 'p20'] };
  const seven = rows([...calm(20), 101, 101, 101, 101, 101, 101, 101]);
  // p19 is 101 and p20 is 99, so the run starts at p21
  assert.deepEqual(runs(v.controlLimits(seven, opts)), []);
  assert.deepEqual(runs(v.controlLimits(seven, { ...opts, runLength: 7 })), [[20, 26, 'above']]);
  const eight = [...seven, { at: 'p28', value: 101 }, { at: 'p29', value: 99 }];
  const r = v.controlLimits(eight, opts);
  assert.deepEqual(runs(r), [[20, 27, 'above']]);
  assert.match(r.text, /8 in a row above .*since p21/);
});

test('a point on the centre line breaks the run, and so does a gap', () => {
  const opts = { baseline: ['p1', 'p20'] };
  for (const breaker of [100, null])
    assert.deepEqual(runs(v.controlLimits(rows([...calm(20), 101, 101, 101, 101, breaker, 101, 101, 101, 101]), opts)), [], String(breaker));
});

test('no moving range is taken across a null', () => {
  const r = v.controlLimits(rows([...calm(6), null, 201, 199, 201, 199, 201, 199]));
  near(r.segments[0].mr, 2, 1e-9);
});

test('a frozen baseline ignores later points', () => {
  const r = v.controlLimits(rows([...calm(20), 150, 160]), { baseline: ['p1', 'p20'] });
  near(r.segments[0].centre, 100, 1e-9);
  assert.deepEqual(r.signals.map((s) => [s.rule, s.from, s.to]), [['beyond', 20, 21]]);
  assert.deepEqual(r.segments[0].baseline, [0, 19]);
});

test('rebase starts new limits, keeps the reason and ends the old run', () => {
  const r = v.controlLimits(rows([...calm(20), ...calm(20).map((x) => x + 50)]), { rebase: [{ at: 'p21', reason: 'new pump' }] });
  assert.equal(r.segments.length, 2);
  near(r.segments[1].centre, 150, 1e-9);
  assert.equal(r.segments[1].reason, 'new pump');
  assert.deepEqual(r.signals, []);
});

test('under 20 points is provisional, under 10 gets no limits and cannot tell', () => {
  const some = v.controlLimits(rows(calm(19)));
  assert.equal(some.segments[0].provisional, true);
  assert.match(some.text, /provisional/i);
  const few = v.controlLimits(rows(calm(9)));
  assert.equal(few.segments[0].centre, null);
  assert.equal(few.state, 'cannot-tell');
  assert.match(few.text, /9 readings.*10/);
  assert.equal(v.controlLimits(rows(calm(10))).state, 'quiet');
});

test('no spread, a stale source and a missing latest reading cannot tell', () => {
  assert.equal(v.controlLimits(rows(Array(12).fill(5))).state, 'cannot-tell');
  assert.equal(v.controlLimits(rows(calm(24)), { stale: true }).state, 'cannot-tell');
  assert.equal(v.controlLimits(rows([...calm(24), null])).state, 'cannot-tell');
});

test('specification limits are reported apart from control limits', () => {
  const r = v.controlLimits(rows(calm(24)), { spec: { hi: 100.5 } });
  assert.deepEqual(r.signals, []);
  assert.equal(r.state, 'look');
  assert.match(r.text, /12 readings outside specification/);
});

test('bad input is refused with the row and the reason', () => {
  assert.throws(() => v.controlLimits([{ at: 'a', value: 'x' }]), /row 1.*value/);
  assert.throws(() => v.controlLimits([{ at: 'a', value: 1 }, { at: 'a', value: 2 }]), /row 2.*a/);
  assert.throws(() => v.controlLimits([{ at: 'a', count: 5, n: 4 }], { chart: 'p' }), /row 1.*count/);
  assert.throws(() => v.controlLimits(rows(calm(12)), { baseline: ['p1', 'zz'] }), /zz/);
  assert.throws(() => v.controlLimits(rows(calm(12)), { rebase: [{ at: 'p5' }] }), /reason/);
  assert.throws(() => v.controlLimits(rows(calm(12)), { runLength: 1 }), /runLength/);
});

test('the finding never says "stable" or "real change"', () => {
  for (const values of [calm(24), [...calm(20), 140], calm(5)])
    assert.doesNotMatch(v.controlLimits(rows(values)).text, /stable|real change/i);
});

test('figure: finding, one bracket per signal with its rule, and a data twin', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((data) => document.body.append(atelierViz.controlChart(data, { baseline: ['p1', 'p20'] })), rows([...calm(20), 101, 101, 101, 101, 101, 101, 101, 101]));
    assert.equal(await page.locator('.viz__finding').getAttribute('data-state'), 'look');
    assert.deepEqual(await page.locator('.control-chart__rule').allTextContents(), ['8 in a row above, since p21']);
    assert.equal(await page.locator('.control-chart__since').count(), 1);
    assert.equal(await page.locator('tbody tr').count(), 28);
  } finally { await browser.close(); }
});
