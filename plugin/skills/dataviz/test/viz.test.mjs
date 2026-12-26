// Pure logic of the kit; the DOM parts are exercised by each demo.html. Run: node --test plugin/skills/dataviz/test/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('../assets/viz-core.js');
for (const p of ['kpi-tile', 'bullet-chart', 'horizon-chart', 'calendar-heatmap', 'waffle-chart', 'uptime-strip', 'ridgeline', 'marey-chart', 'interval-plot', 'slope-chart', 'sparkline-table'])
  await import(`../pieces/${p}/${p}.js`);
const v = globalThis.atelierViz;

test('series: null is a gap, anything else non-finite throws', () => {
  assert.doesNotThrow(() => v.series([1, null, 2], 'x'));
  for (const bad of [[1, NaN], [1, '2'], [], [null, null], 'no']) assert.throws(() => v.series(bad, 'x'), TypeError);
});

test('axis steps are 1, 2 or 5 times a power of ten', () => {
  assert.deepEqual([0.7, 1, 2.2, 10.75, 0.03].map(v.niceStep), [1, 1, 5, 20, 0.05]);
});

test('quantile interpolates', () => {
  assert.equal(v.quantile([4, 1, 3, 2], 0.5), 2.5);
  assert.equal(v.quantile([10, 20, 30], 0.95), 29);
});

test('delta: percent is withheld when the base is zero', () => {
  assert.deepEqual(v.delta(110, 100, 'up'), { diff: 10, pct: 10, verdict: 'better' });
  assert.deepEqual(v.delta(110, 100, 'down'), { diff: 10, pct: 10, verdict: 'worse' });
  assert.deepEqual(v.delta(5, 0, 'up'), { diff: 5, pct: null, verdict: 'better' });
  assert.equal(v.delta(7, 7, 'up').verdict, 'flat');
});

test('kpi: the arrow follows the sign of the change, whatever the verdict', () => {
  assert.deepEqual([3.3, -0.4, 0].map(v.arrow), ['▲', '▼', '■']);
});

test('bullet: band index and target verdict follow the direction', () => {
  assert.deepEqual(v.bulletStatus(72, 80, [50, 70, 100], 'up'), { band: 'good', met: false });
  assert.deepEqual(v.bulletStatus(30, 40, [50, 70, 100], 'down'), { band: 'good', met: true });
});

test('horizon: a value fills whole bands then part of the next', () => {
  assert.deepEqual(v.bandFill(62.5, 100, 4), [1, 1, 0.5, 0]);
});

test('calendar: bins are equal-width, zero and missing stand apart', () => {
  assert.equal(v.heatStep(null, 100, 5), null);
  assert.equal(v.heatStep(0, 100, 5), 0);
  assert.equal(v.heatStep(1, 100, 5), 1);
  assert.equal(v.heatStep(100, 100, 5), 5);
});

test('waffle: largest remainder fills exactly the share of the total', () => {
  assert.deepEqual(v.apportion([1, 1, 1], 3), [34, 33, 33]);
  assert.deepEqual(v.apportion([50, 20], 100), [50, 20]);
  assert.throws(() => v.apportion([60, 50], 100), RangeError);
});

test('uptime counts only days with data', () => {
  const days = [{ status: 'ok' }, { status: 'down', downtime_min: 144 }, { status: 'none' }];
  assert.equal(v.uptime(days), 95);
});

test('ridgeline: histogram shares sum to 1 and the top edge is included', () => {
  assert.deepEqual(v.histogram([0, 1, 9, 10], 2, [0, 10]), [0.5, 0.5]);
  assert.throws(() => v.histogram([11], 2, [0, 10]), RangeError);
});

test('marey: run is the slope, the gap before it is the wait', () => {
  assert.deepEqual(v.mareySegments({ name: 'a', queued: 0, stages: [{ start: 2, end: 5 }, { start: 12, end: 13 }] }), [
    { start: 2, end: 5, wait: 2, run: 3, failed: false },
    { start: 12, end: 13, wait: 7, run: 1, failed: false },
  ]);
  // a running stage is measured up to now
  assert.deepEqual(v.mareySegments({ name: 'b', stages: [{ start: 1, end: null }] }, 4), [{ start: 1, end: null, wait: 0, run: 3, failed: false }]);
});

