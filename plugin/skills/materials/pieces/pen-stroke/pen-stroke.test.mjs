// Run: node --test plugin/skills/materials/pieces/pen-stroke/pen-stroke.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./pen-stroke.js');
const pen = globalThis.penStroke;
const numbers = (d) => d.match(/-?\d+(\.\d+)?/g).map(Number);
const pairs = (d) => { const n = numbers(d); return n.filter((_, i) => i % 2 === 0).map((x, i) => [x, n[2 * i + 1]]); };

const onCurve = (d) => {
  const [first, ...rest] = pairs(d), out = [first];
  for (let i = 0; i + 2 < rest.length; i += 3) {
    const [p, a, b, q] = [out.at(-1), rest[i], rest[i + 1], rest[i + 2]];
    for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; out.push([0, 1].map((c) => u * u * u * p[c] + 3 * u * u * t * a[c] + 3 * u * t * t * b[c] + t * t * t * q[c])); }
  }
  return out;
};

test('same seed gives byte-identical paths; different seeds differ', () => {
  const draw = (seed) => [pen.path('M0 0 H100 V60 Z', { seed }), pen.box(5, 5, 80, 40, { seed }), pen.ellipse(50, 50, 40, 20, { seed })];
  assert.deepEqual(draw(7), draw(7));
  assert.deepEqual(draw('q3 estimate'), draw('q3 estimate'));
  draw(7).forEach((d, i) => assert.notEqual(d, draw(8)[i]));
});

test('every point stays within twice the roughness of the ideal line', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const roughness = 0.5 + (seed % 6) / 2;
    for (const [x, y] of pairs(pen.path('M10 20 L210 20', { seed, roughness }))) {
      assert.ok(Math.abs(y - 20) <= 2 * roughness && x >= 10 - 2 * roughness && x <= 210 + 2 * roughness, `seed ${seed}: ${x},${y}`);
    }
    for (const [x, y] of onCurve(pen.ellipse(0, 0, 100, 100, { seed, roughness }))) {
      assert.ok(Math.abs(Math.hypot(x, y) - 100) <= 2 * roughness + 0.5, `seed ${seed}: radius ${Math.hypot(x, y)}`);
    }
  }
});

test('roughness is clamped, and 0 is straight geometry', () => {
  assert.equal(pen.path('M0 0 L100 0', { seed: 1, roughness: 99 }), pen.path('M0 0 L100 0', { seed: 1, roughness: 3 }));
  for (const [, y] of pairs(pen.path('M0 5 H100', { seed: 3, roughness: 0 }))) assert.equal(y, 5);
});

test('what it cannot draw is refused', () => {
  for (const bad of ['M0 0 C1 1 2 2 3 3', 'M0 0 l5 5', 'L1 1', '', 'M0 0 L1']) assert.throws(() => pen.path(bad), TypeError, bad);
  assert.throws(() => pen.ellipse(0, 0, NaN, 1), TypeError);
  assert.throws(() => pen.path('M0 0 H5', { roughness: 'lots' }), TypeError);
});
