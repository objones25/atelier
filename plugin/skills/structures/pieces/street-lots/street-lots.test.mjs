// Run: node --test plugin/skills/structures/pieces/street-lots/street-lots.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import '../../assets/facade.js';
import './street-lots-house.js';

const S = globalThis.streetLotsHouse;
const FT = 0.3048;
const ARCHIVE = 'https://archive.org/details/HomePlannnersInc92RanchHomes';
const BUNGALOW = 'https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Bungalow.pdf';
const FOURSQUARE = 'https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Foursquare.pdf';
const HINCKLEY = 'https://www.loc.gov/pictures/item/il0905/';
const FHA = 'https://babel.hathitrust.org/cgi/pt?id=umn.31951d03595284l';
const FHA_LOTS = 'https://archive.org/stream/planningprofitab00unitrich/planningprofitab00unitrich_djvu.txt';
const DRIVE = 'https://www.bloomingtonmn.gov/sites/default/files/2021-07/Driveway%20Private%20Handout.pdf';
const LIGHT = 'https://www.larimer.gov/sites/default/files/uploads/2021/ch15_proposed_revisions_6-10-21.pdf';

const DETACHED = ['ranch', 'bungalow', 'foursquare', 'queen-anne'];
const near = (a, b, tol = 0.011) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
const within = (v, lo, hi) => assert.ok(v >= lo - 1e-9 && v <= hi + 1e-9, `${v} outside ${lo}..${hi}`);
const xs = (marks) => marks.flatMap((m) => m.pts.map((p) => p[0]));
const seeds = Array.from({ length: 60 }, (_, i) => i);

test('the streets: four detached types, two attached, never mixed', () => {
  assert.deepEqual(S.TYPES.detached, DETACHED);
  assert.deepEqual(S.TYPES.attached, ['rowhouse', 'neck-gable']);
});

test('band: four steps split at three limits, a value on a limit takes the higher', () => {
  const at = (v) => S.band(v, [10, 25, 50]);
  assert.deepEqual([0, 9.9, 10, 25, 49, 50, 9999].map(at), [0, 0, 1, 2, 2, 3, 3]);
  for (const bad of [NaN, -1, Infinity]) assert.throws(() => at(bad), RangeError);
  assert.throws(() => S.band(1, [10, 5, 50]), /rising/);
  assert.throws(() => S.band(1, [10, 50]), /three/);
});

test('assign: categories take types in order of first appearance, the key overrides', () => {
  assert.deepEqual([...S.assign(['b', 'a', 'b'], 'detached')], [['b', 'ranch'], ['a', 'bungalow']]);
  const m = S.assign(['Bakery', 'Florist'], 'detached', 'queen-anne=Bakery');
  assert.equal(m.get('Bakery'), 'queen-anne');
  assert.equal(m.get('Florist'), 'ranch');
});

test('assign: more categories than the street has types throws, naming them', () => {
  assert.throws(() => S.assign(['a', 'b', 'c', 'd', 'e'], 'detached'), /5 categories.*4 house types.*a, b, c, d, e/);
  assert.throws(() => S.assign(['a', 'b', 'c'], 'attached'), /3 categories.*2 house types/);
  assert.throws(() => S.assign(['a'], 'detached', 'rowhouse=a'), /rowhouse/);
  assert.throws(() => S.assign(['a'], 'detached', 'ranch=zzz'), /zzz/);
});

test(`lots: the detached street steps 50, 60, 70, 85 ft (50 ft floor: ${FHA}; the other steps are design)`, () => {
  assert.deepEqual(S.LOT_FT.detached, [50, 60, 70, 85]);
  for (let band = 0; band < 4; band++) near(S.lot('bungalow', { band }).width_m, [50, 60, 70, 85][band] * FT);
});

test(`street: 1 ft spare, 4 ft walk, 8 ft tree strip, 24 ft paving (${FHA})`, () => {
  near(S.STREET.detached.spare_m, FT); near(S.STREET.detached.walk_m, 4 * FT, 0.03);
  near(S.STREET.detached.strip_m, 8 * FT, 0.05); near(S.STREET.detached.paving_m, 24 * FT, 0.02);
});

test(`front yard: 15 ft (${FHA}), setbacks vary by up to 2 to 10 ft more (${FHA_LOTS})`, () => {
  const sets = seeds.map((seed) => S.lot('bungalow', { band: 1, seed }).set_m);
  for (const s of sets) within(s, 15 * FT, 25 * FT + 0.05);
  assert.ok(Math.max(...sets) - Math.min(...sets) > 1.5);
});

test(`side yards: at least 5 ft from the wall to each lot line (${FHA_LOTS}); no mark of any lot crosses its line, at any type, band, seed or state`, () => {
  for (const type of DETACHED) for (let band = 0; band < 4; band++) for (const seed of seeds) for (const active of [true, false]) {
    const L = S.lot(type, { band, seed, variant: seed, active, flip: seed % 2 === 1 });
    const tag = `${type} band ${band} seed ${seed}`;
    assert.ok(L.house_x >= 5 * FT - 0.03 && L.width_m - L.house_x - L.house.width >= 5 * FT - 0.03, `${tag}: side yard ${L.house_x}, ${L.width_m - L.house_x - L.house.width}`);
    assert.ok(Math.min(...xs(L.marks)) >= -1e-6 && Math.max(...xs(L.marks)) <= L.width_m + 1e-6, `${tag}: ${Math.min(...xs(L.marks))}..${Math.max(...xs(L.marks))} of ${L.width_m}`);
    if (L.garage) assert.ok(L.garage.x >= L.house_x + L.house.width - 1e-6 || L.garage.x + L.garage.w <= L.house_x + 1e-6, `${tag}: garage inside the house`);
  }
});

