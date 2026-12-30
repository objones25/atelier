import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('../../../creatures/assets/vehicle-geom.js');
await import('./schooner.js');
const C = globalThis.atelierCreature, S = C.schooner;
const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b} (within ${eps})`);
const HAER = 'HAER CA-61, https://www.loc.gov/resource/hhh.ca1506.sheet/?sp=5 and 6';
const PIXEL = 0.07;

const verts = (m) => [...new Set(m.i)].map((k) => m.v.slice(k * 10, k * 10 + 3));
const bounds = (...meshes) => [0, 1, 2].map((j) => { const x = meshes.flatMap(verts).map((p) => p[j]); return [Math.min(...x), Math.max(...x)]; });
const run = (state, seconds, held, target = 1) => { for (let i = 0; i < Math.round(seconds * 30); i++) state = S.advance(state, 1 / 30, held, target); return state; };
const sailing = () => run(S.rest(1), 30, false);

/* distance from p to the nearest triangle (Ericson, Real-Time Collision Detection 5.1.5) */
function reach(p, meshes) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const at = (a, d, t) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
  let best = Infinity;
  for (const m of meshes) for (let t = 0; t < m.i.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => m.v.slice(m.i[t + j] * 10, m.i[t + j] * 10 + 3));
    const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
    let q;
    const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp), cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d1 <= 0 && d2 <= 0) q = a;
    else if (d3 >= 0 && d4 <= d3) q = b;
    else if (d6 >= 0 && d5 <= d6) q = c;
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) q = at(a, ab, d1 / (d1 - d3));
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) q = at(a, ac, d2 / (d2 - d6));
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) q = at(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6));
    else q = at(at(a, ab, vb / (va + vb + vc)), ac, vc / (va + vb + vc));
    best = Math.min(best, Math.hypot(...sub(p, q)));
  }
  return best;
}

test(`hull 156 ft between perpendiculars, 168 ft 6 in overall, beam 36 ft 4 in (${HAER} sheet 5)`, () => {
  const [x, , z] = bounds(S.ship({ set: 1 }).hull);
  near(x[1] - x[0], 51.36, 51.36 * 0.03, 'length overall');
  near(z[1] - z[0], 11.07, 11.07 * 0.03, 'beam');
  near(S.LBP_m, 47.55, 0.01);
});

test(`sparred length 66.9 m and truck 34.2 m above the keel, measured on the mesh (${HAER}; 219 ft at https://en.wikipedia.org/wiki/C.A._Thayer_(1895))`, () => {
  const s = S.ship({ set: 1 }), [x] = bounds(s.spars), [, y] = bounds(s.spars, s.hull);
  near(x[1] - x[0], 66.9, 66.9 * 0.03, 'sparred length');
  near(y[1] - y[0], 34.2, 34.2 * 0.03, 'truck above keel');
});

test(`landmarks on the mesh: main truck, jibboom tip, transom top, within 0.5 m (${HAER})`, () => {
  const s = S.ship({ set: 1 }), spars = verts(s.spars);
  const main = spars.filter((p) => Math.abs(p[0]) < 3 && Math.abs(p[2]) < 0.5).sort((a, b) => b[1] - a[1])[0];
  near(main[0], -0.41, 0.5, 'main truck x'); near(main[1], 31.3, 0.5, 'main truck y');
  const tip = spars.sort((a, b) => b[0] - a[0])[0];
  near(tip[0], 36.8, 0.5, 'jibboom x'); near(tip[1], 7.7, 0.5, 'jibboom y');
  const transom = Math.min(...verts(s.hull).filter((p) => Math.abs(p[1] - 3.72) < 0.35).map((p) => p[0]));
  near(transom, -26.3, 0.5, 'transom top');
});

