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

test('a run does not carry across a rebase, even where the readings stay on one side of the new centre', () => {
  // 5 above before the rebase and 4 above after it: 9 in a row if the run were carried
  const after = [101, 101, 101, 101, ...Array.from({ length: 20 }, (_, i) => (i % 2 ? 99 : 97))];
  const r = v.controlLimits(rows([...calm(20), 101, 101, 101, 101, 101, ...after]), { baseline: ['p1', 'p20'], rebase: [{ at: 'p26', reason: 'new pump' }] });
  assert.ok(r.segments[1].centre < 101);
  assert.deepEqual(runs(r), []);
});

test('readings in a stretch with no limits are not counted as tested, and the finding names the stretch', () => {
  const values = [1, 50, 3, 70, 2, ...calm(20)];
  const past = v.controlLimits(rows(values), { rebase: [{ at: 'p6', reason: 'new pump' }] });
  assert.match(past.text, /broken in the 20 readings tested\./);
  assert.match(past.text, /Not tested: p1 to p5 \(5 readings in the baseline; limits need at least 10\)\./);
  // past and superseded by the rebase: nothing can test it later, so it does not block quiet
  assert.equal(past.state, 'quiet');
  const now = v.controlLimits(rows([...calm(20), 1, 50, 3]), { rebase: [{ at: 'p21', reason: 'new pump' }] });
  assert.equal(now.state, 'cannot-tell');
  assert.doesNotMatch(now.text, /Neither rule/);
  // a signal elsewhere does not hide the untested stretch
  assert.match(v.controlLimits(rows([1, 50, 3, ...calm(20), 150]), { rebase: [{ at: 'p4', reason: 'r' }], baseline: undefined }).text, /Not tested: p1 to p3/);
});

test('p-chart limits are held within 0 and 1', () => {
  const at = (count) => v.controlLimits(Array.from({ length: 20 }, (_, i) => ({ at: `q${i}`, count, n: 100 })), { chart: 'p' }).segments[0];
  assert.equal(at(1).lower[0], 0);
  assert.equal(at(99).upper[0], 1);
});

test('rare rates keep two significant digits', () => {
  const r = v.controlLimits(Array.from({ length: 24 }, (_, i) => ({ at: `d${i}`, count: i === 23 ? 30 : 3 + (i % 3), n: 100000 })), { chart: 'p' });
  assert.doesNotMatch(r.text, /(^|\s)0%/);
  assert.match(r.text, /Centre 0\.00\d+%/);
});

test('individuals with a small spread keep enough decimals to tell the limits from the centre', () => {
  const r = v.controlLimits(rows(calm(24).map((x) => 1 + (x - 100) / 1000)));
  assert.match(r.text, /Centre 1, limits 0\.9947 to 1\.0053\./);
});

test('specification minimum counts readings below it', () => {
  const r = v.controlLimits(rows(calm(24)), { spec: { lo: 99.5 } });
  assert.equal(r.state, 'look');
  assert.match(r.text, /12 readings outside specification/);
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
    assert.deepEqual(await page.locator('.control-chart__rule').allTextContents(), ['began p21', '8th in a row, p28']);
    assert.equal(await page.locator('.control-chart__since').count(), 1);
    assert.equal(await page.locator('tbody tr').count(), 28);
  } finally { await browser.close(); }
});

test('a run rule is known only on its Nth reading; a point beyond the limits at once', () => {
  const opts = { baseline: ['p1', 'p20'] };
  const fired = (values, more) => v.controlLimits(rows(values), { ...opts, ...more }).signals.map((s) => [s.rule, s.from, s.to, s.fired]);
  const ten = [...calm(20), ...Array(10).fill(101)];
  assert.deepEqual(fired(ten), [['run', 20, 29, 27]]);
  assert.deepEqual(fired(ten, { runLength: 7 }), [['run', 20, 29, 26]]);
  for (const breaker of [100, null]) {
    const broken = [...calm(20), 101, 101, 101, 101, breaker, ...Array(8).fill(101)];
    assert.deepEqual(fired(broken), [['run', 25, 32, 32]], String(breaker));
    assert.deepEqual(fired(broken, { runLength: 7 }), [['run', 25, 32, 31]], String(breaker));
  }
  assert.deepEqual(fired([...calm(20), 150, 151]), [['beyond', 20, 21, 20]]);
});

