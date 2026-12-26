// Run: node --test plugin/skills/dataviz/pieces/inline-spark/inline-spark.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/viz-core.js', './inline-spark.js']) await import(f);
const v = globalThis.atelierViz;

test('parses comma or space separated values; "-" is a gap', () => {
  assert.deepEqual(v.inlineValues('3, 4.5 - 6'), [3, 4.5, null, 6]);
  assert.throws(() => v.inlineValues('3, four'), TypeError);
  assert.throws(() => v.inlineValues(''), TypeError);
  assert.throws(() => v.inlineValues(Array(61).fill(1).join(' ')), RangeError);
});

test('the text alternative gives first, last, lowest and highest', () => {
  assert.equal(v.inlineText([240, 219, null, 310, 262], { label: 'p95 latency', unit: 'ms' }),
    'p95 latency sparkline, 4 values: first 240 ms, last 262 ms, lowest 219 ms, highest 310 ms. 1 missing.');
});

test('it refuses to draw without a label', () => {
  assert.throws(() => v.inlineText([1, 2], {}), /label/);
});
