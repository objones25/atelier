import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../assets/tree-geom.js');
await import('./lake-view.js');
const C = globalThis.atelierCreature, L = C.lakeView;
const RAD = Math.PI / 180;
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, wanted ${b}`);
/* where a world point lands on the plate, metres up the screen */
const up = (y, z, p) => y * Math.cos(p * RAD) - z * Math.sin(p * RAD);

test('wind and exposure: a missing wind is no reading, bad numbers throw', () => {
  assert.deepEqual(L.plan({}), { wind: null, exposure: 1 });
  assert.deepEqual(L.plan({ wind: '4', exposure: '0.5' }), { wind: 4, exposure: 0.5 });
  for (const bad of [{ wind: -1 }, { wind: 'brisk' }, { exposure: 1.5 }, { exposure: -0.1 }])
    assert.throws(() => L.plan(bad), RangeError, JSON.stringify(bad));
});

test('ripple is exposure * ln U / ln 14, clamped: mirror up to 1 m/s', () => {
  for (const [U, rip] of [[null, 0], [0, 0], [1, 0], [1.6, 0.178], [4, 0.525], [14, 1], [40, 1]]) near(L.ripple(U), rip, 0.001, `U ${U}`);
  near(L.ripple(4, 0.5), 0.2626, 0.001, 'half exposed');
});

test('the words for the wind', () => {
  assert.deepEqual([0, 1, 1.6, 4, 14].map((U) => L.word(L.ripple(U))), ['glassy', 'glassy', 'lightly broken', 'reflection broken', 'reflection mostly gone']);
  assert.equal(L.describe({ wind: null, exposure: 1 }), 'A mountain lake with trees along the far shore; no wind reading.');
  assert.match(L.describe({ wind: 4, exposure: 1 }), /wind 4\u00a0m\/s, reflection broken/);
  assert.match(L.describe({ wind: 1.6, exposure: 1 }, { gusting: true }), /a gust is crossing/);
});

test('a gust rises to 4 m/s over 0.5 s, holds to 4 s and settles over 1 s; a stronger wind stays', () => {
  for (const [age, U] of [[null, 1], [0, 1], [0.25, 2.5], [0.5, 4], [4, 4], [4.5, 2.5], [5, 1], [60, 1]]) near(L.gustWind(1, age), U, 1e-9, `age ${age}`);
  near(L.gustWind(9, 2), 9, 1e-9, 'strong wind');
  near(L.gustWind(null, 2), 4, 1e-9, 'no reading');
});

test('the far shore: clusters and gaps with mixed heights, within 1 m of the waterline', () => {
  const trees = [...L.layout()].sort((a, b) => a.x - b.x);
  assert.ok(trees.every((t) => t.z <= 0 && t.z >= -1 && Math.abs(t.x) < 61));
  const steps = trees.slice(1).map((t, i) => t.x - trees[i].x);
  assert.ok(steps.filter((d) => d >= 7).length >= 3, 'open bank between clusters');
  assert.ok(steps.filter((d) => d <= 4).length >= 6, 'crowns that overlap');
  assert.ok(trees.filter((t) => t.height_m <= 7).length >= 3 && trees.some((t) => t.height_m >= 19), 'small ones and tall ones');
  assert.deepEqual([...new Set(trees.map((t) => t.form))].sort(), ['oak', 'snag', 'spruce']);
});

test('the camera: 900 x 600 plate, waterline 370 px down', () => {
  const v = L.view(10);
  assert.deepEqual(v.span, [120, 80]);
  const top = up(v.at[1], v.at[2], 10) + v.span[1] / 2;
  near(top * 7.5, 370, 0.1, 'waterline px');
  assert.throws(() => L.view(25), RangeError);
});

test('a reflection needs y + z tan p: a flat set back 1 m reads tan p taller in the skyline', () => {
  const quad = (z) => ({ v: [[-10, 0], [10, 0], [10, 10], [-10, 10]].flatMap(([x, y]) => [x, y, z, 0, 0, 1, 0, 0, -1, 32]), i: [0, 1, 2, 0, 2, 3] });
  for (const p of [5, 10, 20]) {
    const t = Math.tan(p * RAD);
    near(L.skyline(quad(0), [], t)[100], 10, 1e-5, 'at the shore');
    near(L.skyline(quad(-1), [], t)[100], 10 + t, 1e-5, 'set back');
    const column = -60 + 100 * 120 / 199;
    near(L.skyline({ v: [], i: [] }, [[[0, 8, 0], 2]], t)[100], 8 + Math.sqrt(4 - column ** 2), 1e-5, 'a leaf card is a disc');
  }
});

for (const p of [5, 10, 20]) test(`pitch ${p}: water inputs match the camera, and each reed's image hangs its own height below its foot`, () => {
  const b = L.build(p);
  near(b.water.tanp, Math.tan(p * RAD), 1e-9, 'tanp');
  near(b.water.sinp, Math.sin(p * RAD), 1e-9, 'sinp');
  assert.equal(b.water.shore, 0);
  const imaged = b.reeds.filter((r) => r.to !== null);
  assert.ok(imaged.length > 50);
  for (const { from, to, z0 } of imaged) {
    const at = (n) => Array.from(b.v.subarray(n * 10, n * 10 + 3));
    const [x, y, z] = at(from), [mx, my, mz] = at(to), foot = up(0, z0, p);
    near(z, z0, 1e-4, 'stem depth');
    near(mx, x, 1e-4, 'same column');
    near(foot - up(my, mz, p), up(y, z, p) - foot, 0.03, 'mirrored about the foot');
  }
});

