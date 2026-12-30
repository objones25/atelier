import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['creature-geom', 'machine-geom', 'vehicle-geom']) await import(`../../../creatures/assets/${f}.js`);
await import('./submarine.js');
const C = globalThis.atelierCreature, m = C.submarine;
const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b} (within ${eps})`);
const pct = (a, b, what) => near(a, b, Math.abs(b) * 0.03, what);
const PLANS = 'Booklet of General Plans, USS Sand Lance SS-381, https://legacy.maritime.org/doc/plans/ss381.pdf';
const DIVE = 'fleet submarine manual ch. 18, https://web.archive.org/web/2022id_/https://maritime.org/doc/fleetsub/chap18.htm';
const CLASS = 'https://en.wikipedia.org/wiki/Balao-class_submarine';
const PIXEL = 0.11, DT = 1 / 30;

const points = (...meshes) => meshes.flatMap((mesh) => [...new Set(mesh.i)].map((k) => mesh.v.slice(k * 10, k * 10 + 3)));
const extent = (pts, j) => pts.reduce(([lo, hi], p) => [Math.min(lo, p[j]), Math.max(hi, p[j])], [Infinity, -Infinity]);
const wide = ([lo, hi]) => hi - lo;
const run = (s, seconds, held = false, depth = 0, each) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) { s = m.advance(s, DT, held, depth); each?.(s, (i + 1) * DT); }
  return s;
};
const surfaced = () => m.boat(m.rest(0));

test(`length 95.0 m, extreme breadth 8.31 m, keel 4.65 m under the waterline (${PLANS}, plate 2)`, () => {
  const { hull } = surfaced(), p = points(hull);
  pct(wide(extent(p, 0)), 95.0, 'length');
  pct(wide(extent(p, 2)), 8.31, 'breadth');
  near(extent(p, 1)[0], -4.65, 0.05, 'keel');
});

test(`proportions of the built mesh within 3% of the plans: length to keel-to-periscope height, periscope place, deck gun (${PLANS}, plates 2 to 4)`, () => {
  const b = surfaced(), all = points(...Object.values(b)), scopes = points(b.periscopes);
  pct(wide(extent(points(b.hull), 0)) / (extent(all, 1)[1] - extent(points(b.hull), 1)[0]), 95.0 / (15.7 + 4.65), 'length to height');
  near(extent(scopes, 1)[1], 15.7, 0.1, 'raised periscope top');
  pct((47.5 - (extent(scopes, 0)[0] + extent(scopes, 0)[1]) / 2) / 95, (47.5 - 10.6) / 95, 'periscopes from the bow');
  const gun = points(b.gun);
  pct((extent(gun, 0)[0] + extent(gun, 0)[1]) / 2 + 47.5, (17 + 22.6) / 2 + 47.5, 'deck gun from the stern');
});

test(`landmarks: long flat casing, raked bow, screw centres x -41.8, rudder x -45.9 to -41.8, bow plane tips 4.1 m out (${PLANS}, plates 3 to 5)`, () => {
  const b = surfaced(), hull = points(b.hull);
  const deck = (x) => Math.max(...hull.filter((p) => Math.abs(p[0] - x) < 0.6).map((p) => p[1]));
  near(deck(0), 2.42, 0.1); near(deck(-18.3), 2.42, 0.1); near(deck(18.3), 2.64, 0.1); near(deck(41.1), 3.31, 0.1);
  const tip = extent(hull, 0)[1], foot = Math.max(...hull.filter((p) => p[1] < 0).map((p) => p[0]));
  assert.ok(tip - foot > 1.5, `the stem rakes: deck ${tip}, waterline ${foot}`);
  const screws = points(b.screws);
  near((extent(screws, 0)[0] + extent(screws, 0)[1]) / 2, -41.8, 0.3, 'screws');
  assert.ok(extent(screws, 2)[0] < -2 && extent(screws, 2)[1] > 2, 'twin screws');
  near(extent(points(b.rudder), 0)[0], -45.9, 0.15); near(extent(points(b.rudder), 0)[1], -41.8, 0.15);
  near(extent(points(m.boat(m.rest(80)).bowPlanes), 2)[1], 4.1, 0.1, 'rigged out');
  assert.ok(extent(points(b.bowPlanes), 2)[1] < 3, `rigged in ${extent(points(b.bowPlanes), 2)}`);
  assert.ok(extent(points(b.bowPlanes), 1)[1] > 2.2, 'folded up against the casing');
});

test(`the dive keeps the manual's order: vents, bow planes out, down angle through the planes, decks under, vents shut at 45 ft, level (${DIVE})`, () => {
  const seen = {}, note = (k, ok, t) => { if (ok && seen[k] === undefined) seen[k] = t; };
  const end = run(m.rest(0), 30, false, 19, (s, t) => {
    note('vents', s.vents > 0.5, t);
    note('planes', s.rig > 0.98, t);
    note('angle', s.pitch_deg < -3, t);
    note('under', s.keel_m > 4.65 + 2.42, t);
    note('shut', s.keel_m > 13.72 && s.vents < 0.5, t);
    note('level', s.keel_m > 17 && Math.abs(s.pitch_deg) < 1, t);
    assert.ok(s.pitch_deg >= -7.01 && s.pitch_deg <= 5.01, `${s.pitch_deg}`);
    assert.ok(Math.abs(s.bow_deg) <= 27 && Math.abs(s.stern_deg) <= 27, 'planes travel 27 degrees each side (manual ch. 14)');
    assert.ok(s.keel_m < 20.5, `overshoot ${s.keel_m}`);
  });
  const order = ['vents', 'planes', 'angle', 'under', 'shut', 'level'];
  order.forEach((k, i) => { assert.ok(seen[k] !== undefined, `never ${k}`); if (i) assert.ok(seen[k] > seen[order[i - 1]], `${order.slice(0, i + 1).map((n) => `${n} ${seen[n]?.toFixed(1)}`)}`); });
  near(end.keel_m, 19, 0.3); near(end.pitch_deg, 0, 0.5);
});

