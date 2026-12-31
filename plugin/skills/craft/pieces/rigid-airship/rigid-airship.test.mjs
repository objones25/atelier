import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('../../../creatures/assets/vehicle-geom.js');
await import('../../../creatures/assets/turntable.js');
await import('./rigid-airship.js');
const C = globalThis.atelierCreature, m = C.rigidAirship;

/* sources */
const DRAWING = 'David Fowler, Detailed technical drawings of LZ 129, https://voyagerglobal.us/wp-content/uploads/2021/08/Hindenburg-LZ-129-Detailed-Technical-Drawings-High-Resolution-by-David-Fowler.pdf';
const SIZE = 'https://www.airships.net/hindenburg/size-speed/';
const DESIGN = 'https://www.airships.net/hindenburg/hindenburg-design-technology/';
const FLIGHT = 'https://www.airships.net/hindenburg/flight-operations-procedures/';
const GAS = 'https://en.wikipedia.org/wiki/Hindenburg-class_airship (total seen as a search result only)';

const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b}`);
const pct = (a, b, what) => near(a, b, Math.abs(b) * 0.03, what);
const bounds = (...meshes) => {
  const out = [0, 1, 2].map(() => [Infinity, -Infinity]);
  for (const mesh of meshes) for (let i = 0; i < mesh.v.length; i += 10) for (let k = 0; k < 3; k++) {
    out[k][0] = Math.min(out[k][0], mesh.v[i + k]); out[k][1] = Math.max(out[k][1], mesh.v[i + k]);
  }
  return out;
};
const points = (mesh) => Array.from({ length: mesh.v.length / 10 }, (_, k) => mesh.v.slice(k * 10, k * 10 + 3));
const station = (x) => x - m.xOf(0);
const run = (state, seconds, held, filled = null, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { state = m.advance(state, 1 / 30, held, filled); each?.(state); }
  return state;
};
const zero = { rudder_deg: 0, elevator_deg: 0 };

test(`hull radius at the rings is the drawing's diameter table (${DRAWING})`, () => {
  for (const [s, d] of [[2, 0], [3.5, 3.8], [20, 15.9], [47, 28], [77, 35.8], [107, 39.7], [140, 41.2], [173, 40.4], [203, 36.4], [233, 22.4], [244.5, 5.9], [247, 0]]) near(m.radiusAt(s), d / 2, 1e-9, `station ${s}`);
});

test(`the built hull is 245 m long, 41.2 m across: fineness 5.95 (${SIZE})`, () => {
  const [x, y, z] = bounds(m.hull(null));
  pct(x[1] - x[0], 245, 'length'); pct(y[1] - y[0], 41.2, 'height'); pct(z[1] - z[0], 41.2, 'breadth');
  pct((x[1] - x[0]) / (y[1] - y[0]), 5.95, 'fineness');
});

test(`36 longitudinals, a vertex at top and at each side (${DRAWING}, ${DESIGN})`, () => {
  const ring = points(m.hull(null)).filter((p) => Math.abs(station(p[0]) - 62) < 1e-6);
  const angles = new Set(ring.map((p) => ((Math.round(Math.atan2(p[2], p[1]) * 180 / Math.PI) % 360) + 360) % 360));
  assert.equal(angles.size, 36);
  for (const a of [0, 90, 180, 270]) assert.ok(angles.has(a), `vertex at ${a}`);
  assert.deepEqual(m.MAIN_RINGS, [20, 33.5, 47, 62, 77, 92, 107, 123.5, 140, 156.5, 173, 188, 203, 218, 233]);
});

test(`cruciform tail, tips 21.8 m out in all four directions, from station 13.8 to 52 (${DRAWING})`, () => {
  const fins = m.fins(), all = [fins, ...Object.values(m.surfaces(zero))];
  const [x, y, z] = bounds(...all);
  near(y[1], 21.8, 0.1, 'top'); near(y[0], -21.6, 0.3, 'bottom'); near(z[1], 21.8, 0.1, 'starboard'); near(z[0], -21.8, 0.1, 'port');
  near(station(x[0]), 13.8, 0.2, 'rudder trailing edge'); near(station(x[1]), 52, 0.3, 'leading edge root');
});

