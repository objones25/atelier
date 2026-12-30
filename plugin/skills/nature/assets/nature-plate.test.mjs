import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./nature-plate.js');
const { random, hachures } = globalThis.atelierNature.plate;

test('random: the same seed gives the same run, 0 to 1, and another seed a different one', () => {
  const run = (seed) => { const r = random(seed); return Array.from({ length: 200 }, () => r()); };
  assert.deepEqual(run(7), run(7));
  assert.notDeepEqual(run(7), run(8));
  assert.ok(run(7).every((v) => v >= 0 && v < 1));
  assert.ok(new Set(run(7)).size > 190);
});

test('hachures: a band on the right of travel (below a line drawn left to right), no deeper than asked', () => {
  const marks = hachures([[0, 50], [300, 50]], { depth: 20, gap: 6, seed: 3 });
  assert.ok(marks.length > 25, `${marks.length} strokes`);
  for (const m of marks) {
    assert.ok(m.y >= 50 - 1e-9 && m.y2 >= m.y && m.y2 <= 70 + 1e-9, `stroke ${m.y} to ${m.y2} leaves the band`);
    assert.ok(m.x >= 0 && m.x <= 300);
  }
});

test('hachures: length, weight and spacing all vary', () => {
  const marks = hachures([[0, 0], [400, 0]], { depth: 20, gap: 6, seed: 3 });
  const spread = (vals) => Math.max(...vals) / Math.max(Math.min(...vals), 1e-6);
  assert.ok(spread(marks.map((m) => Math.hypot(m.x2 - m.x, m.y2 - m.y))) > 1.8, 'length');
  assert.ok(spread(marks.map((m) => m.w)) > 1.5, 'weight');
  assert.ok(spread(marks.slice(1).map((m, i) => m.x - marks[i].x)) > 2, 'spacing');
});

test('hachures: bad input throws, and the count is bounded', () => {
  assert.throws(() => hachures([[0, 0]], { depth: 10, gap: 5, seed: 1 }), RangeError);
  assert.throws(() => hachures([[0, 0], [10, 0]], { depth: 10, gap: 0, seed: 1 }), RangeError);
  assert.ok(hachures([[0, 0], [1e7, 0]], { depth: 10, gap: 1, seed: 1 }).length <= 3000);
});
