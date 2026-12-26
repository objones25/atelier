import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-grizzly.js');
const m = globalThis.atelierCreature.grizzly;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const FEET = ['lh', 'lf', 'rh', 'rf'];
const sample = (seconds, step = 0.002) => Array.from({ length: Math.round(seconds / step) }, (_, i) => ({ t: i * step, ...m.gait(i * step * m.STRIDE_Hz) }));

// grizzlies on a treadmill: frequency (Hz) = 0.21 + 0.16 v, stride (m) = 0.71 + 0.15 v, v in km/h
test('at 4 km/h: 0.85 strides a second, 1.31 m each', () => {
  assert.equal(m.SPEED_kmh, 4);
  near(m.STRIDE_Hz, 0.21 + 0.16 * 4, 1e-12);
  near(m.STRIDE_m, 0.71 + 0.15 * 4, 1e-12);
});

test('four beats a quarter apart, in the order left hind, left fore, right hind, right fore', () => {
  const s = sample(3 / m.STRIDE_Hz);
  const first = FEET.map((f) => s.find((x, i) => i && x[f].stance && !s[i - 1][f].stance && x.t > 0.5 / m.STRIDE_Hz && x.t).t);
  const start = first[0];
  FEET.forEach((f, i) => near((((first[i] - start) * m.STRIDE_Hz) % 1 + 1) % 1, i / 4, 0.01));
});

test('it walks: each foot down 0.65 of the stride, never fewer than two feet down', () => {
  const s = sample(20);
  for (const f of FEET) near(s.filter((x) => x[f].stance).length / s.length, 0.65, 0.01);
  assert.ok(s.every((x) => FEET.filter((f) => x[f].stance).length >= 2));
});

test('a planted foot stays on the ground and travels back at the walking speed', () => {
  const s = sample(6);
  for (let i = 1; i < s.length; i++) for (const f of FEET) {
    if (s[i][f].stance && s[i - 1][f].stance) {
      near((s[i - 1][f].x - s[i][f].x) / 0.002, m.STRIDE_m * m.STRIDE_Hz, 1e-6);
      assert.equal(s[i][f].y, 0);
    }
  }
});

test('the hump rolls: each shoulder blade is highest while its own foreleg bears weight', () => {
  for (const [f, side] of [['lf', 'left'], ['rf', 'right']]) {
    const s = sample(1 / m.STRIDE_Hz);
    const top = s.reduce((a, b) => (b.scapula[side] > a.scapula[side] ? b : a));
    assert.ok(top[f].stance, side);
    near(top[f].k, 0.5, 0.05);
  }
});

test('every leg reaches its paw, all through the stride', () => {
  for (let p = 0; p < 1; p += 0.01) for (const leg of m.legs(p, 0)) {
    assert.ok(Math.hypot(...leg.wrist.map((v, i) => v - leg.wanted[i])) < 1e-6, `phase ${p.toFixed(2)} ${leg.name}`);
  }
});

test('held, it stops: the paws come down and the head lifts to sniff', () => {
  let s = { phase: 0.075, look: 0, t_s: 0 };
  for (let i = 0; i < 180; i++) s = m.advance(s, 1 / 60, true);
  assert.equal(s.look, 1);
  for (const leg of m.legs(s.phase, s.look)) assert.equal(leg.foot.y, 0);
  assert.equal(m.advance(s, 1 / 60, true).phase, s.phase);
  assert.ok(m.headAt(s.phase, 1)[1] > m.headAt(s.phase, 0)[1] + 0.2);
  for (let i = 0; i < 180; i++) s = m.advance(s, 1 / 60, false);
  assert.equal(s.look, 0);
  assert.ok(s.phase > 0.075);
});

test('the head is carried below the hump', () => {
  assert.ok(m.headAt(0, 0)[1] < m.HUMP_y - 0.15);
});

test('the still pose has one forepaw lifted and the head low', () => {
  const g = m.gait(m.STILL_PHASE);
  assert.deepEqual(FEET.filter((f) => !g[f].stance), ['lf']);
  assert.ok(g.lf.y > 0.06);
});

