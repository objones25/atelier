import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-horse.js');
const C = globalThis.atelierCreature, m = C.horse;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const FEET = ['lh', 'lf', 'rh', 'rf'], NAMES = ['walk', 'trot', 'canter'];
const cycle = (name, n = 2000) => Array.from({ length: n }, (_, i) => m.gait(name, i / n));
const share = (s, f) => s.filter((g) => g[f].stance).length / s.length;
/* where in the stride each foot strikes, as a share of it after `first` */
const strikes = (name, first) => {
  const s = cycle(name), at = Object.fromEntries(FEET.map((f) => [f, s.findIndex((g, i) => g[f].stance && !s.at(i - 1)[f].stance) / s.length]));
  return Object.fromEntries(FEET.map((f) => [f, ((at[f] - at[first]) % 1 + 1) % 1]));
};

// 2020 sensor study, table 1 (https://pmc.ncbi.nlm.nih.gov/articles/PMC7576586/table/Tab1)
for (const [name, Hz, duty] of [['walk', 0.95, 0.606], ['trot', 1.64, 0.442], ['canter', 2.03, 0.391]]) {
  test(`PMC7576586 table 1, ${name}: ${Hz} strides a second, each hoof down ${duty} of the stride`, () => {
    assert.equal(m.GAITS[name].Hz, Hz);
    for (const f of FEET) near(share(cycle(name), f), duty, 0.002);
  });
}

test('Wikipedia, horse gait: walk 7 km/h, trot 13, canter within 16 to 27', () => {
  assert.equal(m.GAITS.walk.kmh, 7);
  assert.equal(m.GAITS.trot.kmh, 13);
  assert.ok(m.GAITS.canter.kmh >= 16 && m.GAITS.canter.kmh <= 27);
});

test('Wikipedia: the walk is four beats, left hind, left fore, right hind, right fore, never fewer than two hooves down', () => {
  const at = strikes('walk', 'lh');
  near(at.lf, 0.25, 0.002); near(at.rh, 0.5, 0.002); near(at.rf, 0.75, 0.002);
  assert.ok(cycle('walk').every((g) => FEET.filter((f) => g[f].stance).length >= 2));
});

test('Wikipedia: the trot is two beats in diagonal pairs, with a moment of suspension', () => {
  const at = strikes('trot', 'lh');
  near(at.rf, 0, 0.002); near(at.rh, 0.5, 0.002); near(at.lf, 0.5, 0.002);
  assert.ok(cycle('trot').some((g) => FEET.every((f) => !g[f].stance)));
});

test('Wikipedia, left lead canter: right hind, then left hind with right fore, then left fore, then all off the ground', () => {
  const at = strikes('canter', 'rh');
  near(at.lh, at.rf, 0.002);
  assert.ok(at.lh > 0.15 && at.lf > at.lh + 0.15, JSON.stringify(at));
  assert.ok(cycle('canter').some((g) => FEET.every((f) => !g[f].stance)));
});

test('an unknown gait throws', () => {
  assert.throws(() => m.gait('gallop', 0), RangeError);
});

test('a planted hoof stays on the ground and goes back at the gait\'s own speed', () => {
  for (const name of NAMES) {
    const { Hz, kmh } = m.GAITS[name], dt = 0.002;
    for (let i = 1; i < 1500; i++) {
      const a = m.gait(name, (i - 1) * dt * Hz), b = m.gait(name, i * dt * Hz);
      for (const f of FEET) if (a[f].stance && b[f].stance && b[f].k > a[f].k) {
        near((a[f].x - b[f].x) / dt, kmh / 3.6, 1e-6);
        assert.equal(b[f].y, 0);
      }
    }
  }
});

test('every leg reaches its fetlock all through every stride, and no hoof slides off it', () => {
  for (const name of NAMES) for (let p = 0; p < 1; p += 0.01) for (const l of m.legs(name, p)) {
    assert.ok(Math.hypot(...l.end.map((v, j) => v - l.fetlock[j])) < 1e-6, `${name} ${p.toFixed(2)} ${l.name}`);
  }
});

