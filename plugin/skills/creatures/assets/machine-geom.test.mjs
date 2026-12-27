import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./creature-geom.js');
await import('./machine-geom.js');
const C = globalThis.atelierCreature;
const { createMesh, prism, box, lathe, bar, wheel, wheelAngle, displayRate, truss, row } = C;

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const verts = (m) => Array.from({ length: m.v.length / 10 }, (_, k) => {
  const [x, y, z, nx, ny, nz, u, v, w, mat] = m.v.slice(k * 10, k * 10 + 10);
  return { p: [x, y, z], n: [nx, ny, nz], u, v, w, mat };
});
const sound = (m) => {
  assert.ok(m.v.length > 0 && m.i.length > 0 && m.i.length % 3 === 0, 'empty mesh');
  assert.ok(m.v.every(Number.isFinite), 'a number is not finite');
  assert.ok(Math.max(...m.i) < m.v.length / 10);
  for (const { n } of verts(m)) near(Math.hypot(...n), 1);
};
const triArea = (a, b, c) => {
  const e = b.map((x, i) => x - a[i]), f = c.map((x, i) => x - a[i]);
  return Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2;
};
const area = (m, keep) => {
  const vs = verts(m);
  let sum = 0;
  for (let t = 0; t < m.i.length; t += 3) {
    const tri = m.i.slice(t, t + 3).map((i) => vs[i]);
    if (tri.every(keep)) sum += triArea(...tri.map((q) => q.p));
  }
  return sum;
};

test('box: six flat faces, each with its own four vertices and one perpendicular outward normal', () => {
  const m = box(createMesh(), { at: [1, 2, 3], size: [4, 2, 1], material: C.METAL });
  sound(m);
  assert.equal(m.v.length / 10, 24);
  assert.equal(m.i.length, 36);
  const faces = new Map();
  for (const q of verts(m)) {
    const key = q.n.map((x) => Math.round(x) + 0).join();
    faces.set(key, [...(faces.get(key) ?? []), q]);
    assert.equal(q.mat, 25);
  }
  assert.equal(faces.size, 6);
  for (const [key, face] of faces) {
    const n = key.split(',').map(Number), axis = n.findIndex(Boolean), half = [2, 1, 0.5][axis];
    assert.equal(face.length, 4);
    for (const q of face) {
      assert.deepEqual(q.n.map((x) => x + 0), n);
      near(q.p[axis], [1, 2, 3][axis] + n[axis] * half);
    }
  }
});

test('box: strokes run along the longer side of a face, measured in metres from its middle', () => {
  const m = box(createMesh(), { size: [4, 1, 1] });
  const cap = verts(m).filter((q) => q.n[2] > 0.9);
  assert.equal(cap.length, 4);
  for (const q of cap) { near(Math.abs(q.u), 2); near(Math.abs(q.v), 0.5); near(q.w, 0.5); }
});

test('prism: a concave outline is capped with exactly its own area', () => {
  const L = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
  const m = prism(createMesh(), L, 1);
  sound(m);
  near(area(m, (q) => q.n[2] > 0.9), 3);
  near(area(m, (q) => q.n[2] < -0.9), 3);
});

test('prism: either winding gives outward normals, and axis turns the extrusion', () => {
  const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const outline of [square, [...square].reverse()]) {
    for (const axis of ['x', 'y', 'z']) {
      const m = prism(createMesh(), outline, 2, { axis });
      for (const { p, n } of verts(m)) assert.ok(p[0] * n[0] + p[1] * n[1] + p[2] * n[2] > 0.99, `inward normal on axis ${axis}`);
    }
  }
  const tall = prism(createMesh(), square, 6, { axis: 'y' });
  near(Math.max(...verts(tall).map((q) => q.p[1])), 3);
});