test(`four engine cars: pairs at stations 138.9 and 90.8, rear pair lower, 6.0 m four-blade pushers (${DRAWING}, ${DESIGN})`, () => {
  assert.deepEqual(m.CARS.map((c) => [c.station, c.h, c.z]), [[138.9, -13.5, 20.1], [138.9, -13.5, -20.1], [90.8, -17.6, 14.9], [90.8, -17.6, -14.9]]);
  const p = m.propellers(0);
  let r = 0;
  for (const [x, y, z] of points(p)) if (Math.abs(station(x) - 138.9) < 3 && z > 0) r = Math.max(r, Math.hypot(y + 13.5, z - 20.1));
  pct(2 * r, 6, 'propeller diameter');
  for (const car of m.CARS) {
    const near_ = points(m.cars()).filter((q) => Math.abs(q[2] - car.z) < 1.3 && Math.abs(q[1] - car.h - 0.45) < 1.5 && Math.abs(station(q[0]) - car.station - 3.4) < 3.3);
    assert.ok(near_.length > 20, `a car at ${car.station} ${car.z}`);
  }
});

test(`control car: stations 198.6 to 210.4, 3.8 m wide, bottom 20.7 m and wheel 22.1 m below the axis (${DRAWING})`, () => {
  const [x, y, z] = bounds(m.controlCar());
  near(station(x[0]), 198.6, 0.4, 'aft'); near(station(x[1]), 210.4, 0.4, 'fore');
  pct(z[1] - z[0], 3.8, 'width'); near(y[0], -22.1, 0.15, 'wheel bottom');
});

test(`landmarks of the built mesh within 3%: length to height, engine span, fin top (${DRAWING})`, () => {
  const whole = [m.hull(null), m.fins(), ...Object.values(m.surfaces(zero)), m.cars(), m.controlCar()];
  const [x, y] = bounds(...whole);
  pct((x[1] - x[0]) / (y[1] - y[0]), 245 / (21.8 + 22.1), 'length : height');
  pct(bounds(m.cars())[2][1] * 2, 2 * (20.1 + 1.25), 'breadth over the forward cars');
});

test(`16 gas cells numbered aft to forward, divided at the main rings, 200,000 m3 in all (${DESIGN}, ${GAS})`, () => {
  assert.equal(m.CELLS.length, 16);
  assert.deepEqual(m.CELLS.map((c) => c.from), [3.5, ...m.MAIN_RINGS]);
  assert.deepEqual(m.CELLS.map((c) => c.to), [...m.MAIN_RINGS, 244.5]);
  near(m.CELLS.reduce((s, c) => s + c.volume_m3, 0), 200000, 1);
  [1500, 3700, 6300, 10000, 12700, 14700, 16300, 19200, 20000, 20200, 19900, 17000, 15500, 12700, 8300, 2200]
    .forEach((v, i) => near(m.CELLS[i].volume_m3, v, v * 0.03 + 50, `cell ${i + 1}`));
});

test('filled is 0 to 16 cells, filled from the stern; anything else throws', () => {
  for (const bad of ['', 'x', -1, 16.5, NaN]) assert.throws(() => m.filledOf(bad), RangeError, String(bad));
  assert.equal(m.filledOf('12.5'), 12.5);
  assert.deepEqual([1, 12, 13, 14].map((n) => m.cellFill(12.5, n)), [1, 1, 0.5, 0]);
  assert.equal(m.share(0), 0); near(m.share(16), 1, 1e-9);
  near(m.share(1), m.CELLS[0].volume_m3 / 200000, 1e-9);
});

test('the gas drawn grows forward with filled; a part-full cell has its gas at the top', () => {
  assert.equal(m.gas(0).v.length, 0);
  const front = (f) => station(bounds(m.gas(f))[0][1]);
  near(front(4), 62, 1); near(front(12), 188, 1);
  const half = points(m.gas(8.5)).filter(([x]) => station(x) > 125 && station(x) < 139);
  assert.ok(Math.min(...half.map((p) => p[1])) > -2 && Math.max(...half.map((p) => p[1])) > 15, 'top half');
});