test(`surface to periscope depth takes 30 to 50 s of her time, shown 4 times faster (${CLASS}, Gato-class figures)`, () => {
  let s = m.rest(0), t = 0;
  while (s.keel_m < 18.5 && t < 60) { s = m.advance(s, DT, false, 19); t += DT; }
  assert.equal(m.TIME_x, 4);
  assert.ok(t * m.TIME_x >= 30 && t * m.TIME_x <= 50, `${t * m.TIME_x} s`);
});

test(`depth comes from the planes and ballast: with the planes held at zero and no ballast she does not move (${DIVE})`, () => {
  const still = m.rest(19), later = run(still, 20, false, 19);
  near(later.keel_m, 19, 0.05); near(later.pitch_deg, 0, 0.05);
  const early = run(m.rest(0), 0.4, false, 80);
  assert.ok(early.keel_m < 4.9, `jumped to ${early.keel_m} before anything had moved`);
});

test(`surfacing: bow planes rig in, up angle at most 5 degrees, ballast blown, back on the surface (${DIVE})`, () => {
  let steepest = 0;
  const up = run(m.rest(19), 30, false, 0, (s) => { steepest = Math.max(steepest, s.pitch_deg); });
  assert.ok(steepest > 2 && steepest <= 5.01, `${steepest}`);
  near(up.keel_m, 4.65, 0.05); near(up.rig, 0, 0.01); near(up.ballast, 0, 0.01); near(up.vents, 0, 0.01);
});

test(`to test depth 400 ft, 120 m, and no further (${CLASS})`, () => {
  assert.equal(m.TEST_m, 120);
  let deepest = 0;
  const s = run(m.rest(19), 80, false, 120, (x) => { deepest = Math.max(deepest, x.keel_m); });
  near(s.keel_m, 120, 0.5); assert.ok(deepest <= 120.6, `${deepest}`);
});

test('hover dives to periscope depth, latched to the end, then goes back to the page value', () => {
  let s = m.advance(m.rest(0), DT, true, 0), deepest = 0;
  s = run(s, 40, false, 0, (x) => { deepest = Math.max(deepest, x.keel_m); });
  near(deepest, 19, 0.5); near(s.keel_m, 4.65, 0.05); assert.equal(s.drill, null);
});

test('depth is a number from 0 to 120; up to the 4.65 m draught is surfaced; anything else throws', () => {
  assert.equal(m.depthOf(null), 0); assert.equal(m.depthOf('80'), 80);
  for (const bad of ['', ' ', 'deep', -1, 121, NaN]) assert.throws(() => m.depthOf(bad), RangeError, `${bad}`);
  near(m.rest(0).keel_m, 4.65, 1e-9); near(m.rest(3).keel_m, 4.65, 1e-9);
});