test('the finding leads with the run and both its dates', () => {
  const r = v.controlLimits(rows([...calm(20), 150, 99, ...Array(10).fill(101)]), { baseline: ['p1', 'p20'] });
  assert.match(r.text, /^10 in a row above the centre line since p23; the rule of 8 in a row was first met at p30\./);
  assert.match(r.text, /1 reading above the upper limit at p21/);
});

const draw = async (width, data, options, look) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './control-chart.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(([d, o]) => document.body.append(atelierViz.controlChart(d, o)), [data, options]);
    return await page.evaluate(look);
  } finally { await browser.close(); }
};
const piles = () => {
  const dots = (kind) => [...document.querySelectorAll(`.control-chart__pile-${kind}`)].map((d) => ({ i: +d.dataset.i, x: +d.dataset.x, y: +d.dataset.y }));
  const plot = Object.fromEntries([...document.querySelectorAll('[data-reading]')].map((d) => [d.dataset.reading, +d.getAttribute('data-y')]));
  const box = document.querySelector('.control-chart__pile');
  return { base: dots('base'), flag: dots('flag'), other: dots('other'), plot, shown: Boolean(box && box.getBoundingClientRect().width) };
};

test('margin piles: baseline and flagged readings at their true heights, moved only sideways', async () => {
  const values = [...calm(20), 99, ...Array(9).fill(104)];
  const r = await draw(1200, rows(values), { baseline: ['p1', 'p20'] }, piles);
  assert.ok(r.shown);
  assert.equal(r.base.length, 20);
  assert.deepEqual(r.flag.map((d) => d.i).sort((a, b) => a - b), [21, 22, 23, 24, 25, 26, 27, 28, 29]);
  assert.deepEqual(r.other.map((d) => d.i), [20]);
  const all = [...r.base, ...r.flag, ...r.other];
  for (const d of all) assert.equal(d.y, r.plot[d.i], `reading ${d.i}`);
  for (const [k, a] of all.entries()) for (const b of all.slice(k + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 5.9, `${a.i} overlaps ${b.i}`);
});

test('no pile when narrow, and none for a p-chart, whose limits vary by point', async () => {
  assert.equal((await draw(390, rows(calm(24)), {}, piles)).shown, false);
  const p = await draw(1200, calm(24).map((x, i) => ({ at: `p${i}`, count: x, n: 1000 })), { chart: 'p' }, piles);
  assert.equal(p.base.length, 0);
});

test('the margin piles share the plot\'s y scale, and the flagged pile stands apart from the baseline pile', async () => {
  const r = await draw(1200, rows([...calm(20), ...Array(9).fill(101.5)]), { baseline: ['p1', 'p20'] }, () => {
    const top = (sel) => document.querySelector(sel).getBoundingClientRect().top;
    const xs = (kind) => [...document.querySelectorAll(`.control-chart__pile-${kind}`)].map((d) => +d.dataset.x);
    return { plot: top('.viz-frame__plot'), pile: top('.control-chart__pile'), names: top('.control-chart__names'), base: xs('base'), flag: xs('flag') };
  });
  assert.ok(Math.abs(r.pile - r.plot) < 1, `pile starts at ${r.pile}, plot at ${r.plot}`);
  assert.ok(Math.abs(r.names - r.plot) < 1, `names start at ${r.names}, plot at ${r.plot}`);
  assert.ok(Math.min(...r.flag) > Math.max(...r.base) + 6, `flag from ${Math.min(...r.flag)}, base to ${Math.max(...r.base)}`);
});

test('the untested stretch is marked over its own readings and nowhere else', async () => {
  const r = await draw(1200, rows([1, 50, 3, 70, 2, ...calm(20)]), { rebase: [{ at: 'p6', reason: 'new pump' }] }, () => {
    const box = (e) => e.getBoundingClientRect();
    const x = (i) => { const b = box(document.querySelector(`[data-reading="${i}"]`)); return b.left + b.width / 2; };
    const mark = box(document.querySelector('.control-chart__untested'));
    return { x4: x(4), x5: x(5), x0: x(0), left: mark.left, right: mark.right, names: [...document.querySelectorAll('.control-chart__rule')].map((e) => e.textContent) };
  });
  assert.ok(r.left <= r.x0 && r.right > r.x4 && r.right < r.x5, JSON.stringify(r));
  assert.deepEqual(r.names, ['not tested']);
});

test('dots, limits, centre and specification sit where the axis ticks say their values are', async () => {
  const values = [...calm(20), 99, ...Array(9).fill(104)];
  const r = await draw(1200, rows(values), { baseline: ['p1', 'p20'], spec: { lo: 92, hi: 108 } }, () => {
    const mid = (e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, left: b.left, right: b.right }; };
    const ys = (sel) => [...document.querySelectorAll(sel)].flatMap((path) => [...path.getAttribute('d').matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => new DOMPoint(+m[1], +m[2]).matrixTransform(path.getScreenCTM()).y));
    return {
      ticks: [...document.querySelectorAll('.viz-frame__y > span')].map((t) => ({ v: parseFloat(t.textContent), y: mid(t).y })),
      dots: [...document.querySelectorAll('[data-reading]')].map((d) => ({ i: +d.dataset.reading, ...mid(d) })),
      spec: [...document.querySelectorAll('.control-chart__spec')].map((l) => mid(l).y),
      centre: ys('path.control-chart__centre'), limit: ys('path.control-chart__limit'),
      xTicks: [...document.querySelectorAll('.viz-frame__x span')].map(mid),
    };
  });
  const [a, b] = [r.ticks[0], r.ticks.at(-1)];
  const at = (value) => a.y + ((value - a.v) / (b.v - a.v)) * (b.y - a.y);
  const close = (y, value, what) => assert.ok(Math.abs(y - at(value)) < 1, `${what} drawn at ${y}, ${value} belongs at ${at(value)}`);
  assert.equal(r.dots.length, 30);
  for (const d of r.dots) close(d.y, values[d.i], `reading ${d.i}`);
  close(r.spec[0], 92, 'spec min');
  close(r.spec[1], 108, 'spec max');
  const sigma = 2 / 1.128;
  for (const y of r.centre) close(y, 100, 'centre');
  for (const y of r.limit) close(y, y < at(100) ? 100 + 3 * sigma : 100 - 3 * sigma, 'limit');
  assert.ok(r.limit.some((y) => y < at(100)) && r.limit.some((y) => y > at(100)));
  const x = (i) => r.dots.find((d) => d.i === i).x;
  assert.ok(Math.abs(r.xTicks[0].left - x(0)) < 1 && Math.abs(r.xTicks[1].x - x(14)) < 1 && Math.abs(r.xTicks[2].right - x(29)) < 1, JSON.stringify([r.xTicks, x(0), x(14), x(29)]));
});