test('the cover is opened right through: stern to bow when filled is set, three bays otherwise, closed seen end-on', () => {
  const open = (mesh, s, side) => !points(mesh).some(([x, y, z]) => Math.abs(station(x) - s) < 2.4 && z * side > 0 && Math.abs(y) < 0.2 * Math.abs(z));
  for (const turn of [0, 180]) for (const side of [1, -1]) assert.ok(open(m.hull(8, turn), 60, side) && open(m.hull(8, turn), 200, side), `turn ${turn} side ${side}`);
  for (const side of [1, -1]) assert.ok(!open(m.hull(8, 66), 60, side) && !open(m.hull(8, -114), 60, side), 'bow and stern on');
  assert.ok(open(m.hull(null, 0), 130, 1) && !open(m.hull(null, 0), 60, 1) && !open(m.hull(null, 0), 200, 1), 'three bays');
});

test('the accent marks the cell being filled and nothing else', () => {
  const accented = (state) => points4(m.scene(state).mesh);
  const points4 = (mesh) => points(mesh).filter((_, k) => mesh.v[k * 10 + 9] === 4);
  const at = accented(m.rest(11.5)).map(([x]) => station(x));
  assert.ok(at.length > 0 && Math.min(...at) >= 172 && Math.max(...at) <= 189, 'cell 12');
  assert.equal(accented(m.rest(null)).length, 0);
  assert.equal(accented(m.rest(0)).length, 0);
  for (const full of [12, 16]) assert.equal(accented(m.rest(full)).length, 0, `${full} full cells, none filling`);
});

test(`propellers: 675 rpm, drawn at 2 rev/s, four blades each (${DESIGN})`, () => {
  assert.equal(m.PROP.rpm, 675); assert.equal(m.PROP.shown_rps, 2); assert.equal(m.PROP.n, 4);
  assert.notDeepEqual(m.propellers(0.05).v, m.propellers(0).v);
  /* a quarter turn of four blades puts a blade where each one was */
  const key = (t) => points(m.propellers(t)).map((p) => p.map((c) => c.toFixed(4)).join()).sort();
  assert.deepEqual(key(0.125), key(0));
});

test('positive rudder moves the trailing edge to starboard, positive elevator moves it up', () => {
  const mean = (mesh, k) => points(mesh).reduce((s, p) => s + p[k], 0) / (mesh.v.length / 10);
  const a = m.surfaces(zero), b = m.surfaces({ rudder_deg: 15, elevator_deg: 15 });
  for (const name of ['rudder_top', 'rudder_bottom']) assert.ok(mean(b[name], 2) > mean(a[name], 2) + 0.3, name);
  for (const name of ['elevator_port', 'elevator_starboard']) assert.ok(mean(b[name], 1) > mean(a[name], 1) + 0.3, name);
});

test(`rudder and elevator stop at 20 degrees; pitch drifts no more than half a degree with the elevator against it (${FLIGHT})`, () => {
  let against = 0, ticks = 0;
  const seen = (s) => {
    assert.ok(Math.abs(s.rudder_deg) <= 20 && Math.abs(s.elevator_deg) <= 20);
    assert.ok(Math.abs(s.pitch_deg) <= 0.51, `pitch ${s.pitch_deg}`);
    if (Math.abs(s.pitch_deg) > 0.25) { ticks++; if (s.pitch_deg * s.elevator_deg < 0) against++; }
  };
  run(run(m.rest(null), 40, true, null, seen), 60, false, null, seen);
  assert.ok(ticks > 0 && against / ticks > 0.9);
});

test('the rudders move first and the ship answers slowly, at no more than 1 degree a second (design value)', () => {
  const early = run(m.rest(null), 1.5, true);
  assert.ok(early.rudder_deg < -8, `rudder ${early.rudder_deg}`);
  assert.ok(Math.abs(early.heading_deg) < 0.6, `heading ${early.heading_deg}`);
  let most = 0, last = early.heading_deg, swung = 0;
  run(early, 60, false, null, (s) => {
    most = Math.max(most, Math.abs(s.heading_deg - last) * 30); last = s.heading_deg; swung = Math.min(swung, s.heading_deg);
  });
  assert.ok(most <= 1.001 && most > 0.6, `rate ${most}`);
  assert.ok(swung < -8 && swung > -20, `swung ${swung}`);
});

test('a turn once started goes out to port and comes back without the pointer', () => {
  const s = run(run(m.rest(null), 1, true), 80, false);
  assert.equal(s.mode, 'cruise');
  near(s.heading_deg, 0, 1, 'heading'); near(s.rudder_deg, 0, 3, 'rudder');
});

test('a new filled value eases in over a few seconds', () => {
  const s = run(m.rest(2), 0.5, false, 10);
  assert.ok(s.filled > 2 && s.filled < 10);
  assert.equal(run(s, 5, false, 10).filled, 10);
});

