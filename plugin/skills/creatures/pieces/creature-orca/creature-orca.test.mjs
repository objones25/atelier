import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-orca.js');
const C = globalThis.atelierCreature, m = C.orca;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (state, seconds, held) => { for (let i = 0; i < Math.round(seconds * 240); i++) state = m.advance(state, 1 / 240, held); return state; };
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n));
const span = (a) => Math.max(...a) - Math.min(...a);

test('cruising, the flukes beat 0.55 times a second (Spina et al. 2024)', () => {
  near(run(m.rest(), 10, false).phase, 5.5, 1e-6);
});

test('the flukes sweep 0.2 of length, up and down (Fish 1998, smaller toothed whales), and the front third barely moves', () => {
  near(span(range(400, (p) => m.heave(1, p))) / m.TL, 0.2, 0.002);
  assert.ok(span(range(400, (p) => m.heave(0.33, p))) / m.TL < 0.03);
});

test('one blow every 23 seconds (Spina et al. 2024: 23.4 s under water)', () => {
  let s = m.rest(), blows = 0, was = false;
  for (let i = 0; i < 92 * 60; i++) {
    s = m.advance(s, 1 / 60, false);
    const now = m.breath(s.since_s).blow !== null;
    if (now && !was) blows++;
    was = now;
  }
  assert.equal(blows, 4);
  assert.equal(m.BREATH_s, 23);
});

test('surfacing takes about 2 s; the blow leaves while the back is out and is gone after 1 s', () => {
  assert.equal(m.breath(m.SURFACE_s + 0.1).rise, 0);
  near(m.breath(m.SURFACE_s / 2).rise, 1, 1e-6);
  assert.equal(m.SURFACE_s, 2);
  const ages = range(3000, (p) => m.breath(p * 3).blow).filter((a) => a !== null);
  assert.ok(Math.min(...ages) < 0.01 && Math.max(...ages) <= 1);
});

test('attention makes it surface at once, and only once per visit', () => {
  const s = m.advance(m.rest(), 1 / 60, true);
  assert.ok(s.since_s < 0.1);
  assert.ok(run(s, 5, true).since_s > 4.9);
});

/* dorsal from https://en.wikipedia.org/wiki/Orca on an assumed 6 m male; pectoral and depth estimated from a drawing */
test('proportions (estimates): male dorsal 0.30 of length, pectoral 0.2, depth 0.22', () => {
  near(m.DORSAL_m / m.TL, 0.3, 0.02);
  near(m.PECTORAL_m / m.TL, 0.2, 0.03);
  near(2 * Math.max(...m.BODY.map((r) => r[2])) / m.TL, 0.22, 0.015);
});

test('black above, white below, the eye patch behind and above the eye and not over it, a grey saddle', () => {
  assert.equal(m.paintAt(0.4, 0), 0);
  assert.equal(m.paintAt(0.4, 180), 1);
  assert.equal(m.paintAt(m.PATCH.s, m.PATCH.deg), 1);
  assert.ok(m.PATCH.s > m.EYE.s && m.PATCH.deg < m.EYE.deg);
  assert.ok(m.paintAt(m.EYE.s, m.EYE.deg) < 0.5, 'the eye sits in the black');
  assert.equal(m.paintAt(m.SADDLE.s, m.SADDLE.deg), -1);
});

test('the still has the fluke at the top of its stroke and no water line', () => {
  near(m.heave(1, m.STILL.phase), Math.max(...range(400, (p) => m.heave(1, p))), 0.01);
  assert.equal(m.breath(m.STILL.since_s).rise, 0);
});

