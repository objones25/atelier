import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./pulse-ship.js');
const m = globalThis.atelierCreature.pulseShip;

/* General Atomic, Nuclear Pulse Space Vehicle Study vol. III */
const STUDY = 'https://www.classe.cornell.edu/~seb/celestia/orion/files/19770085619_1977085619.pdf';
const near = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what ?? ''} ${a} is not ${b}`);
const times = (from, to, step = 0.002) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const turns = (values) => values.slice(1).filter((v, i) => Math.sign(v) !== Math.sign(values[i]) && values[i] !== 0).length;

test(`one pulse every 0.86 s (${STUDY})`, () => {
  assert.equal(m.PERIOD_s, 0.86);
  const bursts = times(0, m.END_s).filter((s) => m.state(s).burst !== null);
  const starts = bursts.filter((s, i) => !i || s - bursts[i - 1] > 0.01);
  assert.equal(starts.length, m.PULSES);
  starts.slice(1).forEach((s, i) => near(s - starts[i], 0.86, 0.005, 'gap between bursts'));
});

test(`the tori ring 4.5 cycles in a pulse (${STUDY})`, () => {
  const x = times(0.001, 0.859, 0.001).map((t) => m.torusRing(t));
  assert.equal(turns(x), 8, 'nine half cycles inside one period');
  near(m.torusRing(0.86), 0, 1e-9);
});

test(`the tori travel 0.4 of their 2.3 m neutral height (${STUDY}; height estimated from its Fig. 2.15)`, () => {
  near(Math.max(...times(0, 0.86, 0.001).map((t) => m.torusRing(t))), 0.4 * 2.3, 0.01);
  for (const s of times(0, m.END_s)) assert.ok(m.state(s).torus_m < 0.4 * 2.3 + 0.05);
});

test(`the pistons stroke half a cycle per pulse (${STUDY}; the 2 m stroke is a design value)`, () => {
  assert.equal(m.PULSES, 6);
  for (let k = 0; k < m.PULSES; k++) {
    const x = times(0.005, 0.855, 0.005).map((t) => m.state(m.FIRST_s + k * 0.86 + t).piston_m);
    assert.ok(x.every((v) => v > 0), 'never past neutral inside a pulse');
    near(Math.max(...x), 2, 0.01);
    assert.equal(turns(x.slice(1).map((v, i) => v - x[i])), 1, 'one way in, one way out');
  }
});

test(`coast: tori at a third of their height, the ship stands up about 1.5 m (${STUDY})`, () => {
  near(m.state(null).fill, 1 / 3, 1e-9);
  near(m.state(2.5).fill, 1, 1e-9);
  near(m.state(2.5).hull_bottom_m - m.state(null).hull_bottom_m, 2.3 * 2 / 3, 0.01);
  near(m.state(null).plate_m, 0, 1e-9);
  for (const s of times(0, 2.5)) near(m.state(s).plate_m, 0, 1e-9, 'the plate holds still while the ship stands up');
});

test(`10 m plate, 21 m basic module with absorbers neutral, six pistons (${STUDY})`, () => {
  assert.equal(m.DIMS.plate_m, 10);
  near(m.state(2.5).hull_bottom_m + m.DIMS.body_m, 21, 0.01);
  assert.equal(m.DIMS.pistons, 6);
});

test('the plate jumps sharply; the hull follows late and softly', () => {
  const s = times(m.FIRST_s, m.FIRST_s + 0.86), at = (k) => s.map((t) => m.state(t)[k]);
  const speed = (x) => Math.max(...x.slice(1).map((v, i) => Math.abs(v - x[i]) / 0.002));
  const plate = at('plate_m'), hull = at('hull_m');
  assert.ok(speed(plate) > 8 * speed(hull), `${speed(plate)} against ${speed(hull)}`);
  const peak = (x) => s[x.indexOf(Math.max(...x))];
  assert.ok(peak(hull) > peak(plate) + 0.15);
  assert.ok(Math.max(...hull) - Math.min(...hull) < 0.8);
});

test('every step is continuous: nothing teleports between frames', () => {
  let last = m.state(null);
  for (const s of times(0, m.END_s - 0.001, 1 / 240)) {
    const now = m.state(s);
    for (const k of ['fill', 'piston_m', 'hull_m', 'plate_m']) assert.ok(Math.abs(now[k] - last[k]) < 0.25, `${k} at ${s}`);
    last = now;
  }
});

test('the run is bounded: six charges, then coast and recompressed', () => {
  assert.equal(m.PULSES, 6);
  assert.equal(m.state(m.END_s - 0.001).fired, 6);
  near(m.state(m.END_s - 0.001).fill, 1 / 3, 1e-3);
  near(m.state(m.END_s - 0.001).piston_m, 0, 0.05);
  assert.deepEqual(m.state(m.END_s + 100), m.state(null));
  assert.ok(1 / m.PERIOD_s < 1.2 && 4.5 / m.PERIOD_s < 15, 'both rates can be drawn as they are');
});

test('oil goes up onto the underside of the plate, before the first charge', () => {
  assert.ok(m.state(2.7).oil !== null && m.state(2.7).charge === null && m.state(2.7).fired === 0);
  const jets = m.oilJets(m.state(2.9));
  assert.ok(jets.length >= 8);
  for (const [from, to] of jets) assert.ok(to[1] > from[1] && to[1] <= m.state(2.9).plate_m + 1e-9 && from[1] < m.state(2.9).plate_m);
});

test('the reduced-motion still: tori squashed, pistons visibly short, one burst', () => {
  const still = m.state(m.STILL_s);
  assert.ok(still.torus_m > 0.25 && still.piston_m > 1.2 && still.burst !== null);
});

test('the rest pose has no burst, and nothing is cropped at any moment of the run', () => {
  assert.equal(m.state(null).burst, null);
  const { at, span } = m.VIEW;
  for (const s of [null, ...times(0, m.END_s, 0.05), ...times(m.FIRST_s, m.FIRST_s + 0.86, 0.02)]) {
    const { mesh, ghost } = m.build(m.state(s), 7);
    assert.ok(mesh.v.length > 10000, 'a ship was built');
    for (const part of [mesh, ghost]) for (let i = 0; i < part.v.length; i += 10) {
      const q = m.project(part.v.slice(i, i + 3));
      assert.ok(Math.abs(q[0] - at[0]) <= span[0] / 2 && Math.abs(q[1] - at[1]) <= span[1] / 2, `s=${s}: ${q} leaves the frame`);
    }
  }
});

test('the caption credits the study it comes from', () => {
  for (const s of [null, 1, 2.7, m.STILL_s, m.END_s - 0.5]) assert.match(m.describe(m.state(s), s), /Project Orion/);
});

/* design: the true motion is a few percent of the ship, so the drawing enlarges it */
test('one drawing scale, about 1.6, enlarges the drawn motion and leaves state() as sourced', () => {
  assert.equal(m.DRAW_SCALE, 1.6);
  for (const s of times(0, m.END_s, 0.01)) {
    const truth = m.state(s), kept = structuredClone(truth), d = m.drawn(truth);
    assert.deepEqual(truth, kept);
    for (const k of ['torus_m', 'piston_m', 'hull_m', 'plate_m', 'cap_m']) near(d[k], 1.6 * truth[k], 1e-9, `${k} at ${s}`);
    near(d.hull_bottom_m - d.plate_m, truth.hull_bottom_m - truth.plate_m - 0.6 * (truth.torus_m + truth.piston_m), 1e-9, 'parts stay joined');
  }
});

test('drawn larger, the bags never flatten away and the pistons never run out of length', () => {
  let low = Infinity;
  for (const s of [null, ...times(0, m.END_s, 0.002)]) {
    const d = m.drawn(m.state(s)), bags = 2.3 * d.fill - d.torus_m;
    const piston = d.hull_bottom_m - (d.plate_m + m.DIMS.plate_rim_m + bags + m.DIMS.ring_m);
    assert.ok(bags > 0.7, `bags ${bags} m at ${s}`);
    assert.ok(piston >= m.DIMS.cylinder_m + 0.35, `piston ${piston} m is shorter than its cylinder at ${s}`);
    low = Math.min(low, bags);
  }
  assert.ok(low < 1, 'and they do squash hard');
});

test('the caption says the movement is drawn larger than life, and by how much', () => {
  for (const s of [null, 1, 2.7, m.STILL_s, m.END_s - 0.5]) assert.match(m.describe(m.state(s)), /shock absorber movement is drawn 1\.6 times larger than life/i);
});