test(`the drawing's depth is true to periscope depth (19 m keel, 1.35 m of periscope showing; ${PLANS}), compressed below, and never folds back`, () => {
  near(m.drawnKeel(4.65), -4.65, 1e-9); near(m.drawnKeel(19), -19, 1e-9);
  for (let k = 5; k <= 120; k++) assert.ok(m.drawnKeel(k) < m.drawnKeel(k - 1), `${k}`);
  assert.ok(m.drawnKeel(120) > -50);
  const s = m.scene(m.rest(19), PIXEL);
  near(extent(points(s.boat.periscopes), 1)[1], 1.35, 0.15);
  assert.ok(extent(points(s.boat.hull), 1)[1] < -10, 'the casing is well under');
});

test('screws: 4 blades (design), 200 rpm at 15 kn scaled from 280 rpm at full output (manual ch. 6), drawn at 180', () => {
  const s = run(m.rest(0), 2);
  near(s.rpm, 200, 1); near(m.shownRpm(s.rpm), 180, 1e-9); near(m.shownRpm(80), 80, 1e-9);
  assert.notDeepEqual(m.boat(s).screws.v, m.boat(run(s, 0.05)).screws.v);
  assert.match(m.describe(s), /200\u00a0rpm, drawn at 180/);
});

test('describe() says the class, what she is doing, the keel depth and the time factor', () => {
  assert.match(m.describe(m.rest(0)), /Balao-class.*surfaced/);
  const diving = run(m.rest(0), 4, false, 19);
  assert.match(m.describe(diving), /diving.*vents open.*bow planes out.*down.*\d+\u00a0m.*4 times/);
  assert.match(m.describe(m.rest(19)), /periscope depth.*19\u00a0m/);
  assert.match(m.describe(m.rest(120)), /120\u00a0m.*test depth/);
  assert.match(m.describe(run(m.rest(80), 4, false, 0)), /surfacing/);
});

test('bubbles come from the vents in the ghosts while they are open, and end after', () => {
  const air = (s) => m.scene(s, PIXEL).bubbles.i.length;
  assert.equal(air(m.rest(0)), 0);
  assert.ok(air(run(m.rest(0), 4, false, 19)) > 0);
  assert.equal(air(run(m.rest(0), 40, false, 19)), 0);
});

test('the accent is the depth marker and nothing else, level with the keel amidships', () => {
  for (const depth of [0, 19, 120]) {
    const { mesh, ghosts } = m.scene(m.rest(depth), PIXEL);
    const lit = [];
    for (const part of [mesh, ...ghosts]) for (let i = 0; i < part.v.length; i += 10) if (part.v[i + 9] === 4 || part.v[i + 9] === 5) lit.push(part.v.slice(i, i + 3));
    assert.ok(lit.length > 2, `${depth}`);
    const up = camera().up, at = lit.reduce((sum, p) => sum + C.v.dot(C.v.sub(p, m.VIEW.at), up), 0) / lit.length;
    near(at, C.v.dot(C.v.sub([0, m.drawnKeel(m.rest(depth).keel_m), 0], m.VIEW.at), up), 0.7, `marker at ${depth}`);
  }
});

const camera = () => {
  const yaw = m.VIEW.yaw * Math.PI / 180, pitch = m.VIEW.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return { toward, right, up: C.v.cross(toward, right) };
};

test('finite, bounded and inside the picture through dives to periscope and test depth and back', () => {
  const { right, up } = camera(), { at, span } = m.VIEW, states = [m.still(0), m.rest(0), m.rest(120), m.still(120)];
  const keep = (s, t) => { if (Math.round(t * 30) % 45 === 0) states.push(s); };
  let s = run(m.rest(0), 30, false, 19, keep);
  s = run(s, 25, false, 0, keep);
  s = run(s, 80, false, 120, keep);
  run(s, 70, false, 0, keep);
  let widest = 0;
  for (const state of states) {
    const drawn = m.scene(state, PIXEL);
    for (const part of [drawn.mesh, ...drawn.ghosts]) {
      assert.ok(part.v.every(Number.isFinite)); assert.ok(part.v.length / 10 < 40000, `${part.v.length / 10}`);
      assert.ok(part.i.every((i) => i < part.v.length / 10));
      for (const p of points(part)) {
        const d = C.v.sub(p, at), sx = C.v.dot(d, right) / (span[0] / 2), sy = C.v.dot(d, up) / (span[1] / 2);
        assert.ok(Math.abs(sx) <= 1 && Math.abs(sy) <= 1, `cropped ${sx.toFixed(2)} ${sy.toFixed(2)} at keel ${state.keel_m.toFixed(1)} ${p}`);
        widest = Math.max(widest, Math.abs(sx));
      }
    }
  }
  assert.ok(widest > 0.88, `lost in its frame ${widest}`);
});

