// Run: node --test plugin/skills/motion/pieces/route-follow/route-follow.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './route-follow.js';

const { table, locate, lean, describe } = globalThis.routeFollow;
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const corner = [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }];
const circle = (r, n = 720) => Array.from({ length: n + 1 }, (_, i) => ({ x: r * Math.cos((i / n) * 2 * Math.PI), y: r * Math.sin((i / n) * 2 * Math.PI) }));

test('the table holds the distance travelled to every point', () => {
  const t = table(corner);
  assert.deepEqual(t.along, [0, 30, 70]);
  assert.equal(t.length, 70);
});

test('a table needs two finite points and some length', () => {
  assert.throws(() => table([{ x: 0, y: 0 }]), RangeError);
  assert.throws(() => table([{ x: 0, y: 0 }, { x: NaN, y: 1 }]), RangeError);
  assert.throws(() => table([{ x: 2, y: 2 }, { x: 2, y: 2 }]), RangeError);
});

test('equal steps of distance are equal steps along the road, however the points are spaced', () => {
  const uneven = table([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 100, y: 0 }]);
  for (let d = 0; d <= 100; d += 12.5) close(locate(uneven, d).x, d);
});

test('the heading is the direction of travel, y down, in degrees', () => {
  const t = table(corner);
  close(locate(t, 10).heading_deg, 0);
  close(locate(t, 55).heading_deg, 90);
  close(locate(t, 0).heading_deg, 0);
  close(locate(t, 70).heading_deg, 90);
  const at = locate(t, 30).heading_deg;
  assert.ok(at > 0 && at < 90, `the corner is turned through, not snapped: ${at}`);
});

test('distance outside the route is held at its ends, and a repeated point is not a heading', () => {
  const t = table([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: -10, y: 0 }, { x: -10, y: 0 }]);
  assert.deepEqual([locate(t, -5).x, locate(t, 99).x], [0, -10]);
  close(Math.abs(locate(t, 0).heading_deg), 180);
  close(Math.abs(locate(t, 10).heading_deg), 180);
  assert.throws(() => locate(t, NaN), RangeError);
});

test('lean is atan(v2 / g r), signed by the turn, zero on the straight', () => {
  // 10 m/s on a 10 m radius: 45.6 degrees
  close(lean(table(circle(10)), 15, { speed_mps: 10, metres_per_unit: 1, max_deg: 60 }), 45.55, 0.1);
  close(lean(table(circle(10).reverse()), 15, { speed_mps: 10, metres_per_unit: 1, max_deg: 60 }), -45.55, 0.1);
  close(lean(table(corner), 10, { speed_mps: 10, metres_per_unit: 1 }), 0);
});

test('lean is clamped, to 35 degrees unless told otherwise', () => {
  assert.equal(lean(table(circle(10)), 15, { speed_mps: 40, metres_per_unit: 1 }), 35);
  assert.equal(lean(table(circle(10).reverse()), 15, { speed_mps: 40, metres_per_unit: 1, max_deg: 12 }), -12);
});

test('the words say how far, and between which places', () => {
  const places = [{ at: 0, name: 'Depot' }, { at: 0.5, name: 'Reading' }, { at: 1, name: 'Newbury' }];
  assert.equal(describe(0.62, places), '62% of the way, between Reading and Newbury');
  assert.equal(describe(0.5, places), '50% of the way, at Reading');
  assert.equal(describe(0, places), 'At the start, Depot');
  assert.equal(describe(1, places), 'Arrived at Newbury');
  assert.equal(describe(0.3, []), '30% of the way');
});
