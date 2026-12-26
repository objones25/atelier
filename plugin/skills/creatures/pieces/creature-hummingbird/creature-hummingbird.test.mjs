import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-hummingbird.js');
const C = globalThis.atelierCreature, m = C.hummingbird;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (state, seconds, held) => { for (let i = 0; i < Math.round(seconds * 240); i++) state = m.advance(state, 1 / 240, held); return state; };
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n));
const span = (a) => Math.max(...a) - Math.min(...a);

test('real wingbeat 42 Hz (PMC4233705), drawn at 7.5 Hz: 8 different crisp poses a beat at 60 frames a second', () => {
  assert.equal(m.REAL_Hz, 42); assert.equal(m.SHOWN_Hz, 7.5);
  let s = m.rest();
  const seen = new Set();
  for (let i = 0; i < 120; i++) { s = m.advance(s, 1 / 60, false); seen.add(((Math.round(s.phase * 8) % 8) + 8) % 8); }
  near(s.phase - m.rest().phase, 15, 1e-9);
  assert.equal(seen.size, 8);
});

test('stroke amplitude 114 degrees in a plane 12 degrees from level (PMC4233705)', () => {
  near(span(range(400, (p) => m.stroke(p).sweep_deg)), 114, 0.1);
  assert.equal(m.PLANE_deg, 12);
});

test('the wingtip draws a figure eight (Wikipedia Hummingbird)', () => {
  const lift = range(400, (p) => m.stroke(p).lift_deg), sweep = range(400, (p) => m.stroke(p).sweep_deg);
  const crossings = lift.filter((v, i) => v >= 0 !== lift[(i + 1) % 400] >= 0).length;
  assert.equal(crossings, 4, 'two loops of the tip for one of the stroke');
  near(sweep[100], sweep[300] * -1, 0.1);
});

test('the wing turns over at each reversal: the leading edge leads both ways', () => {
  const fwd = m.wing(0.75, 1), back = m.wing(0.25, 1);
  for (const w of [fwd, back]) assert.ok(w.lead.reduce((a, v, i) => a + v * w.motion[i], 0) > 0.5);
  assert.ok(fwd.motion[0] * back.motion[0] < 0, 'one stroke goes forward, the other back');
});

test('wing 0.56 of body length, mean chord 0.15 (PMC4233705: 44.7 mm and 11.7 mm on an 8 cm bird)', () => {
  near(m.WING_m / m.LENGTH_m, 44.7 / 80, 0.02);
  near(m.CHORD_m / m.LENGTH_m, 11.7 / 80, 0.02);
  near(m.BILL_m / m.LENGTH_m, 20 / 80, 0.01);
});

test('hovering, the body does not move at all; attention takes it to the flower with its tongue out', () => {
  assert.deepEqual(m.bodyAt(run(m.rest(), 3.3, false)), m.bodyAt(run(m.rest(), 1.1, false)));
  const fed = run(m.rest(), 2, true);
  assert.ok(fed.dart > 0.95);
  const tip = m.tongueTip(fed);
  assert.ok(Math.hypot(...tip.map((v, j) => v - m.FLOWER[j])) < 0.12, 'the tongue is in the flower');
  assert.ok(run(fed, 2, false).dart < 0.05);
});

test('the still has the wings at the forward end of the stroke and the body tilted about 45 degrees', () => {
  near(m.stroke(m.STILL.phase).sweep_deg, 57, 0.1);
  near(m.bodyAt(m.STILL).tilt_deg, 45, 3);
});

test('the frame holds the whole cycle, and the animal fills it', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const state of Array.from({ length: 16 }, (_, i) => ({ phase: i / 16, dart: i % 2 }))) {
    const mesh = m.model(C.createMesh(), state);
    for (let i = 0; i < mesh.v.length; i += 10) {
      const p = [mesh.v[i] - v.at[0], mesh.v[i + 1] - v.at[1], mesh.v[i + 2] - v.at[2]];
      const x = C.v.dot(p, right) / (v.span[0] / 2), y = C.v.dot(p, up) / (v.span[1] / 2);
      box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
    }
    assert.ok(mesh.v.every(Number.isFinite), 'a vertex is not a number');
  }
  const seen = box.map((n) => n.toFixed(2)).join(' ');
  assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped: ${seen}`);
  assert.ok((box[1] - box[0]) / 2 > 0.8 && (box[3] - box[2]) / 2 > 0.7, `lost in its frame: ${seen}`);
});