test('the still shows the turn: rudder over, the ship not yet round', () => {
  const s = m.still(12);
  assert.ok(Math.abs(s.rudder_deg) >= 15 && Math.abs(s.heading_deg) < 10 && s.filled === 12);
});

test('every vertex of every moment stays in the picture from every side, finite and within budget', () => {
  const RAD = Math.PI / 180;
  const inside = (state, turn) => {
    const { mesh, view } = m.scene(state, turn);
    const yaw = (view.yaw + turn) * RAD, pitch = view.pitch * RAD;
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)];
    let vertices = 0;
    for (const part of [mesh]) {
      vertices += part.v.length / 10;
      for (let i = 0; i < part.v.length; i += 10) {
        const d = [0, 1, 2].map((k) => part.v[i + k] - view.at[k]);
        for (const [axis, span] of [[right, view.span[0]], [up, view.span[1]]]) {
          const at = d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2];
          assert.ok(Math.abs(at) <= span / 2, `turn ${turn}: ${at} outside ${span / 2}`);
        }
      }
      assert.ok(part.v.every(Number.isFinite));
    }
    assert.ok(vertices < 60000, `${vertices} vertices`);
  };
  for (let turn = -180; turn < 180; turn += 15) inside(m.rest(9), turn);
  let state = m.rest(16), tick = 0;
  run(state, 70, true, 16, (s) => { if (++tick % 90 === 0) { inside(s, 0); inside(s, 180); } });
});

test('the ship fills most of the width at rest', () => {
  const { mesh, view } = m.scene(m.rest(null), 0), yaw = view.yaw * Math.PI / 180;
  const at = points(mesh).map(([x, , z]) => x * Math.cos(yaw) - z * Math.sin(yaw));
  assert.ok((Math.max(...at) - Math.min(...at)) / view.span[0] > 0.85);
});

test('a frame leaves the cached parts as they were', () => {
  const before = m.fins().v.slice(), hull = m.hull(9, 0).v.slice();
  m.scene(run(m.rest(9), 5, true, 9));
  assert.deepEqual(m.fins().v, before); assert.deepEqual(m.hull(9, 0).v, hull);
});

test('describe() says the cells, the share of gas, the controls, the side and both propeller rates', () => {
  const still = m.describe(m.rest(12), 0);
  for (const want of [/LZ 129/, /12 of 16 gas cells filled, from the stern forward/, /81\u00a0percent of the gas/, /675\u00a0rpm/, /120\u00a0rpm/, /starboard/]) assert.match(still, want);
  assert.match(m.describe(m.rest(null), 180), /port/);
  assert.match(m.describe(run(m.rest(null), 3, true), 0), /rudders to port/i);
});

test('the side names follow the bearing', () => {
  assert.equal(m.SIDES.length, 8);
  assert.equal(m.SIDES[0], 'starboard'); assert.equal(m.SIDES[2], 'bow'); assert.equal(m.SIDES[4], 'port'); assert.equal(m.SIDES[6], 'stern');
});

test('seen end-on the frame draws in, smoothly, and stays wide from the side', () => {
  const tall = (turn) => { const v = m.scene(m.rest(9), turn).view; return v.span[1]; };
  const rest_ = tall(0);
  for (const turn of [66, -114]) assert.ok(tall(turn) < rest_ * 0.82, `turn ${turn}: ${tall(turn)}`);
  assert.equal(tall(-24), rest_); assert.equal(tall(156), rest_);
  for (let turn = -180; turn < 180; turn += 2) assert.ok(Math.abs(tall(turn + 2) - tall(turn)) < rest_ * 0.05, `jump at ${turn}`);
});

/* the stroke coverage creature-base lays on unshadowed metal of a given normal, on paper (flip 0) and in white line */
const coverage = (mesh, k, turn, flip) => {
  const light = m.lightAt(turn), n = mesh.v.slice(k * 10 + 3, k * 10 + 6);
  const ndl = n[0] * light[0] + n[1] * light[1] + n[2] * light[2];
  const bright = 0.18 + 0.8 * Math.min(1, Math.max(0, ndl * 0.6 + 0.42)) ** 1.2;
  return Math.min(0.93, flip ? bright * bright * 0.75 : (1 - bright) * 0.95);
};
const covers = (mesh, turn, flip) => Array.from({ length: mesh.v.length / 10 }, (_, k) => k)
  .filter((k) => mesh.v[k * 10 + 9] !== 11).map((k) => coverage(mesh, k, turn, flip));
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