test('the still with no depth set is mid-dive, decks awash, 5 degrees down (design); with a depth it shows that depth level', () => {
  const s = m.still(0);
  near(s.pitch_deg, -5, 0.01); assert.ok(s.keel_m > 6.5 && s.keel_m < 9); assert.ok(s.rig > 0.99 && s.vents > 0.5);
  near(m.still(80).keel_m, 80, 1e-9); near(m.still(80).pitch_deg, 0, 1e-9);
});

test('building a frame leaves the cached boat as it was', () => {
  const first = m.scene(m.rest(19), PIXEL).mesh.v.slice();
  m.scene(run(m.rest(0), 3, false, 19), PIXEL);
  assert.deepEqual(m.scene(m.rest(19), PIXEL).mesh.v, first);
});

test(`the stern casing stands at 2.0 to 2.2 m and the after wire sags to 6.5 m at x -12, ending on deck (${PLANS}, plate 3, estimated from the drawing)`, () => {
  const b = surfaced(), deck = (x) => Math.max(...points(b.hull).filter((p) => Math.abs(p[0] - x) < 0.6).map((p) => p[1]));
  near(deck(-45.7), 2.05, 0.1); near(deck(-41.1), 2.2, 0.1);
  const wire = points(b.rails);
  near(extent(wire.filter((p) => Math.abs(p[0] + 12) < 0.7 && p[1] > 5), 1)[0], 6.5, 0.4, 'sag');
  assert.ok(extent(wire, 0)[0] > -38.5, `nothing strung aft of the last staff: ${extent(wire, 0)[0]}`);
});

test('three-quarter view: the deck is seen, and the drawn waterline stays level from stern to bow', () => {
  const { right, up } = camera();
  assert.ok(m.VIEW.pitch >= 12 && m.VIEW.yaw >= 20);
  /* surfaced and at rest, the highest of what is under water is her waterline */
  const wet = points(m.scene(m.rest(0), PIXEL).ghosts[0]).map((p) => C.v.sub(p, m.VIEW.at)).map((d) => [C.v.dot(d, right), C.v.dot(d, up)]);
  const top = (end) => Math.max(...wet.filter(([x]) => x * end > 30).map(([, y]) => y));
  near(top(-1), top(1), 1.2, 'waterline at stern and bow');
});

test('the hull is panelled: lower hull, saddle tank and casing take different materials or stroke directions', () => {
  const { hull } = surfaced(), materials = new Set();
  for (let i = 0; i < hull.v.length; i += 10) materials.add(hull.v[i + 9]);
  assert.ok(materials.size >= 3, `${[...materials]}`);
});

test(`torpedo tube doors at the bow (x 40 to 43.7 m) and stern (x -47 to -44.8 m) (${PLANS}, plate 3, estimated from the drawing)`, () => {
  const p = points(surfaced().doors);
  near(extent(p.filter((q) => q[0] > 0), 0)[0], 40, 0.2); near(extent(p.filter((q) => q[0] > 0), 0)[1], 43.7, 0.2);
  assert.ok(extent(p.filter((q) => q[0] < 0), 0)[1] < -44.5);
});

const water = (s, pixel = PIXEL) => {
  const { right, up } = camera(), rows = new Map();
  for (const p of points(m.scene(s, pixel).water)) {
    const d = C.v.sub(p, m.VIEW.at), y = Math.round(C.v.dot(d, up)), x = C.v.dot(d, right);
    rows.set(y, Math.max(rows.get(y) ?? -Infinity, x));
  }
  return [...rows.values()];
};
test('the water does not stop in a straight line at the right edge', () => {
  const ends = water(m.rest(19));
  assert.ok(Math.max(...ends) - Math.min(...ends) > 8 && new Set(ends.map(Math.round)).size > 8, `${ends.map(Math.round)}`);
});

