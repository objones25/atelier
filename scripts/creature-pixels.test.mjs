import test from 'node:test';
import assert from 'node:assert/strict';
import { countDiff, cropBox, meanP95, headBox } from './creature-pixels.mjs';

const px = (...p) => Uint8Array.from(p.flat());

test('countDiff counts pixels whose largest channel difference is over the level', () => {
  const a = px([0, 0, 0, 255], [10, 10, 10, 255], [200, 0, 0, 255], [5, 5, 5, 255]);
  const b = px([0, 0, 0, 255], [42, 10, 10, 255], [200, 0, 33, 255], [5, 5, 5, 0]);
  assert.equal(countDiff(a, b, 32), 2); /* a difference of exactly 32 does not count; alpha does */
  assert.equal(countDiff(a, a, 0), 0);
});

test('countDiff refuses images of different sizes', () => {
  assert.throws(() => countDiff(px([0, 0, 0, 0]), px([0, 0, 0, 0], [0, 0, 0, 0]), 1), RangeError);
});

test('cropBox turns stage fractions into whole pixels inside the stage', () => {
  assert.deepEqual(cropBox([0.5, 0.25, 0.25, 0.5], 640, 400), { x: 320, y: 100, width: 160, height: 200 });
  assert.deepEqual(cropBox([0.9, -0.1, 0.3, 0.3], 100, 100), { x: 90, y: 0, width: 10, height: 20 });
  assert.throws(() => cropBox([1.2, 0, 0.1, 0.1], 100, 100), RangeError);
});

test('meanP95 is the mean and the nearest-rank 95th percentile', () => {
  const xs = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.deepEqual(meanP95(xs), { mean: 50.5, p95: 95 });
  assert.throws(() => meanP95([]), RangeError);
});

test('headBox puts a marked head on the stage as the renderer projects it', () => {
  /* looking straight down -z at the origin: 100 px to a world unit, x right, y up */
  const view = { yaw: 0, pitch: 0, at: [0, 0, 0], span: [6, 4] };
  const box = headBox({ centre: [1, 0.5, 9], radius: 0.5 }, view, 600, 400, 1);
  const want = [(400 - 65) / 600, (150 - 65) / 400, 130 / 600, 130 / 400];
  box.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-9, `${i}: ${v}`));
  /* turned a quarter, what was toward the eye (+z) now lies to the left */
  const side = headBox({ centre: [0, 0, 1], radius: 0.5 }, { ...view, yaw: 90 }, 600, 400, 1);
  assert.ok(Math.abs(side[0] - (200 - 65) / 600) < 1e-9, `${side[0]}`);
});