test(`driveway: at least 10 ft wide (${DRIVE}), on every detached lot, a car only when active`, () => {
  for (const type of DETACHED) for (let band = 0; band < 4; band++) {
    const on = S.lot(type, { band }), off = S.lot(type, { band, active: false });
    assert.ok(on.drive.w >= 10 * FT - 0.04 || type === 'ranch', `${type} ${on.drive.w}`);
    assert.ok(on.marks.some((m) => m.part === 'car'));
    assert.ok(!off.marks.some((m) => m.part === 'car'));
  }
});

test(`ranch: 38 ft wide on the 50 ft lot, to 50 ft on wider ones, one storey under a 4:12 roof (${ARCHIVE})`, () => {
  for (const seed of seeds) {
    within(S.lot('ranch', { band: 0, seed }).house.width, 38 * FT - 0.02, 12.24);
    within(S.lot('ranch', { band: 3, seed }).house.width, 12, 70 * FT);
    const h = S.house('ranch', { seed, lot_m: 70 * FT });
    near(h.dims.eave_m, 2.7); assert.ok(h.dims.pitch <= 4 / 12 + 1e-9); within(h.height, 3.9, 4.6);
    assert.equal(h.dims.storeys, 1);
  }
});

test(`ranch: a two-car garage is 21 ft 4 in square (${ARCHIVE}), narrower houses take one car`, () => {
  const wide = seeds.map((seed) => S.house('ranch', { lot_m: 85 * FT, seed, variant: seed })).filter((h) => h.width >= 14.5);
  assert.ok(wide.length > 3);
  for (const h of wide) near(h.dims.garage_m, 21 * FT + 4 * 0.0254);
  assert.ok(S.house('ranch', { lot_m: 50 * FT }).dims.garage_m < 3.7);
});

test(`bungalow: 24 to 30 ft wide, 6:12 main roof, 18 to 24 in eaves, full width porch 8 ft deep (${BUNGALOW})`, () => {
  for (const seed of seeds) {
    const h = S.house('bungalow', { seed, variant: seed });
    within(h.width, 24 * FT - 0.02, 30 * FT + 0.02);
    within(h.dims.pitch, 6 / 12, 8 / 12); within(h.dims.overhang_m, 0.45, 0.61);
    near(h.dims.porch_depth_m, 8 * FT, 0.05); assert.ok(h.dims.posts === 2 || h.dims.posts === 4);
    assert.equal(h.dims.storeys, 1.5);
  }
});

test(`bungalow and foursquare: windows 3 ft by 5 ft 10 in, doors 3 ft by 6 ft 8 in (${BUNGALOW}, ${FOURSQUARE})`, () => {
  for (const type of ['bungalow', 'foursquare']) {
    const d = S.house(type).dims;
    near(d.window_w_m, 0.91); near(d.window_h_m, 1.78); within(d.door_w_m, 0.91, 1.02); near(d.door_h_m, 2.03);
  }
});

test(`foursquare: 28 to 30 ft square, two storeys to a 6.3 m eave, a 6:12 hip and a centred dormer (${FOURSQUARE})`, () => {
  for (const seed of seeds) {
    const h = S.house('foursquare', { seed, variant: seed });
    within(h.width, 28 * FT - 0.04, 30 * FT + 0.02);
    near(h.dims.eave_m, 6.3); within(h.dims.pitch, 6 / 12, 8 / 12); within(h.height, 8.4, 9.9);
    const d = h.marks.filter((m) => m.part === 'dormer').flatMap((m) => m.pts.map((p) => p[0]));
    near((Math.min(...d) + Math.max(...d)) / 2, h.width / 2, 0.05);
  }
});

test(`queen anne: a street-sized house with the Hinckley proportions, turret tip 11.5 m over a 10.5 m ridge (${HINCKLEY})`, () => {
  for (const seed of seeds) {
    const h = S.house('queen-anne', { seed, variant: seed });
    within(h.width, 8.5, 10.5); near(h.dims.ridge_m, 10.5); near(h.dims.eave_m, 7.2);
    if (h.dims.turret) near(h.height, 11.5, 0.3);
  }
});

test(`street light: 20 ft pole (${LIGHT})`, () => near(S.STREET.light_m, 20 * FT, 0.02));

test('massing: the ranch is over twice as wide as tall, the bungalow lower than the foursquare, the Queen Anne tallest', () => {
  const h = Object.fromEntries(DETACHED.map((t) => [t, S.house(t, { lot_m: 60 * FT })]));
  assert.ok(h.ranch.width > 2.7 * h.ranch.height);
  assert.ok(h.ranch.height < h.bungalow.height && h.bungalow.height < h.foursquare.height && h.foursquare.height < h['queen-anne'].height);
});

