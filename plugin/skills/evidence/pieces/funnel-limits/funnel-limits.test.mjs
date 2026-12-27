// Run: node --test plugin/skills/evidence/pieces/funnel-limits/funnel-limits.test.mjs
// Sources: exact limits and pooled benchmark https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/
// 99.8% (3 sigma) limits https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const SCRIPTS = ['../../../dataviz/assets/viz-core.js', './funnel-limits.js'];
for (const f of SCRIPTS) await import(f);
const v = globalThis.atelierViz;

/* independent oracle: binomial tails as exact integer fractions, p = a / b */
const SCALE = 10n ** 30n;
function exactBinomial(n, a, b) {
  const [N, A, C] = [BigInt(n), BigInt(a), BigInt(b - a)];
  const terms = [];
  let choose = 1n;
  for (let i = 0n; i <= N; i++) { terms.push(choose * A ** i * C ** (N - i)); choose = (choose * (N - i)) / (i + 1n); }
  const all = BigInt(b) ** N;
  const sum = (from, to) => Number((terms.slice(from, to).reduce((s, t) => s + t, 0n) * SCALE) / all) / 1e30;
  return { atLeast: (k) => sum(k, n + 1), atMost: (k) => sum(0, k + 1) };
}
/* independent oracle: P(X >= k) for Poisson is the gamma integral from 0 to the mean (Simpson) */
function poissonByIntegral(k, mean) {
  let logFact = 0;
  for (let i = 2; i < k; i++) logFact += Math.log(i);
  const f = (t) => (t === 0 ? (k === 1 ? 1 : 0) : Math.exp((k - 1) * Math.log(t) - t - logFact));
  const steps = 20000, h = mean / steps;
  let s = f(0) + f(mean);
  for (let i = 1; i < steps; i++) s += f(i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
const close = (got, want, rel = 1e-9) => assert.ok(Math.abs(got - want) <= rel * Math.max(Math.abs(want), 1e-12), `got ${got}, want ${want}`);

test('binomial tails match exact integer fractions (independent implementation)', () => {
  for (const [n, a, b] of [[1, 1, 2], [20, 1, 10], [56, 345, 1406], [80, 97, 100]]) {
    const want = exactBinomial(n, a, b);
    for (let k = 0; k <= n; k++) {
      const got = v.funnelTails('proportion', k, n, a / b);
      for (const side of ['atLeast', 'atMost']) if (want[side](k) > 1e-12) close(got[side], want[side](k));
    }
  }
});

test('Poisson tails match the gamma integral (independent implementation)', () => {
  for (const mean of [0.4, 3, 17.5, 120]) for (const k of [1, 2, 5, 20, 100, 150]) {
    const want = poissonByIntegral(k, mean);
    if (want < 1e-10 || want > 1 - 1e-10) continue;
    close(v.funnelTails('ratio', k, mean, 1).atLeast, want, 1e-8);
    close(v.funnelTails('ratio', k - 1, mean, 1).atMost, 1 - want, 1e-6);
  }
});

test('a large unit keeps its precision in log space', () => {
  const t = v.funnelTails('proportion', 500000, 1000000, 0.5);
  close(t.atLeast + t.atMost - 1, 0.000797884, 1e-4); // the middle term, sqrt(2 / (pi n))
});

test('n = 56, p = 345/1406: cuts are where the exact tail drops below 0.025 and 0.001 (https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/ for 3 sigma)', () => {
  const exact = exactBinomial(56, 345, 1406);
  const k = [...Array(57).keys()];
  for (const level of [95, 99.8]) {
    const tail = (100 - level) / 200;
    const cuts = v.funnelCuts('proportion', 56, 345 / 1406, level);
    assert.equal(cuts.high, k.find((x) => exact.atLeast(x) < tail), `upper ${level}`);
    assert.equal(cuts.low, k.findLast((x) => exact.atMost(x) < tail), `lower ${level}`);
  }
});

test('a count is strictly outside the drawn line exactly when the tail rule flags it', () => {
  for (const p of [0.02, 0.2454, 0.5, 0.93]) for (const n of [1, 3, 8, 25, 56, 143]) for (const level of [95, 99.8]) {
    const { lowAt, highAt } = v.funnelCuts('proportion', n, p, level);
    const tail = (100 - level) / 200;
    for (let k = 0; k <= n; k++) {
      const t = v.funnelTails('proportion', k, n, p);
      assert.equal(highAt !== null && k > highAt, t.atLeast < tail, `p ${p} n ${n} k ${k} above, line ${highAt}`);
      assert.equal(lowAt !== null && k < lowAt, t.atMost < tail, `p ${p} n ${n} k ${k} below, line ${lowAt}`);
    }
  }
});

// twelve units at 10 of 100 give or take, one far above, one a little above
const sites = () => [
  ...[9, 11, 10, 8, 12, 10, 9, 11, 10, 9, 11, 10].map((events, i) => ({ name: `Site ${i + 1}`, events, n: 100 })),
  { name: 'Harbour', events: 27, n: 100 }, { name: 'Mill', events: 18, n: 100 }, { name: 'Tiny', events: 2, n: 6 },
];

test('the benchmark is pooled over cases, and only units beyond a limit are flagged', () => {
  const s = v.funnelStats(sites());
  close(s.benchmark, 167 / 1406);
  assert.equal(s.overdispersed, false, `dispersion ${s.dispersion}`);
  assert.equal(s.state, 'look');
  const flagged = Object.fromEntries(s.units.filter((u) => u.side).map((u) => [u.name, `${u.zone} ${u.side}`]));
  assert.deepEqual(flagged, { Harbour: '2 above' });
  assert.match(s.text, /Harbour/);
  assert.match(s.text, /by chance/i);
  assert.doesNotMatch(s.text, /worse|the same/i);
});

test('the finding is short: units outside, benchmark, one clause on chance; counts go in the caption', () => {
  const s = v.funnelStats(sites());
  assert.match(s.text, /^Outside the 99\.8% limits: Harbour \(above\)\. Benchmark: pooled 11\.9%\. About 0\.4 of 15 units expected outside 95% by chance\.$/);
  assert.match(s.caption, /167 of 1,406/);
  assert.match(s.caption, /99\.8%/);
});

test('the number expected outside by chance is the sum of each unit\'s own flagged probability', () => {
  const rows = [{ name: 'a', events: 3, n: 20 }, { name: 'b', events: 4, n: 40 }, { name: 'c', events: 1, n: 12 }];
  const s = v.funnelStats(rows, { benchmark: 0.1, levels: [95] });
  let want = 0;
  for (const r of rows) {
    const exact = exactBinomial(r.n, 1, 10);
    for (let k = 0; k <= r.n; k++) if (exact.atLeast(k) < 0.025 || exact.atMost(k) < 0.025) want += exact.atMost(k) - (k ? exact.atMost(k - 1) : 0);
  }
  close(s.expected[0], want);
});

test('dispersion clearly above 1: limits called too narrow, no unit gets a verdict', () => {
  // benchmark 50%, n = 100: every unit is 2 standard errors out, so the factor is 4
  const rows = Array.from({ length: 12 }, (_, i) => ({ name: `u${i}`, events: i % 2 ? 60 : 40, n: 100 }));
  const s = v.funnelStats(rows, { benchmark: 0.5 });
  close(s.dispersion, 4);
  assert.equal(s.overdispersed, true);
  assert.equal(s.state, 'cannot-tell');
  assert.match(s.text, /too narrow/);
  assert.ok(s.units.every((u) => u.side === null && u.zone === 0));
});

test('observed against expected uses Poisson limits around 1', () => {
  const s = v.funnelStats([
    { name: 'North', observed: 30, expected: 14 }, { name: 'South', observed: 11, expected: 12.5 },
    { name: 'East', observed: 0, expected: 9 }, { name: 'West', observed: 21, expected: 19 },
    ...Array.from({ length: 10 }, (_, i) => ({ name: `w${i}`, observed: 10 + (i % 3) - 1, expected: 10 })),
  ]);
  assert.equal(s.kind, 'ratio');
  assert.equal(s.benchmark, 1);
  const flagged = Object.fromEntries(s.units.filter((u) => u.side).map((u) => [u.name, `${u.zone} ${u.side}`]));
  // P(X >= 30 | 14) = 0.00014, P(X <= 0 | 9) = 0.00012
  assert.deepEqual(flagged, { North: '2 above', East: '2 below' });
});

test('units too small to be flagged at any count, or a single unit, are cannot-tell', () => {
  assert.equal(v.funnelStats([{ name: 'a', events: 1, n: 2 }, { name: 'b', events: 1, n: 2 }]).state, 'cannot-tell');
  assert.equal(v.funnelStats([{ name: 'a', events: 3, n: 40 }]).state, 'cannot-tell');
  assert.equal(v.funnelStats([{ name: 'a', events: 0, n: 40 }, { name: 'b', events: 0, n: 30 }]).state, 'cannot-tell');
});

test('null is a gap, counted and said, never zero', () => {
  const s = v.funnelStats([...sites(), { name: 'Closed', events: null, n: 40 }]);
  close(s.benchmark, 167 / 1406);
  assert.equal(s.missing.length, 1);
  assert.match(s.text, /1 unit has no data/);
});

test('bad input names the row and the reason', () => {
  const bad = (row, why) => assert.throws(() => v.funnelStats([{ name: 'ok', events: 1, n: 9 }, row]), why);
  bad({ name: 'Ward 2', events: 12, n: 9 }, /row 2 \(Ward 2\).*events.*above n/);
  bad({ name: 'Ward 2', events: 1.5, n: 9 }, /Ward 2.*whole number/);
  bad({ name: 'Ward 2', events: 0, n: 0 }, /Ward 2.*n/);
  bad({ name: 'Ward 2', observed: 3, expected: 2 }, /Ward 2/);
  bad({ events: 1, n: 9 }, /row 2.*name/);
  assert.throws(() => v.funnelStats([]), /rows/);
  assert.throws(() => v.funnelStats(sites(), { levels: [99.8, 95] }), /levels/);
});

test('the toggle moves the same dots sideways, and reduced motion does not animate', async () => {
  const browser = await chromium.launch();
  try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      await page.setContent('<!doctype html><body style="width:700px;--dur-4:400ms"></body>');
      for (const f of SCRIPTS) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
      await page.addStyleTag({ path: fileURLToPath(new URL('./funnel-limits.css', import.meta.url)) });
      await page.evaluate((rows) => document.body.append(atelierViz.funnelLimits(rows)), sites());
      assert.match(await page.locator('.viz__finding').textContent(), /Harbour/);
      // the ends of the ranking are named with their size in the league table
      await page.getByRole('button', { name: 'League table' }).click();
      assert.deepEqual(await page.locator('.funnel-limits__end:visible').allTextContents(), ['Tiny, 2 of 6', 'Site 4, 8 of 100']);
      await page.getByRole('button', { name: 'Funnel' }).click();
      const dots = () => page.locator('.funnel-limits__dot').evaluateAll((els) => els.map((e) => [e.style.left, e.style.top]));
      const funnel = await dots();
      await page.getByRole('button', { name: 'League table' }).click();
      const league = await dots();
      assert.equal(league.length, 15);
      assert.deepEqual(league.map((d) => d[1]), funnel.map((d) => d[1]), 'the rate does not move');
      assert.notDeepEqual(league.map((d) => d[0]), funnel.map((d) => d[0]));
      const duration = await page.locator('.funnel-limits__dot').first().evaluate((e) => getComputedStyle(e).transitionDuration);
      assert.equal(duration, reducedMotion === 'reduce' ? '0s' : '0.4s');
      await page.close();
    }
  } finally { await browser.close(); }
});