const C = globalThis.atelierCreature;
const unit = (v) => C.v.norm(v);

test('the fur flows back from the face', () => {
  for (const [x, y] of [[0.1, 0.1], [0.3, 0]]) {
    const d = unit(m.faceFlow(x, y, 0));
    assert.ok(d[0] < -0.8, `${d}`);
  }
});

test('it runs down the legs and joins the body coat where they meet', () => {
  assert.ok(unit(m.legFlow(0.45, 0.2, 0.2))[1] < -0.9);
  const top = unit(m.legFlow(0.45, 0.75, 0.2)), body = unit(m.bodyFlow(0.45, 0.75, 0.2));
  top.forEach((v, i) => near(v, body[i], 1e-9));
});

test('over the hump it spreads: back along the ridge, down the flank', () => {
  const ridge = unit(m.bodyFlow(0.42, m.HUMP_y, 0)), flank = unit(m.bodyFlow(0.42, 0.6, 0.3));
  assert.ok(ridge[0] < -0.85, `${ridge}`);
  assert.ok(flank[1] < ridge[1] - 0.4, `${flank}`);
});

test('a dished face: the forehead stands up and the muzzle leaves it below the straight line to the nose', () => {
  const top = m.SKULL.map(([x, lip, h]) => [x, lip + 2 * h]);
  const brow = top.reduce((a, b) => (b[1] > a[1] ? b : a)), tip = top.at(-2);
  const line = (x) => brow[1] + (tip[1] - brow[1]) * (x - brow[0]) / (tip[0] - brow[0]);
  assert.ok(Math.min(...top.filter(([x]) => x > brow[0] && x < tip[0]).map(([x, y]) => y - line(x))) < -0.035);
});

test('the muzzle is short and broad, the ears small and set wide, the eyes small', () => {
  assert.ok(m.SKULL.at(-1)[0] <= 0.39);
  const muzzle = m.SKULL.at(-3);
  assert.ok(muzzle[3] >= 0.08 && muzzle[3] >= muzzle[2] * 0.9);
  assert.ok(m.EAR.z >= 0.13 && m.EAR.radius <= 0.065);
  assert.ok(m.EYE_radius <= 0.015);
});

test('the lower jaw stays tucked into the skull, with no gap between', () => {
  for (const [x, lip] of m.JAW.slice(0, -1)) {
    const i = m.SKULL.findIndex((r) => r[0] >= x), [a, b] = [m.SKULL[i - 1], m.SKULL[i]];
    const skullLip = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    assert.ok(lip >= skullLip, `x ${x}`);
  }
});

test('the model is light enough to rebuild every frame, and furred', () => {
  const mesh = m.model(C.createMesh(), { phase: 0.3, look: 0, t_s: 0 });
  const verts = mesh.v.length / 10;
  assert.ok(verts < 7000, `${verts} vertices`);
  let fur = 0;
  for (let i = 9; i < mesh.v.length; i += 10) if (Math.round(mesh.v[i]) === C.FUR) fur++;
  assert.ok(fur > verts * 0.6, `${fur} of ${verts}`);
  assert.ok(mesh.v.every(Number.isFinite));
});

// Blainville's Pyrenean brown bear skeleton, femur = 1 (estimated from the drawing):
// humerus 0.80, radius 0.87, tibia 0.90, shoulder to hip 2.25, hip height 1.75, top of scapula 2.55.
test('Blainville: limb bones in proportion to the femur', () => {
  const { femur, tibia, humerus, radius } = m.BONES;
  near(tibia / femur, 0.9, 0.02);
  near(humerus / femur, 0.8, 0.02);
  near(radius / femur, 0.87, 0.02);
});

test('Blainville: hips stand at 0.69 of the height at the hump, shoulders 0.88 of it ahead of them', () => {
  const [lh, lf] = m.legs(m.STILL_PHASE, 1);
  near(lh.root[1] / m.HUMP_y, 1.75 / 2.55, 0.05);
  near((lf.root[0] - lh.root[0]) / m.HUMP_y, 2.25 / 2.55, 0.1);
});