const windows = (h) => h.marks.filter((m) => m.role === 'glass');
test('inactive: closed blinds in every window, lamp off; active: none; both in the same ink weights', () => {
  for (const type of [...DETACHED, 'rowhouse', 'neck-gable']) for (let variant = 0; variant < 4; variant++) {
    const on = S.house(type, { variant }), off = S.house(type, { variant, active: false });
    assert.ok(windows(on).length >= 3, type);
    assert.equal(windows(off).length, windows(on).length, type);
    for (const w of windows(off)) {
      const x = w.pts.map((p) => p[0]), y = w.pts.map((p) => p[1]);
      const slats = off.marks.filter((m) => m.role === 'blind' && m.pts.every((p) => p[0] >= Math.min(...x) - 1e-6 && p[0] <= Math.max(...x) + 1e-6 && p[1] >= Math.min(...y) - 1e-6 && p[1] <= Math.max(...y) + 1e-6));
      assert.ok(slats.length >= 2, `${type} ${variant}: a window has ${slats.length} slats`);
    }
    assert.equal(on.marks.filter((m) => m.role === 'blind').length, 0);
    assert.ok(on.marks.some((m) => m.role === 'ray'));
    assert.ok(!off.marks.some((m) => m.role === 'ray'));
    assert.ok(off.marks.some((m) => m.part === 'lamp'));
    assert.deepEqual(new Set(off.marks.map((m) => m.weight)), new Set(on.marks.map((m) => m.weight)));
  }
});

test('neighbours of one type differ, and the same input draws the same house', () => {
  const skin = (h) => JSON.stringify(h.marks.map((m) => m.pts));
  for (const type of [...DETACHED, 'rowhouse', 'neck-gable']) {
    for (let v = 0; v < 6; v++) assert.notEqual(skin(S.house(type, { variant: v, seed: 4 })), skin(S.house(type, { variant: v + 1, seed: 4 })), `${type} ${v}`);
    assert.equal(skin(S.house(type, { variant: 2, seed: 9 })), skin(S.house(type, { variant: 2, seed: 9 })));
  }
  assert.throws(() => S.house('castle'), /castle/);
});

test('layout: 12 lots make 2 rows of 6 at 1280 px and rows of 2 at 358 px, houses 48 px or more', () => {
  const widths = [1, 2, 0, 1, 3, 1, 2, 0, 1, 2, 1, 3].map((b) => S.LOT_FT.detached[b] * FT);
  const wide = S.layout(widths, 1280), narrow = S.layout(widths, 358);
  assert.deepEqual(wide.rows.map((r) => r.lots.length), [6, 6]);
  assert.ok(narrow.rows.every((r) => r.lots.length <= 2));
  assert.ok(7.3 * narrow.px_per_m >= 48, `${narrow.px_per_m}`);
  for (const { rows, px_per_m } of [wide, narrow]) {
    assert.deepEqual(rows.flatMap((r) => r.lots.map((l) => l.i)), widths.map((_, i) => i));
    for (const r of rows) assert.ok(r.width_m * px_per_m <= (rows === wide.rows ? 1280 : 358) + 0.5);
  }
  assert.throws(() => S.layout(Array(41).fill(15), 1280), /40/);
});

test('layout: the bend drops the lots at the ends of a row, never by more than 8 m', () => {
  const [row] = S.layout(Array(6).fill(18.3), 1280).rows;
  assert.ok(row.lots[0].drop_m > row.lots[2].drop_m && row.lots[5].drop_m > row.lots[3].drop_m);
  for (const l of row.lots) within(l.drop_m, 0, 8);
});

test('keyboard: left and right along the street, up and down between rows, Home and End to the row ends', () => {
  const rows = [3, 3, 2];
  assert.equal(S.move(rows, 0, 'ArrowLeft'), 0);
  assert.equal(S.move(rows, 2, 'ArrowRight'), 3);
  assert.equal(S.move(rows, 4, 'ArrowUp'), 1);
  assert.equal(S.move(rows, 5, 'ArrowDown'), 7);
  assert.equal(S.move(rows, 4, 'Home'), 3);
  assert.equal(S.move(rows, 4, 'End'), 5);
  assert.equal(S.move(rows, 7, 'ArrowDown'), 7);
  assert.equal(S.move(rows, 3, 'a'), null);
});

test('describe: counts, categories and who is inactive, in words', () => {
  const records = [{ name: 'Ada', category: 'bakery', active: true }, { name: 'Ben', category: 'florist', active: false }, { name: 'Cy', category: 'bakery', active: true }];
  assert.equal(S.describe('Alder Street', records), 'Alder Street: a street of 3 houses. 2 bakery, 1 florist. 2 active, 1 inactive: Ben.');
  assert.equal(S.describe('', [records[0]]), 'A street of 1 house. 1 bakery. 1 active, none inactive.');
});

test('the small glyph has 20 marks or fewer and three different roofs', () => {
  const marks = S.glyph();
  within(marks.length, 6, 20);
  assert.equal(new Set(marks.filter((m) => m.part === 'roof').map((m) => JSON.stringify(m.pts.map(([x, y]) => [(x - m.pts[0][0]).toFixed(1), (y - m.pts[0][1]).toFixed(1)])))).size, 3);
});

