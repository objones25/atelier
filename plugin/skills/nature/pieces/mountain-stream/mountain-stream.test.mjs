import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../assets/tree-geom.js');
await import('./mountain-stream.js');
const C = globalThis.atelierCreature, S = C.mountainStream;
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, wanted ${b}`);

test('Froude number along the reach: subcritical, critical at the brink, supercritical down the drop (https://en.wikipedia.org/wiki/Froude_number)', () => {
  near(S.froude(S.depth(0)), 0.69, 0.01, 'run');
  near(S.froude(S.depth(6.5)), 1, 1e-6, 'brink');
  near(S.froude(S.depth(8)), 2.55, 0.01, 'foot of the drop');
  near(S.froude(S.depth(12)), 0.22, 0.01, 'pool');
  near(S.froude(S.depth(17)), 0.78, 0.01, 'tail');
  assert.throws(() => S.froude(0), RangeError);
});

test('the jump reaches its conjugate depth (https://en.wikipedia.org/wiki/Hydraulic_jump)', () => {
  near(S.depth(11.2), 0.787, 0.001, 'depth after');
});

test('total head never rises downstream outside the jump (Bernoulli)', () => {
  const head = (x) => S.surface(x) + (1 / S.depth(x)) ** 2 / (2 * 9.81);
  let last = Infinity;
  for (let i = 0; i <= 2000; i++) {
    const x = i / 100;
    if (x > 8 && x < 11.2) { last = Infinity; continue; }
    assert.ok(head(x) <= last + 1e-9, `head rises at x ${x}: ${head(x)} after ${last}`);
    last = head(x);
  }
  near(S.surface(5) - S.surface(8.01), 0.8, 0.2, 'the drop, m');
});

test('standing waves in the tail have the finite-depth wavelength, and none above Fr 1 (https://en.wikipedia.org/wiki/Dispersion_(water_waves))', () => {
  near(S.wavelength(0.55), 2.35, 0.01, 'tail');
  assert.equal(S.wavelength(0.4), null);
  assert.equal(S.wave(12, 0).env, 0, 'no train in the pool');
  const a = S.wave(15, 0), b = S.wave(15 + S.wavelength(0.55), 0);
  near(b.phase - a.phase, 1, 1e-9, 'one cycle a wavelength');
});

test('a leaf takes about 13 s over the 20 m reach at the water\'s own speed, and goes down the drop', () => {
  near(S.tau(20) - S.tau(0), 13, 1.2, 'seconds');
  let x = -Infinity;
  for (let age = 0; age <= S.LEAF_s; age += 0.1) {
    const p = S.leafAt(age);
    assert.ok(p.x >= x, `it went upstream at ${age} s`);
    near(S.tau(p.x) - S.tau(S.leafAt(0).x), age, 0.05, 'travel time');
    x = p.x;
  }
  assert.ok(S.leafAt(0).x <= 0 && S.leafAt(S.LEAF_s).x >= 19, 'far end to near end');
  assert.ok(S.leafAt(0).y - S.leafAt(S.LEAF_s).y > 0.7, 'lower at the near end');
  assert.equal(S.leafAt(S.LEAF_s + 0.1), null);
});

test('foam: white below the drop, flecks carried off after it, none on the upper run', () => {
  assert.ok(S.foam(9, 0) > 0.6, `at the foot: ${S.foam(9, 0)}`);
  const flecks = [11, 11.5, 12, 12.5].map((x) => S.foam(x, 0.2));
  assert.ok(flecks.every((f) => f > 0.04), `no flecks downstream: ${flecks}`);
  assert.ok(flecks.at(-1) < 0.45, 'thinned out by the pool');
  assert.ok(S.foam(1.2, 0.4) < 0.04, `upper run: ${S.foam(1.2, 0.4)}`);
});

test('bank boulders are not beads: sizes vary by more than three to one and spacing is uneven', () => {
  for (const side of [-1, 1]) {
    const row = S.bankRocks().filter((r) => r.side === side && r.edge).sort((a, b) => a.x - b.x);
    const sizes = row.map((r) => r.d), steps = row.slice(1).map((r, i) => r.x - row[i].x);
    assert.ok(Math.max(...sizes) / Math.min(...sizes) > 3, `sizes ${Math.min(...sizes)} to ${Math.max(...sizes)}`);
    assert.ok(Math.max(...steps) > 3 * Math.max(0.2, Math.min(...steps)), 'evenly spaced');
  }
});

test('the plate: every number finite, the same each build, and light enough for a frame', () => {
  const a = S.build(0), b = S.build(0);
  assert.deepEqual(a.v, b.v);
  assert.ok(a.v.every(Number.isFinite));
  assert.ok(a.i.every((k) => k < a.v.length / 10), 'indices in range');
  const mats = new Set();
  for (let k = 9; k < a.v.length; k += 10) mats.add(Math.floor(a.v[k]));
  assert.ok([11, 32, 37, 38].every((m) => mats.has(m)), `materials ${[...mats]}`);
  assert.ok(a.v.length / 10 < 80000, `${a.v.length / 10} vertices`);
});

test('a frame moves the leaf and nothing else', () => {
  const built = S.build(0), out = Float32Array.from(built.v);
  S.move(built, out, { t_s: 5, leaf_s: 2 });
  const moved = [];
  for (let n = 0; n < out.length / 10; n++) if (out.subarray(n * 10, n * 10 + 10).some((x, j) => x !== built.v[n * 10 + j])) moved.push(n);
  assert.ok(moved.length > 0 && moved.every((n) => n >= built.leaf.from && n < built.leaf.to), `moved ${moved.length}`);
  S.move(built, out, { t_s: 30, leaf_s: null });
  assert.deepEqual(out.subarray(built.leaf.from * 10, built.leaf.to * 10).filter((_, i) => i % 10 === 1).every((y) => y < -50), true, 'no leaf is hidden under the plate');
});

test('describe says what is happening', () => {
  assert.equal(S.describe(), 'A mountain stream: water runs between boulders, drops 0.8\u00a0m through a gap, foams, settles in a pool and leaves in standing waves.');
  assert.match(S.describe({ leaf: 'riding' }), /A leaf is riding down/);
  assert.match(S.describe({ leaf: 'pool' }), /A leaf rests in the pool/);
});

test('a small plate draws fewer things', () => {
  const full = S.build(0), small = S.build(0, true);
  assert.ok(small.v.length < 0.8 * full.v.length, `${small.v.length / 10} of ${full.v.length / 10} vertices`);
});

test('the leaf is about a metre, smaller than the big boulders it passes', () => {
  const built = S.build(0), out = Float32Array.from(built.v);
  S.move(built, out, { t_s: 0, leaf_s: 2 });
  const pts = [];
  for (let n = built.leaf.from; n < built.leaf.to; n++) pts.push(out.subarray(n * 10, n * 10 + 3));
  const long = Math.max(...pts.flatMap((a) => pts.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))));
  assert.ok(long > 0.8 && long < 1.15, `${long} m`);
});
