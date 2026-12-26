import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./creature-geom.js');
const { resample, frames, twoBone, createMesh, loft } = globalThis.atelierCreature;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);

test('resample keeps the ends, spaces points evenly and carries extra channels', () => {
  const out = resample([[0, 0, 0, 1], [1, 0, 0, 2], [4, 0, 0, 3]], 9);
  assert.equal(out.length, 9);
  near(out[0][0], 0); near(out[8][0], 4); near(out[0][3], 1); near(out[8][3], 3);
  const steps = out.slice(1).map((p, i) => dist(p, out[i]));
  for (const s of steps) near(s, 0.5, 0.02);
});

test('resample refuses input it cannot draw', () => {
  assert.throws(() => resample([[0, 0, 0]], 5), RangeError);
  assert.throws(() => resample([[0, 0, 0], [1, 0, 0]], 1), RangeError);
});

test('frames stay orthonormal and do not flip through a vertical bend', () => {
  const f = frames(resample([[0, 0, 0], [1, 0, 0], [1.5, 0.5, 0], [1.5, 2, 0], [0.5, 2.5, 0]], 40), [0, 1, 0]);
  f.forEach(({ t, up, side }, i) => {
    near(Math.hypot(...up), 1); near(Math.hypot(...side), 1);
    near(up[0] * t[0] + up[1] * t[1] + up[2] * t[2], 0);
    if (i) assert.ok(up[0] * f[i - 1].up[0] + up[1] * f[i - 1].up[1] + up[2] * f[i - 1].up[2] > 0.8, `flip at ${i}`);
  });
});

test('frames take an up vector for each point, for a body that twists', () => {
  const f = frames(resample([[0, 0, 0], [3, 0, 0]], 4), [[0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1]]);
  assert.deepEqual(f.map((x) => x.up.map(Math.round)), [[0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1]]);
});

test('twoBone keeps both lengths and bends toward the pole', () => {
  const { joint, end } = twoBone([0, 2, 0], [0, 0.5, 0], 1, 1, [1, 0, 0]);
  near(dist([0, 2, 0], joint), 1); near(dist(joint, end), 1); near(dist(end, [0, 0.5, 0]), 0);
  assert.ok(joint[0] > 0);
});

test('twoBone clamps a target out of reach', () => {
  const { joint, end } = twoBone([0, 0, 0], [10, 0, 0], 1, 1, [0, 1, 0]);
  near(dist([0, 0, 0], joint), 1); near(dist(joint, end), 1);
  assert.ok(end[0] < 2 && end[0] > 1.99);
});

test('loft of a straight tube: counts, outward unit normals, u is arc length', () => {
  const mesh = createMesh();
  loft(mesh, resample([[0, 0, 0, 0.5, 0.5], [2, 0, 0, 0.5, 0.5]], 5), { segments: 8, material: 3 });
  const STRIDE = 10, verts = mesh.v.length / STRIDE;
  assert.equal(verts, 5 * 9);
  assert.equal(mesh.i.length, 4 * 8 * 6);
  assert.ok(Math.max(...mesh.i) < verts);
  for (let k = 0; k < verts; k++) {
    const [x, y, z, nx, ny, nz, u, , circ, mat] = mesh.v.slice(k * STRIDE, (k + 1) * STRIDE);
    near(Math.hypot(nx, ny, nz), 1);
    assert.ok(ny * y + nz * z > 0.45, 'normal points out');
    near(Math.hypot(y, z), 0.5); near(u, x); near(circ, Math.PI, 1e-3); assert.equal(mat, 3);
  }
});

test('shear slides a mesh sideways along x and keeps unit normals square to the bent surface', () => {
  const mesh = loft(createMesh(), resample([[0, 0, 0, 0.1, 0.1], [2, 0, 0, 0.1, 0.1]], 9), { segments: 8 });
  const before = mesh.v.slice();
  globalThis.atelierCreature.shear(mesh, (x) => 0.5 * x);
  for (let i = 0; i < mesh.v.length; i += 10) {
    near(mesh.v[i + 2], before[i + 2] + 0.5 * before[i]);
    const n = mesh.v.slice(i + 3, i + 6);
    near(Math.hypot(...n), 1);
    near(n[0] + n[2] * 0.5, 0, 1e-6); // the tube now runs along (1, 0, 0.5)
  }
});