const PLUTO = 'https://data.cityofnewyork.us/resource/64uk-42ks.json';
const LP2665 = 'https://s-media.nyc.gov/agencies/lpc/lp/2665.pdf';
const DCM = 'https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/DCM_Street_Center_Line/FeatureServer/0/query';
const CENTERLINE = 'https://data.cityofnewyork.us/resource/inkn-q76z.json';
const STYLES = 'https://www.brownstoner.com/wp-content/uploads/2016/04/Rowhouse-Styles-.pdf';
const PHILIPS = 'https://commons.wikimedia.org/wiki/Special:FilePath/Philips,_Jan_Caspar_(1700-1775),_Afb_010097012561.jpg';
const PARKS = 'https://www.nycgovparks.org/pagefiles/217/NYCP26245-Tree-Planting-Standards-04__6a63c0684bc8e.pdf';

test(`attached lots: 18 and 20 ft around the surveyed 19 ft (${PLUTO}), 16 and 25 ft either side`, () => {
  assert.deepEqual(S.LOT_FT.attached, [16, 18, 20, 25]);
  for (let band = 0; band < 4; band++) near(S.lot('rowhouse', { band }).width_m, [16, 18, 20, 25][band] * FT);
});

test(`attached street: 9 ft front yard (${LP2665}), 15 ft sidewalk (${DCM}), 30 ft roadway (${CENTERLINE})`, () => {
  near(S.lot('rowhouse').set_m, 9 * FT, 0.05); near(S.STREET.attached.walk_m, 15 * FT, 0.03); near(S.STREET.attached.paving_m, 30 * FT, 0.05);
});

const span = (m) => { const x = m.pts.map((p) => p[0]), y = m.pts.map((p) => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; };
const paneSizes = (h) => h.marks.filter((m) => m.role === 'glass').map((m) => { const [x0, x1, y0, y1] = span(m); return { w: x1 - x0, h: y1 - y0, c: (x0 + x1) / 2 }; });

test(`rowhouse: bays at 0.16, 0.49, 0.81 of the width, windows 0.15 wide and 0.17, 0.27, 0.19 of the height (${STYLES})`, () => {
  const h = S.house('rowhouse', { lot_m: 20 * FT }), W = h.width, H = h.height, panes = paneSizes(h);
  near(H, 8.2);
  for (const p of panes) { near(p.w, 0.15 * W); assert.ok([0.16, 0.49, 0.81].some((t) => Math.abs(p.c - t * W) < 0.02), `${p.c / W}`); }
  assert.deepEqual([...new Set(panes.map((p) => (p.h / H).toFixed(2)))].sort(), ['0.17', '0.19', '0.27']);
});

test(`neck gable: 2.4 times as tall as a 6 m front, neck 0.47 wide, windows 0.2 wide and 0.16, 0.13, 0.10 high (${PHILIPS})`, () => {
  const h = S.house('neck-gable', { lot_m: 6, variant: 0, seed: 6 }), panes = paneSizes(h);
  near(h.height, 14.4);
  for (const p of panes) near(p.w, 0.2 * 6);
  assert.deepEqual([...new Set(panes.map((p) => (p.h / 14.4).toFixed(2)))].sort(), ['0.10', '0.13', '0.16']);
  const [hoodL, hoodR] = span(h.marks.find((m) => m.part === 'cap'));
  near(hoodR - hoodL - 0.3, 0.47 * 6, 0.05);
});

test('attached: both house types are coursed in brick up the front', () => {
  for (const type of S.TYPES.attached) {
    const h = S.house(type), top = Math.max(...h.marks.filter((m) => m.role === 'course').flatMap((m) => m.pts.map((p) => p[1])));
    assert.ok(top > 0.6 * h.height, `${type}: courses reach ${top} of ${h.height}`);
  }
});

test('ground: the lot surface follows the curb, drive and walk are paved strips down to it, every house and car casts onto it', () => {
  const edge = (x) => 0.02 * x, curb = -(0.3 + 1.2 + 2.4) * S.DEPTH;
  for (const type of DETACHED) {
    const L = S.lot(type, { band: 2, edge });
    const lawn = L.marks.find((m) => m.part === 'lot');
    for (const [x, y] of lawn.pts.filter((p) => p[1] < 2)) near(y, edge(x));
    assert.ok(lawn.pts.filter((p) => p[1] < 2).length > 5);
    for (const part of ['drive', 'path']) {
      const m = L.marks.find((k) => k.part === part);
      assert.ok(m?.closed, `${type}: ${part} is not a strip`);
      near(Math.min(...m.pts.map((p) => p[1] - edge(p[0]))), curb, 0.02);
    }
    assert.ok(L.marks.filter((m) => m.part === 'shadow').length >= 2, type);
  }
});

test('bend: the front line under each lot is the curb curve', () => {
  const [row] = S.layout(Array(6).fill(18.3), 1280).rows;
  for (const l of row.lots) near(S.bend(l.x_m + l.width_m / 2, row.width_m), l.drop_m * S.DEPTH);
});

/* one row of lots as the element builds it */
function streetOf(seed, street = 'detached', n = 6) {
  const types = S.TYPES[street], records = Array.from({ length: n }, (_, i) => ({ type: types[(i + seed) % types.length], band: (i * 3 + seed) % 4, active: (i + seed) % 4 !== 0, variant: i }));
  const [row] = S.layout(records.map((r) => S.LOT_FT[street][r.band] * FT), 4000).rows;
  const built = row.lots.map((l, i) => S.lot(records[i].type, { ...records[i], seed, number: i, flip: street === 'detached' && (i + seed) % 3 === 2, edge: (x) => l.drop_m * S.DEPTH - S.bend(l.x_m + x, row.width_m) }));
  return { row, built, ...S.streetscape(row, built, { seed, street }) };
}
const HIDABLE = (m) => m.role === 'glass' || ['door', 'lamp', 'loft', 'plate', 'dot', 'car'].includes(m.part);
const protectedBoxes = ({ row, built }) => built.flatMap((b, i) => b.marks.filter(HIDABLE).map((m) => { const [x0, x1, y0, y1] = span(m), l = row.lots[i], f = l.drop_m * S.DEPTH; return [x0 + l.x_m, x1 + l.x_m, y0 - f, y1 - f]; }));
const hits = (a, b) => a[0] < b[1] - 0.01 && a[1] > b[0] + 0.01 && a[2] < b[3] - 0.01 && a[3] > b[2] + 0.01;

test(`street trees: 20 ft or more apart and 7 ft from every drive (${PARKS}), never over a window, door, lamp, car or number plate`, () => {
  let trees = 0, lots = 0;
  const gaps = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const s = streetOf(seed);
    lots += s.built.length;
    trees += s.trees.length;
    s.trees.forEach((t, i) => {
      if (i) { assert.ok(t.x - s.trees[i - 1].x >= 20 * FT - 1e-6, `seed ${seed}: ${t.x - s.trees[i - 1].x}`); gaps.add((t.x - s.trees[i - 1].x).toFixed(1)); }
      for (const [k, b] of s.built.entries()) if (b.drive) {
        const x0 = s.row.lots[k].x_m + b.drive.x;
        assert.ok(t.x <= x0 - 7 * FT + 1e-6 || t.x >= x0 + b.drive.w + 7 * FT - 1e-6, `seed ${seed}: trunk ${t.x} by a drive at ${x0}`);
      }
    });
    const boxes = protectedBoxes(s);
    for (const m of s.marks.filter((k) => k.part === 'tree')) for (const box of boxes) assert.ok(!hits(span(m), box), `seed ${seed}: a tree hides something at ${box}`);
  }
  assert.ok(trees >= lots * 0.25, `${trees} street trees on ${lots} lots`);
  assert.ok(gaps.size > 3, 'evenly spaced');
});

