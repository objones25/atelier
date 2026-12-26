import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wrap, pose, landing, liveSet } from '../plugin/gallery/fleet.js';

test('the ring goes the short way round', () => {
  assert.equal(wrap(9, 10), -1);
  assert.equal(wrap(-9, 10), 1);
  assert.equal(wrap(0, 1), 0);
  for (let n = 1; n <= 45; n++) for (let d = -90; d <= 90; d++) assert.ok(wrap(d, n) >= -n / 2 && wrap(d, n) < n / 2, `${d} of ${n}`);
});

test('the front screen faces the viewer, the sides turn inward, step back and dim', () => {
  assert.deepEqual(pose(0), { x: 0, z: -0, turn: -0, light: 1 });
  const [left, right, far] = [pose(-1), pose(1), pose(3)];
  assert.ok(left.x < 0 && right.x > 0 && left.turn > 0 && right.turn < 0);
  assert.ok(right.z < 0 && far.z < right.z && far.x > right.x);
  assert.ok(far.light < right.light && right.light < 1 && far.light > 0);
});

test('a flick coasts further the faster it is, and never more than six screens', () => {
  assert.equal(landing(2.3, 0), 2);
  assert.equal(landing(2, .008), 4);
  assert.equal(landing(2, -.008), 0);
  assert.equal(landing(0, 50), 6);
});

test('never more than three demos are live, the front one and its neighbours', () => {
  assert.deepEqual(liveSet(0, 20), [0, 1, 19]);
  assert.deepEqual(liveSet(0, 1), [0]);
  assert.deepEqual(liveSet(1, 2), [1, 0]);
  for (let n = 1; n <= 45; n++) for (let f = 0; f < n; f++) assert.ok(liveSet(f, n).length <= 3);
});
