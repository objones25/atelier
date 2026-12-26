// Run: node --test plugin/skills/layouts/pieces/strip-map/strip-map.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../../../motion/pieces/route-follow/route-follow.js';
import './strip-map.js';

const { ticks, span, strips, state, spread, fraction, heading, heads } = globalThis.stripMap;
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);

test('a strip holds a round length, so a route takes two to four of them', () => {
  assert.equal(span(120), 30);
  assert.equal(span(26), 8);
  for (const length of [3, 7.5, 40, 123, 999, 5200]) {
    const n = strips(length, span(length)).length;
    assert.ok(n >= 2 && n <= 4, `${length}: ${n} strips`);
  }
});

test('marks along a strip fall on 1, 2 or 5, at most six to a strip', () => {
  assert.deepEqual([3, 8, 30, 50, 300].map(ticks), [0.5, 2, 5, 10, 50]);
});

test('strips run end to end and the last stops where the route does', () => {
  assert.deepEqual(strips(70, 30), [{ from: 0, to: 30 }, { from: 30, to: 60 }, { from: 60, to: 70 }]);
  assert.deepEqual(strips(60, 30), [{ from: 0, to: 30 }, { from: 30, to: 60 }]);
  assert.throws(() => strips(1000, 1), RangeError);
  assert.throws(() => strips(10, 0), RangeError);
});

test('a place behind "now" is passed unless the data says otherwise', () => {
  assert.equal(state(3, 14), 'done');
  assert.equal(state(14, 14), 'done');
  assert.equal(state(15, 14), 'next');
  assert.equal(state(3, 14, 'skipped'), 'skipped');
  assert.equal(state(20, 14, 'current'), 'current');
  assert.equal(state(3, null), 'next');
  assert.throws(() => state(3, 14, 'finished'), RangeError);
});

test('labels keep their place when there is room and never overlap when there is not', () => {
  assert.deepEqual(spread([{ y: 50, h: 20 }, { y: 150, h: 20 }], 0, 200, 4), [40, 140]);
  const tops = spread([{ y: 100, h: 20 }, { y: 102, h: 20 }, { y: 101, h: 20 }], 0, 200, 4);
  assert.deepEqual([...tops].sort((a, b) => a - b), [tops[0], tops[2], tops[1]], 'order along the road is kept');
  assert.equal(tops[2] - tops[0], 24);
  assert.equal(tops[1] - tops[2], 24);
});

test('labels stay inside the strip at both ends', () => {
  assert.deepEqual(spread([{ y: 0, h: 20 }, { y: 2, h: 20 }], 0, 200, 4), [0, 24]);
  assert.deepEqual(spread([{ y: 198, h: 20 }, { y: 200, h: 20 }], 0, 200, 4), [156, 180]);
});

test('labels that cannot fit run past the end, so the caller knows to lengthen the strip', () => {
  const tops = spread([{ y: 10, h: 30 }, { y: 20, h: 30 }], 0, 40, 4);
  assert.deepEqual(tops, [0, 34]);
});

test('distance reads along y even though the road wanders', () => {
  // half the height is straight, half slants at 45 degrees: by arc length the middle is not half way
  const t = globalThis.routeFollow.table([{ x: 0, y: 100 }, { x: 0, y: 50 }, { x: 50, y: 0 }]);
  close(fraction(t, 100), 0);
  close(fraction(t, 50), 50 / t.length);
  close(fraction(t, 25), (50 + Math.hypot(25, 25)) / t.length);
  close(fraction(t, 0), 1);
  close(fraction(t, -10), 1);
});

test('a strip\'s compass is the mean of its bearings, around the circle', () => {
  close(heading([350, 10]), 0);
  close(heading([270]), 270);
  assert.equal(heading([]), null);
  assert.equal(heads(0), 'north');
  assert.equal(heads(265), 'west');
  assert.equal(heads(225), 'south-west');
  assert.equal(heads(359), 'north');
});
