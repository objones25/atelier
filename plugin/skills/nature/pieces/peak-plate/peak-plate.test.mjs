import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/solar.js');
await import('../../assets/dem-grid.js');
await import('./peaks.js');
await import('./peak-plate.js');
const { peakPlate: P, peaks, dem } = globalThis.atelierNature;
const TILES = 'https://registry.opendata.aws/terrain-tiles/';
const NOAA = 'https://gml.noaa.gov/grad/solcalc/solareqns.PDF';
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, wanted ${b}`);

test(`three peaks ship, Mount Hood does not (${TILES})`, () => {
  assert.deepEqual(Object.keys(peaks), ['grand-teton', 'half-dome', 'mount-shasta']);
});

for (const [key, m, url] of [
  ['grand-teton', 4199, 'https://en.wikipedia.org/wiki/Grand_Teton'],
  ['half-dome', 2696, 'https://en.wikipedia.org/wiki/Half_Dome'],
  ['mount-shasta', 4322, 'https://en.wikipedia.org/wiki/Mount_Shasta'],
]) {
  test(`${key}: grid at most 24,000 base64 bytes, summit within 40 m of ${m} m (${url})`, async () => {
    const p = peaks[key];
    assert.ok(p, 'the peak is shipped');
    assert.ok(p.data.length <= 24000, `${p.data.length} bytes`);
    near(p.summit_m, m, 40, 'summit on the 10 m lattice');
    const h = await dem.unpack(p.data, p.cols, p.cols * dem.rows(p.dist_m).length);
    near(Math.max(...h), p.summit_m, 100, 'highest cell of the view grid');
    assert.ok(p.sources.every((s) => s.startsWith('ned')), `3DEP only: ${p.sources}`);
  });
}

/* a view due north: flat ground, a 300 m wall at 2 km, flat ground behind it */
const wall = () => {
  const cols = 5, d = [1000, 2000, 3000, 4000];
  const h = d.flatMap((s) => Array(cols).fill(s === 2000 ? 300 : 0));
  return { cols, d, h, eye_m: 2, mid_deg: 0, fov_deg: 25, eye: [45, -110], dist_m: 2500 };
};
const north = (m) => [45 + m / 6371000 * 180 / Math.PI, -110];

test(`the elevation angle drops with earth curve and refraction (${TILES})`, () => {
  near(P.angle(1002, 2, 1000), Math.PI / 4, 1e-3, 'a 1000 m rise at 1000 m');
  near(P.angle(2, 2, 20000), -(20000 * 0.87) / (2 * 6371000), 1e-6, 'level ground 20 km off');
});

test(`a cell shows only if it stands above every nearer one (${TILES})`, () => {
  assert.deepEqual(P.visible(wall(), 2), [true, true, false, false]);
});

test(`a station is shown in front of a ridge and hidden behind it (${TILES})`, () => {
  const front = P.station(wall(), ...north(1500)), behind = P.station(wall(), ...north(3500));
  assert.equal(front.shown, true);
  assert.equal(front.inFrame, true);
  assert.equal(behind.shown, false);
  assert.equal(behind.inFrame, true);
  near(front.x, 0.5, 1e-6, 'dead ahead');
  assert.equal(P.station(wall(), 44.9, -110).inFrame, false);
});

test(`peak, time and date are checked (${NOAA})`, () => {
  assert.deepEqual(P.plan({}, { day: '2026-06-21' }), { peak: 'grand-teton', hour: 9, day: 172 });
  assert.deepEqual(P.plan({ peak: 'half-dome', time: '17:30', date: '2026-12-21' }), { peak: 'half-dome', hour: 17.5, day: 355 });
  for (const bad of [{ peak: 'mount-hood' }, { time: '25:00' }, { time: 'noon' }, { date: '2026-13-01' }, { date: 'june' }])
    assert.throws(() => P.plan(bad), RangeError, JSON.stringify(bad));
});

test(`describe() gives the peak, the viewpoint, the hour and the sun (${NOAA})`, () => {
  assert.equal(P.describe({ peak: 'grand-teton', hour: 9, day: 172 }),
    'Grand Teton from the Snake River, 14\u00a0kilometres away to the west. 09:00 solar time, sun 48\u00a0degrees up in the east.');
  assert.match(P.describe({ peak: 'half-dome', hour: 0, day: 355 }), /sun below the horizon\.$/);
});

const light = { flip: false, night: 0 }, dark = { flip: true, night: 0 };

test(`the lit side stays the lit side: more sun, less ink on paper and more in a dark theme (${NOAA})`, () => {
  for (const steep of [0.05, 0.3, 0.6]) {
    let paper = Infinity, night = -Infinity;
    for (let c = 0; c <= 1.0001; c += 0.05) {
      const p = P.tone(c, steep, light), d = P.tone(c, steep, dark);
      assert.ok(p <= paper + 1e-9, `paper at c ${c}, steep ${steep}`);
      assert.ok(d >= night - 1e-9, `dark at c ${c}, steep ${steep}`);
      [paper, night] = [p, d];
    }
  }
});

test(`steep rock in full sun keeps enough ink to show its form, and stays far lighter than in shade (${NOAA})`, () => {
  assert.ok(P.tone(0.95, 0.35, light) >= 0.16, `lit steep rock: ${P.tone(0.95, 0.35, light)}`);
  assert.ok(P.tone(0.95, 0.35, light) > P.tone(0.95, 0.02, light), 'steeper is darker');
  assert.ok(P.tone(0, 0.35, light) - P.tone(0.95, 0.35, light) >= 0.3);
  assert.ok(P.tone(0.9, 0.3, dark) - P.tone(0, 0.3, dark) >= 0.3, 'clear light faces in dark themes');
  assert.ok(P.tone(0, 0.3, dark) >= 0.12, 'shaded faces still readable by day');
  assert.ok(P.tone(0, 0.3, { flip: true, night: 1 }) <= 0.1, 'night stays dark');
});

/* a slope falling toward the eye, with a trough (sign 1) or a spine (sign -1) down its middle */
const trough = (sign) => {
  const cols = 41, d = Array.from({ length: 40 }, (_, j) => 3000 + 40 * j);
  const h = d.flatMap((s, j) => Array.from({ length: cols }, (_, i) => 1000 + 25 * j + sign * 30 * Math.abs(i - 20)));
  return { cols, d, h, eye_m: 2, mid_deg: 0, fov_deg: 8, eye: [45, -110], dist_m: 4000 };
};

test(`gullies and ridges are traced from the heights, along the trough and along the spine (${TILES})`, () => {
  for (const [sign, kind] of [[1, 'gully'], [-1, 'ridge']]) {
    const chains = P.drainage(trough(sign)).filter((c) => c.kind === kind);
    const long = chains.sort((a, b) => b.nodes.length - a.nodes.length)[0];
    assert.ok(long && long.nodes.length >= 20, `${kind}: ${long?.nodes.length ?? 0} nodes`);
    assert.ok(long.nodes.every(([, i]) => Math.abs(i - 20) <= 1), `${kind} off the centre line`);
  }
});

/* a gable standing on the view axis: its left half faces left, its right half right */
const gable = () => {
  const cols = 81, d = Array.from({ length: 60 }, (_, j) => 2000 + 25 * j);
  const h = d.flatMap((s) => Array.from({ length: cols }, (_, i) => Math.max(0, Math.min(700, (s - 2300) * 1.4)) * (1 - Math.abs(i - 40) / 45)));
  return { cols, d, h, eye_m: 2, mid_deg: 0, fov_deg: 20, eye: [45, -110], dist_m: 3000 };
};

test(`the plate is carved in many short steps, and each face has one stroke direction (${TILES})`, () => {
  const work = P.carveSteps(gable(), 900, 600, 4);
  let steps = 0, at;
  while (!(at = work.next()).done) steps++;
  assert.ok(steps >= 20, `${steps} steps`);
  const plate = at.value;
  assert.ok(plate && plate.strokes.length > 0);
  const leans = [[], []];
  for (let o = 0; o < plate.strokes.length; o += plate.stride) {
    const [x0, y0, x1, y1] = plate.strokes.subarray(o, o + 4);
    if (x0 < 405 && x1 < 405 && x0 > 150) leans[0].push((x1 - x0) / (y1 - y0));
    if (x0 > 495 && x1 > 495 && x0 < 750) leans[1].push((x1 - x0) / (y1 - y0));
  }
  const share = (list, sign) => list.filter((v) => v * sign > 0.1).length / list.length;
  assert.ok(share(leans[0], -1) > 0.9, `left face strokes down to the left: ${share(leans[0], -1)}`);
  assert.ok(share(leans[1], 1) > 0.9, `right face strokes down to the right: ${share(leans[1], 1)}`);
});

test(`Mount Shasta fills its plate: no more than 1.2 degrees of the frame lies below level (${TILES})`, async () => {
  const p = peaks['mount-shasta'], d = dem.rows(p.dist_m);
  const f = P.frame({ ...p, d, h: await dem.unpack(p.data, p.cols, p.cols * d.length) });
  assert.ok((f.top - f.tall) * 180 / Math.PI >= -1.2, `frame bottom ${(f.top - f.tall) * 180 / Math.PI} degrees`);
});

/* a rounded ridge standing toward the viewer: its face turns smoothly from left to right */
const rounded = () => {
  const cols = 81, d = Array.from({ length: 60 }, (_, j) => 2000 + 25 * j);
  const h = d.flatMap((s) => Array.from({ length: cols }, (_, i) => Math.max(0, Math.min(700, (s - 2300 - 500 * ((i - 40) / 40) ** 2) * 1.2))));
  return { cols, d, h, eye_m: 2, mid_deg: 0, fov_deg: 20, eye: [45, -110], dist_m: 3000 };
};

test(`on gently turning rock the stroke direction changes gradually, not in a few steps (${TILES})`, () => {
  const plate = P.carve(rounded(), 900, 600, 4);
  const bins = new Map();
  for (let o = 0; o < plate.strokes.length; o += plate.stride) {
    const [x0, y0, x1, y1] = plate.strokes.subarray(o, o + 4), x = (x0 + x1) / 2;
    if (x < 150 || x > 750) continue;
    const column = Math.floor((x - 150) / 50), lean = Math.atan((x1 - x0) / (y1 - y0)) * 180 / Math.PI;
    bins.set(column, [...(bins.get(column) ?? []), lean]);
  }
  const median = [...bins].sort((a, b) => a[0] - b[0]).map(([, v]) => v.sort((a, b) => a - b)[v.length >> 1]);
  assert.equal(median.length, 12);
  const steps = median.slice(1).map((v, i) => v - median[i]);
  assert.ok(median.at(-1) - median[0] > 30, `the face turns: ${median[0]} to ${median.at(-1)}`);
  assert.ok(Math.max(...steps.map(Math.abs)) < 14, `largest jump between neighbouring strips: ${steps.map((v) => v.toFixed(0))}`);
  assert.ok(steps.filter((v) => v > 1).length >= 8, `it turns in most strips, not at a few boundaries: ${steps.map((v) => v.toFixed(0))}`);
});

const line = (kind, x0, y0, x1, y1) => ({ kind, pts: Array.from({ length: 11 }, (_, i) => [x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10]) });

test(`short loose gullies are dropped; long ones off a ridge and branches into them stay (${TILES})`, () => {
  const ridge = line('ridge', 0, 0, 200, 0), stem = line('gully', 100, 4, 100, 104);
  const branch = line('gully', 130, 40, 101, 60), loose = line('gully', 300, 200, 310, 225), astray = line('gully', 500, 200, 500, 250);
  const kept = P.prune([loose, branch, astray, stem, ridge], 4);
  assert.deepEqual([ridge, stem, branch, loose, astray].map((l) => kept.includes(l)), [true, true, true, false, false]);
});

test(`the first frame has the skyline across the plate and the ridge in front of it (${TILES})`, () => {
  /* two walls, the nearer one on the left half only */
  const cols = 41, d = Array.from({ length: 30 }, (_, j) => 1000 + 100 * j);
  const h = d.flatMap((s) => Array.from({ length: cols }, (_, i) => (s === 3500 ? 800 : s === 2000 && i < 20 ? 250 : 0)));
  const { outlines } = P.preview({ cols, d, h, eye_m: 2, mid_deg: 0, fov_deg: 20, eye: [45, -110], dist_m: 3500 }, 900, 600);
  const sky = outlines.filter((l) => l.sky), near = outlines.filter((l) => !l.sky);
  assert.equal(sky.length, 1);
  assert.ok(sky[0].pts[0][0] === 0 && sky[0].pts.at(-1)[0] === 900, 'the skyline spans the plate');
  assert.ok(near.some((l) => l.pts.length >= 15 && l.pts.every(([x]) => x < 460)), 'the near wall is outlined');
});

test(`the first frame draws no crests on the plain below the rock, which would read as terraces (${TILES})`, () => {
  const cols = 41, d = Array.from({ length: 30 }, (_, j) => 1000 + 100 * j);
  const h = d.flatMap((s) => Array.from({ length: cols }, () => (s === 3500 ? 800 : s === 2000 ? 250 : 0)));
  const { outlines } = P.preview({ cols, d, h, eye_m: 2, mid_deg: 0, fov_deg: 20, eye: [45, -110], dist_m: 3500, ground_m: 300 }, 900, 600);
  assert.deepEqual(outlines.map((l) => l.sky), [true]);
});