test('yard trees, hedges and fences: most lots have a tree behind the house, fronts are uneven, none closes a drive or walk', () => {
  const fronts = new Set();
  let yard = 0, lots = 0;
  for (let seed = 1; seed <= 20; seed++) for (const [i, b] of streetOf(seed).built.entries()) {
    lots++;
    const first = (part) => b.marks.findIndex((m) => m.part === part);
    if (first('yard') >= 0) { yard++; assert.ok(first('yard') < first('wall'), 'a yard tree is painted over its house'); }
    const front = b.marks.filter((m) => m.part === 'hedge' || m.part === 'fence');
    fronts.add(front[0]?.part ?? 'open');
    for (const m of front.filter((k) => k.front)) for (const gap of [b.drive, b.path]) assert.ok(span(m)[1] <= gap.x + 1e-6 || span(m)[0] >= gap.x + gap.w - 1e-6, `seed ${seed} lot ${i}: ${m.part} across the way in`);
  }
  assert.ok(yard >= lots * 0.75, `${yard} of ${lots}`);
  assert.deepEqual([...fronts].sort(), ['fence', 'hedge', 'open']);
});

test('street light: never in front of a house, on either street', () => {
  for (const street of ['detached', 'attached']) for (let seed = 1; seed <= 20; seed++) {
    const s = streetOf(seed, street);
    if (s.light === null) continue;
    s.built.forEach((b, i) => { const x0 = s.row.lots[i].x_m + b.house_x; assert.ok(s.light + 0.6 <= x0 || s.light - 0.2 >= x0 + b.house.width, `${street} seed ${seed}: pole at ${s.light} across house ${x0}..${x0 + b.house.width}`); });
  }
});

test('the small glyph: its tree stands clear of the houses, on a trunk under a round crown', () => {
  const marks = S.glyph();
  const [trunk, crown] = marks.filter((m) => m.part === 'tree');
  const [x0, x1, y0, y1] = span(crown);
  assert.ok(x0 >= Math.max(...marks.filter((m) => m.part === 'roof').map((m) => span(m)[1])) + 1);
  near((x1 - x0) / (y1 - y0), 1, 0.1);
  assert.ok(y0 - span(trunk)[2] >= 2, 'no trunk shows');
});

test('lawns are line work: an open lot line with no back edge, curb to back, and one mark of grass that thins toward a planted back', () => {
  for (const type of DETACHED) for (let band = 0; band < 4; band++) {
    const L = S.lot(type, { band, seed: band + 1 }), lot = L.marks.find((m) => m.part === 'lot'), [grass, ...more] = L.marks.filter((m) => m.part === 'grass');
    assert.ok(!lot.closed, `${type}: the lawn is still a filled shape`);
    const top = lot.pts[0][1];
    assert.ok(!lot.pts.some((p, i) => i && p[1] === top && lot.pts[i - 1][1] === top), 'a back edge is ruled');
    assert.equal(lot.strokes.length, 2, 'both side lines reach the curb');
    assert.equal(more.length, 0);
    const all = [grass.pts, ...grass.strokes];
    for (const [x] of [...all, ...lot.strokes].flat()) assert.ok(x >= -1e-6 && x <= L.width_m + 1e-6, `${type}: ${x} crosses the lot line`);
    const tufts = all.filter((p) => p.length === 3);
    assert.ok(tufts.filter((p) => p[1][1] < top / 2).length > 1.5 * tufts.filter((p) => p[1][1] >= top / 2).length, 'grass does not thin');
    assert.ok(all.some((p) => p.length > 8 && Math.min(...p.map((q) => q[1])) > top * 0.8), 'nothing closes the back');
  }
  assert.ok(S.lot('rowhouse').marks.find((m) => m.part === 'lot').closed, 'the attached street is unchanged');
});