const boxes = () => {
  const plot = document.querySelector('.viz-frame__plot').getBoundingClientRect();
  const seen = (sel) => [...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0).map((b) => [b.left, b.right]);
  return { plot: [plot.left, plot.right], ticks: seen('.viz-frame__x span'), names: seen('.control-chart__rule'), page: document.documentElement.scrollWidth };
};

test('long labels at 390: tick labels never overlap, and ticks and bracket names stay inside', async () => {
  const data = (suffix) => rows([...calm(20), ...Array(10).fill(104)]).map((r, i) => ({ ...r, at: `2026-03-${String(i + 1).padStart(2, '0')}${suffix}` }));
  for (const suffix of ['', 'T08:00', 'T08:00:00+01:00', 'T08:00:00+01:00 batch B-2291 line 4']) {
    const r = await draw(390, data(suffix), { baseline: [`2026-03-01${suffix}`, `2026-03-20${suffix}`] }, boxes);
    for (const [left, right] of [...r.ticks, ...r.names]) assert.ok(left >= r.plot[0] - 1 && right <= r.plot[1] + 1, `${suffix}: ${left} to ${right} outside ${r.plot}`);
    for (const [i, a] of r.ticks.entries()) for (const b of r.ticks.slice(i + 1)) assert.ok(a[1] <= b[0] || b[1] <= a[0], `${suffix}: ticks overlap ${a} and ${b}`);
    assert.ok(r.page <= 390, `${suffix}: page is ${r.page} wide`);
    if (!suffix) assert.equal(r.ticks.length, 3, 'short dates all fit');
    else if (suffix.length < 10) assert.ok(r.ticks.length >= 2);
  }
});