test('surfaced, the surface shows beyond the hull at both ends', () => {
  const { right } = camera(), drawn = m.scene(m.rest(0), PIXEL);
  const across = (part) => extent(points(part).map((p) => [C.v.dot(C.v.sub(p, m.VIEW.at), right)]), 0);
  const hull = across(drawn.boat.hull), sea = across(drawn.surface);
  assert.ok(sea[0] < hull[0] - 3 && sea[1] > hull[1] + 8, `${sea} against ${hull}`);
});

test('on a small plate the boat takes fewer lines and no rail posts', () => {
  const big = m.boat(m.rest(0), 0.11), small = m.boat(m.rest(0), 0.34);
  assert.ok(small.edges.i.length < big.edges.i.length, 'edges');
  assert.ok(small.rails.i.length < big.rails.i.length / 2, 'rails');
  assert.equal(small.doors.i.length, 0);
});

test('faint: the boat under water fades to one half-tone pass, with no inked edges', () => {
  const s = m.rest(19), full = m.scene(s, PIXEL), faint = m.scene(s, PIXEL, 0, true);
  assert.ok(full.ghosts[2].i.length > 0);
  assert.equal(faint.ghosts[2].i.length, 0);
  assert.ok(faint.mesh.i.length < full.mesh.i.length);
});

test('the button says what a press does from her present depth', () => {
  assert.equal(m.actionLabel(m.rest(0)), 'Dive to periscope depth');
  assert.equal(m.actionLabel(m.rest(19)), 'Hold at periscope depth');
  assert.equal(m.actionLabel(m.rest(36)), 'Rise to periscope depth');
  assert.equal(m.actionLabel(run(m.rest(19), 80, false, 120)), 'Rise to periscope depth', 'after the page depth changed');
});

test('describe() says the scale is compressed below 19 m, at every depth', () => {
  for (const depth of [0, 19, 80]) assert.match(m.describe(m.rest(depth)), /below 19\u00a0m the depth scale is compressed/i);
});

test('in white line (dark themes) no gun is painted background-dark; in the light theme they stay as drawn', () => {
  const dark = (mesh) => mesh.v.filter((n, i) => i % 10 === 9 && n === 8).length;
  const guns = (flip) => { const b = m.boat(m.rest(0), PIXEL, flip); return dark(b.gun); };
  assert.ok(guns(0) > 0);
  assert.equal(guns(1), 0);
});