test('a full bag is inked in the foreground colour, on paper and in white line, so it stands off an empty bay', () => {
  for (const flip of [0, 1]) {
    const c = covers(m.gas(6, 0, flip), 0, flip);
    assert.ok(mean(c) > 0.45, `flip ${flip}: ${mean(c)}`);
    /* and a highlight: paper shows through on paper, the strokes gather in white line */
    assert.ok(flip ? Math.max(...c) > 0.68 : Math.min(...c) < 0.3, `highlight, flip ${flip}`);
  }
});

test('a bag bulges between its rings and hangs in folds below', () => {
  const at = (s0, s1, low) => points(m.gas(6)).filter(([x, y, z]) => station(x) > s0 && station(x) < s1 && (low ? y < -Math.abs(z) * 2 : y > 0));
  const radius = (list) => Math.max(...list.map(([, y, z]) => Math.hypot(y, z)));
  assert.ok(radius(at(68, 71)) / m.radiusAt(69.5) - radius(at(62, 63.5)) / m.radiusAt(62.7) > 0.1, 'bulge');
  const bottom = at(68, 71, true).map(([, y, z]) => Math.hypot(y, z));
  assert.ok(Math.max(...bottom) - Math.min(...bottom) > 0.6, 'folds');
});

test('a rudder put over darkens against its fin, and stands clear of it at the hinge', () => {
  for (const flip of [0, 1]) {
    const tone = (deg) => mean(covers(m.surfaces({ rudder_deg: deg, elevator_deg: 0 }, 0, flip).rudder_top, 0, flip));
    assert.ok(tone(-20) - tone(0) > 0.3, `flip ${flip}: ${tone(0)} to ${tone(-20)}`);
  }
  const aft = points(m.surfaces(zero).rudder_top).filter((_, k) => m.surfaces(zero).rudder_top.v[k * 10 + 9] !== 11);
  assert.ok(Math.max(...aft.map(([x]) => station(x))) <= 19.3, 'a gap of 0.7 m before station 20');
});

test('the rudders are hard over and held before the ship begins to answer', () => {
  const s = run(m.rest(null), 5, true);
  assert.ok(s.rudder_deg <= -19.9, `rudder ${s.rudder_deg}`);
  assert.ok(Math.abs(s.heading_deg) < 0.05, `heading ${s.heading_deg}`);
  assert.match(m.describe(s), /not yet answering/);
});

test('toward bow-on and stern-on the cover closes by degrees, and its lines thin', () => {
  const area = (turn) => {
    const g = m.hull(8, turn);
    let a = 0;
    for (let i = 0; i < g.i.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => g.v.slice(g.i[i + k] * 10, g.i[i + k] * 10 + 3));
      const u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
      a += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    }
    return a;
  };
  const open = area(-24), closed = area(66);
  for (let turn = -180; turn < 180; turn += 3) assert.ok(Math.abs(area(turn + 3) - area(turn)) < (closed - open) * 0.2, `snaps at ${turn}`);
  const weight = (turn) => mean(m.frame(8, turn).v.filter((_, i) => i % 10 === 8));
  assert.ok(weight(66) < weight(-24) * 0.6, `${weight(66)} against ${weight(-24)}`);
});

test('on a narrow drawing the engine cars are solid marks and the seams are fewer', () => {
  const solid = (fine) => {
    const { mesh } = m.scene(m.rest(12), 0, fine);
    return points(mesh).filter(([x, y, z], k) => mesh.v[k * 10 + 9] === 11 && mesh.v[k * 10 + 8] === 0 && Math.abs(Math.abs(z) - 20.1) < 1.6 && Math.abs(y + 13) < 1.8 && station(x) > 139 && station(x) < 146).length;
  };
  assert.ok(solid(false) > 50 && solid(true) === 0, `${solid(false)} and ${solid(true)}`);
  assert.ok(m.frame(12, 0, false).v.length < m.frame(12, 0, true).v.length * 0.6);
});

