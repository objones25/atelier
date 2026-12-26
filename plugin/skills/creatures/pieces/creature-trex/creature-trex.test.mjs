import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-trex.js');
const m = globalThis.atelierCreature.trex;

// van Bijlert et al. 2021: step 1.94 m, 0.66 steps per second, 1.28 m/s. Femur of "Sue": 1.312 m.
const FEMUR_m = 1.312;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const sample = (seconds, step = 0.005) => Array.from({ length: Math.round(seconds / step) }, (_, i) => ({ t: i * step, ...m.gait(i * step * m.CYCLES_PER_s) }));

test('each foot lands 0.33 times a second, the two feet half a cycle apart: 0.66 steps a second', () => {
  const s = sample(60);
  const lands = (side) => s.filter((f, i) => i && f[side].stance && !s[i - 1][side].stance).map((f) => f.t);
  const left = lands('left'), right = lands('right');
  near((left.length + right.length) / 60, 0.66, 0.02);
  near(left[2] - left[1], 2 / 0.66, 0.02);
  near(((right[1] - left[1]) % (2 / 0.66) + 2 / 0.66) % (2 / 0.66), 1 / 0.66, 0.02);
});

test('a planted foot travels back under the body at 1.28 m/s, so a step is 1.94 m', () => {
  const s = sample(12);
  for (let i = 1; i < s.length; i++) {
    for (const side of ['left', 'right']) {
      if (s[i][side].stance && s[i - 1][side].stance) {
        near((s[i - 1][side].x - s[i][side].x) / 0.005 * FEMUR_m, 1.28, 0.005);
        assert.equal(s[i][side].y, 0);
      }
    }
  }
  near(1.28 / 0.66, 1.94, 0.005);
});

test('it walks: stance for 0.65 of the cycle and always a foot on the ground', () => {
  const s = sample(60);
  near(s.filter((f) => f.left.stance).length / s.length, 0.65, 0.01);
  assert.ok(s.every((f) => f.left.stance || f.right.stance));
  assert.ok(Math.max(...s.map((f) => f.left.y)) > 0.15, 'the swinging foot clears the ground');
});

test('hips and tail bob once per step', () => {
  const half = 0.5;
  for (const p of [0.03, 0.2, 0.41]) near(m.gait(p).bob, m.gait(p + half).bob, 1e-9);
  assert.ok(Math.abs(m.gait(0).bob - m.gait(0.25).bob) > 0.01);
});

test('both legs reach their feet without the knee locking past its length', () => {
  for (let p = 0; p < 1; p += 0.01) {
    for (const leg of m.legs(p)) {
      const d = Math.hypot(leg.ankle[0] - leg.hip[0], leg.ankle[1] - leg.hip[1], leg.ankle[2] - leg.hip[2]);
      assert.ok(d <= 1 + m.TIBIA + 1e-6, `phase ${p.toFixed(2)}: ${d}`);
      assert.ok(Math.hypot(leg.toe[0] - leg.foot.x - m.FOOT_X, leg.toe[1] - leg.foot.y - m.TOE_y) < 1e-6, 'the foot is where the gait puts it');
    }
  }
});

test('asked to stop, it finishes the swing and halts with both feet down', () => {
  let phase = 0.8;
  for (let i = 0; i < 400; i++) phase = m.advance(phase, 1 / 60, true);
  const g = m.gait(phase);
  assert.ok(g.left.stance && g.right.stance);
  assert.equal(m.advance(phase, 1 / 60, true), phase);
  assert.ok(m.advance(phase, 1 / 60, false) > phase);
});

test('the still pose is mid-stride, one foot lifted', () => {
  const g = m.gait(m.STILL_PHASE);
  assert.notEqual(g.left.stance, g.right.stance);
  assert.ok(Math.max(g.left.y, g.right.y) > 0.15);
});

test('the thigh and calf are the heavy masses: the thigh is over a femur long front to back', () => {
  const widest = (from, to) => Math.max(...m.LEG.filter((r) => r.at >= from && r.at <= to).map((r) => r.deep));
  assert.ok(widest(0, 1) >= 0.6, 'thigh half depth, femurs');
  assert.ok(widest(1.05, 1.6) >= 0.27, 'calf half depth');
  assert.ok(widest(2, 2.5) <= 0.13, 'the foot bone stays slim');
});

test('teeth vary in length and spacing', () => {
  const spread = (a) => { const mean = a.reduce((s, x) => s + x, 0) / a.length; return Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / a.length) / mean; };
  for (const row of [m.TEETH.upper, m.TEETH.lower]) {
    assert.ok(spread(row.map((t) => t.long)) > 0.3, 'lengths');
    assert.ok(spread(row.slice(1).map((t, i) => row[i].x - t.x)) > 0.2, 'gaps');
  }
});

test('no part of the head is painted in the accent colour', () => {
  const mesh = globalThis.atelierCreature.createMesh();
  m.head(mesh, 0.2);
  const materials = new Set(mesh.v.filter((_, i) => i % 10 === 9));
  assert.ok(!materials.has(4) && !materials.has(5));
});
