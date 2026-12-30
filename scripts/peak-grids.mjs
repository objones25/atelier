// Builds plugin/skills/nature/pieces/peak-plate/peaks.js from AWS Terrain Tiles
// (https://registry.opendata.aws/terrain-tiles/). Tiles stay in memory. Run: node scripts/peak-grids.mjs
// Refuses a summit more than 40 m off the published height, a tile whose source is not 3DEP (ned*), and a grid over 24,000 base64 bytes.
import { writeFileSync } from 'node:fs';
import { inflateSync, deflateRawSync } from 'node:zlib';
await import('../plugin/skills/nature/assets/dem-grid.js');
const { dem } = globalThis.atelierNature;

const OUT = new URL('../plugin/skills/nature/pieces/peak-plate/peaks.js', import.meta.url);
const TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const R_EARTH = 6371000, RAD = Math.PI / 180, COLS = 225;

const PEAKS = {
  // height_m: the Wikipedia article for each peak
  'grand-teton': { name: 'Grand Teton', from: 'the Snake River', summit: [43.7412, -110.8024], height_m: 4199, eye: [43.7540, -110.6240], z: 13, fov_deg: 19, ground_m: 2400 },
  'half-dome': { name: 'Half Dome', from: 'Washburn Point', summit: [37.7460, -119.5332], height_m: 2696, eye: [37.7196, -119.5720], z: 13, fov_deg: 25, ground_m: 1400 },
  'mount-shasta': { name: 'Mount Shasta', from: 'the north', summit: [41.4092, -122.1949], height_m: 4322, eye: [41.5900, -122.2500], z: 12, fov_deg: 17, turn_deg: 2, ground_m: 2000 },
};

function decodePng(buf) {
  let at = 8, w, h, bpp;
  const idat = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8), d = buf.subarray(at + 8, at + 8 + n);
    if (type === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4);
      if (w !== 256 || h !== 256 || d[8] !== 8 || (d[9] !== 2 && d[9] !== 6) || d[12]) throw new Error('unsupported PNG');
      bpp = d[9] === 2 ? 3 : 4;
    }
    if (type === 'IDAT') idat.push(d);
    at += n + 12;
  }
  const line = w * bpp, raw = inflateSync(Buffer.concat(idat), { maxOutputLength: (line + 1) * h }), px = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const a = x >= bpp ? px[y * line + x - bpp] : 0, b = y ? px[(y - 1) * line + x] : 0, c = x >= bpp && y ? px[(y - 1) * line + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    }
  }
  return { bpp, px };
}

const cache = new Map();
async function tile(z, x, y, sources) {
  const key = `${z}/${x}/${y}`;
  if (!cache.has(key)) cache.set(key, (async () => {
    const r = await fetch(`${TILES}/${key}.png`, { signal: AbortSignal.timeout(20000), redirect: 'error' });
    if (!r.ok) throw new Error(`tile ${key}: HTTP ${r.status}`);
    const header = r.headers.get('x-amz-meta-x-imagery-sources');
    if (!header) throw new Error(`tile ${key}: no source header`);
    return { ...decodePng(Buffer.from(await r.arrayBuffer())), from: header.split(', ').map((s) => s.split('/')[0]) };
  })());
  const t = await cache.get(key);
  for (const s of t.from) { if (!s.startsWith('ned')) throw new Error(`tile ${key}: source "${s}" is not 3DEP`); sources.add(s); }
  return t;
}

/* bilinear heights at [lat, lon] points */
async function sample(points, z, sources) {
  const need = new Set();
  const xy = points.map(([lat, lon]) => {
    const x = (lon + 180) / 360 * 2 ** z * 256, y = (1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2 * 2 ** z * 256;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) need.add(`${Math.floor((x + i) / 256)},${Math.floor((y + j) / 256)}`);
    return [x, y];
  });
  if (need.size > 600) throw new Error(`${need.size} tiles is more than a view should need`);
  const got = new Map(), list = [...need];
  for (let i = 0; i < list.length; i += 12) await Promise.all(list.slice(i, i + 12).map(async (k) => got.set(k, await tile(z, ...k.split(',').map(Number), sources))));
  const at = (x, y) => { const t = got.get(`${x >> 8},${y >> 8}`), i = ((y & 255) * 256 + (x & 255)) * t.bpp; return t.px[i] * 256 + t.px[i + 1] + t.px[i + 2] / 256 - 32768; };
  return xy.map(([x, y]) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  });
}

/* metres east and north on a local plane */
const move = ([lat, lon], east, north) => [lat + north / R_EARTH / RAD, lon + east / (R_EARTH * Math.cos(lat * RAD)) / RAD];

const out = {};
for (const [key, p] of Object.entries(PEAKS)) {
  const sources = new Set();
  const lattice = [];
  for (let e = -300; e <= 300; e += 10) for (let n = -300; n <= 300; n += 10) lattice.push(move(p.summit, e, n));
  const around = await sample(lattice, p.z, sources);
  const summit_m = Math.max(...around), top = lattice[around.indexOf(summit_m)];
  if (Math.abs(summit_m - p.height_m) > 40) throw new Error(`${key}: summit ${Math.round(summit_m)} m, published ${p.height_m} m`);
  const east = (top[1] - p.eye[1]) * RAD * R_EARTH * Math.cos(p.eye[0] * RAD), north = (top[0] - p.eye[0]) * RAD * R_EARTH;
  const dist_m = Math.round(Math.hypot(east, north)), mid_deg = +((Math.atan2(east, north) / RAD + (p.turn_deg ?? 0) + 360) % 360).toFixed(2); // turned off the summit to frame a neighbour
  const points = [];
  for (const s of dem.rows(dist_m)) for (let i = 0; i < COLS; i++) {
    const a = (mid_deg - p.fov_deg / 2 + p.fov_deg * i / (COLS - 1)) * RAD;
    points.push(move(p.eye, s * Math.sin(a), s * Math.cos(a)));
  }
  const heights = await sample(points, p.z, sources);
  const eye_m = Math.round((await sample([p.eye], p.z, sources))[0] + 2);
  const data = deflateRawSync(dem.pack(heights, COLS), { level: 9 }).toString('base64');
  if (data.length > 24000) throw new Error(`${key}: ${data.length} base64 bytes`);
  out[key] = { name: p.name, from: p.from, lat: +top[0].toFixed(5), eye: p.eye, eye_m, dist_m, mid_deg, fov_deg: p.fov_deg, cols: COLS, ground_m: p.ground_m, summit_m: Math.round(summit_m), sources: [...sources].sort(), data };
  console.log(`${key}: ${data.length} bytes, summit ${Math.round(summit_m)} m (published ${p.height_m}), ${(dist_m / 1000).toFixed(1)} km, bearing ${mid_deg}, eye ${eye_m} m, sources ${[...sources]}`);
}

writeFileSync(OUT, `/* Generated by the library's peak-grids build step: do not edit by hand.
   Elevation resampled from AWS Terrain Tiles, https://registry.opendata.aws/terrain-tiles/ (built by Joerd).
   3DEP data courtesy of the U.S. Geological Survey. Data available from U.S. Geological Survey,
   National Geospatial Program. Attribution: https://github.com/tilezen/joerd/blob/master/docs/attribution.md */
(globalThis.atelierNature ??= {}).peaks = ${JSON.stringify(out, null, 1)};
`);