const geom = globalThis.atelierCreature;

test('flowAngle is measured on the drawing: 0 lies straight back, a quarter turn hangs straight down', () => {
  near(geom.flowAngle([-1, 0, 0], 0, 0), 0);
  near(geom.flowAngle([0, -1, 0], 0, 0), Math.PI / 2);
  near(geom.flowAngle([0, 0, 1], 90, 0), 0); /* seen from +x, the screen's leftward is +z */
});

test('comb lays hair on what was lofted: pinned stroke coordinates, a flow angle and a paleness', () => {
  const mesh = loft(createMesh(), resample([[0, 1, 0, 0.2, 0.2], [1, 1, 0, 0.2, 0.2]], 5), { segments: 8 });
  const opts = { yaw: 0, pitch: 0, flow: () => [0, -1, 0], pin: () => [0.5, 1, 0], tone: () => 1 };
  geom.comb(mesh, 0, opts);
  for (let i = 0; i < mesh.v.length; i += 10) {
    near(mesh.v[i + 6], mesh.v[i] - 0.5); near(mesh.v[i + 7], mesh.v[i + 1] - 1);
    near(mesh.v[i + 8], Math.PI / 2);
    near(mesh.v[i + 9], geom.FUR + 0.45);
    assert.equal(Math.round(mesh.v[i + 9]), geom.FUR, 'paleness never changes the material');
  }
});

test('guard hairs stand only at the silhouette, lie along the flow and taper to a point', () => {
  const mesh = loft(createMesh(), resample([[0, 0, 0, 0.3, 0.3], [1, 0, 0, 0.3, 0.3]], 12), { segments: 24 });
  const skin = mesh.v.length / 10;
  geom.guardHairs(mesh, 0, { flow: () => [-1, 0, 0], toCam: [0, 0, 1], length: 0.05, share: 1 });
  const added = mesh.v.length / 10 - skin;
  assert.ok(added > 0 && added % 3 === 0);
  for (let k = skin; k < mesh.v.length / 10; k += 3) {
    const [a, b, tip] = [0, 1, 2].map((j) => mesh.v.slice((k + j) * 10, (k + j) * 10 + 10));
    assert.ok(Math.abs(a[5]) < 0.55, 'the skin under it is seen edge-on');
    assert.equal(a[9], geom.HAIR);
    assert.ok(dist(a, b) < 0.012, 'a narrow root');
    assert.ok(tip[0] < a[0] - 0.02, 'it runs with the flow');
  }
});

test('merge turns a buried limb top to shade like the body around it, and leaves the foot alone', () => {
  const mesh = loft(createMesh(), resample([[0, 1, 0.1, 0.1, 0.1], [0, 0, 0.1, 0.1, 0.1]], 11), { segments: 8, up: [1, 0, 0] });
  const before = mesh.v.slice();
  geom.merge(mesh, 0, 0.7, 0.4, 0.8);
  for (let i = 0; i < mesh.v.length; i += 10) {
    near(Math.hypot(...mesh.v.slice(i + 3, i + 6)), 1);
    if (mesh.v[i + 1] <= 0.4) assert.deepEqual(mesh.v.slice(i + 3, i + 6), before.slice(i + 3, i + 6));
    if (mesh.v[i + 1] >= 0.8) {
      const want = [0, mesh.v[i + 1] - 0.7, mesh.v[i + 2]], size = Math.hypot(...want);
      for (let j = 0; j < 3; j++) near(mesh.v[i + 3 + j], want[j] / size);
    }
  }
});

test('tension: a stroke across a sagging sheet bows toward the trailing edge between its two bones', () => {
  const rows = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => [i * 0.5, 0, j]));
  const out = geom.tension(rows, 0.4);
  near(out[4][0][0], 2); near(out[4][4][0], 2); near(out[4][2][0], 1.6);
  near(out[4][2][1], 1); near(out[0][2][1], 0);
});

