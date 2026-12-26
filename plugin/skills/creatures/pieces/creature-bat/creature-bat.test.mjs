import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-bat.js');
const C = globalThis.atelierCreature, m = C.bat;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

// computed: f = 0.88 * sqrt(1.08 kg) / 0.31 m^2 (Pteropus vampyrus mass, PMC3385481; assumed aspect ratio)
test('PMC3385481 mass through the scaling formula: 2.9 wingbeats a second', () => {
  near(m.BEAT_Hz, 0.88 * Math.sqrt(1.08) / 0.31, 0.06);
  near(m.BEAT_Hz, 2.9, 1e-9);
});

test('PMC3385481: the downstroke takes 0.56 of the beat', () => {
  const n = 1000;
  let down = 0;
  for (let i = 0; i < n; i++) if (m.stroke((i + 1) / n).elevation < m.stroke(i / n).elevation) down++;
  near(down / n, 0.56, 0.003);
});

test('PMC3385481: the wing folds on the upstroke only, so the reach is shorter going up', () => {
  assert.equal(m.stroke(0.3).fold, 0);
  assert.ok(m.stroke(0.78).fold > 0.9);
  const reach = (p) => { const w = m.wing(p, 1); return dist(w.shoulder, w.fingers[1].at(-1)); };
  assert.ok(reach(0.78) < reach(0.28) * 0.85);
});

test('PMC4032239: the ankle goes down on the downstroke and up on the upstroke', () => {
  assert.ok(m.stroke(0).ankle > m.stroke(0.28).ankle && m.stroke(0.28).ankle > m.stroke(0.56).ankle);
  assert.ok(m.stroke(0.8).ankle > m.stroke(0.56).ankle);
});

// Pteropus samoensis skeleton (estimated from a photo), forearm = 1
test('Pteropus skeleton: upper arm 0.7, fingers II to V 0.8, 2.0, 1.5, 1.3', () => {
  const w = m.wing(0.28, 1);
  const along = (line) => line.slice(1).reduce((s, p, i) => s + dist(p, line[i]), 0);
  near(dist(w.elbow, w.wrist), 1, 0.06);
  near(dist(w.shoulder, w.elbow), 0.7, 0.05);
  [0.8, 2.0, 1.5, 1.3].forEach((length, i) => near(along(w.fingers[i]), length, 0.1));
  assert.deepEqual([m.BONES.thigh, m.BONES.shin, m.BONES.foot], [0.36, 0.4, 0.3]);
});

test('the membrane runs through the fingers to the ankle', () => {
  const w = m.wing(0.2, -1), panels = m.membrane(w, m.ankle(0.2, -1));
  const corner = panels[3].at(-1)[0];
  near(dist(corner, m.ankle(0.2, -1)), 0, 1e-6);
});

test('held, it tilts into a turn toward the pointer', () => {
  let s = { phase: 0, bank_deg: 0, t_s: 0 };
  for (let i = 0; i < 120; i++) s = m.advance(s, 1 / 60, true, -0.5);
  near(s.bank_deg, -m.TURN_deg, 1e-9);
  near(s.phase, (2 * m.BEAT_Hz) % 1, 1e-6);
  for (let i = 0; i < 120; i++) s = m.advance(s, 1 / 60, false, null);
  near(s.bank_deg, 0, 1e-9);
});

test('the still pose has the wings at the top of the stroke', () => {
  const top = Math.max(...Array.from({ length: 200 }, (_, i) => m.stroke(i / 200).elevation));
  near(m.stroke(m.STILL.phase).elevation, top, 1e-9);
});