test('marey: overlapping or impossible times throw', () => {
  const bad = [
    [{ start: 5, end: 4 }], [{ start: 0, end: 5 }, { start: 4, end: 6 }],
    [{ start: 0, end: null }, { start: 4, end: 6 }], [{ start: 0, end: null }], [],
  ];
  for (const stages of bad) assert.throws(() => v.mareySegments({ name: 'x', stages }), /x/);
});

test('marey: waits that overlap or touch get their own lanes, a free lane is reused', () => {
  assert.deepEqual(v.stallLanes([[0, 6], [2, 8], [6, 9], [10, 12]]), [0, 1, 2, 0]);
  assert.deepEqual(v.stallLanes([[5, 9], [0, 3]]), [0, 0]);
});

test('interval: the verdict says where the whole interval sits, not just the point', () => {
  const row = { label: 'r', value: 5, lo: 4, hi: 6 };
  assert.equal(v.intervalVerdict(row, 3), 'above');
  assert.equal(v.intervalVerdict(row, 7), 'below');
  assert.equal(v.intervalVerdict(row, 4), 'includes');
  assert.throws(() => v.intervalVerdict({ label: 'r', value: 7, lo: 4, hi: 6 }, 0), RangeError);
});

test('slope: labels that already fit stay where their values are', () => {
  assert.deepEqual(v.spread([10, 50, 90], 14, 0, 100), [10, 50, 90]);
});

test('slope: crowded labels spread around their centre, in input order, inside the bounds', () => {
  assert.deepEqual(v.spread([52, 48, 50], 10, 0, 100), [60, 40, 50]);
  assert.deepEqual(v.spread([0, 1], 10, 0, 100), [0, 10]);
  assert.deepEqual(v.spread([99, 100], 10, 0, 100), [90, 100]);
  assert.throws(() => v.spread([1, 2, 3], 60, 0, 100), RangeError);
});

test('slope: no two labels ever collide, whatever the data', () => {
  let seed = 3; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let run = 0; run < 200; run++) {
    const want = Array.from({ length: 1 + Math.floor(rnd() * 30) }, () => rnd() * 40 + rnd() * 400 * (run % 2));
    const got = v.spread(want, 14, 0, 500);
    const order = want.map((_, i) => i).sort((a, b) => want[a] - want[b]);
    order.slice(1).forEach((i, k) => assert.ok(got[i] - got[order[k]] >= 14 - 1e-9));
    assert.ok(got.every((y) => y >= -1e-9 && y <= 500 + 1e-9));
  }
});

test('sparkline: min, max and last skip gaps', () => {
  assert.deepEqual(v.summary([null, 4, 9, 2, 5, null]), { first: 4, last: 5, iLast: 4, min: 2, iMin: 3, max: 9, iMax: 2 });
});

test('change: a move between two percentages is in points', () => {
  assert.equal(v.changeText(2.1, { unit: '%' }), '2.1 pts');
  assert.equal(v.changeText(-2.1, { unit: '%' }), '2.1 pts');
  assert.equal(v.changeText(12, { unit: 'ms' }), '12 ms');
});

test('formatter: values under 1 keep two significant digits, not two decimals', () => {
  const f = v.formatter();
  assert.deepEqual([0.001, 0.004, -0.0032, 0.25, 0.126, 0, 12.345, 1234.5].map(f), ['0.001', '0.004', '-0.0032', '0.25', '0.13', '0', '12.35', '1,234.5']);
  assert.equal(f(0.1 + 0.2 - 0.3), '0', 'float noise is not a value');
  assert.equal(v.formatter({ digits: 2 })(0.004), '0', 'asked-for digits are obeyed');
  assert.equal(v.changeText(0.003, { unit: '%' }), '0.003 pts');
});