test('paint replaces the surface coordinates and the material, and leaves the shape alone', () => {
  const mesh = loft(createMesh(), resample([[0, 0, 0, 0.2, 0.2], [1, 0, 0, 0.2, 0.2]], 4), { segments: 8 });
  const skin = mesh.v.length / 10;
  loft(mesh, resample([[0, 1, 0, 0.2, 0.2], [1, 1, 0, 0.2, 0.2]], 4), { segments: 8 });
  const before = mesh.v.slice();
  geom.paint(mesh, skin, geom.TWO_TONE, (x, y, z, u, v, circ) => [u, v * circ, y > 1 ? 1 : 0]);
  assert.deepEqual(mesh.v.slice(0, skin * 10), before.slice(0, skin * 10));
  for (let i = skin * 10; i < mesh.v.length; i += 10) {
    assert.deepEqual(mesh.v.slice(i, i + 6), before.slice(i, i + 6));
    near(mesh.v[i + 7], before[i + 7] * before[i + 8]); near(mesh.v[i + 8], before[i + 1] > 1 ? 1 : 0);
    assert.equal(mesh.v[i + 9], geom.TWO_TONE);
  }
});

test('plate: nearest seed, how far from it, and how far from the seam with the next', () => {
  const seeds = [[0, 0], [1, 0], [0, 3]];
  const a = geom.plate(seeds, 0.2, 0);
  assert.equal(a.id, 0); near(a.d, 0.2); near(a.edge, 0.3); /* the seam lies halfway, at x = 0.5 */
  near(geom.plate(seeds, 0.5, 0).edge, 0);
  assert.equal(geom.plate(seeds, 0.9, 0.1).id, 1);
  assert.throws(() => geom.plate([[0, 0]], 0, 0), RangeError);
});

test('vane: a flight feather along its shaft, narrow at the root, rounded at the tip, lit on the seen face', () => {
  const mesh = createMesh();
  geom.vane(mesh, [[0, 0, 0], [0.5, 0, 0], [1, 0, 0]], 0.2, { normal: [0, 1, 0], toCam: [0, -1, 0], pale: 1 });
  const rows = mesh.v.length / 10 / 3;
  assert.ok(rows >= 8 && Number.isInteger(rows));
  const width = (r) => dist(mesh.v.slice(r * 30, r * 30 + 3), mesh.v.slice(r * 30 + 20, r * 30 + 23));
  assert.ok(width(0) < 0.11 && width(rows >> 1) > 0.18 && width(rows - 1) < 0.02);
  for (let i = 0; i < mesh.v.length; i += 10) {
    assert.ok(mesh.v[i + 4] < -0.99, 'the normal faces the camera');
    assert.equal(Math.round(mesh.v[i + 9]), geom.VANE);
    near(mesh.v[i + 9], geom.VANE + 0.45);
    assert.ok([-1, 0, 1].some((t) => Math.abs(mesh.v[i + 8] - t) < 1e-9), 'slot 8 is the side of the shaft');
  }
  assert.equal(mesh.i.length, (rows - 1) * 2 * 6);
});

test('plain countershaded skin has its own number, above every material the renderer draws specially', () => {
  assert.equal(geom.PLAIN, 40);
  const named = [geom.HAIR, geom.FUR, geom.MEMBRANE, geom.BONE, geom.TWO_TONE, geom.SCUTE, geom.FEATHER, geom.VANE].filter((n) => n !== undefined);
  assert.ok(named.every((n) => n < geom.PLAIN));
});

test('comb rules an edge round a part that asks for one: same material, same paleness, marked by falling below it', () => {
  const lay = (edge) => {
    const mesh = loft(createMesh(), resample([[0, 1, 0, 0.2, 0.2], [1, 1, 0, 0.2, 0.2]], 5), { segments: 8 });
    geom.comb(mesh, 0, { yaw: 0, pitch: 0, flow: () => [-1, 0, 0], pin: () => [0, 0, 0], tone: () => 1, edge });
    return mesh.v.filter((_, i) => i % 10 === 9);
  };
  const marked = (ms, from) => ms.forEach((m) => { assert.ok(m < geom.FUR && m <= from + 1e-9 && m > from - 0.22, `${m}`); assert.equal(Math.round(m), geom.FUR); near((from - m) / 0.21, 1); });
  marked(lay(true), geom.FUR - 0.01);
  marked(lay('blend'), geom.FUR - 0.26); /* no line at all where it passes in front of other fur: a limb over the flank */
  for (const m of lay(undefined)) near(m, geom.FUR + 0.45);
  const some = lay((x) => x > 0.5);
  assert.ok(some.some((m) => m < geom.FUR) && some.some((m) => m >= geom.FUR), 'an edge may cover only a stretch of the part');
});