/* each water stroke is six vertices: two at each end and two in the middle */
const strokes = (flip) => {
  const { right, up } = camera(), { v } = m.scene(m.rest(19), PIXEL, flip).water, out = [];
  const on = (i) => { const d = C.v.sub(v.slice(i * 10, i * 10 + 3), m.VIEW.at); return [C.v.dot(d, right), C.v.dot(d, up)]; };
  for (let k = 0; k < v.length / 60; k++) {
    const p = [0, 1, 2, 3, 4, 5].map((j) => on(k * 6 + j)), mid = (i) => [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    const a = mid(0), b = mid(4), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const thick = Math.hypot(p[2][0] - p[3][0], p[2][1] - p[3][1]);
    out.push({ y: (a[1] + b[1]) / 2, long, ink: long * thick, slope_deg: Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180 / Math.PI });
  }
  return out;
};
test('the water lies level (no slanting strokes, which read as rain) and its ink gathers with depth; in white line the light does', () => {
  const thirds = (all) => {
    const [lo, hi] = extent(all.map((s) => [s.y]), 0), t = [0, 0, 0];
    for (const s of all) t[Math.min(2, Math.floor((hi - s.y) / (hi - lo) * 3))] += s.ink;
    return t;
  };
  for (const flip of [0, 1]) assert.ok(strokes(flip).every((s) => s.slope_deg < 10), `flip ${flip}`);
  const paper = thirds(strokes(0)), dark = thirds(strokes(1));
  assert.ok(paper[0] < paper[1] && paper[1] < paper[2], `${paper.map(Math.round)}`);
  assert.ok(dark[0] > dark[1] && dark[1] > dark[2], `${dark.map(Math.round)}`);
});

/* where a mesh's triangles fall on the picture, [right, up] in metres */
const onPicture = (mesh) => {
  const { right, up } = camera(), at = (k) => { const p = C.v.sub(mesh.v.slice(k * 10, k * 10 + 3), m.VIEW.at); return [C.v.dot(p, right), C.v.dot(p, up)]; };
  return Array.from({ length: mesh.i.length / 3 }, (_, t) => [0, 1, 2].map((k) => at(mesh.i[t * 3 + k])));
};

test('in white line the light under her dies as one glow: no separate columns, and nothing in the deepest water', () => {
  /* two of a stroke's four triangles hold its middle; one is enough to place it */
  const marks = onPicture(m.scene(m.rest(36), PIXEL, 1).water).filter((_, t) => t % 4 === 0).map((t) => t[2]);
  const top = extent(marks, 1)[1], half = m.VIEW.span[0] / 2, across = Array(6).fill(0);
  for (const [x, y] of marks) if (top - y > 28 && top - y < 38) across[Math.min(5, Math.floor((x + half) / half * 3))] += 1;
  const under = across.reduce((a, b) => a + b);
  assert.ok(under > 12, `${under} strokes just under her`);
  assert.ok(Math.max(...across) < under * 0.36, `strokes across the picture just under her: ${across}`);
  assert.equal(marks.filter(([, y]) => top - y > 48).length, 0, 'strokes in the deepest water');
});

test('the depth scale is one line from 0 to 120 m, at least a pixel wide to its ends, on a phone too', () => {
  for (const pixel_m of [PIXEL, m.VIEW.span[0] / 342]) {
    const line = onPicture(m.scene(m.rest(36), pixel_m).mesh).filter((t) => {
      const x = extent(t, 0), y = extent(t, 1);
      return Math.abs(x[0] + 50.5) < 1 && wide(x) < 1 && wide(y) > 15;
    }).flat();
    const [lo, hi] = extent(line, 1);
    near(hi - lo, -m.drawnKeel(120) * camera().up[1], 0.1, 'length');
    for (const end of [lo, hi]) {
      const w = wide(extent(line.filter((p) => Math.abs(p[1] - end) < 0.01), 0));
      assert.ok(w >= pixel_m, `${w.toFixed(3)} m wide at its end; a pixel is ${pixel_m.toFixed(3)} m`);
    }
  }
});

test(`the periscopes go down as she goes deep: the attack scope below 21.5 m, the search scope below 6 m (${PLANS}, design)`, () => {
  const top = (s) => extent(points(m.boat(s).periscopes), 1)[1];
  const at19 = run(m.rest(0), 40, false, 19), deep = run(at19, 40, false, 80);
  near(at19.scope1, 1, 0.01); near(at19.scope2, 0, 0.01); near(top(at19), 15.7, 0.1);
  near(deep.scope1, 0, 0.01); near(top(deep), 10.2, 0.1, 'both lowered');
});

test('a press holds her at periscope depth for 2 s before she goes back; a hover holds her as long as it lasts', () => {
  let there_s = 0;
  const count = (s) => { if (s.drill && s.order_m === m.PERISCOPE_m && Math.abs(s.keel_m - m.PERISCOPE_m) < 0.5 && Math.abs(s.pitch_deg) < 1) there_s += DT; };
  run(m.advance(m.rest(0), DT, true, 0), 40, false, 0, count);
  near(there_s, 2, 0.2, 'held');
  near(run(m.rest(0), 60, true, 0).keel_m, 19, 0.3, 'hovered');
});

/* the element's own wiring, on a stand-in for the runtime's base class */
async function element() {
  let Element;
  C.AtelierCreature = class {
    static observedAttributes = [];
    static define(_, cls) { Element = cls; }
    constructor() { this.attrs = {}; this.knobs = { speed: 1, scale: 1 }; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    hasAttribute(k) { return k in this.attrs; }
  };
  globalThis.document = { createElement: () => ({}), head: { append() {} } };
  await import('./submarine.js?element');
  delete globalThis.document;
  C.submarine = m;
  delete C.AtelierCreature;
  return new Element();
}

test('reduced motion: a depth set on the surface is shown level and surfaced; with none set, mid-dive', async () => {
  const el = await element();
  Object.assign(el, { motionless: true, ticks: [] });
  el.build(C.createMesh());
  assert.match(el.describe(), /diving/);
  for (const depth of ['0', '3', '4.65']) {
    el.attrs.depth = depth;
    el.build(C.createMesh());
    assert.match(el.describe(), /surfaced/, depth);
    near(el.sub.pitch_deg, 0, 0.01);
  }
});
