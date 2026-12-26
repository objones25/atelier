// Run: node --test plugin/skills/dataviz/pieces/quantile-dots/quantile-dots.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/viz-core.js', './quantile-dots.js']) await import(f);
const v = globalThis.atelierViz;
const method = 'Last 1,000 requests.';
const uniform = Array.from({ length: 1001 }, (_, i) => i); // 0..1000

test('each dot is the quantile at the middle of its share', () => {
  const d = v.quantileData(uniform, { method, dots: 20 });
  assert.equal(d.values.length, 20);
  assert.deepEqual([d.values[0], d.values[1], d.values[19]], [25, 75, 975]);
});

test('every dot lands in exactly one column, right-inclusive', () => {
  const d = v.quantileData(uniform, { method, dots: 20 });
  assert.equal(d.columns.flat().length, 20);
  d.columns.forEach((col, i) => col.forEach((x) => assert.ok(x > d.edges[i] && x <= d.edges[i + 1], `${x} in ${d.edges[i]}..${d.edges[i + 1]}`)));
  assert.equal(d.edges.length, d.columns.length + 1);
});

test('counting past a threshold on a column edge matches the columns to its right', () => {
  const d = v.quantileData(uniform, { method, dots: 20 });
  for (const [i, edge] of d.edges.entries()) assert.equal(d.past(edge), d.columns.slice(i).flat().length);
});

test('a distribution with no spread still draws', () => {
  const d = v.quantileData([5, 5, 5], { method });
  assert.equal(d.columns.flat().length, 20);
});

test('method is required and dot counts are limited', () => {
  assert.throws(() => v.quantileData(uniform, {}), /method/);
  assert.throws(() => v.quantileData(uniform, { method, dots: 500 }), RangeError);
  assert.throws(() => v.quantileData([], { method }), TypeError);
  assert.throws(() => v.quantileData([1, NaN], { method }), TypeError);
});

test('readout states count, total and threshold', () => {
  assert.equal(v.quantileReadout(7, 20, '300 ms'), '7 in 20 above 300 ms');
});