test('coat: a lofted part, combed, with guard hairs at its silhouette in that view; returns where it starts', () => {
  const points = [[0, 0, 0, 0.3, 0.3], [1, 0, 0, 0.3, 0.3]], opts = { segments: 16, flow: () => [-1, 0, 0], pin: () => [0, 0, 0], tone: () => 0.5 };
  const want = loft(createMesh(), resample(points, 12), { segments: 16 });
  geom.comb(want, 0, { ...opts, yaw: 30, pitch: 10 });
  const rad = Math.PI / 180;
  geom.guardHairs(want, 0, { flow: opts.flow, toCam: [Math.sin(30 * rad) * Math.cos(10 * rad), Math.sin(10 * rad), Math.cos(30 * rad) * Math.cos(10 * rad)], length: 0.05, share: 0.5 });
  const got = createMesh();
  assert.equal(geom.coat(got, points, 12, { ...opts, yaw: 30, pitch: 10, hair: 0.05, share: 0.5 }), 0);
  assert.equal(got.v.length, want.v.length);
  got.v.forEach((v, i) => near(v, want.v[i], 1e-12));
  assert.deepEqual(got.i, want.i);
  const bald = createMesh();
  geom.coat(bald, points, 12, { ...opts, yaw: 30, pitch: 10 });
  assert.equal(bald.v.length, 12 * 17 * 10);
});

test('new materials take free numbers: a rayed shield is 22, polygonal skin plates 23', () => {
  assert.equal(geom.RAYED, 22);
  assert.equal(geom.SKIN_PLATE, 23);
});

const G = globalThis.atelierCreature;
const verts = (mesh) => Array.from({ length: mesh.v.length / 10 }, (_, i) => mesh.v.slice(i * 10, i * 10 + 10));
const extent = (list, k) => Math.max(...list.map((v) => v[k])) - Math.min(...list.map((v) => v[k]));
/* a flat sheet in the xy plane, facing +z */
function flat(n = 21, size = 1) {
  const mesh = createMesh();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) mesh.v.push((i / (n - 1) - 0.5) * size, (j / (n - 1) - 0.5) * size, 0, 0, 0, 1, 0, 0, 0, 40);
  return mesh;
}

test('sculpt presses a socket in along the normals, leaves the rest alone and tips the normals into it', () => {
  const mesh = G.sculpt(flat(), 0, [{ at: [0, 0, 0], r: 0.2, push: -0.05 }]);
  const at = (x, y) => verts(mesh).find((v) => Math.abs(v[0] - x) < 1e-9 && Math.abs(v[1] - y) < 1e-9);
  near(at(0, 0)[2], -0.05);
  near(at(0.3, 0)[2], 0);
  assert.ok(at(0.1, 0)[3] < -0.1, `the near wall of a socket faces inward: ${at(0.1, 0)[3]}`);
  near(Math.hypot(...at(0.1, 0).slice(3, 6)), 1);
});

const gaze = { at: [0, 0, 0], out: [0, 0, 1], r: 0.1 };
const drawn = (options) => { const mesh = createMesh(); G.eye(mesh, { ...gaze, ...options }); return verts(mesh); };

test('an eye has no white unless the species shows one, and its iris is a mid tone', () => {
  const eye = drawn({ glint: false });
  assert.ok(eye.length > 0);
  assert.ok(!eye.some((v) => v[9] === 9));
  const iris = eye.filter((v) => v[9] === G.SCUTE);
  assert.ok(iris.length && iris.every((v) => v[8] > 0.1 && v[8] < 0.65));
  assert.ok(drawn({ glint: false, sclera: true }).some((v) => v[9] === 9));
});