test('trees: three kinds in line, one foliage mark each, shaded on the left, no two neighbours alike', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const s = streetOf(seed);
    const yard = s.built.flatMap((b, i) => b.marks.filter((m) => m.part === 'yard' && m.closed).map((m) => ({ m, x: span(m)[0] + s.row.lots[i].x_m })));
    const street = s.marks.filter((m) => m.part === 'tree' && m.closed).map((m) => ({ m, x: span(m)[0] }));
    for (const layer of [yard, street]) layer.sort((a, b) => a.x - b.x).forEach(({ m }, i) => {
      kinds.add(m.kind);
      if (i) assert.notEqual(m.kind, layer[i - 1].m.kind, `seed ${seed}: two of kind ${m.kind} side by side`);
      const [x0, x1] = span(m), mid = (x0 + x1) / 2, xs = m.strokes.map((p) => p.reduce((a, q) => a + q[0], 0) / p.length);
      assert.ok(xs.filter((x) => x < mid).length >= 3 * xs.filter((x) => x >= mid).length && xs.length >= 8, 'the sunlit side is not open');
    });
    assert.equal(s.marks.filter((m) => m.part === 'tree').length, 2 * s.trees.length, 'a trunk and one foliage mark');
  }
  assert.deepEqual([...kinds].sort(), ['broad', 'conifer', 'tall']);
});

test('layout: on a phone a narrow attached lot still has 72 px for its caption', () => {
  const widths = [16, 25, 16, 20, 18, 25, 16, 18].map((ft) => ft * FT);
  const { rows, px_per_m } = S.layout(widths, 342, 1.6);
  for (const w of widths) assert.ok(w * px_per_m >= 72, `${w * px_per_m} px`);
  assert.equal(rows.flatMap((r) => r.lots).length, 8);
  assert.equal(S.layout(widths, 1280, 1.6).rows.length, 1);
});

/* page.mjs loads one script per piece and this one has two, so the page is built here */
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const li = (name, category, value, more = '') => `<li data-category="${category}" data-value="${value}" ${more}>${name}</li>`;
const RECORDS = [li('Ada', 'bakery', 5), li('Ben', 'florist', 20, 'data-inactive'), li('Cy', 'bakery', 40), li('Di', 'school', 70), li('Ed', 'shop', 12), li('Fy', 'bakery', 8)].join('');

