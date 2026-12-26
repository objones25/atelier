import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-chameleon.js');
const m = globalThis.atelierCreature.chameleon;

// Higham & Jayne 2004 (C. calyptratus): SVL 18.1 cm, about 17 cm/s, stance ends near 972 ms of a stride of about 1.6 s.
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const cm = (world) => world / m.SVL * 18.1;

test('walks at 17 cm/s with a stride of 1.6 s, 27 cm (Higham & Jayne 2004)', () => {
  near(m.STRIDE_s, 1.6, 1e-9);
  near(cm(m.walk(160).dist - m.walk(0).dist) / 160, 17, 0.1);
  near(cm(m.walk(m.STRIDE_s).dist - m.walk(0).dist), 27.2, 0.3);
  for (let t = 0; t < 3.2; t += 0.01) assert.ok(m.walk(t + 0.01).dist >= m.walk(t).dist, 'it hesitates but never backs up');
});

test('each foot is down 0.6 of the stride, at least two at any moment (Higham & Jayne 2004, Fig. 4)', () => {
  const down = [0, 0, 0, 0];
  for (let i = 0; i < 1600; i++) {
    const { feet } = m.walk(i / 1000);
    feet.forEach((f, k) => { down[k] += f.planted; });
    assert.ok(feet.filter((f) => f.planted).length >= 2);
  }
  for (const d of down) near(d / 1600, 0.6, 0.04);
});

test('a planted foot stays on its spot of branch: no skating', () => {
  for (let i = 0; i < 640; i++) {
    const a = m.walk(i / 200), b = m.walk((i + 1) / 200);
    a.feet.forEach((f, k) => {
      if (!f.planted || !b.feet[k].planted) return;
      near(b.feet[k].grip[0] + b.dist, f.grip[0] + a.dist, 1e-9);
      assert.equal(b.feet[k].grip[1], 0);
    });
  }
});

test('the legs reach their grips all the way round the stride', () => {
  for (let i = 0; i < 320; i++) {
    for (const f of m.walk(i / 200).feet) {
      const d = Math.hypot(...f.ankle.map((v, j) => v - f.hip[j]));
      assert.ok(d <= m.FEMUR + m.TIBIA, `${f.name} at ${i / 200}: ${d}`);
    }
  }
});

test('the pelvis yaws 55 to 60 degrees through a stride (Higham & Jayne 2004, Fig. 8)', () => {
  const yaw = Array.from({ length: 1600 }, (_, i) => m.walk(i / 1000).yaw_deg);
  const sweep = Math.max(...yaw) - Math.min(...yaw);
  assert.ok(sweep >= 55 && sweep <= 60, String(sweep));
});

test('the tongue reaches 1.5 snout-vent lengths (Anderson 2016)', () => {
  near(m.TONGUE.reach, 1.5, 1e-9);
  const s = m.TONGUE, full = s.aim_s + s.extend_s;
  near(m.strike(full + s.hold_s / 2).out, 1, 1e-9);
  assert.equal(m.strike(0).out, 0);
  assert.equal(m.strike(full + s.hold_s + s.retract_s).out, 0);
});

test('the real extension takes about 50 ms; drawn slower, it is at least 8 distinct frames, always moving out', () => {
  assert.equal(m.TONGUE.real_ms, 50);
  const s = m.TONGUE;
  assert.ok(s.extend_s >= 8 / 60 && s.extend_s <= 0.25, String(s.extend_s));
  const frames = [];
  for (let t = s.aim_s; t <= s.aim_s + s.extend_s; t += 1 / 60) frames.push(m.strike(t).out);
  assert.ok(new Set(frames).size >= 8);
  frames.slice(1).forEach((v, i) => assert.ok(v > frames[i]));
});

test('both eyes are on the prey before the tongue leaves (Wikipedia, Chameleon)', () => {
  assert.equal(m.strike(m.TONGUE.aim_s).converge, 1);
  assert.equal(m.strike(m.TONGUE.aim_s).out, 0);
  for (const side of [-1, 1]) assert.deepEqual(m.gaze(side, 3.3, 1), m.AHEAD);
});

test('the eyes aim on their own, each finding a new target every 0.5 to 2 s', () => {
  const trace = (side) => Array.from({ length: 2000 }, (_, i) => m.gaze(side, i / 100, 0));
  const left = trace(-1), right = trace(1);
  const apart = left.filter((g, i) => Math.hypot(g.az - right[i].az, g.el - right[i].el) > 0.2).length;
  assert.ok(apart > 1000, 'they mostly look different ways');
  for (const side of [-1, 1]) {
    const t = m.TARGETS[side < 0 ? 0 : 1];
    t.slice(1).forEach((x, i) => assert.ok(x.at_s - t[i].at_s >= 0.5 - 1e-9 && x.at_s - t[i].at_s <= 2 + 1e-9));
  }
});

test('held, it stops walking and strikes once; let go and held again, it strikes again', () => {
  let s = m.rest(), starts = 0;
  const run = (held, seconds) => { for (let i = 0; i < seconds * 60; i++) { const was = s.strike_s; s = m.advance(s, 1 / 60, held); if (was === null && s.strike_s !== null) starts++; } };
  run(true, 3);
  assert.equal(starts, 1);
  assert.equal(s.walk_s, 0);
  run(false, 1); run(true, 3);
  assert.equal(starts, 2);
  run(false, 1);
  assert.ok(s.walk_s > 0.5);
});

test('the tail is curled into more than a full turn', () => {
  const path = m.tail(0);
  let turned = 0, last = null;
  for (let i = 1; i < path.length; i++) {
    const a = Math.atan2(path[i][1] - path[i - 1][1], path[i][0] - path[i - 1][0]);
    if (last !== null) turned += Math.atan2(Math.sin(a - last), Math.cos(a - last));
    last = a;
  }
  assert.ok(Math.abs(turned) > 2 * Math.PI, String(turned));
});

test('the still pose has one forefoot raised over the branch and one eye looking back', () => {
  const f = m.walk(m.STILL.walk_s).feet;
  assert.equal(f.filter((x) => x.name.startsWith('fore') && !x.planted && x.grip[1] > 0.1).length, 1);
  assert.ok(m.STILL.eyes.some((e) => e.az < -0.5));
});
