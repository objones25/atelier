import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-beaver.js');
const C = globalThis.atelierCreature, m = C.beaver;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const at = (slap_s, t_s = 0) => ({ t_s, slap_s });

test('Wikipedia, North American beaver: tail 20-35 cm on 74-90 cm of head and body, 0.45 as wide as long (design)', () => {
  assert.ok(m.TAIL_long >= 20 / 90 && m.TAIL_long <= 35 / 74, `${m.TAIL_long}`);
  near(m.TAIL_wide / m.TAIL_long, 0.45, 1e-9);
});

test('design (no measured rate found): hind feet paddle at 2 a second, alternating', () => {
  assert.equal(m.PADDLE_Hz, 2);
  for (const t of [0, 0.1, 0.33]) {
    near(m.paddle(t, -1), m.paddle(t + 0.25, 1), 1e-9);
    near(m.paddle(t, -1), m.paddle(t + 0.5, -1), 1e-9);
  }
});

test('Fish, Rybczynski & Duff: the tail waves up and down, more toward the tip', () => {
  const swing = (s) => Math.max(...Array.from({ length: 100 }, (_, i) => Math.abs(m.tailY(s, at(null, i / 100)) - m.tailY(s, at(null)) )));
  assert.ok(swing(1) > swing(0.5) && swing(0.5) > swing(0.1));
});

test('design: the slap raises for 0.3 s, strikes in 0.1 s and leaves rings for 1.5 s', () => {
  assert.deepEqual([m.RAISE_s, m.STRIKE_s, m.RINGS_s], [0.3, 0.1, 1.5]);
  const tip = (s) => m.tailY(1, at(s));
  assert.ok(tip(0.3) > tip(0) + 0.15, 'raised');
  assert.ok(tip(0.4) < 0.02, 'struck the water');
  assert.equal(m.rings(at(0.3)).length, 0);
  assert.ok(m.rings(at(0.8)).length > 0);
  assert.equal(m.rings(at(0.4 + 1.51)).length, 0);
});

test('held, one slap, and another only after the rings have gone', () => {
  let s = at(null), starts = 0;
  for (let i = 0; i < 60 * 5; i++) {
    const was = s.slap_s;
    s = m.advance(s, 1 / 60, true);
    if (s.slap_s !== null && (was === null || s.slap_s < was)) starts++;
  }
  assert.equal(starts, 2);
  for (let i = 0; i < 60 * 3; i++) s = m.advance(s, 1 / 60, false);
  assert.equal(s.slap_s, null);
});

test('it floats: head, shoulders and tail tip above the water, the feet below', () => {
  const { above, below } = m.model(C.createMesh(), at(null, m.STILL.t_s));
  const tri = (mesh) => mesh.i.map((i) => mesh.v.slice(i * 10, i * 10 + 3));
  assert.ok(tri(above).every((p) => p[1] > -1e-6));
  assert.ok(tri(below).every((p) => p[1] < 1e-6));
  assert.ok(Math.max(...tri(above).map((p) => p[1])) > 0.15, 'head');
  assert.ok(tri(above).some((p) => p[0] < -0.75), 'tail tip');
  assert.ok(tri(below).some((p) => p[1] < -0.15), 'feet');
});

test('the accent is on the incisors alone, and the mesh stays light', () => {
  const { above, below } = m.model(C.createMesh(), at(0.35, 1));
  const teeth = [];
  for (let i = 0; i < above.v.length; i += 10) if (Math.floor(above.v[i + 9]) === 5) teeth.push(above.v[i]);
  assert.ok(teeth.length && Math.min(...teeth) > 0.4, 'at the mouth');
  assert.ok((above.v.length + below.v.length) / 10 < 9000, `${(above.v.length + below.v.length) / 10}`);
  assert.ok(above.v.every(Number.isFinite));
});

const points = (mesh, keep = () => true) => {
  const out = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (keep(Math.floor(mesh.v[i + 9]))) out.push(mesh.v.slice(i, i + 3));
  return out;
};
const calm = at(null, m.STILL.t_s);

test('swimming, only the head and a low back line show above the water', () => {
  const { above } = m.model(C.createMesh(), calm);
  const fur = points(above, (mat) => mat === C.FUR);
  const top = (lo, hi) => Math.max(...fur.filter((p) => p[0] > lo && p[0] < hi).map((p) => p[1]));
  assert.ok(top(-0.5, 0) < 0.12, `back ${top(-0.5, 0)}`);
  assert.ok(top(0.25, 0.6) > 0.2, `head ${top(0.25, 0.6)}`);
});

test('under the water it is only a few ink strokes: no coat, no half-tone body', () => {
  const { below } = m.model(C.createMesh(), calm);
  assert.equal(points(below, (mat) => mat !== 11).length, 0);
  assert.ok(below.i.length / 3 < 500, `${below.i.length / 3}`);
});

test('the mouth opens now and then, shows the orange incisors, and is open in the still pose', () => {
  const opening = Array.from({ length: 1200 }, (_, i) => m.gape(i / 100));
  assert.ok(opening.includes(0) && opening.includes(1));
  assert.ok(opening.filter((g) => g === 0).length > 600, 'mostly shut');
  assert.equal(m.gape(m.STILL.t_s), 1);
  const high = (state) => { const y = points(m.model(C.createMesh(), state).above, (mat) => mat === 5).map((p) => p[1]); return Math.max(...y) - Math.min(...y); };
  assert.ok(high(calm) > 0.04, `${high(calm)}`);
  assert.ok(high(calm) > high(at(null, 3)) + 0.015, 'more shows when open');
});

test('the whole cycle, rings and raised tail included, stays inside the frame', () => {
  const { yaw, pitch, at: mid, span } = m.VIEW, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  const toward = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], right = [Math.cos(y), 0, -Math.sin(y)];
  const up = C.v.cross(toward, right);
  for (let s = 0; s < 2.6; s += 0.05) {
    const { above, below } = m.model(C.createMesh(), at(s, s));
    for (const q of [...points(above), ...points(below)]) {
      const d = C.v.sub(q, mid);
      assert.ok(Math.abs(C.v.dot(d, right)) < span[0] / 2, `${s}: x ${q}`);
      assert.ok(Math.abs(C.v.dot(d, up)) < span[1] / 2, `${s}: y ${q}`);
    }
  }
});

test('the eye sits high and back along the skull (creature-geom SKULLS), lidded, with no white but none painted round it either', () => {
  const head = C.landmarks(m.model(C.createMesh(), m.STILL).above);
  near((head.snout[0] - head.eyes[1][0]) / (head.snout[0] - m.SKULL_back), C.SKULLS.beaver.eye, 0.03);
  assert.ok(head.eyes[1][1] > head.snout[1] + 0.04, 'high on the head');
});