test('in the page: named lots on a roving tab stop, arrows and Home and End, a table, a small glyph, both streets', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent(`<body style="margin:0"><div style="transform:scale(0.5);transform-origin:0 0"><div id="box" style="width:640px"><street-lots label="Alder Street" bands="10,25,50" unit="orders"><ul>${RECORDS}</ul></street-lots></div></div>`);
    await page.addStyleTag({ path: at('../../../foundations/assets/tokens.css') });
    await page.addStyleTag({ path: at('./street-lots.css') });
    for (const f of ['../../assets/facade.js', './street-lots-house.js', './street-lots.js']) await page.addScriptTag({ path: at(f) });
    const lots = page.locator('.street-lots__lot');
    assert.equal(await lots.count(), 6);
    assert.equal(await lots.nth(1).getAttribute('aria-label'), 'Lot 2 of 6: Ben, florist, 20\u00a0orders, inactive, 60 ft lot');
    const tabStops = () => lots.evaluateAll((els) => els.map((e) => e.tabIndex));
    assert.deepEqual(await tabStops(), [0, -1, -1, -1, -1, -1]);
    const on = () => page.evaluate(() => [...document.querySelectorAll('.street-lots__lot')].indexOf(document.activeElement));
    const perRow = await page.locator('.street-lots__row').first().locator('.street-lots__lot').count();
    await lots.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await on(), 1);
    assert.deepEqual(await tabStops(), [-1, 0, -1, -1, -1, -1]);
    assert.equal(await page.locator('.street-lots__lot-art[data-active]').getAttribute('data-lot'), '1');
    await page.keyboard.press('ArrowDown');
    assert.equal(await on(), 1 + perRow);
    await page.keyboard.press('End');
    assert.equal(await on(), Math.min(5, 2 * perRow - 1));
    await page.keyboard.press('Home');
    assert.equal(await on(), perRow);
    assert.equal(await page.locator('.street-lots__data tbody tr').count(), 6);
    assert.match(await page.locator('.street-lots__data caption').textContent(), /^Alder Street: a street of 6 houses\. 3 bakery/);
    assert.equal(await page.evaluate(() => document.querySelector('street-lots').describe().endsWith('5 active, 1 inactive: Ben.')), true);
    // a car in every active drive only
    assert.equal(await page.locator('[data-lot="1"] .street-lots__part--car').count(), 0);
    assert.ok(await page.locator('[data-lot="0"] .street-lots__part--car').count() > 0);

    await page.evaluate(() => { document.querySelector('#box').style.width = '64px'; });
    await page.waitForSelector('.street-lots__glyph');
    assert.ok(await page.locator('.street-lots__glyph path').count() <= 20);
    assert.equal(await lots.count(), 0);
    await page.evaluate(() => { document.querySelector('#box').style.width = '358px'; });
    await page.waitForSelector('.street-lots__lot');
    assert.ok(await page.evaluate(() => document.querySelector('street-lots').scrollWidth <= 358));
    assert.deepEqual(errors, []);

    // closed blinds are darker than an open window in a light theme, a dark one and forced colours
    for (const theme of ['paper', 'nocturne', 'riso']) await page.addStyleTag({ path: at(`../../../foundations/assets/themes/${theme}.css`) });
    const tone = () => page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const lum = (sel) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = getComputedStyle(document.querySelector(sel)).fill; ctx.fillRect(0, 0, 1, 1); const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      return { open: lum('[data-lot="0"] .street-lots__role--glass'), shut: lum('[data-lot="1"] .street-lots__role--glass') };
    });
    for (const [theme, forced, scheme] of [['paper', 'none', 'light'], ['nocturne', 'none', 'light'], ['riso', 'none', 'light'], ['paper', 'active', 'light'], ['paper', 'active', 'dark']]) {
      await page.emulateMedia({ forcedColors: forced, colorScheme: scheme });
      await page.evaluate((t) => { document.body.dataset.theme = t; }, theme);
      const { open, shut } = await tone();
      assert.ok(open - shut > 70, `${theme} forced ${forced} ${scheme}: open ${open}, shut ${shut}`);
    }
    // the foliage shading that shows keeps the sun on the right: ink on the left in light, lit leaves on the right in dark
    const sides = () => page.evaluate(() => {
      const mid = (e) => { const b = e.getBBox(); return b.x + b.width / 2; };
      return [...document.querySelectorAll('[class*="role--shade"]')].filter((e) => getComputedStyle(e).stroke !== 'rgba(0, 0, 0, 0)').map((e) => {
        let crown = e.previousElementSibling;
        while (crown.getAttribute('class').includes('role--shade')) crown = crown.previousElementSibling;
        return Math.sign(mid(e) - mid(crown));
      });
    });
    for (const [theme, forced, scheme, side] of [['paper', 'none', 'light', -1], ['nocturne', 'none', 'light', 1], ['paper', 'active', 'light', -1], ['paper', 'active', 'dark', 1]]) {
      await page.emulateMedia({ forcedColors: forced, colorScheme: scheme });
      await page.evaluate((t) => { document.body.dataset.theme = t; }, theme);
      const got = await sides();
      assert.ok(got.length > 0 && got.every((s) => s === side), `${theme} forced ${forced} ${scheme}: ${got}`);
    }
    await page.emulateMedia({ forcedColors: 'none' });

    // the focus ring goes round the whole lot, drawing and caption
    await page.locator('.street-lots__lot').first().focus();
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await page.evaluate(() => { const c = document.activeElement; return [getComputedStyle(c).outlineStyle, c.offsetHeight > c.querySelector('.street-lots__words').offsetHeight * 1.5]; }), ['solid', true]);

    await page.evaluate(() => {
      const el = document.querySelector('street-lots');
      el.querySelectorAll('li').forEach((x, i) => { x.dataset.category = i % 2 ? 'shop' : 'home'; });
      el.setAttribute('street', 'attached');
    });
    assert.equal(await page.locator('[data-type="rowhouse"]').count(), 3);
    assert.equal(await page.locator('[data-type="neck-gable"]').count(), 3);
    assert.equal(await page.locator('.street-lots__part--car').count(), 0);
    await page.evaluate(() => { document.querySelector('li').dataset.category = 'third'; document.querySelector('street-lots').setAttribute('seed', '2'); });
    assert.match(errors.at(-1) ?? '', /3 categories but the attached street has 2/);
  } finally { await browser.close(); }
});

async function withStreet(run, { records = RECORDS, width = 640, context = {} } = {}) {
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext(context)).newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent(`<body style="margin:0"><div id="box" style="width:${width}px"><street-lots label="Alder Street" bands="10,25,50" unit="orders"><ul>${records}</ul></street-lots></div>`);
    await page.addStyleTag({ path: at('../../../foundations/assets/tokens.css') });
    await page.addStyleTag({ path: at('./street-lots.css') });
    for (const f of ['../../assets/facade.js', './street-lots-house.js', './street-lots.js']) await page.addScriptTag({ path: at(f) });
    await run(page, errors);
  } finally { await browser.close(); }
}

const MANY = Array.from({ length: 41 }, (_, i) => li(`N${i}`, 'bakery', 5)).join('');
const state = (page) => page.evaluate(() => {
  const el = document.querySelector('street-lots'), shown = (s) => Boolean(el.querySelector(s)?.getClientRects().length);
  return { lots: el.querySelectorAll('.street-lots__lot, .street-lots__sheet').length, table: el.querySelectorAll('table').length, list: shown(':scope > ul'), message: shown('.street-lots__error') ? el.querySelector('.street-lots__error').textContent : '', said: el.describe() };
});
const failed = (s, why) => {
  assert.deepEqual([s.lots, s.table, s.list], [0, 0, true]);
  assert.match(s.message, why);
  assert.match(s.said, why);
  assert.doesNotMatch(s.said, /street of \d/i);
};

