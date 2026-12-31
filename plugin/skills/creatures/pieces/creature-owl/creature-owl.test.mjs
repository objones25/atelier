import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-owl.js');
const C = globalThis.atelierCreature, m = C.owl;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const DT = 1 / 240;
const run = (state, seconds, input = {}) => { const out = []; for (let i = 0; i < Math.round(seconds / DT); i++) out.push(state = m.advance(state, DT, input)); return out; };
const BODY_cm = 34; /* 33 to 35 cm (Wikipedia, Western_barn_owl) */

test('the head turns at most 135 degrees each way, 270 in all (Wikipedia, Owl)', () => {
  for (const want of [500, -500, 136, -136]) {
    const last = run(m.rest(), 3, { pointer_deg: want }).at(-1);
    near(last.yaw_deg, Math.sign(want) * 135, 1e-6);
  }
  assert.ok(run(m.rest(), 40).every((s) => Math.abs(s.yaw_deg) <= 135), 'idle looking too');
});

test('the head swings round to the pointer, it does not jump there', () => {
  const path = run(m.rest(), 2, { pointer_deg: -135 });
  path.slice(1).forEach((s, i) => assert.ok(Math.abs(s.yaw_deg - path[i].yaw_deg) / DT <= m.TURN_deg_s + 1e-6));
  near(path.at(-1).yaw_deg, -135, 1e-6);
});

test('left alone it stays on the post and looks several ways, once far over its shoulder', () => {
  const s = run(m.rest(), 32);
  assert.ok(s.every((x) => x.flight_s === null));
  const yaws = s.map((x) => x.yaw_deg);
  assert.ok(Math.max(...yaws) > 110 && Math.min(...yaws) < -30);
});

test('told to launch it lifts off once and lands; asked again it lifts off again', () => {
  let s = m.rest(), starts = 0;
  const go = (launch, seconds) => { for (const n of run(s, seconds, { launch })) { if (s.flight_s === null && n.flight_s !== null) starts++; s = n; } };
  go(true, 6); assert.equal(starts, 1); assert.equal(s.flight_s, null);
  go(false, 1); go(true, 1); assert.equal(starts, 2);
});

test('it beats at 6 Hz, a boobook owl figure (Lawley et al. 2019), and rises off the post and returns', () => {
  assert.equal(m.BEAT_Hz, 6);
  const poses = run(m.rest(), m.FLIGHT_s + 0.2, { launch: true }).map((s) => m.pose(s));
  /* each downstroke passes level once */
  const downs = poses.map((p, i) => i).filter((i) => i && poses[i].open === 1 && poses[i - 1].elevation >= 8 && poses[i].elevation < 8);
  assert.ok(downs.length >= 8, `only ${downs.length} beats`);
  downs.slice(1).forEach((i, k) => near((i - downs[k]) * DT, 1 / 6, 0.01));
  assert.ok(Math.max(...poses.map((p) => p.rise)) > 0.5);
  assert.deepEqual([poses.at(-1).rise, poses.at(-1).open], [0, 0]);
});

test('span 80 to 95 cm on a body of 34 cm (Wikipedia, Western_barn_owl)', () => {
  const tip = (side) => Math.max(...m.wing({ elevation: 0, fold: 0 }, side).vanes.map((v) => Math.abs(v.points.at(-1)[2])));
  const span_cm = (tip(1) + tip(-1)) / m.LENGTH * BODY_cm;
  assert.ok(span_cm >= 80 && span_cm <= 95, `${span_cm} cm`);
});

test('the still is perched, wings folded, eyes open, the face to the viewer', () => {
  const p = m.pose(m.STILL);
  assert.deepEqual([p.open, p.rise, p.blink], [0, 0, 0]);
  assert.equal(m.STILL.yaw_deg, m.VIEWER_deg);
  /* the viewer's bearing, taken from the camera: head yaw turns from +x toward +z */
  const yaw = m.view(0).yaw * Math.PI / 180;
  near(m.VIEWER_deg, Math.atan2(Math.cos(yaw), Math.sin(yaw)) * 180 / Math.PI, 0.5);
});

function frame(state) {
  const p = m.pose(state), v = m.view(p.far), yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const mesh = m.model(C.createMesh(), state), box = [Infinity, -Infinity, Infinity, -Infinity];
  assert.ok(mesh.v.every(Number.isFinite), 'a vertex is not a number');
  for (let i = 0; i < mesh.v.length; i += 10) {
    if (mesh.v[i + 1] < -0.3) continue; /* the post runs out of the picture's foot */
    const d = [mesh.v[i] - v.at[0], mesh.v[i + 1] - v.at[1], mesh.v[i + 2] - v.at[2]];
    const x = C.v.dot(d, right) / (v.span[0] / 2), y = C.v.dot(d, up) / (v.span[1] / 2);
    box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
  }
  return { box, mesh };
}

test('nothing is cropped through the whole flight or the whole head turn, and the perched owl fills its frame', () => {
  const states = run(m.rest(), m.FLIGHT_s, { launch: true }).filter((s, i) => i % 6 === 0)
    .concat([-135, -60, 0, 55, 135].map((yaw_deg) => ({ ...m.STILL, yaw_deg })));
  for (const s of states) {
    const { box } = frame(s);
    assert.ok(box[0] >= -1 && box[1] <= 1 && box[3] <= 1 && box[2] >= -1, `cropped at ${s.flight_s}: ${box.map((n) => n.toFixed(2))}`);
  }
  const { box } = frame(m.STILL);
  assert.ok((box[3] - box[2]) / 2 > 0.7, `lost in its frame: ${box}`);
});

test('the camera keeps one shape as it draws back', () => {
  near(m.view(0).span[0] / m.view(0).span[1], m.view(1).span[0] / m.view(1).span[1], 1e-9);
});

test('the feet grip the top of the post when perched', () => {
  const { mesh } = frame(m.STILL);
  assert.ok(m.feet(m.pose(m.STILL)).every((f) => Math.abs(f[1]) < 0.08), 'a foot floats');
  assert.ok(mesh.i.length > 0);
});