test('the pupil is round, a level bar or an upright slit', () => {
  const pupil = (shape) => { const p = drawn({ pupil: shape, lid: 0, under: 0, glint: false }).filter((v) => v[9] === 8); return [extent(p, 0), extent(p, 1)]; };
  const [rw, rh] = pupil('round'), [bw, bh] = pupil('bar'), [sw, sh] = pupil('slit');
  near(rw, rh, 0.01);
  assert.ok(bw > 3 * bh && sh > 3 * sw, `${bw} ${bh} ${sw} ${sh}`);
  assert.throws(() => drawn({ pupil: 'star' }), RangeError);
});

test('the upper lid comes down over the asked share of the eye, in the skin the caller paints', () => {
  for (const share of [0.2, 0.4]) {
    let painted = 0;
    const eye = drawn({ lid: share, under: 0, skin: (mesh, from) => { painted++; for (let i = from * 10; i < mesh.v.length; i += 10) mesh.v[i + 9] = 41; } });
    const lid = eye.filter((v) => v[9] === 41 && Math.abs(v[0]) < 0.02 && v[1] > 0);
    near(Math.min(...lid.map((v) => v[1])), 0.1 * (1 - 2 * share), 0.012);
    assert.equal(painted, 1);
  }
});

test('a gape runs from the snout to its corner without sagging into a smile', () => {
  const line = G.gapeLine([1, 0, 0], [0, 0.2, 0], { bow: 0.05 });
  assert.deepEqual(line[0], [1, 0, 0]);
  assert.deepEqual(line.at(-1), [0, 0.2, 0]);
  for (const p of line) assert.ok(p[1] >= 0.2 * (1 - p[0]) - 1e-9, `sags at ${p}`);
  assert.throws(() => G.gapeLine([1, 0, 0], [0, 0, 0], { bow: -0.1 }), RangeError);
});

test('a skull places its parts by their distance back from the snout, as a share of its length', () => {
  const head = G.skull({ snout: [2, 1, 0], back: [1, 1, 0] });
  assert.deepEqual(head.at(0.25, 0.1, 0.2), [1.75, 1.1, 0.2]);
  assert.throws(() => G.skull({ snout: [1, 1, 0], back: [1, 1, 0] }), RangeError);
  for (const [name, s] of Object.entries(G.SKULLS)) {
    assert.ok(s.eye > 0 && s.eye < s.hinge && s.gape > 0 && s.gape <= s.hinge && s.hinge <= 1, name);
    assert.match(s.from, /estimated from|design/, name);
  }
  assert.ok(Object.keys(G.SKULLS).length >= 4);
});

test('a neck blend turns normals toward the neck\'s own where asked, and only there', () => {
  const mesh = flat(3);
  G.neckBlend(mesh, 0, (x) => (x < 0 ? 1 : 0), () => [0, 0, -1]);
  const [left, , right] = verts(mesh).filter((v) => v[1] === 0);
  assert.ok(left[3] < -0.3);
  assert.deepEqual(right.slice(3, 6), [0, 0, 1]);
});

test('landmarks ride with the mesh through appends and transforms', () => {
  const head = createMesh(), body = createMesh();
  G.mark(head, { centre: [1, 0, 0], snout: [2, 0, 0], crown: [1, 0.5, 0], eyeL: [1.5, 0.2, -0.3], eyeR: [1.5, 0.2, 0.3] });
  body.v.push(0, 0, 0, 0, 1, 0, 0, 0, 0, 40);
  G.append(body, head);
  for (let i = 0; i < body.v.length; i += 10) body.v[i + 1] += 3;
  const marks = G.landmarks(body);
  assert.deepEqual(marks.centre, [1, 3, 0]);
  assert.deepEqual(marks.eyes, [[1.5, 3.2, -0.3], [1.5, 3.2, 0.3]]);
  assert.deepEqual(marks.forward, [1, 0, 0]);
  assert.deepEqual(marks.up, [0, 1, 0]);
  near(marks.radius, 1);
  assert.equal(body.i.length, 0);
  assert.throws(() => G.landmarks(createMesh()), RangeError);
});
