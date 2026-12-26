import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-dragon.js');
const m = globalThis.atelierCreature.dragon;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Jensen et al. 2024: f = 0.88 * sqrt(m) / A. Invented animal: 100 kg, 20 m^2.
test('the wingbeat follows the scaling formula: 0.44 Hz for 100 kg on 20 m^2', () => {
  assert.equal(m.MASS_kg, 100);
  assert.equal(m.AREA_m2, 20);
  near(m.BEAT_Hz, 0.88 * Math.sqrt(100) / 20, 1e-12);
  near(m.BEAT_Hz, 0.44, 1e-12);
});

test('the downstroke takes half the cycle', () => {
  const n = 1000;
  let down = 0;
  for (let i = 0; i < n; i++) if (m.stroke((i + 1) / n).elevation < m.stroke(i / n).elevation) down++;
  near(down / n, 0.5, 0.005);
});

test('the wing folds on the upstroke only, so the span is shorter going up', () => {
  assert.equal(m.stroke(0.25).fold, 0);
  assert.ok(m.stroke(0.75).fold > 0.8);
  const reach = (phase) => Math.abs(m.wing(phase, 1).fingers[0].at(-1)[2]);
  assert.ok(reach(0.75) < reach(0.25) * 0.85);
});

// tan(theta) = v^2 / (r g)
test('bank angle comes from speed and turn radius: 26 degrees cruising, steeper when held', () => {
  near(m.bankAngle_deg(12, 30), Math.atan(144 / (30 * 9.81)) * 180 / Math.PI, 1e-9);
  near(m.CRUISE_deg, 26.1, 0.1);
  assert.ok(m.TIGHT_deg > m.CRUISE_deg + 8);
});

test('span is about 12 m at mid-downstroke, arm : forearm : longest finger = 1 : 1.5 : 2.5, four fingers', () => {
  const w = m.wing(0.25, 1);
  near(2 * Math.abs(w.fingers[0].at(-1)[2]), 12, 0.8);
  near(m.BONES.forearm / m.BONES.upper, 1.5, 1e-9);
  near(m.BONES.finger / m.BONES.upper, 2.5, 1e-9);
  assert.equal(w.fingers.length, 4);
});

test('the membrane is stretched between the finger bones and pinned to them', () => {
  for (const phase of [0, 0.3, 0.7]) {
    const w = m.wing(phase, -1), panels = m.membrane(w);
    for (let i = 0; i < 3; i++) {
      const p = panels[i];
      p.forEach((row, k) => {
        const s = k / (p.length - 1);
        near(dist(row[0], m.along(w.fingers[i], s * m.trim(0))), 0, 1e-9);
        near(dist(row.at(-1), m.along(w.fingers[i + 1], s * m.trim(1))), 0, 1e-9);
      });
      assert.ok(m.trim(0.5) < m.trim(0), 'the trailing edge is scalloped');
    }
  }
});

test('the still pose is banked mid-turn with the wings at the top of the stroke', () => {
  assert.equal(m.STILL.bank_deg, 25);
  assert.equal(m.stroke(m.STILL.phase).elevation, Math.max(...Array.from({ length: 100 }, (_, i) => m.stroke(i / 100).elevation)));
});

test('the pointer banks it: each side rolls its own way, never past the tight turn', () => {
  near(m.bankTarget_deg(false, null), m.CRUISE_deg, 1e-9);
  near(m.bankTarget_deg(true, null), m.TIGHT_deg, 1e-9);
  near(m.bankTarget_deg(true, 1), m.TIGHT_deg, 1e-9);
  near(m.bankTarget_deg(true, -1), -m.TIGHT_deg, 1e-9);
});

test('the inner panel meets the last finger bone, leaving no slit', () => {
  const w = m.wing(0.2, 1), inner = m.membrane(w)[3];
  inner.forEach((row, k) => near(dist(inner[k].at(-1), m.along(w.fingers[3], k / (inner.length - 1))), 0, 1e-9));
});

const C = globalThis.atelierCreature;

/* the drawing's extent in view units, for one moment of flight */
function extent(phase, bank) {
  const { mesh } = m.model(C.createMesh(), phase, bank, 1), view = m.frame(bank), yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < mesh.v.length; i += 10) {
    const p = [mesh.v[i] - view.at[0], mesh.v[i + 1] - view.at[1], mesh.v[i + 2] - view.at[2]];
    const x = C.v.dot(p, right) / (view.span[0] / 2), y = C.v.dot(p, up) / (view.span[1] / 2);
    box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
  }
  return box;
}

test('the frame holds every beat, cruising and held either way, and the animal fills it for most of them', () => {
  let full = 0, n = 0;
  for (const bank of [m.CRUISE_deg, m.TIGHT_deg, -m.TIGHT_deg, 0, -18]) for (let p = 0; p < 1; p += 0.1) {
    const [x0, x1, y0, y1] = extent(p, bank);
    assert.ok(x0 >= -1 && x1 <= 1 && y0 >= -1 && y1 <= 1, `clipped at phase ${p.toFixed(1)} bank ${bank.toFixed(0)}: ${[x0, x1, y0, y1].map((v) => v.toFixed(2))}`);
    if (bank === m.CRUISE_deg) { n++; if (Math.max(x1 - x0, y1 - y0) / 2 >= 0.78) full++; }
  }
  assert.ok(full >= n * 0.7, `${full} of ${n}`);
});

test('a chest and neck that could carry it: deep in the breast, thick behind the head', () => {
  const half = (x) => m.BODY.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
  assert.ok(half(0.5)[2] >= 0.68);
  assert.ok(half(1.75)[2] >= 0.24);
});

test('the membrane is a membrane and its bones are bones', () => {
  const { mesh } = m.model(C.createMesh(), 0.2, 26, 0);
  const have = new Set();
  for (let i = 9; i < mesh.v.length; i += 10) have.add(Math.round(mesh.v[i]));
  assert.ok(have.has(C.MEMBRANE) && have.has(C.BONE));
});

test('a dark slit eye under its brow, never painted in the accent', () => {
  const mesh = m.model(C.createMesh(), 0.2, m.CRUISE_deg, 0).mesh;
  for (let i = 9; i < mesh.v.length; i += 10) assert.notEqual(Math.round(mesh.v[i]), 4);
});