test('the slack low on a bag is pleated: the tone turns dark and light along the bay', () => {
  for (const flip of [0, 1]) {
    const mesh = m.gas(6, 0, flip), seen = new Map();
    points(mesh).forEach(([x, y, z], k) => {
      const s = station(x);
      if (mesh.v[k * 10 + 9] !== 11 && s > 63 && s < 76 && z > 0 && Math.abs(Math.atan2(z, y) * 180 / Math.PI - 120) < 1) seen.set(s.toFixed(2), coverage(mesh, k, 0, flip));
    });
    const tones = [...seen].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const turns = tones.slice(2).filter((v, i) => (v - tones[i + 1]) * (tones[i + 1] - tones[i]) < 0).length;
    assert.ok(turns >= 4, `flip ${flip}: ${turns} turns in ${tones.length}`);
  }
});

test('end-on the cover is inked more lightly than from the side, on paper and in white line', () => {
  for (const flip of [0, 1]) {
    const ink_share = (turn) => mean(covers(m.hull(8, turn, true, flip), turn, flip));
    assert.ok(ink_share(66) < ink_share(-24) * 0.8, `flip ${flip}: ${ink_share(66)} against ${ink_share(-24)}`);
  }
});

test('on paper a full bag has a bare lit shoulder, evenly pitched lines and a shaded belly', () => {
  const mesh = m.gas(8, 0, 0), stations = new Map();
  points(mesh).forEach(([x, y, z], k) => {
    const s = station(x), a = Math.atan2(z, y) * 180 / Math.PI;
    if (mesh.v[k * 10 + 9] === 11 || s < 80 || s > 90 || a < 40 || a > 130) return;
    if (!stations.has(s.toFixed(2))) stations.set(s.toFixed(2), []);
    stations.get(s.toFixed(2)).push({ a, y, v: mesh.v[k * 10 + 7], cover: coverage(mesh, k, 0, 0) });
  });
  const rates = [], shoulder = [], belly = [];
  for (const column of stations.values()) {
    column.sort((p, q) => p.a - q.a);
    for (let i = 1; i < column.length; i++) rates.push((column[i].v - column[i - 1].v) / (column[i].y - column[i - 1].y));
    shoulder.push(...column.filter((p) => p.a > 44 && p.a < 62).map((p) => p.cover));
    belly.push(...column.filter((p) => p.a > 118).map((p) => p.cover));
  }
  assert.ok(Math.min(...rates) > 0 && Math.max(...rates) / Math.min(...rates) < 2.5, `pitch ${Math.min(...rates)} to ${Math.max(...rates)}`);
  assert.ok(Math.min(...shoulder) < 0.12, `shoulder ${Math.min(...shoulder)}`);
  assert.ok(mean(belly) - mean(shoulder) > 0.4, `${mean(shoulder)} to ${mean(belly)}`);
});

test('a frame is written into the arrays of the one before, and reads the same as a fresh one', () => {
  const into = { v: [], i: [] }, later = run(m.rest(12), 2, true);
  const first = m.scene(m.rest(16), 0, true, 0, into).mesh;
  assert.equal(first.v, into.v); assert.equal(first.i, into.i);
  const again = m.scene(later, 0, true, 0, into).mesh, fresh = m.scene(later).mesh;
  assert.equal(again.v, first.v);
  assert.deepEqual(again.v, fresh.v); assert.deepEqual(again.i, fresh.i);
});

test('two ships that differ in gas, side and size keep their own cover: neither rebuilds for the other', () => {
  const C_ = globalThis.atelierCreature, a = C_.createMesh(), b = C_.createMesh();
  m.scene(m.rest(12), 0, true, 0, a);
  const kept = a.shell;
  m.scene(m.rest(null), 45, false, 1, b);
  m.scene(m.rest(12), 0, true, 0, a);
  assert.ok(kept && a.shell === kept && b.shell !== kept);
});

test('after the still, motion resumes as a cruise: no turn until asked', () => {
  run(m.still(), 60, false, null, (s) => assert.equal(s.mode, 'cruise'));
  near(run(m.still(), 60, false).heading_deg, 0, 1, 'heading');
});

test('seen bow-on or stern-on the cover is closed, and describe() does not say it is opened', () => {
  for (const turn of [66, -114]) {
    assert.doesNotMatch(m.describe(m.rest(null), turn), /opened/);
    assert.match(m.describe(m.rest(null), turn), /cover shows no opening/);
  }
  assert.match(m.describe(m.rest(null), 0), /opened over three/);
});