test('skylines: the tree line tops out near 21 m and the peak at 34.9 m, at any column inside the frame', () => {
  const sky = L.build(10).water.sky;
  assert.equal(sky.length, 600);
  const trees = Math.max(...sky.slice(0, 200)), peak = Math.max(...sky.slice(200, 400));
  assert.ok(trees > 17 && trees < 23, `trees ${trees}`);
  near(peak, 34.9, 0.3, 'peak');
  assert.ok(sky.slice(0, 200).every((h) => h > 0.3), 'the bank covers every column');
});

test('the mesh is finite, bounded and uses water, timber, leaves, rock and ink', () => {
  const b = L.build(10), n = b.v.length / 10, mats = new Set();
  assert.ok(b.v.every(Number.isFinite));
  assert.ok(n > 5000 && n < 200000, `${n} vertices`);
  assert.ok(b.i.every((i) => i < n));
  for (let k = 9; k < b.v.length; k += 10) mats.add(Math.round(b.v[k]));
  assert.deepEqual([...mats].sort((a, c) => a - c), [11, 30, 32, 36, 37]);
});

test('only reeds and their images move; a gust bends them downwind by at least 2 m at the tips', () => {
  const b = L.build(10), calm = Float32Array.from(b.v), blown = Float32Array.from(b.v);
  L.move(b, calm, { t_s: 2, kick_s: null, wind: 1 });
  L.move(b, blown, { t_s: 2, kick_s: 0, wind: 1 });
  const reed = new Set(b.reeds.flatMap((r) => [r.from, r.to]).filter((n) => n !== null));
  let most = 0, idle = 0;
  for (let k = 0; k < b.v.length; k += 10) {
    if (!reed.has(k / 10)) { assert.equal(blown[k], b.v[k]); continue; }
    most = Math.max(most, blown[k] - calm[k]);
    idle = Math.max(idle, Math.abs(calm[k] - b.v[k]));
  }
  assert.ok(most >= 2, `gust ${most} m`);
  assert.ok(idle > 0.1 && idle < 0.6, `idle ${idle} m`);
});

