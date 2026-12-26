import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-eagle.js');
const C = globalThis.atelierCreature, m = C.eagle;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (state, seconds, held) => { for (let i = 0; i < Math.round(seconds * 240); i++) state = m.advance(state, 1 / 240, held); return state; };
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n));
const span = (a) => Math.max(...a) - Math.min(...a);

/* seconds spent in each mode from rest, sampled at 240 Hz */
function timeline(seconds, held = false) {
  let s = m.rest();
  return Array.from({ length: seconds * 240 }, () => (s = m.advance(s, 1 / 240, held), { ...m.flight(s), legs: s.legs }));
}

test('it soars 8 s, then flaps 4 times (a design cycle, not a measured one)', () => {
  assert.equal(m.SOAR_s, 8); assert.equal(m.FLAPS, 4);
  const t = timeline(30), first = t.findIndex((f) => f.flapping);
  near(first / 240, 8, 0.02);
  const length = t.slice(first).findIndex((f) => !f.flapping);
  near(length / 240, 4 / 2.5, 0.02);
});

test('the flap is 2.5 Hz, a golden eagle figure (Gupta et al. 2024)', () => {
  assert.equal(m.BEAT_Hz, 2.5);
  const t = timeline(12);
  /* each downstroke passes through level once: exactly four, 0.4 s apart */
  const downs = t.map((f, i) => i).filter((i) => i && t[i].flapping && t[i - 1].elevation >= 0 && t[i].elevation < 0);
  assert.equal(downs.length, 4);
  downs.slice(1).forEach((i, k) => near((i - downs[k]) / 240, 1 / 2.5, 0.01));
});

test('the downstroke takes 0.55 of the beat and the wrist folds only on the upstroke', () => {
  const beat = range(1000, (p) => m.beat(p));
  const down = beat.filter((b, i) => beat[(i + 1) % 1000].elevation < b.elevation).length / 1000;
  near(down, 0.55, 0.01);
  assert.ok(range(1000, (p) => (p < 0.55 ? m.beat(p).fold : 0)).every((f) => f === 0));
  assert.ok(m.beat(0.775).fold > 0.9);
});

test('attention: three deep flaps, then the legs swing down as for a catch', () => {
  const t = timeline(6, true);
  assert.ok(t[0].flapping && t[0].deep > 1);
  near(t.findIndex((f) => !f.flapping) / 240, 3 / 2.5, 0.02);
  assert.ok(t[240 / 2].legs < 0.5, 'legs stay up through the flaps');
  assert.ok(t.at(-1).legs > 0.95);
});

test('proportions (Wikipedia Bald_eagle): span about 2.4 lengths, tail 0.35', () => {
  near(m.SPAN_m / m.LENGTH_m, 2.4, 0.05);
  near(m.TAIL_m / m.LENGTH_m, 0.35, 0.02);
  const tip = (side) => Math.max(...m.wing({ elevation: 0, fold: 0 }, side).vanes.map((v) => Math.abs(v.points.at(-1)[2])));
  near((tip(1) + tip(-1)) / m.LENGTH_m, 2.4, 0.12);
});

test('six splayed primaries with gaps between them at the tip, folding in when the wrist folds', () => {
  const open = m.wing({ elevation: 0, fold: 0 }, 1).vanes.filter((v) => v.finger);
  assert.equal(open.length, 6);
  const gap = (a, b) => Math.hypot(...a.points.at(-1).map((v, j) => v - b.points.at(-1)[j]));
  open.slice(1).forEach((v, i) => assert.ok(gap(v, open[i]) > v.width, 'clear air between the tips'));
  const reach = (fold) => Math.max(...m.wing({ elevation: 0, fold }, 1).vanes.map((v) => v.points.at(-1)[2]));
  assert.ok(reach(1) < reach(0) * 0.85);
});

test('the still is a banked soar with the wings flat', () => {
  const f = m.flight(m.STILL);
  assert.equal(f.flapping, false); assert.equal(f.fold, 0);
  assert.ok(Math.abs(f.elevation) < 12 && Math.abs(m.STILL.bank_deg) > 8);
});

test('the frame holds the whole cycle, and the animal fills it', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const state of Array.from({ length: 20 }, (_, i) => ({ ...m.rest(), mode: 'flap', beats: 1 + i / 20, count: 4, deep: 1.25, clock_s: i, legs: i % 2 })).concat([m.rest(), m.STILL])) {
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