test('prism: a gentle bend in the outline is shaded smooth, a corner is not', () => {
  const round = Array.from({ length: 16 }, (_, k) => [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);
  const m = prism(createMesh(), round, 1);
  for (const { p, n } of verts(m)) if (Math.abs(n[2]) < 0.5) { near(n[0], p[0]); near(n[1], p[1]); }
  const hard = prism(createMesh(), round, 1, { smooth_deg: 0 });
  assert.ok(verts(hard).some(({ p, n }) => Math.abs(n[2]) < 0.5 && Math.abs(n[0] - p[0]) > 0.05));
});

test('prism and lathe refuse what they cannot draw', () => {
  assert.throws(() => prism(createMesh(), [[0, 0], [1, 0]], 1), RangeError);
  assert.throws(() => prism(createMesh(), [[0, 0], [1, 0], [0, 1]], 0), RangeError);
  assert.throws(() => prism(createMesh(), [[0, 0], [1, 0], [0, 1]], 1, { axis: 'w' }), RangeError);
  assert.throws(() => lathe(createMesh(), [[1, 0]]), RangeError);
  assert.throws(() => lathe(createMesh(), [[1, 0], [1, 0]]), RangeError);
});

test('lathe: a flagged profile point is a hard rim, an unflagged one is smooth', () => {
  const rim = (flag) => {
    const m = lathe(createMesh(), [[0, 0], [1, 0, flag], [1, 2]], { segments: 8 });
    sound(m);
    assert.equal(m.v.length / 10, 2 * 2 * 9);
    return verts(m).filter((q) => Math.abs(q.p[0] - 1) < 1e-6 && Math.abs(q.p[1]) < 1e-6 && Math.abs(q.p[2]) < 1e-6).filter((_, k) => k % 2 === 0).map((q) => q.n); // every other one: the seam repeats the first
  };
  const [down, out] = rim(1);
  near(down[1], -1); near(out[0], 1); near(out[1], 0);
  const [a, b] = rim(0);
  for (let j = 0; j < 3; j++) near(a[j], b[j]);
  near(a[0], Math.SQRT1_2); near(a[1], -Math.SQRT1_2);
});

test('lathe: strokes lie along the axis on a wall and ring a flat face', () => {
  const m = lathe(createMesh(), [[0, 0], [1, 0, 1], [1, 2]], { segments: 8 });
  sound(m);
  const vs = verts(m), face = vs.slice(0, 18), wall = vs.slice(18);
  for (const q of face) near(q.v, Math.hypot(q.p[0], q.p[2]));
  for (let k = 0; k < 9; k++) near(wall[k].v, wall[k + 9].v);
  near(wall[8].v - wall[0].v, 2 * Math.PI);
});

test('bar: a square strut from one point to another', () => {
  const m = bar(createMesh(), [0, 0, 0], [0, 3, 0], 0.1);
  sound(m);
  assert.equal(m.v.length / 10, 24);
  for (const { p, n } of verts(m)) {
    assert.ok(p[1] >= -1e-9 && p[1] <= 3 + 1e-9);
    near(Math.hypot(p[0], p[2]), 0.1 * Math.SQRT2);
    assert.ok(n[0] * p[0] + n[1] * (p[1] - 1.5) + n[2] * p[2] > 0);
  }
  assert.throws(() => bar(createMesh(), [1, 1, 1], [1, 1, 1], 0.1), RangeError);
});

test('wheelAngle: one turn for every circumference travelled', () => {
  near(wheelAngle(Math.PI * 0.864, 0.864), 2 * Math.PI);
  near(wheelAngle(-Math.PI, 1), -2 * Math.PI);
  assert.throws(() => wheelAngle(1, 0), RangeError);
});

test('wheel: stays within its diameter and turns clockwise, seen from +z, as it rolls toward +x', () => {
  const at = [2, 0.5, 1];
  const mark = (angle) => {
    const m = wheel(createMesh(), { at, d: 1, angle });
    sound(m);
    for (const { p } of verts(m)) assert.ok(Math.hypot(p[0] - 2, p[1] - 0.5) <= 0.5 + 1e-9);
    const dark = verts(m).filter((q) => q.mat === 8);
    assert.ok(dark.length, 'no mark to see it turn by');
    return [0, 1].map((j) => dark.reduce((s, q) => s + q.p[j] - at[j], 0) / dark.length);
  };
  const [x0, y0] = mark(0), [x1, y1] = mark(Math.PI / 2);
  assert.ok(y0 > 0.1, 'the mark starts at the top');
  near(x1, y0); near(y1, -x0);
});

test('wheel: a tyre is rubber and a flange reaches past the tread', () => {
  const road = verts(wheel(createMesh(), { d: 1, tyre: 0.1 }));
  assert.ok(road.some((q) => q.mat === 27));
  const rail = verts(wheel(createMesh(), { d: 1, flange: 0.03 }));
  near(Math.max(...rail.map((q) => Math.hypot(q.p[0], q.p[1]))), 0.53);
});

test('displayRate: the drawn pattern keeps count x rev/s within 12 (rail research: a three-fold cap turns at most 4 rev/s)', () => {
  assert.equal(displayRate(2, 3), 2);
  assert.equal(displayRate(4, 3), 4);
  assert.equal(displayRate(10, 3), 4);
  assert.equal(displayRate(-10, 3), -4);
  assert.equal(displayRate(10, 3, { limit: 6 }), 2);
  assert.throws(() => displayRate(1, 0), RangeError);
});

test('truss: member count and layout for n panels', () => {
  const A = [[0, 0, 0], [8, 0, 0]], B = [[0, 1, 0], [8, 1, 0]];
  const pratt = createMesh(), members = truss(pratt, A, B, { panels: 4, pattern: 'pratt' });
  sound(pratt);
  assert.equal(members.length, 2 + 5 + 4);
  assert.equal(pratt.v.length / 10, members.length * 24);
  const slopes = members.slice(-4).map(([p, q]) => Math.sign((q[1] - p[1]) / (q[0] - p[0])));
  assert.deepEqual(slopes, [-1, -1, 1, 1]);
  const warren = truss(createMesh(), A, B, { panels: 4, pattern: 'warren' });
  assert.equal(warren.length, 2 + 4);
  assert.deepEqual(warren.slice(-4).map(([p, q]) => Math.sign((q[1] - p[1]) / (q[0] - p[0]))), [1, -1, 1, -1]);
  assert.throws(() => truss(createMesh(), A, B, { panels: 0 }), RangeError);
  assert.throws(() => truss(createMesh(), A, B, { panels: 4, pattern: 'k' }), RangeError);
});

test('row: deterministic, in order, inside 0..1 and never evenly spaced', () => {
  const a = row(12, { seed: 7 });
  assert.equal(a.length, 12);
  assert.deepEqual(a, row(12, { seed: 7 }));
  assert.notDeepEqual(a, row(12, { seed: 8 }));
  assert.ok(a.every((x, i) => x > 0 && x < 1 && (!i || x > a[i - 1])));
  const gaps = a.slice(1).map((x, i) => x - a[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 0.01);
  assert.throws(() => row(3, { jitter: 0 }), RangeError);
});