test('the skyline is broken at several scales and the 200 columns carry it to within 1 m', () => {
  const R = L.ridge, sky = L.build(10).water.sky.slice(200, 400);
  assert.ok(R.length >= 35, `${R.length} points`);
  const turns = R.slice(2).filter((q, i) => (q[1] - R[i + 1][1]) * (R[i + 1][1] - R[i][1]) < 0).length;
  assert.ok(turns >= 14, `${turns} notches and teeth`);
  for (const [x, y] of R.filter(([x, y]) => Math.abs(x) < 60 && y > 0)) {
    const k = (x + 60) * 199 / 120, i = Math.floor(k);
    near(sky[i] + (sky[i + 1] - sky[i]) * (k - i), y, 1, `column at ${x}`);
  }
});

test('the mountain has lit and shaded faces, and strokes that lean with their ridges', () => {
  const b = L.build(10), normals = [];
  for (let k = 0; k < b.v.length; k += 10) if (Math.round(b.v[k + 9]) === 37) normals.push(b.v[k + 3]);
  assert.ok(normals.length > 300, `${normals.length} rock vertices`);
  assert.ok(normals.filter((x) => x > 0.7).length > 80 && normals.filter((x) => x < -0.2).length > 80);
});

test('cheap enough: under 70,000 vertices', () => {
  const n = L.build(10).v.length / 10;
  assert.ok(n < 70000, `${n} vertices`);
});

test('each clump stands upside down in the water: joined at the waterline, cut by level gaps', () => {
  const b = L.build(10), height = (n) => b.v[n * 10 + 1];
  const imaged = b.reeds.filter((r) => r.to !== null);
  const share = imaged.length / b.reeds.length;
  assert.ok(share > 0.5 && share < 0.85, `${share.toFixed(2)} of the reeds show in the water`);
  assert.ok(b.reeds.filter((r) => height(r.from) === 0).every((r) => r.to !== null), 'no stem floats free of its image');
  for (const [gap_m, shown] of [[0.8, true], [2, false], [3, true], [4.6, false], [7.6, false]]) {
    let spans = 0;
    for (let k = 0; k < b.reeds.length; k += 4) {
      const quad = b.reeds.slice(k, k + 4);
      if (quad[0].to === null) continue;
      const ys = quad.map((r) => height(r.from));
      if (Math.min(...ys) < gap_m && Math.max(...ys) > gap_m) spans++;
    }
    assert.equal(spans > 0, shown, `${spans} images cross ${gap_m} m`);
  }
});

test('a leaf card is a disc, never a solid square, whatever its distance fraction', () => {
  const card = { v: [[-10, 0], [10, 0], [10, 10], [-10, 10]].flatMap(([x, y]) => [x, y, 0, 0, 0, 1, 0, 0, 1, 36.135]), i: [0, 1, 2, 0, 2, 3] };
  assert.equal(L.skyline(card, [], Math.tan(10 * RAD))[100], 0);
});

test('the mountain is cut round everything on the shore but the oaks, whose leaf cards hide it themselves', () => {
  const sky = L.build(10).water.sky, at = (row, x) => sky[row * 200 + Math.round((x + 60) * 199 / 120)];
  for (const t of L.layout().filter((t) => t.form === 'oak')) {
    assert.ok(at(0, t.x) > 0.6 * t.height_m, `the oak at ${t.x} shows in the water`);
    assert.ok(at(2, t.x) < 2, `${at(2, t.x)} m of paper behind the oak at ${t.x}`);
  }
  for (const x of [-53, -26.5, 18.5, 56]) assert.equal(at(2, x), at(0, x));
});

test('every reed image ends inside the 600 px plate', () => {
  const b = L.build(10), v = L.view(10), top = up(v.at[1], v.at[2], 10) + v.span[1] / 2;
  const low = Math.max(...b.reeds.filter((r) => r.to !== null).map(({ to }) => (top - up(b.v[to * 10 + 1], b.v[to * 10 + 2], 10)) * 7.5));
  assert.ok(low <= 598, `an image reaches ${low.toFixed(0)} px`);
});
