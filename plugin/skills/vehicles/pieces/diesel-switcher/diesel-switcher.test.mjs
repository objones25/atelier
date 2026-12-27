import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./diesel-switcher.js');
const C = globalThis.atelierCreature, m = C.dieselSwitcher;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (s, seconds, held = false, kmh = 0) => { for (let i = 0; i < Math.round(seconds * 120); i++) s = m.advance(s, 1 / 120, held, kmh); return s; };
const TAU = Math.PI * 2;
const bounds = (mesh) => [0, 1, 2].map((j) => { let lo = Infinity, hi = -Infinity; for (let i = j; i < mesh.v.length; i += 10) { lo = Math.min(lo, mesh.v[i]); hi = Math.max(hi, mesh.v[i]); } return [lo, hi]; });
const EMD = 'https://dieselshop.us/Motive%20Power%20Dependability%20from%20EMD%20%5Bca%201982%5D.pdf';

test(`59 ft 2 in over coupler faces, 15 ft 4.4 in above rails, 10 ft 3 in over grab irons (${EMD})`, () => {
  const [x, y, z] = bounds(m.loco());
  near(x[1] - x[0], 18.03, 0.03);
  near(y[1] - m.RAIL, 4.68, 0.02);
  near(z[1] - z[0], 3.13, 0.03);
});

test(`bolster centres 34 ft, truck wheelbase 9 ft, 40 in wheels (${EMD})`, () => {
  assert.equal(m.WHEEL_x.length, 4);
  const [a, b, c, d] = [...m.WHEEL_x].sort((p, q) => p - q);
  near(b - a, 2.743, 0.005); near(d - c, 2.743, 0.005);
  near((c + d) / 2 - (a + b) / 2, 10.363, 0.005);
  near(m.WHEEL_d, 1.016, 0.001);
});

test(`engine at 8.2 to 11.9 m and fuel tank at 7.3 to 10.1 m from the rear-of-drawing coupler face (estimated from ${EMD} p.9)`, () => {
  const X = (d) => 18.03 / 2 - d;
  near(m.ENGINE[0], X(11.9), 0.01); near(m.ENGINE[1], X(8.2), 0.01);
  near(m.TANK[0], X(10.1), 0.01); near(m.TANK[1], X(7.3), 0.01);
});

test('at idle the fans and the crank mark are drawn at 1 turn a second (design; the 645 idles at 315 rpm, https://en.wikipedia.org/wiki/EMD_645)', () => {
  const a = run(m.rest(), 1), b = run(a, 0.25);
  near((b.spin - a.spin + TAU) % TAU, TAU / 4, 1e-6);
  near(a.v, 0, 0);
  assert.match(m.describe(a), /idling at 315 rpm.*drawn at 1 turn a second/);
});

test('attention ghosts the hood panel by panel, and it closes again', () => {
  assert.equal(m.ghosted(m.rest()), 0);
  const half = run(m.rest(), 0.4, true), full = run(m.rest(), 2, true);
  assert.ok(m.ghosted(half) > 0 && m.ghosted(half) < m.ghosted(full));
  assert.equal(m.ghosted(full), m.PANELS);
  assert.equal(m.ghosted(run(full, 2)), 0);
  assert.match(m.describe(full), /hood open/i);
});

test('the reduced-motion still has the hood half ghosted, over the engine', () => {
  const s = m.still();
  assert.ok(m.ghosted(s) >= 3 && m.ghosted(s) < m.PANELS, `${m.ghosted(s)} of ${m.PANELS}`);
  assert.equal(s.v, 0);
});

test('no skating: wheels turn with the ground; at 65 mph (546 rpm, https://en.wikipedia.org/wiki/EMD_GP38-2) the cap is drawn at 4 turns a second', () => {
  const slow = run(m.rest(10), 3, false, 10);
  near(Math.cos(slow.cap), Math.cos(C.wheelAngle(slow.s, m.WHEEL_d)), 1e-6);
  near(Math.sin(slow.cap), Math.sin(C.wheelAngle(slow.s, m.WHEEL_d)), 1e-6);
  const a = run(m.rest(104.6), 1, false, 104.6), b = m.advance(a, 1 / 120, false, 104.6);
  near(((b.cap - a.cap + TAU) % TAU) / TAU * 120, 4, 1e-6);
  near(m.rates(104.6 / 3.6).true_rps * 60, 546, 2);
  assert.match(m.describe(a), /9\.1 times a second, drawn at 4\.0/);
});

test('a speed outside 0 to 65 mph, or not a number, is refused', () => {
  for (const bad of [-1, 120, NaN]) assert.throws(() => m.rest(bad), RangeError);
});

test('the whole locomotive and its exhaust stay in the frame and fill it; meshes are finite and bounded', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  const seen = (mesh) => {
    for (let i = 0; i < mesh.v.length; i += 10) {
      if (Math.abs(mesh.v[i]) > 9.02) continue; /* the track runs off the plate */
      const p = C.v.sub(mesh.v.slice(i, i + 3), v.at), x = C.v.dot(p, right) / (v.span[0] / 2), y = C.v.dot(p, up) / (v.span[1] / 2);
      box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
    }
  };
  for (const s of [m.rest(), m.still(), run(m.rest(), 2.3, true), run(m.rest(30), 1, false, 30)]) {
    const mesh = C.createMesh(), { ghosts } = m.model(mesh, s);
    for (const part of [mesh, ...ghosts]) {
      assert.ok(part.v.every(Number.isFinite));
      seen(part);
    }
    assert.ok(mesh.v.length / 10 < 60000, `${mesh.v.length / 10} vertices`);
  }
  const at = box.map((n) => n.toFixed(2)).join(' ');
  assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped: ${at}`);
  assert.ok((box[1] - box[0]) / 2 > 0.85, `lost in its frame: ${at}`);
});
