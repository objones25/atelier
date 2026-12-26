import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-rabbit.js');
const C = globalThis.atelierCreature, m = C.rabbit;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (state, seconds, held, dt = 1 / 120) => { for (let i = 0; i < Math.round(seconds / dt); i++) state = m.advance(state, dt, held); return state; };

test('Wikipedia, European rabbit: ears 0.2 and tail 0.18 of head and body', () => {
  near(m.EAR_long, 7.5 / 37, 0.02);
  near(m.TAIL_long, 6.75 / 37, 0.02);
});

test('Simons, lagomorph lungs, fig. 9: 3.5 strides a second', () => {
  assert.equal(m.HOP_Hz, 3.5);
});

test('Simons: a half-bound, hind feet together, forefeet one after the other, each down 0.45 of the stride', () => {
  const down = { lf: 0, rf: 0, lh: 0, rh: 0 }, n = 2000;
  let together = 0, apart = 0;
  for (let i = 0; i < n; i++) {
    const g = m.hop(i / n);
    for (const f in down) if (g[f].stance) down[f]++;
    if (g.lh.stance === g.rh.stance) together++;
    if (g.lf.stance !== g.rf.stance) apart++;
  }
  near(down.lf / n, 0.45, 0.01);
  near(down.rf / n, 0.45, 0.01);
  assert.ok(together / n > 0.95, 'hind together');
  assert.ok(apart / n > 0.2, 'fore staggered');
});

test('Hall et al. 2022: the ankle opens to 137 degrees at toe-off, the toe the last thing on the ground', () => {
  const [leg] = m.hindLegs(m.HIND_DUTY - 1e-6, 1);
  const a = C.v.norm(C.v.sub(leg.knee, leg.ankle)), b = C.v.norm(C.v.sub(leg.toe, leg.ankle));
  near(Math.acos(C.v.dot(a, b)) * 180 / Math.PI, 137, 1);
  near(leg.toe[1], m.SOLE_y, 1e-3);
  assert.ok(leg.ankle[1] > leg.toe[1] + 0.05, 'heel already up');
});

test('PMC7150336: the nose twitches at 2 a second, in bursts', () => {
  assert.equal(m.TWITCH_Hz, 2);
  const s = Array.from({ length: 900 }, (_, i) => Math.abs(m.twitch(i / 100)));
  assert.ok(s.some((v) => v > 0.9));
  assert.ok(s.filter((v) => v === 0).length > 300);
});

test('held: the ears come up first, then three hops, then it sits', () => {
  let s = { t_s: 0, act_s: 0 };
  let hops = 0, air = false, firstAir = null, upAt = null;
  for (let i = 1; i <= 240; i++) {
    s = m.advance(s, 1 / 120, true);
    const p = m.posture(s);
    if (upAt === null && p.alert > 0.99) upAt = i;
    if (p.lift > 0.05 && !air) { hops++; firstAir ??= i; }
    air = p.lift > 0.05;
  }
  assert.equal(hops, 3);
  assert.ok(upAt < firstAir, `${upAt} ${firstAir}`);
  s = run(s, 3, false);
  assert.equal(m.posture(s).lift, 0);
  assert.equal(m.posture(s).alert, 0);
});

test('sitting: one ear forward and one turned', () => {
  const [left, right] = m.ears(m.STILL.t_s, 0);
  assert.ok(Math.abs(left - right) > 0.8, `${left} ${right}`);
  const [a, b] = m.ears(m.STILL.t_s, 1);
  near(a, b, 0.05);
});

test('nothing goes under the ground or out of the frame through a hop', () => {
  const view = m.VIEW, yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  for (let act = 0; act < 2.4; act += 0.04) {
    const mesh = m.model(C.createMesh(), { t_s: act, act_s: act });
    for (let i = 0; i < mesh.v.length; i += 10) {
      assert.ok(mesh.v[i + 1] > -0.02, `under ground ${mesh.v[i + 1]} at ${act}`);
      const q = [0, 1, 2].map((j) => mesh.v[i + j] - view.at[j]);
      const x = C.v.dot(q, right) / (view.span[0] / 2), y = C.v.dot(q, up) / (view.span[1] / 2);
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `clipped at ${act.toFixed(2)}: ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    assert.ok(mesh.v.length / 10 < 8000 && mesh.v.every(Number.isFinite), `${mesh.v.length / 10}`);
  }
});
