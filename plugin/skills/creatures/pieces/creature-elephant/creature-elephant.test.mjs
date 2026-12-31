import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-elephant.js');
const C = globalThis.atelierCreature, m = C.elephant;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const FEET = ['lh', 'lf', 'rh', 'rf'];
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const sample = (seconds, step = 0.004) => Array.from({ length: Math.round(seconds / step) }, (_, i) => ({ t: i * step, ...m.gait(i * step / m.STRIDE_s) }));

// Asian elephants of 2.42 m at 0.8 to 1.2 m/s: stride 2.07 s (PMC13553407, Table 1).
// Scaled to a 3.2 m bull (Wikipedia, African bush elephant) by dynamic similarity: 2.07 * sqrt(3.2 / 2.42) = 2.38 s.
test('PMC13553407 scaled to 3.2 m: one stride every 2.4 s, at 1 m/s', () => {
  near(m.STRIDE_s, 2.07 * Math.sqrt(3.2 / 2.42), 0.05);
  assert.equal(m.SPEED_m_s, 1);
  near(m.STRIDE_m, m.SPEED_m_s * m.STRIDE_s, 1e-9);
});

// stance share: fore 0.72 to 0.75, hind 0.69 to 0.73 (PMC13553407, Table 1)
test('PMC13553407: forefeet are down longer than hind feet', () => {
  const s = sample(5 * m.STRIDE_s);
  const down = (f) => s.filter((x) => x[f].stance).length / s.length;
  for (const f of ['lf', 'rf']) near(down(f), 0.73, 0.01);
  for (const f of ['lh', 'rh']) near(down(f), 0.71, 0.01);
});

// lateral sequence, limbs a quarter stride apart (Hutchinson et al. 2006, doi:10.1242/jeb.02443)
test('Hutchinson 2006: left hind, left fore, right hind, right fore, never fewer than two down', () => {
  const s = sample(3 * m.STRIDE_s);
  const lands = FEET.map((f) => s.find((x, i) => i && x.t > 0.5 * m.STRIDE_s && x[f].stance && !s[i - 1][f].stance).t);
  lands.forEach((t, i) => near((((t - lands[0]) / m.STRIDE_s) % 1 + 1) % 1, i / 4, 0.01));
  assert.ok(s.every((x) => FEET.filter((f) => x[f].stance).length >= 2));
});

test('a planted foot stays on the ground and travels back at the walking speed', () => {
  const s = sample(6);
  for (let i = 1; i < s.length; i++) for (const f of FEET) if (s[i][f].stance && s[i - 1][f].stance) {
    near((s[i - 1][f].x - s[i][f].x) / 0.004, m.SPEED_m_s, 1e-6);
    assert.equal(s[i][f].y, 0);
  }
});

test('every leg reaches its foot, and stands near straight under its weight', () => {
  for (let p = 0; p < 1; p += 0.01) for (const leg of m.legs(p, 0)) {
    assert.ok(gap(leg.ankle, leg.wanted) < 1e-6, `phase ${p.toFixed(2)} ${leg.name}`);
    if (leg.foot.stance) assert.ok(gap(leg.root, leg.ankle) > 0.97 * (leg.upper + leg.lower), `${leg.name} bent at ${p.toFixed(2)}`);
  }
});

test('the trunk hangs nearly to the ground walking, and lifts above the head when raised', () => {
  for (let p = 0; p < 1; p += 0.05) {
    const low = m.trunk(p, 0, p * 7);
    const tip = low.at(-1);
    assert.ok(Math.min(...low.map((q) => q[1])) > 0.05 && tip[1] < 0.8, `tip ${tip}`);
  }
  assert.ok(m.trunk(0.2, 1, 0).at(-1)[1] > m.CROWN_y);
});

test('the trunk keeps its length however it is bent', () => {
  const long = (pts) => pts.slice(1).reduce((sum, q, i) => sum + gap(q.slice(0, 3), pts[i].slice(0, 3)), 0);
  for (const look of [0, 0.3, 0.7, 1]) near(long(m.trunk(0.4, look, 2)), m.TRUNK_m, 0.01);
});

test('the trunk swings from side to side as it walks', () => {
  const tips = Array.from({ length: 20 }, (_, i) => m.trunk(i / 20, 0, 0).at(-1)[2]);
  assert.ok(Math.max(...tips) - Math.min(...tips) > 0.25);
});

test('held, it stands on all four and raises the trunk; released, it walks on', () => {
  let s = { phase: 0.1, look: 0, t_s: 0 };
  for (let i = 0; i < 300; i++) s = m.advance(s, 1 / 60, true);
  assert.equal(s.look, 1);
  for (const leg of m.legs(s.phase, s.look)) assert.equal(leg.foot.y, 0);
  assert.equal(m.advance(s, 1 / 60, true).phase, s.phase);
  for (let i = 0; i < 300; i++) s = m.advance(s, 1 / 60, false);
  assert.equal(s.look, 0);
  assert.ok(s.phase > 0.1);
});

test('Wikipedia: the back is concave, the shoulder the highest point at 3.2 m', () => {
  const tops = m.BODY.map((r) => r[1]), shoulder = Math.max(...tops);
  assert.equal(shoulder, 3.2);
  const at = tops.indexOf(shoulder), rump = tops.indexOf(Math.max(...tops.slice(0, at - 2)));
  assert.ok(Math.min(...tops.slice(rump, at)) < tops[rump] - 0.08);
});

test('the model is light enough to rebuild every frame, and nothing goes under the ground', () => {
  for (const look of [0, 1]) {
    const mesh = m.model(C.createMesh(), { phase: 0.3, look, t_s: 1 });
    assert.ok(mesh.v.length / 10 < 9000, `${mesh.v.length / 10} vertices`);
    assert.ok(mesh.v.every(Number.isFinite));
    for (let i = 1; i < mesh.v.length; i += 10) assert.ok(mesh.v[i] > -0.02, `y ${mesh.v[i]}`);
  }
});

test('nothing leaves the frame, walking or raising the trunk, and the frame keeps its shape', () => {
  for (const look of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 1]) for (let i = 0; i < 12; i++) {
    const view = m.view(look), yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
    const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
    near(view.span[0] / view.span[1], 1.5, 1e-9);
    const { v } = m.model(C.createMesh(), { phase: i / 12, look, t_s: i / 5 });
    for (let k = 0; k < v.length; k += 10) {
      const q = [0, 1, 2].map((j) => v[k + j] - view.at[j]);
      const x = C.v.dot(q, right) / (view.span[0] / 2), y = C.v.dot(q, up) / (view.span[1] / 2);
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `clipped at look ${look}, phase ${i}/12: ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
});

test('the near ear hangs clear of the shoulder at every beat, lying back or spread', () => {
  for (const spread of [0, 0.5, 1]) for (let t = 0; t < 7; t += 0.35) {
    const mesh = C.createMesh();
    m.ear(mesh, 1, spread, t, 0);
    for (let i = 0; i < mesh.v.length; i += 10) {
      const [x, y, z] = mesh.v.slice(i, i + 3);
      if (x < 1.2) assert.ok(z > m.flank(x, y, 1).z + 0.02, `spread ${spread}, ${t.toFixed(2)} s: ear at ${x.toFixed(2)}, ${y.toFixed(2)} is ${(m.flank(x, y, 1).z - z).toFixed(2)} m inside`);
    }
  }
});