const bend = (l) => {
  const a = C.v.norm(C.v.sub(l.root, l.joint)), b = C.v.norm(C.v.sub(l.end, l.joint));
  return Math.acos(Math.max(-1, Math.min(1, C.v.dot(a, b)))) * 180 / Math.PI;
};

test('a foreleg under weight is a straight column; swinging, its knee folds forward', () => {
  for (const name of NAMES) for (let p = 0; p < 1; p += 0.01) for (const l of m.legs(name, p)) {
    if (!l.fore) continue;
    if (l.foot.stance && l.peel === 0) assert.ok(bend(l) > 172, `${name} ${p.toFixed(2)} ${l.name} ${bend(l)}`);
    const line = l.root[0] + (l.end[0] - l.root[0]) * (l.root[1] - l.joint[1]) / (l.root[1] - l.end[1]);
    assert.ok(l.joint[0] >= line - 1e-6, `${name} ${p.toFixed(2)} ${l.name} knee behind the leg`);
  }
  assert.ok(Math.min(...Array.from({ length: 50 }, (_, i) => bend(m.legs('trot', i / 50)[1]))) < 120);
});

test('the hock points back: behind the line from the hip to the fetlock never ahead of the stifle', () => {
  for (const name of NAMES) for (let p = 0; p < 1; p += 0.02) for (const l of m.legs(name, p)) {
    if (!l.fore) assert.ok(l.joint[0] < l.stifle[0], `${name} ${p.toFixed(2)} ${l.name}`);
  }
});

test('held, it tosses its head without changing gait or pace; let go, it settles', () => {
  let s = { phase: 0, toss: 0, t_s: 0 }, free = s;
  for (let i = 0; i < 120; i++) { s = m.advance('walk', s, 1 / 60, true); free = m.advance('walk', free, 1 / 60, false); }
  assert.equal(s.toss, 1);
  near(s.phase, free.phase, 1e-12);
  near(s.phase, 2 * 0.95, 1e-9);
  for (let i = 0; i < 120; i++) s = m.advance('walk', s, 1 / 60, false);
  assert.equal(s.toss, 0);
});

test('the still of a trot is mid-stride: one diagonal pair down, the other lifted', () => {
  const g = m.gait('trot', m.STILL.trot);
  assert.deepEqual(FEET.filter((f) => g[f].stance).sort(), ['lh', 'rf']);
  assert.ok(g.lf.y > 0.15 && g.rh.y > 0.15);
});

test('nothing goes under the ground or out of the frame, in any gait, and the mesh stays light', () => {
  const view = m.VIEW, yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  for (const name of NAMES) for (let i = 0; i < 24; i++) for (const toss of [0, 1]) {
    const mesh = m.model(C.createMesh(), name, { phase: i / 24, toss, t_s: i / 7 });
    for (let k = 0; k < mesh.v.length; k += 10) {
      assert.ok(mesh.v[k + 1] > -0.02, `under ground ${mesh.v[k + 1]}, ${name} ${i}`);
      const q = [0, 1, 2].map((j) => mesh.v[k + j] - view.at[j]);
      const x = C.v.dot(q, right) / (view.span[0] / 2), y = C.v.dot(q, up) / (view.span[1] / 2);
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `clipped, ${name} ${i} toss ${toss}: ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    assert.ok(mesh.v.length / 10 < 8000 && mesh.v.every(Number.isFinite), `${mesh.v.length / 10} vertices`);
    assert.ok(C.landmarks(mesh).radius > 0.2);
  }
});

test('estimated from a Quarter Horse side view: about as long as it is tall, the elbow past halfway down, the head 0.4 of the height', () => {
  const top = Math.max(...m.BODY.map((r) => r[1])), length = m.BODY.at(-1)[0] - m.BODY[0][0];
  near(length / top, 1, 0.1);
  near(m.legs('walk', 0.1)[1].root[1] / top, 0.55, 0.06);
  near(m.SKULL.at(-1)[0] / top, 0.4, 0.04);
});
