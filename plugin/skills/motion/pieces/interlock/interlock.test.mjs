import test from 'node:test';
import assert from 'node:assert/strict';
import './interlock.js';

const { route } = globalThis.interlock;
const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const bounds = box(0, 0, 800, 600);
const control = box(350, 280, 100, 40);
const inside = (p, r) => p[0] > r.left && p[0] < r.right && p[1] > r.top && p[1] < r.bottom;
const onEdge = (p, r) => p[0] >= r.left && p[0] <= r.right && p[1] >= r.top && p[1] <= r.bottom && !inside(p, r);
/* every pixel of every leg, so a test cannot be fooled by the same arithmetic the code uses */
const walk = (points) => points.slice(1).flatMap((b, i) => {
  const a = points[i];
  assert.ok(a[0] === b[0] || a[1] === b[1], 'legs are horizontal or vertical');
  const n = Math.ceil(Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]));
  return Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});
function check(found, target, obstacles = []) {
  assert.ok(found, 'a route exists');
  assert.ok(onEdge(found.points[0], control), 'starts on the control');
  assert.ok(onEdge(found.points.at(-1), target), 'ends on the target');
  for (const p of walk(found.points)) {
    for (const r of [control, target, ...obstacles]) assert.ok(!inside(p, r), `runs over ${JSON.stringify(r)} at ${p}`);
    assert.ok(p[0] >= 0 && p[0] <= 800 && p[1] >= 0 && p[1] <= 600, 'stays in view');
  }
}

for (const [side, target] of Object.entries({ above: box(360, 40, 16, 18), below: box(360, 520, 16, 18), left: box(40, 290, 16, 18), right: box(700, 290, 16, 18), diagonal: box(60, 50, 16, 18) })) {
  test(`blocker ${side} of the control`, () => check(route(control, [target], [], bounds), target));
}
test('goes round text in the way', () => {
  const target = box(392, 40, 16, 18), text = box(200, 150, 400, 40);
  const found = route(control, [target], [text], bounds);
  check(found, target, [text]);
  assert.ok(found.points.length > 2, 'it had to turn');
});
test('no clean route gives no line', () => {
  assert.equal(route(control, [box(392, 40, 16, 18)], [box(0, 150, 800, 40)], bounds), null);
});
test('takes the target it can reach and says which', () => {
  const walled = box(40, 40, 16, 18), open = box(700, 290, 16, 18);
  const found = route(control, [walled, open], [box(0, 100, 200, 20), box(80, 0, 20, 110)], bounds);
  assert.equal(found.target, 1);
});