test('the frame holds the whole cycle, and the animal fills it', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const state of [0, 0.3, 0.5, 0.8, 1.0, 1.3, 1.55, 12].flatMap((since_s) => [0, 0.25, 0.5, 0.75].map((phase) => ({ since_s, phase })))) {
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

test('the flukes are a flat swept-back crescent: wide, notched in the middle, tips aft of everything at the root', () => {
  const { leading, trailing } = m.FLUKE, tip = leading.at(-1);
  assert.deepEqual(trailing.at(-1), tip);
  assert.ok(tip[1] * 2 / m.TL > 0.27 && tip[1] * 2 / m.TL < 0.36, 'span');
  assert.ok(tip[0] <= Math.min(...trailing.map((p) => p[0])), 'the tips trail furthest');
  assert.ok(Math.min(...trailing.slice(0, -1).map((p) => p[0])) < trailing[0][0] - 0.08, 'a notch: the lobes reach back past the middle');
  leading.slice(1).forEach((p, i) => assert.ok(p[0] < leading[i][0] && p[1] > leading[i][1], 'swept back all the way out'));
});

test('they are seen as horizontal: the span lies within 20 degrees of level on screen, and well below the surface angle', () => {
  const yaw = m.VIEW.yaw * Math.PI / 180, pitch = m.VIEW.pitch * Math.PI / 180;
  const across = Math.sin(yaw), down = Math.cos(yaw) * Math.sin(pitch);
  assert.ok(Math.atan2(down, across) < 20 * Math.PI / 180, `${Math.atan2(down, across) * 180 / Math.PI}`);
  assert.ok(pitch > 8 * Math.PI / 180, 'from slightly above, so the blade has an area');
});

test('the blow is a column of mist: it climbs, stands taller than wide, drifts aft, thins and is gone', () => {
  const at = (age) => m.mist(age);
  const top = (d) => Math.max(...d.map((p) => p[1])), wide = (d) => span(d.map((p) => p[2])), mid = (d) => d.reduce((s, p) => s + p[0], 0) / d.length;
  assert.ok(at(0.2).length >= 60 && at(0.2).length <= 200, 'a mist, not a few strokes, and bounded');
  assert.ok(top(at(0.5)) > top(at(0.15)) * 1.4);
  assert.ok(top(at(0.5)) > 1.5 * wide(at(0.5)), 'columnar');
  assert.ok(mid(at(0.8)) < mid(at(0.2)) - 0.08, 'drifts aft');
  assert.ok(at(0.9).length < at(0.3).length / 2);
  assert.equal(at(1).length, 0);
});

test('a fluke is a stiff blade: the wave carries and tips it, but does not curl it', () => {
  for (let p = 0; p < 1; p += 0.125) {
    const y = [-2.14, -2.0, -1.86].map((x) => m.flukeHeave(x, p));
    near(y[0] - 2 * y[1] + y[2], 0, 1e-9);
    assert.ok(Math.abs((y[2] - y[0]) / 0.28) < Math.tan(0.3), 'tipped gently');
  }
  near(m.flukeHeave(m.ROOT_x, 0.3), m.heave((m.TL / 2 - m.ROOT_x) / m.TL, 0.3), 1e-12);
});

test('the gape rises from the snout to a corner below and ahead of the eye, never sagging into a smile (skull ratios, creature-geom)', () => {
  const g = m.GAPE; /* [s, degrees from the back] */
  const [s0, d0] = g[0], [s1, d1] = g.at(-1);
  assert.ok(d1 < d0 - 8, 'the corner is higher than the lip at the snout');
  assert.ok(d1 > m.EYE.deg + 6 && s1 < m.EYE.s, 'below and ahead of the eye');
  near(s1 / m.EYE.s, C.SKULLS.orca.gape / C.SKULLS.orca.eye, 1e-9);
  for (const [s, deg] of g) assert.ok(deg <= d0 + (d1 - d0) * (s - s0) / (s1 - s0) + 1e-9, `sags at ${s}`);
});

test('a small eye, set in a socket, with no white and no catch light; a melon over the mouth', () => {
  assert.ok(m.EYE.r < 0.01 * m.TL);
  const mesh = m.model(C.createMesh(), { phase: 0, since_s: 12 });
  const at = C.landmarks(mesh).eyes[1];
  const near_ = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (C.v.len(C.v.sub(mesh.v.slice(i, i + 3), at)) < 0.06) near_.push(mesh.v.slice(i, i + 10));
  assert.ok(near_.length > 20 && !near_.some((v) => v[9] === 9), 'white at the eye');
});