test(`half-breadths pass through the table of offsets and do not kink between stations (${HAER} sheet 4)`, () => {
  for (const [x, y, hb] of [[14.17, 0, 4.01], [8.08, -0.61, 5.04], [1.98, 0, 5.59], [-4.11, 1.22, 5.65], [-10.21, -1.83, 1.92], [-16.31, 0, 4.74], [-19.35, 1.22, 4.87]]) near(S.halfAt(x, y), hb, 0.08, `station ${x} at ${y}:`);
  for (const y of [-1.5, -0.5, 0, 0.8, 2, 2.6]) {
    for (let x = -21; x < 19; x += 0.5) {
      const bend = S.halfAt(x - 0.5, y) - 2 * S.halfAt(x, y) + S.halfAt(x + 0.5, y);
      assert.ok(Math.abs(bend) < 0.16, `kink ${bend} at x ${x} y ${y}`);
    }
  }
});

test('heel is to leeward (+z), 5 degrees idle, up to 15 in a gust, and rights itself after', () => {
  let state = S.rest(1), idle = [], gust = [];
  state = run(state, 40, false);
  for (let i = 0; i < 300; i++) { state = run(state, 0.2, false); idle.push(state.heel); }
  assert.ok(Math.min(...idle) > 3 && Math.max(...idle) < 8, `idle ${Math.min(...idle)}..${Math.max(...idle)}`);
  for (let i = 0; i < 50; i++) { state = run(state, 0.2, true); gust.push(state.heel); }
  assert.ok(Math.max(...gust) > 11 && Math.max(...gust) < 17, `gust ${Math.max(...gust)}`);
  assert.ok(gust[5] < 9, `no lag: ${gust[5]} after 1.2 s`);
  state = run(state, 40, false);
  assert.ok(state.heel < 8, `still heeled ${state.heel}`);
  const truck = bounds(S.scene(state, PIXEL).parts.spars)[2];
  assert.ok(truck[1] > 1.5 && -truck[0] < truck[1], `masts lean ${truck}`);
});

test('speed sets the wake: crests 2 pi v^2 / g apart, measured from the water (https://en.wikipedia.org/wiki/Kelvin_wake_pattern)', () => {
  for (const state of [sailing(), run(sailing(), 6, true)]) {
    const s = S.water(state, { swell_m: 0 }), crests = [];
    let last = s.height(-28, 0, state.t), rising = false;
    for (let x = -28.05; x > -90; x -= 0.05) {
      const y = s.height(x, 0, state.t);
      if (rising && y < last && last > 0) crests.push(x + 0.05);
      rising = y > last; last = y;
    }
    assert.ok(crests.length >= 2, `${crests.length} crests`);
    near(crests[0] - crests[1], 2 * Math.PI * state.speed ** 2 / 9.81, 0.6, 'crest spacing');
  }
});

test('about 8 knots idle, faster in the gust, stopped under bare poles (design speed)', () => {
  near(sailing().speed * 1.944, 8, 0.8, 'knots');
  assert.ok(run(sailing(), 8, true).speed > sailing().speed + 0.4);
  const bare = run(S.rest(0), 30, false, 0);
  assert.ok(bare.speed < 0.1 && Math.abs(bare.heel) < 1.5, `${bare.speed} ${bare.heel}`);
});

test('booms and sails lie to leeward (+z), and the gust eases them further', () => {
  const calm = S.boomDeg(sailing()), blown = S.boomDeg(run(sailing(), 5, true));
  assert.ok(calm > 8 && calm < 35 && blown > calm, `${calm} ${blown}`);
  for (const sail of S.sails(1, calm, 1)) assert.ok(sail.at(0.6, 0.4)[2] > 0.3, `${sail.name} ${sail.at(0.6, 0.4)}`);
});

test('every sail corner stays on its spar or stay at every step of the hoist', () => {
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const hoist = S.hoistOf(Math.min(1, p));
    const sails = S.sails(hoist, 22, 1);
    assert.equal(sails.length, 6);
    for (const sail of sails) {
      if (sail.h < 0.02) continue;
      for (const [s, t, to] of sail.corners) {
        const q = sail.at(s, t);
        const d = Math.min(...to.map(([a, b]) => S.fromSegment(q, a, b)));
        assert.ok(d < 0.05, `${sail.name} corner ${s},${t} is ${d} m off at progress ${p}`);
      }
    }
  }
});