test('one back line: it climbs from the rump to the hump with no dip behind it', () => {
  const back = m.BODY.filter(([x]) => x >= -0.6 && x <= 0.42).map((r) => r[1]);
  back.slice(1).forEach((top, i) => assert.ok(top > back[i], `${back}`));
  assert.equal(Math.max(...m.BODY.map((r) => r[1])), m.HUMP_y);
});

test('a deep chest, carried on legs long enough for it', () => {
  const belly = Math.min(...m.BODY.map((r) => r[2])), chest = m.BODY.find(([x]) => x === 0.42);
  assert.equal(chest[2], belly, 'deepest at the shoulders');
  assert.ok(chest[1] - chest[2] >= 0.7, 'deep');
  assert.ok(belly / m.HUMP_y >= 0.38, `clearance ${belly}`);
});

test('the hump is a muscular rise over the forelimbs: the highest point, the whole back behind it at least 0.2 m lower', () => {
  const [, lf] = m.legs(m.STILL_PHASE, 1);
  const top = m.BODY.reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.ok(Math.abs(top[0] - lf.root[0]) < 0.15, `hump at ${top[0]}, shoulder at ${lf.root[0]}`);
  for (const [x, y] of m.BODY.filter(([x]) => x <= -0.1)) assert.ok(y <= m.HUMP_y - 0.2, `back at ${x} is ${y}`);
});

test('the neck runs into the back of the head: neither steps out from the other', () => {
  const [, top, belly, w] = m.BODY.at(-1), back = m.SKULL[0], wide = Math.max(...m.SKULL.map((r) => r[3]));
  assert.ok(w >= 0.14 && wide - w <= 0.03, `neck ${w}, skull ${wide}`);
  assert.ok(back[3] < w, 'the back of the skull is buried in the neck');
  assert.ok((top - belly) / 2 >= 0.13);
});

test('heavy legs: the hind shank is as thick as the forearm', () => {
  m.SHANK.hind.forEach((r, i) => assert.ok(r >= m.SHANK.fore[i], `${m.SHANK.hind} against ${m.SHANK.fore}`));
});

test('the coat runs on from the neck into the skull with no parting, and turns to the face\'s own by the eye', () => {
  const neck = m.headAt(0, 0), a = -0.36, b = 0.26;
  const at = (x, y) => [neck[0] + x * Math.cos(a) - y * Math.sin(a), neck[1] + x * Math.sin(a) + y * Math.cos(a)];
  const [bx, by] = at(-0.08, 0.05), same = unit(m.headFlow(bx, by, 0.15, neck, a, b)), body = unit(m.bodyFlow(bx, by, 0.15));
  same.forEach((v, i) => near(v, body[i], 1e-9));
  const [ex, ey] = at(0.2, 0.05), face = m.faceFlow(0.2, 0.05, a);
  near(unit(m.headFlow(ex, ey, 0.15, neck, a, b))[1], unit([face[0] * Math.cos(b), face[1], face[0] * Math.sin(b)])[1], 1e-9);
});

test('the eye sits under a brow: the skin over it stands proud of the socket', () => {
  const mesh = m.model(C.createMesh(), { phase: m.STILL_PHASE, look: 0, t_s: 0 }), head = C.landmarks(mesh);
  const eye = head.eyes[1], widest = (dy) => {
    let z = 0;
    for (let i = 0; i < mesh.v.length; i += 10) {
      const v = mesh.v.slice(i, i + 10);
      if (Math.floor(v[9] + 0.3) === C.FUR && Math.abs(v[0] - eye[0]) < 0.02 && Math.abs(v[1] - eye[1] - dy) < 0.012) z = Math.max(z, v[2]);
    }
    return z;
  };
  assert.ok(widest(0.035) > widest(0) + 0.002, `brow ${widest(0.035)} socket ${widest(0)}`);
});
