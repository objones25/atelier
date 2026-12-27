import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./subway-car.js');
const C = globalThis.atelierCreature, m = C.subwayCar;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (s, seconds, held = false, kmh = 20) => { for (let i = 0; i < Math.round(seconds * 120); i++) s = m.advance(s, 1 / 120, held, kmh); return s; };
const TAU = Math.PI * 2;
const bounds = (mesh) => [0, 1, 2].map((j) => { let lo = Infinity, hi = -Infinity; for (let i = j; i < mesh.v.length; i += 10) { lo = Math.min(lo, mesh.v[i]); hi = Math.max(hi, mesh.v[i]); } return [lo, hi]; });
const SHEET = 'https://www.nycsubway.org/img/cars/sheet-r160.jpg';

test(`length 60 ft 2.5 in, rail to roof 12 ft 0.03 in, 5:1, width 2.98 to 3.05 (${SHEET})`, () => {
  const [x, y, z] = bounds(m.car());
  near(x[1] - x[0], 18.35, 0.15); /* the coupler stands a little past the anticlimber */
  near(y[1] - m.RAIL, 3.66, 0.005);
  near((x[1] - x[0]) / (y[1] - m.RAIL), 5, 0.1);
  near(2 * z[1], 3.02, 0.04);
});

test(`truck centres 44 ft 7 in, wheelbase 6 ft 10 in, 34 in wheels, centred under the car (${SHEET})`, () => {
  assert.equal(m.WHEEL_x.length, 4);
  const [a, b, c, d] = [...m.WHEEL_x].sort((p, q) => p - q);
  near(b - a, 2.0828, 0.005); near(d - c, 2.0828, 0.005);
  near((c + d) / 2 - (a + b) / 2, 13.589, 0.005);
  near(a + b + c + d, 0, 1e-9);
  near(m.WHEEL_d, 0.8636, 0.001);
});

test(`floor 3 ft 9.5 in; four doorways 4 ft 2 in by 6 ft 3 in, centres read off the drawing (estimated from ${SHEET})`, () => {
  near(m.FLOOR, 1.156, 0.005);
  near(m.DOOR.width, 1.27, 0.005);
  near(m.DOOR.height, 1.905, 0.006);
  assert.equal(m.DOOR.x.length, 4);
  [3.2, 7.5, 11.8, 16.1].forEach((d, i) => near(18.35 / 2 - m.DOOR.x[i], d, 0.05));
});

test(`side windows 1.28, 1.30 and 1.32 m wide, read off the drawing (estimated from ${SHEET})`, () => {
  assert.equal(m.WINDOWS.length, 3);
  [1.28, 1.3, 1.32].forEach((w, i) => near(m.WINDOWS[i].width, w, 0.005));
});

test('on a narrow screen the view closes in on the cab end, which stays whole', () => {
  const v = m.NARROW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  assert.ok(v.span[0] < m.VIEW.span[0] * 0.55, 'at least 1.8 times the scale');
  const car = m.car();
  let seen = 0;
  for (let i = 0; i < car.v.length; i += 10) if (car.v[i] > 18.35 / 2 - 1) {
    const p = C.v.sub(car.v.slice(i, i + 3), v.at), x = C.v.dot(p, right) / (v.span[0] / 2), y = C.v.dot(p, up) / (v.span[1] / 2);
    assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `cropped: ${x.toFixed(2)} ${y.toFixed(2)}`);
    seen++;
  }
  assert.ok(seen > 100);
});

test(`no skating: the wheel turns the distance over its radius, through running, braking, dwell and departure (34 in wheel, ${SHEET})`, () => {
  let s = m.rest(20);
  for (const [seconds, held] of [[10, false], [6, true], [12, true], [8, false]]) {
    s = run(s, seconds, held);
    const want = C.wheelAngle(s.s, m.WHEEL_d) % TAU;
    near(Math.cos(s.cap), Math.cos(want), 1e-6); near(Math.sin(s.cap), Math.sin(want), 1e-6);
  }
});

test('at 55 mph the three-bolt cap is drawn at 12/3 = 4 turns a second at most, and the ground keeps the true speed (design margin, models.md)', () => {
  const a = run(m.rest(88.5), 1, false, 88.5), b = m.advance(a, 1 / 120, false, 88.5);
  near(((b.cap - a.cap + TAU) % TAU) / TAU * 120, 4, 1e-6);
  near((b.s - a.s) * 120, 88.5 / 3.6, 1e-6);
  near(m.rates(88.5 / 3.6).true_rps, 9.06, 0.02);
});

