import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-stegosaurus.js');
const m = globalThis.atelierCreature.stegosaurus;

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const poses = [];
for (let t = 0; t < 63; t += 0.25) poses.push(m.pose(t, 0), m.pose(t, 1));

test('limb bones keep the lengths measured by Maidment et al. 2015, in femurs', () => {
  for (const l of m.legs()) {
    const [upper, lower] = l.hind ? [1, 0.57] : [0.52, 0.47];
    near(dist(l.top, l.knee), upper, 1e-6); near(dist(l.knee, l.ankle), lower, 1e-6);
    assert.ok(l.toe[1] < 0.15, 'the foot is on the ground');
  }
});

test('two staggered rows of plates, the biggest 0.9 of a femur, rising to it and falling away', () => {
  const p = m.plates();
  assert.equal(p.length, 17);
  p.slice(1).forEach((x, i) => { assert.equal(x.side, -p[i].side); assert.ok(x.x < p[i].x, 'front to back'); });
  const tallest = p.reduce((a, b) => (b.high > a.high ? b : a));
  near(tallest.high, 785 / 868, 0.005);
  assert.ok(p[0].high < 0.2 && p.at(-1).high < 0.3);
});

test('grazing, the head is low and sweeps once in 7 s; attended to, it lifts', () => {
  const low = [0, 1, 2, 3].map((t) => m.pose(t, 0));
  for (const p of low) assert.ok(p.head_y < 0.85);
  near(m.pose(1.75, 0).sweep, -m.pose(5.25, 0).sweep, 1e-9);
  near(m.pose(1, 0).sweep, m.pose(8, 0).sweep, 1e-9);
  assert.ok(m.pose(0, 1).head_y > low[0].head_y + 0.6);
});

test('the tail swings every 9 s, harder when attended to, and never drags', () => {
  near(m.pose(2, 0).swing, m.pose(11, 0).swing, 1e-9);
  const most = (held) => Math.max(...Array.from({ length: 180 }, (_, i) => Math.abs(m.pose(i / 20, held).swing)));
  assert.ok(most(1) > 2 * most(0));
  for (const p of poses) assert.ok(Math.min(...m.tail(p).map((q) => q[1] - q[3])) > 0.5);
});

test('the still is head down', () => {
  assert.equal(m.STILL.held, 0);
  assert.ok(m.pose(m.STILL.t_s, m.STILL.held).head_y < 0.85);
});