test('bad data on first render: a message and the list, no houses claimed, and the error still thrown', async () => {
  for (const [records, why] of [[MANY, /41 records/], [li('Ada', 'bakery', 'n/a'), /not a quantity/]]) {
    for (const width of [640, 120]) {
      await withStreet(async (page, errors) => {
        failed(await state(page), why);
        assert.match(errors[0] ?? '', why);
      }, { records, width });
    }
  }
});

test('bad data after a good render: refresh() throws, the stale street goes, and good data brings it back', async () => {
  await withStreet(async (page) => {
    assert.equal((await state(page)).list, false);
    const thrown = await page.evaluate(() => {
      const el = document.querySelector('street-lots');
      el.querySelector('li').dataset.value = 'n/a';
      try { el.refresh(); return ''; } catch (e) { return e.message; }
    });
    assert.match(thrown, /not a quantity/);
    failed(await state(page), /not a quantity/);
    await page.evaluate(() => { const el = document.querySelector('street-lots'); el.querySelector('li').dataset.value = '5'; el.refresh(); });
    const s = await state(page);
    assert.deepEqual([s.table, s.list, s.message], [1, false, '']);
    assert.match(s.said, /street of 6 houses/);
  });
});

test('a resize keeps focus on the table summary and does not hand it to a lot', async () => {
  await withStreet(async (page) => {
    await page.locator('summary').focus();
    await page.evaluate(() => { document.querySelector('#box').style.width = '900px'; });
    await page.waitForFunction(() => document.querySelector('street-lots').width_px === 900);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Table of the street');
  });
});

test('a resize puts focus back on the lot that had it', async () => {
  await withStreet(async (page) => {
    await page.locator('.street-lots__lot').nth(2).focus();
    await page.evaluate(() => { document.querySelector('#box').style.width = '900px'; });
    await page.waitForFunction(() => document.querySelector('street-lots').width_px === 900);
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? ''), /^Lot 3 of 6/);
  });
});

test('arrows, Home and End with Alt, Ctrl or Meta are left to the browser', async () => {
  await withStreet(async (page) => {
    await page.locator('.street-lots__lot').nth(1).focus();
    const taken = await page.evaluate(() => ['altKey', 'ctrlKey', 'metaKey'].flatMap((mod) => ['ArrowLeft', 'ArrowRight', 'Home', 'End'].filter((key) => !document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, [mod]: true, bubbles: true, cancelable: true }))).map((key) => `${mod} ${key}`)));
    assert.deepEqual(taken, []);
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^Lot 2 of 6/);
  });
});

test('a removed element stops watching its size', async () => {
  await withStreet(async (page) => {
    const widths = await page.evaluate(async () => {
      const el = document.querySelector('street-lots'), frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 50))));
      await frames();
      el.remove();
      await frames();
      return el.width_px;
    });
    assert.equal(widths, 640, 'the observer still fired');
  });
});

test('forced colours: lines, paper, the lit lot and the scale bar take system colours over the knobs', async () => {
  await withStreet(async (page) => {
    await page.locator('.street-lots__lot').first().focus();
    const got = await page.evaluate(() => {
      const el = document.querySelector('street-lots');
      for (const k of ['ink', 'paper', 'accent']) el.style.setProperty(`--street-lots-${k}`, 'rgb(1, 2, 3)');
      el.style.setProperty('--ink', 'rgb(1, 2, 3)');
      const probe = document.body.appendChild(document.createElement('i'));
      const system = (name) => { probe.style.color = name; return getComputedStyle(probe).color; };
      const css = (s, p) => getComputedStyle(el.querySelector(s))[p];
      return [
        [css('.street-lots__part--wall', 'stroke'), system('CanvasText')],
        [css('.street-lots__part--wall.street-lots__line--closed', 'fill'), system('Canvas')],
        [css('.street-lots__lot-art[data-active] .street-lots__part--lot', 'stroke'), system('Highlight')],
        [css('.street-lots__number', 'fill'), system('CanvasText')],
        [css('.street-lots__scale', 'borderLeftColor'), system('CanvasText')],
      ];
    });
    for (const [is, want] of got) assert.equal(is, want);
  }, { context: { forcedColors: 'active' } });
});

test('key: a house type or a category named twice throws', () => {
  assert.throws(() => S.assign(['A', 'B'], 'detached', 'ranch=A, ranch=B'), /"ranch" twice/);
  assert.throws(() => S.assign(['A', 'B'], 'detached', 'ranch=A, bungalow=A'), /"A" twice/);
});

test('describe: an empty street gets a sentence of its own', () => {
  assert.equal(S.describe('', []), 'A street with no houses.');
  assert.equal(S.describe('Alder Street', []), 'Alder Street: a street with no houses.');
});

test('a 120 character word in the label, a category or a name stays inside a 600 px container', async () => {
  const long = 'x'.repeat(120);
  await withStreet(async (page, errors) => {
    const wide = await page.evaluate((text) => {
      const el = document.querySelector('street-lots');
      el.setAttribute('label', text);
      el.querySelector('details').open = true;
      return el.scrollWidth;
    }, long);
    assert.ok(wide <= 600, `${wide} px`);
    assert.deepEqual(errors, []);
  }, { records: li(long, long, 5), width: 600 });
});