test('bogie yaw asin((P/2)/R): 9.1 degrees at 43 m, 2.6 at 150 m (computed from the sheet\'s truck centres; Siemens SF4 radius)', () => {
  near(m.bogieYaw_rad(43) * 180 / Math.PI, 9.1, 0.05);
  near(m.bogieYaw_rad(150) * 180 / Math.PI, 2.6, 0.05);
  assert.throws(() => m.bogieYaw_rad(5), RangeError);
});

test('attention brakes it at the sourced 3.2 mph/s and it stops with the platform in register', () => {
  let s = run(m.rest(20), 1);
  s = m.advance(s, 1 / 120, true, 20);
  assert.equal(s.mode, 'brake');
  near(s.stop_s - s.s, (20 / 3.6) ** 2 / (2 * 1.43), 0.1);
  s = run(s, 4.5, true);
  assert.equal(s.mode, 'dwell');
  assert.equal(s.v, 0);
  near(s.s, s.stop_s, 1e-9);
});

test('doors open 2 s, hold 3 s, warn 1 s, close 2.5 s (design values), once per visit, then it leaves at 2.5 mph/s', () => {
  const at = (t) => m.doorOpen({ mode: 'dwell', t });
  near(at(1), 0.5, 1e-9); assert.equal(at(2), 1); assert.equal(at(5.5), 1); near(at(7.25), 0.5, 1e-9); assert.equal(at(8.5), 0);
  assert.equal(m.warning({ mode: 'dwell', t: 4 }), false);
  assert.equal(m.warning({ mode: 'dwell', t: 5.5 }), true);
  let s = run(run(m.rest(20), 5, true), 8.7, true);
  assert.equal(s.mode, 'depart');
  near(s.v, 1.12 * s.t, 0.02);
  s = run(s, 20, true);
  assert.equal(s.mode, 'run', 'still hovered, it does not stop again');
});

test('the caption says what it is doing, and both rates when they differ', () => {
  assert.match(m.describe(run(m.rest(20), 1)), /running at 20 km\/h.*2\.0 times a second/);
  assert.doesNotMatch(m.describe(run(m.rest(20), 1)), /drawn at/);
  assert.match(m.describe(run(m.rest(88.5), 1, false, 88.5)), /9\.1 times a second, drawn at 4\.0/);
  assert.match(m.describe(m.still(20)), /stopped at the platform.*half open/i);
});

test('the reduced-motion still is stopped with the doors half open', () => {
  const s = m.still(20);
  near(m.doorOpen(s), 0.5, 1e-9);
  assert.equal(s.v, 0);
});

test('the whole car stays in the frame in every state and fills it; the mesh is finite and bounded', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const car = m.car(), box = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < car.v.length; i += 10) {
    const p = C.v.sub(car.v.slice(i, i + 3), v.at), x = C.v.dot(p, right) / (v.span[0] / 2), y = C.v.dot(p, up) / (v.span[1] / 2);
    box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
  }
  const seen = box.map((n) => n.toFixed(2)).join(' ');
  assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped: ${seen}`);
  assert.ok((box[1] - box[0]) / 2 > 0.8, `lost in its frame: ${seen}`);
  for (const s of [m.rest(20), m.still(20), run(m.rest(20), 2, true)]) {
    const mesh = m.model(C.createMesh(), s);
    assert.ok(mesh.v.every(Number.isFinite));
    assert.ok(mesh.v.length / 10 < 40000, `${mesh.v.length / 10} vertices`);
  }
});

test('the track under the car is not cut by the bottom edge (the station behind may run off the top, as the next car runs off the side)', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const up = C.v.cross(toward, [Math.cos(yaw), 0, -Math.sin(yaw)]);
  for (const s of [m.rest(20), m.still()]) {
    const mesh = m.model(C.createMesh(), s);
    let lo = 0;
    for (let i = 0; i < mesh.v.length; i += 10) if (Math.abs(mesh.v[i]) < 9.2) {
      const y = C.v.dot(C.v.sub(mesh.v.slice(i, i + 3), v.at), up) / (v.span[1] / 2);
      lo = Math.min(lo, y);
    }
    assert.ok(lo >= -1, `cut: ${lo.toFixed(2)}`);
  }
});

test('a speed outside 0 to 55 mph, or not a number, is refused', () => {
  for (const bad of [-1, 120, NaN]) assert.throws(() => m.rest(bad), RangeError);
});