test('progress hoists the sails in turn: fore, main, mizzen, then the head sails', () => {
  assert.deepEqual(S.hoistOf(0), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(S.hoistOf(1), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(S.hoistOf(0.25), [1, 0.5, 0, 0, 0, 0]);
  assert.deepEqual(S.sails(1, 20, 1).map((s) => s.name), ['foresail', 'mainsail', 'mizzen', 'fore staysail', 'inner jib', 'outer jib']);
  const peak = (h) => S.sails(h, 20, 1)[0].at(1, 1)[1];
  assert.ok(peak(0.2) < peak(0.6) && peak(0.6) < peak(1), 'the gaff slides up');
});

test('every line of the rigging ends on something', () => {
  for (const [hoist, deg] of [[1, 18], [S.hoistOf(0.4), 30], [0, 8]]) {
    const s = S.ship({ set: hoist, boom_deg: deg }), solid = [s.hull, s.deck, s.spars, s.sails];
    assert.ok(s.standing.length > 40 && s.running.length > 15, `${s.standing.length} ${s.running.length}`);
    const loose = [];
    for (const line of [...s.standing, ...s.running]) for (const p of [line.from, line.to]) {
      const onLine = () => s.standing.some((o) => o !== line && S.fromSegment(p, o.from, o.to) < 0.08);
      if (!onLine() && reach(p, solid) > 0.35) loose.push(`${line.name} ${p.map((n) => n.toFixed(2))} ${reach(p, solid).toFixed(2)}`);
    }
    assert.deepEqual(loose, []);
  }
});

test('standing rigging never moves against the hull; halyards and sheets do', () => {
  const a = S.ship({ set: 1, boom_deg: 15 }), b = S.ship({ set: S.hoistOf(0.3), boom_deg: 35 });
  assert.deepEqual(a.standing, b.standing);
  assert.notDeepEqual(a.running, b.running);
});

test('nothing of the ship is left below the water, through a gust', () => {
  let state = sailing();
  for (let k = 0; k < 6; k++) {
    state = run(state, 1.3, true);
    const water = S.water(state), { parts } = S.scene(state, PIXEL);
    for (const m of Object.values(parts)) for (const p of verts(m)) assert.ok(p[1] >= water.height(p[0], p[2], state.t) - 0.08, `below water at ${p}`);
  }
});

test('the frame holds ship and water through the gust, the hoist and the still', () => {
  const states = [S.STILL(1), S.rest(0)];
  let state = sailing(), target = 1;
  for (let k = 0; k < 24; k++) { state = run(state, 0.7, k < 12, k < 18 ? 1 : 0.2); states.push(state); }
  const { yaw, pitch, at, span } = S.VIEW, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  const toward = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], right = [Math.cos(y), 0, -Math.sin(y)], up = C.v.cross(toward, right);
  let widest = 0, tallest = 0;
  for (const s of states) {
    const { mesh, ghosts } = S.scene(s, PIXEL);
    for (const m of [mesh, ...ghosts]) for (const q of verts(m)) {
      const d = C.v.sub(q, at), sx = C.v.dot(d, right) / (span[0] / 2), sy = C.v.dot(d, up) / (span[1] / 2);
      assert.ok(Math.abs(sx) <= 1 && Math.abs(sy) <= 1, `cropped ${sx.toFixed(2)} ${sy.toFixed(2)} at ${q.map((n) => n.toFixed(1))}`);
      widest = Math.max(widest, Math.abs(sx)); tallest = Math.max(tallest, sy);
    }
  }
  assert.ok(widest > 0.85 && tallest > 0.8, `lost in its frame: ${widest} ${tallest}`);
});

test('finite and bounded, at both sizes; a small drawing drops the ratlines', () => {
  const state = sailing(), big = S.scene(state, 0.07), small = S.scene(state, 0.23);
  for (const m of [big.mesh, ...big.ghosts, small.mesh]) {
    assert.ok(m.v.every((n) => Number.isFinite(n) && Math.abs(n) < 200));
    assert.ok(m.v.length / 10 < 40000, `${m.v.length / 10}`);
    assert.ok(Math.max(...m.i) < m.v.length / 10);
  }
  const rats = (s) => S.ship(s).standing.filter((l) => l.name === 'ratline').length;
  assert.ok(rats({ set: 1 }) > 40);
  assert.equal(rats({ set: 1, pixel_m: 0.23 }), 0);
});

test('the pennant alone takes the accent, and it streams aft and to leeward', () => {
  const state = sailing(), { mesh } = S.scene(state, PIXEL), lit = [];
  for (const p of [...new Set(mesh.i)]) if (mesh.v[p * 10 + 9] === 4) lit.push(mesh.v.slice(p * 10, p * 10 + 3));
  assert.ok(lit.length > 4);
  const xs = lit.map((p) => p[0]), zs = lit.map((p) => p[2]), ys = lit.map((p) => p[1]);
  assert.ok(Math.min(...ys) > 26, 'at the masthead');
  assert.ok(Math.max(...zs) - Math.min(...zs) > 2 && Math.max(...xs) - Math.min(...xs) > 1);
});

test('progress is a number from 0 to 1, absent is all sail; anything else throws', () => {
  assert.equal(S.progressOf(null), 1);
  assert.equal(S.progressOf('0.5'), 0.5);
  for (const bad of ['', ' ', 'half', '1.2', '-0.1', 'NaN']) assert.throws(() => S.progressOf(bad), RangeError, bad);
});

test('describe() says the sails set, the heel and the speed in words', () => {
  assert.match(S.describe(sailing()), /all six sails.*heeled \d+\u00a0degrees to leeward.*\d+\u00a0knots/);
  assert.match(S.describe(run(S.rest(0.5), 5, false, 0.5)), /3 of 6 sails.*foresail, mainsail and mizzen/);
  assert.match(S.describe(run(S.rest(0), 30, false, 0)), /bare poles/);
  assert.match(S.describe(run(sailing(), 2, true)), /gust/i);
});

test('the still is heeled 8 degrees with all sail and the bow lifted (design value)', () => {
  const s = S.STILL(1);
  near(s.heel, 8, 0.01); assert.ok(s.pitch > 0.5); assert.deepEqual(S.hoistOf(1), s.hoist);
});

test('a frame written over the last one is the same as a fresh frame, whether it is shorter or longer', () => {
  const used = { v: [], i: [] };
  for (const progress of [1, 0.1, 1]) {
    const fresh = S.scene(S.STILL(progress), PIXEL).mesh;
    used.v.push(1, 2, 3); used.i.push(0); /* as the runtime leaves it, with ghosts appended */
    const over = S.scene(S.STILL(progress), PIXEL, 0, used).mesh;
    assert.equal(over, used);
    assert.deepEqual(over, fresh);
  }
});

/* the cloth's vertices, 13 by 13 to a sail, luff to leech by foot to head */
const cloth = (flip = 0) => {
  const m = S.ship({ flip }).sails, lamp = S.lamp(-38), lit = [];
  for (let k = 0; k < m.v.length; k += 10) if (m.v[k + 9] === C.METAL) lit.push(m.v[k + 3] * lamp[0] + m.v[k + 4] * lamp[1] + m.v[k + 5] * lamp[2]);
  return Array.from({ length: 6 }, (_, n) => (i, j) => lit[n * 169 + i * 13 + j]);
};

test('the sails take the light: a shadow from the luff and under each gaff, the open cloth bare', () => {
  cloth().forEach((at, n) => {
    assert.ok(at(0, 6) < at(8, 6) - 0.15, `sail ${n} luff ${at(0, 6)} against ${at(8, 6)}`);
    assert.ok(at(8, 6) > 0.85, `sail ${n} open cloth ${at(8, 6)}`);
    if (n < 3) assert.ok(at(8, 12) < at(8, 6) - 0.1, `sail ${n} under the gaff ${at(8, 12)}`);
  });
});

test('in white line the cloth is held below full light, so canvas does not outshine the hull', () => {
  cloth(1).forEach((at, n) => assert.ok(at(8, 6) < cloth(0)[n](8, 6) - 0.15, `sail ${n}`));
});

test('rigging: in paper the ratlines are drawn lighter than the ropes; in white line every rope is drawn whole', () => {
  const widths = (m) => m.v.filter((_, k) => k % 10 === 8);
  const paper = S.scene(S.STILL(), PIXEL, 0).ghosts, dark = S.scene(S.STILL(), PIXEL, 1).ghosts;
  /* a mesh listed twice, on complementary halves of the dither, is drawn whole; listed once, at half tone */
  assert.equal(paper.length, 3);
  assert.equal(paper[0], paper[2]);
  assert.ok(Math.min(...widths(paper[0])) > 0.025 && Math.min(...widths(paper[1])) < 0.02, 'the ratlines go with the half tone');
  assert.equal(dark.length, 4);
  assert.equal(dark[0], dark[2]);
  assert.equal(dark[1], dark[3]);
});

test('each anchor hangs from its cathead clear of the planking, with stock and arms crossing', () => {
  const m = S.ship().spars;
  for (const side of [1, -1]) {
    const low = verts(m).filter(([x, y, z]) => x > 20 && x < 24 && y > 1.8 && y < 4 && z * side > 1);
    assert.ok(low.length > 0, 'no anchor below the cathead');
    for (const [x, y, z] of low) assert.ok(Math.abs(z) > S.halfAt(x, y) + 0.3, `${x}, ${y}, ${z} lies on the planking`);
    const spread = (j) => Math.max(...low.map((p) => p[j])) - Math.min(...low.map((p) => p[j]));
    assert.ok(spread(0) > 0.8 && spread(2) > 0.8, `an anchor is not flat: ${spread(0)} by ${spread(2)}`);
  }
});

test(`masts stand where their edges are drawn, from midway between the marked perpendiculars (${HAER} sheets 5 and 6)`, () => {
  const drawn = { mizzen: [-13.54, -13.99], main: [0.11, -0.13], fore: [13.61, 13.5] }; /* at the step and at the truck */
  for (const [name, [step, truck]] of Object.entries(drawn)) {
    near(S.MASTS[name].step[0], step, 0.05, `${name} step`);
    near(S.MASTS[name].truck[0], truck, 0.05, `${name} truck`);
  }
});

/* the element's own wiring, on a stand-in for the runtime's base class */
let Element;
async function element() {
  C.AtelierCreature = class {
    static observedAttributes = [];
    static define(_, cls) { Element = cls; }
    constructor() { this.attrs = {}; this.knobs = { speed: 1, scale: 1 }; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    hasAttribute(k) { return k in this.attrs; }
  };
  await import('./schooner.js?element');
  C.schooner = S;
  delete C.AtelierCreature;
  return new Element();
}

test('paused, a changed progress shows the heel and speed that go with it, and keeps the water where it was', async () => {
  const el = await element();
  el.reset();
  for (let i = 0; i < 90; i++) el.step(1 / 30, false);
  const { t, run: ran } = el.sailing;
  el.paused = true;
  el.attrs.progress = '0';
  el.build(C.createMesh());
  assert.equal(el.describe(), 'The schooner C.A. Thayer under bare poles, upright, riding to the swell.');
  assert.deepEqual([el.sailing.t, el.sailing.run], [t, ran]);
});

test('paused, a redraw with the same progress changes nothing', async () => {
  const el = await element();
  el.reset();
  el.build(C.createMesh());
  el.sailing = { ...el.sailing, hoist: S.hoistOf(0.2) }; /* paused part way through a hoist */
  el.paused = true;
  const was = structuredClone(el.sailing);
  el.build(C.createMesh());
  assert.deepEqual(el.sailing, was);
});

test('describe() names a sail that is part way up, and keeps bare poles for none', () => {
  assert.match(S.describe(S.STILL(0.1)), /Thayer with the foresail part way up,/);
  assert.match(S.describe(S.STILL(0.4)), /with 2 of 6 sails set \(foresail and mainsail\) and the mizzen part way up,/);
  assert.match(S.describe(S.STILL(0)), /under bare poles/);
});

test('describe() says 1 degree, not 1 degrees', () => {
  assert.match(S.describe({ ...S.rest(1), heel: 1.2 }), /heeled 1\u00a0degree to leeward/);
});