test('the frame holds the whole beat, level and turning', () => {
  const view = m.VIEW, yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  for (const bank_deg of [0, m.TURN_deg, -m.TURN_deg]) for (let p = 0; p < 1; p += 0.05) {
    const mesh = m.model(C.createMesh(), { phase: p, bank_deg, t_s: 0 });
    for (let i = 0; i < mesh.v.length; i += 10) {
      const q = [0, 1, 2].map((j) => mesh.v[i + j] - view.at[j]);
      const x = C.v.dot(q, right) / (view.span[0] / 2), y = C.v.dot(q, up) / (view.span[1] / 2);
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `clipped at ${p.toFixed(2)} bank ${bank_deg}: ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
});

test('fur, membrane and raised bones, light enough for every frame', () => {
  const mesh = m.model(C.createMesh(), { phase: 0.3, bank_deg: 0, t_s: 0 }), have = new Set();
  for (let i = 9; i < mesh.v.length; i += 10) have.add(Math.floor(mesh.v[i]));
  for (const k of [C.FUR, C.MEMBRANE, C.BONE]) assert.ok(have.has(k));
  assert.ok(mesh.v.length / 10 < 8000, `${mesh.v.length / 10}`);
  assert.ok(mesh.v.every(Number.isFinite));
});

test('a real torso: deep broad shoulders, a waist well under them', () => {
  const chest = Math.max(...m.BODY.map((r) => r[3])), waist = m.BODY.find(([x]) => x === -0.3)[3];
  assert.ok(chest >= 0.42 && chest > 1.6 * waist, `${chest} ${waist}`);
});

test('the flight muscle runs from the chest onto the upper arm and works with the stroke', () => {
  for (const side of [-1, 1]) for (const p of [0, 0.28, 0.56, 0.8]) {
    const path = m.muscle(p, side), w = m.wing(p, side), end = path.at(-1);
    assert.ok(path[0][3] >= 0.18 && Math.abs(path[0][2]) < 0.3, 'thick, and rooted in the chest');
    assert.ok(dist(end.slice(0, 3), w.shoulder.map((v, i) => v + (w.elbow[i] - v) * 0.55)) < 1e-9, 'ends on the humerus');
  }
  assert.ok(m.muscle(0, 1).at(-1)[1] - m.muscle(0.56, 1).at(-1)[1] > 0.2);
});

const viewed = () => {
  const yaw = m.VIEW.yaw * Math.PI / 180, pitch = m.VIEW.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return { toward, right, up: C.v.cross(toward, right) };
};

test('the face is seen nearly in profile, muzzle to screen right and a little to the viewer', () => {
  const { toward, right } = viewed(), a = m.HEAD_TURN_deg * Math.PI / 180, ahead = [Math.cos(a), 0, -Math.sin(a)];
  assert.ok(C.v.dot(ahead, right) > 0.8, 'profile');
  assert.ok(C.v.dot(ahead, toward) > 0.2, 'still looking our way');
});

test('the near wing never thins to a blade: its membrane keeps its area on screen all through the beat', () => {
  const { right, up } = viewed();
  for (let p = 0; p < 1; p += 0.025) {
    let area = 0;
    for (const panel of m.membrane(m.wing(p, 1), m.ankle(p, 1))) for (let a = 0; a + 1 < panel.length; a++) for (let b = 0; b + 1 < panel[0].length; b++) {
      const q = [panel[a][b], panel[a + 1][b], panel[a + 1][b + 1], panel[a][b + 1]].map((v) => [C.v.dot(v, right), C.v.dot(v, up)]);
      area += Math.abs(q.reduce((s, c, k) => s + c[0] * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * c[1], 0)) / 2;
    }
    assert.ok(area > 0.95, `${area.toFixed(2)} at ${p.toFixed(2)}`);
  }
});

test('the eye sits where the orbit does on a flying fox skull (creature-geom SKULLS), and the gape runs to its corner without sagging', () => {
  const { eye, gape } = C.SKULLS.bat, [snout, back] = m.SKULL_x;
  near((snout - m.EYE.x) / (snout - back), eye, 0.03);
  const [x0, y0] = m.GAPE[0], [x1, y1] = m.GAPE.at(-1);
  near((snout - x1) / (snout - back), gape, 0.03);
  for (const [x, y] of m.GAPE) assert.ok(y >= y0 + (y1 - y0) * (x - x0) / (x1 - x0) - 1e-9, `sags at ${x}`);
});
