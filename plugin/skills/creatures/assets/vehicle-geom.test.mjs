import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./creature-geom.js');
await import('./machine-geom.js');
await import('./vehicle-geom.js');
const C = globalThis.atelierCreature;
const { createMesh, turn, spar, loftHull, foil, flap, ramLength, ramAngle, ram, line, propeller, sea } = C;
const { sub, dot, cross, len, norm } = C.v;

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const vert = (m, k) => ({ p: m.v.slice(k * 10, k * 10 + 3), n: m.v.slice(k * 10 + 3, k * 10 + 6), u: m.v[k * 10 + 6], mat: m.v[k * 10 + 9] });
const used = (m) => [...new Set(m.i)].map((k) => vert(m, k));
const bounds = (m) => [0, 1, 2].map((j) => { const x = used(m).map((q) => q.p[j]); return [Math.min(...x), Math.max(...x)]; });
const sound = (m, limit = 1e4) => {
  assert.ok(m.i.length > 0 && m.i.length % 3 === 0, 'empty mesh');
  assert.ok(m.v.every((x) => Number.isFinite(x) && Math.abs(x) < limit), 'a number is not finite or is huge');
  assert.ok(Math.max(...m.i) < m.v.length / 10);
  for (const { n } of used(m)) near(len(n), 1);
};
/* a closed solid wound and shaded outward has a positive volume, and every face agrees with its vertex normals */
const outward = (m) => {
  let volume = 0;
  for (let t = 0; t < m.i.length; t += 3) {
    const [a, b, c] = m.i.slice(t, t + 3).map((k) => vert(m, k));
    const face = cross(sub(b.p, a.p), sub(c.p, a.p));
    volume += dot(a.p, cross(b.p, c.p)) / 6;
    if (len(face) > 1e-6) for (const q of [a, b, c]) assert.ok(dot(norm(face), q.n) > -0.2, `a normal points in at ${q.p}`);
  }
  assert.ok(volume > 0, `volume ${volume}`);
  return volume;
};

const TABLE = [
  { x: -10, half: [[1.5, 0], [1.8, 1.2], [2.5, 2], [4, 2.2, true]] },
  { x: 0, half: [[0, 0], [0.4, 2.4], [2, 3], [3.5, 3, true]] },
  { x: 10, half: [[0, 0], [1.5, 0], [3, 0], [4.2, 0, true]] },
];

test('loftHull from half-breadths: closed, outward, mirrored, plumb stem, flat transom, deck edge kept sharp', () => {
  const m = loftHull(createMesh(), TABLE);
  sound(m);
  outward(m);
  const [x, y, z] = bounds(m);
  near(x[0], -10); near(x[1], 10); near(y[0], 0); near(y[1], 4.2); near(z[0], -3); near(z[1], 3);
  const vs = used(m);
  assert.ok(vs.filter((q) => q.p[0] === 10).every((q) => q.p[2] === 0), 'the stem has no width');
  assert.ok(vs.some((q) => q.p[0] === -10 && q.n[0] === -1), 'the transom is a flat face facing aft');
  assert.ok(vs.some((q) => q.n[1] > 0.99), 'a deck faces up');
  const edge = vs.filter((q) => q.p[0] === 0 && q.p[1] === 3.5 && q.p[2] === 3).map((q) => q.n);
  assert.ok(edge.some((n) => n[1] > 0.9) && edge.some((n) => n[2] > 0.9), 'deck edge has a deck normal and a side normal');
  for (const q of vs) if (Math.abs(q.n[0]) < 0.9) near(q.u, q.p[0], 1e-9); /* strokes run lengthwise: u is metres along, caps apart */
});

test('loftHull from ellipses: a tail cone and nose closed to points, smooth over the top', () => {
  const m = loftHull(createMesh(), [{ x: -5, y: 1, ry: 0, rz: 0 }, { x: 0, y: 1, ry: 1, rz: 2 }, { x: 5, y: 1, ry: 0, rz: 0 }], { rows: 17 });
  sound(m);
  const volume = outward(m);
  assert.ok(volume > 0.5 * (2 / 3) * Math.PI * 2 * 10 * 0.9 && volume < 4 / 3 * Math.PI * 5 * 2 * 1.01);
  for (const q of used(m)) if (Math.abs(q.p[2]) < 1e-9) near(q.n[2], 0);
});

test('loftHull refuses bad station tables', () => {
  assert.throws(() => loftHull(createMesh(), [TABLE[0]]), RangeError);
  assert.throws(() => loftHull(createMesh(), [TABLE[1], TABLE[0]]), /increas/);
  assert.throws(() => loftHull(createMesh(), [TABLE[0], { x: 0, half: [[0, 0], [1, 1]] }]), /same number/);
  assert.throws(() => loftHull(createMesh(), [TABLE[0], { x: 0, half: [[0, 0], [1, -1], [2, 1], [3, 1]] }]), RangeError);
  assert.throws(() => loftHull(createMesh(), [TABLE[0], { x: 0 }]), RangeError);
});

const WING = [{ at: [0, 2, 0], chord: 1.6, camber: 0.04 }, { at: [-0.2, 2.1, 5], chord: 1.1, camber: 0.04 }];
const mirror = (s) => s.map((q) => ({ ...q, at: [q.at[0], q.at[1], -q.at[2]] }));

test('foil: closed and outward on either side of the craft, camber up, trailing edge sharp', () => {
  for (const stations of [WING, mirror(WING)]) {
    const m = foil(createMesh(), stations);
    sound(m);
    outward(m);
    const root = used(m).filter((q) => q.p[2] === 0);
    const xs = root.map((q) => q.p[0]);
    near(Math.max(...xs), 0, 1e-9); near(Math.min(...xs), -1.6, 1e-9);
    const ys = root.map((q) => q.p[1]);
    assert.ok(Math.max(...ys) - 2 > 2 - Math.min(...ys), 'camber lifts the section');
    const tail = root.filter((q) => Math.abs(q.p[0] + 1.6) < 1e-9);
    for (const q of tail) near(q.p[1], tail[0].p[1], 1e-9);
  }
  const fin = foil(createMesh(), [{ at: [0, 1, 0], chord: 2 }, { at: [-1, 3, 0], chord: 1 }]);
  outward(fin);
  const [, , z] = bounds(fin);
  near(z[0], -z[1], 1e-9);
});

test('foil: twist raises the leading edge; chord from..to cuts a slice', () => {
  const t = foil(createMesh(), [{ at: [0, 0, 0], chord: 1, twist: 10 }, { at: [0, 0, 3], chord: 1, twist: 10 }]);
  const tail = used(t).reduce((a, b) => b.p[0] < a.p[0] ? b : a);
  near(tail.p[1], -Math.sin(10 * Math.PI / 180), 1e-6);
  const front = foil(createMesh(), WING, { to: 0.7 });
  outward(front);
  assert.ok(Math.min(...used(front).filter((q) => q.p[2] === 0).map((q) => q.p[0])) > -1.6 * 0.7 - 1e-9);
  assert.throws(() => foil(createMesh(), WING, { from: 0.5, to: 0.5 }), RangeError);
  assert.throws(() => foil(createMesh(), [WING[0]]), RangeError);
  assert.throws(() => foil(createMesh(), [WING[0], { at: [0, 0, 1], chord: -1 }]), RangeError);
});

const FLAT = [{ at: [0, 2, 0], chord: 1.6 }, { at: [-0.2, 2, 5], chord: 1.1 }];
test('flap: turns about its hinge line, + is trailing edge down on both wings, leaves a gap, keeps its limits', () => {
  const opt = { at: 0.7, limit: [-15, 30] };
  for (const stations of [FLAT, mirror(FLAT)]) {
    const rest = flap(createMesh(), stations, { ...opt, angle: 0 });
    const down = flap(createMesh(), stations, { ...opt, angle: 30 });
    sound(down);
    outward(down);
    assert.ok(bounds(down)[1][0] < bounds(rest)[1][0] - 0.1, 'trailing edge went down');
    assert.ok(Math.max(...used(rest).filter((q) => q.p[2] === 0).map((q) => q.p[0])) < -0.7 * 1.6 - 0.01, 'a gap behind the hinge');
    /* every point keeps its distance from the hinge line: a rotation, not a shear */
    const a = [-0.7 * 1.6, 2, 0], b = [-0.2 - 0.7 * 1.1, 2, stations[1].at[2]], h = norm(sub(b, a));
    const off = (q) => len(cross(sub(q.p, a), h));
    used(rest).forEach((q, i) => near(off(used(down)[i]), off(q), 1e-9));
  }
  assert.throws(() => flap(createMesh(), FLAT, { ...opt, angle: 31 }), RangeError);
  assert.throws(() => flap(createMesh(), FLAT, { ...opt, angle: -16 }), RangeError);
  assert.throws(() => flap(createMesh(), FLAT, { at: 0.7, angle: 0 }), RangeError);
});

test('ramLength and ramAngle are the law of cosines and undo each other', () => {
  near(ramLength(3, 4, 90), 5);
  near(ramAngle(3, 4, 5), 90);
  /* an excavator boom ram: arms 0.85 and 2.40 m, 35 to 129 degrees, is 1.77 to 3.01 m */
  near(ramLength(0.85, 2.4, 35), 1.77, 0.01);
  near(ramLength(0.85, 2.4, 129), 3.01, 0.01);
  for (let g = 1; g < 180; g += 7) near(ramAngle(0.87, 3, ramLength(0.87, 3, g)), g, 1e-6);
  assert.throws(() => ramLength(0, 1, 90), RangeError);
  assert.throws(() => ramLength(1, 1, 181), RangeError);
  assert.throws(() => ramAngle(1, 1, 3), RangeError);
});

test('ram: barrel and rod join the pins at any length within the stroke, and throw beyond it', () => {
  const opt = { closed_m: 1.77, stroke_m: 1.26, bore_m: 0.12 };
  const lengths = new Set();
  for (const L of [1.77, 2.4, 3.03]) {
    const q = [L * 0.6, L * 0.8, 0], m = ram(createMesh(), [0, 0, 0], q, opt);
    sound(m);
    const along = used(m).map((v) => dot(v.p, norm(q)));
    assert.ok(Math.max(...along) < L + 0.12 && Math.min(...along) > -0.12, 'nothing runs past the eyes');
    lengths.add(Math.max(...along) - L);
    assert.equal(m.v.length, ram(createMesh(), [0, 0, 0], q, opt).v.length);
  }
  assert.throws(() => ram(createMesh(), [0, 0, 0], [1.7, 0, 0], opt), RangeError);
  assert.throws(() => ram(createMesh(), [0, 0, 0], [3.04, 0, 0], opt), RangeError);
  assert.throws(() => ram(createMesh(), [0, 0, 0], [2, 0, 0], { ...opt, stroke_m: 2 }), /stroke/);
});

test('spar: a capped round strut between two points, tapering', () => {
  const m = spar(createMesh(), [1, 1, 1], [1, 5, 4], 0.3, 0.1);
  sound(m);
  const axis = norm([0, 4, 3]);
  for (const q of used(m)) {
    const d = sub(q.p, [1, 1, 1]), off = sub(d, axis.map((x) => x * dot(d, axis)));
    assert.ok(dot(q.n, off) > -1e-9, 'a normal points in');
    assert.ok(dot(d, axis) > -1e-9 && dot(d, axis) < 5 + 1e-9 && len(off) < 0.3 + 1e-9);
  }
  assert.throws(() => spar(createMesh(), [0, 0, 0], [0, 0, 0], 0.1), RangeError);
});

test('turn: rotates vertices and normals about a line, from a vertex on', () => {
  const m = C.box(createMesh(), { at: [2, 0, 0], size: [1, 1, 1] });
  turn(m, [0, 0, 0], [0, 1, 0], 90);
  near(bounds(m)[2][0], -2.5);
  sound(m);
  const before = m.v.slice();
  turn(m, [0, 0, 0], [1, 0, 0], 45, m.v.length / 10);
  assert.deepEqual(m.v, before);
});

test('line: ink, never thinner than a pixel, sagging by what is asked', () => {
  const thin = line(createMesh(), [0, 5, 0], [10, 5, 0], { r: 0.001, pixel_m: 0.1 });
  sound(thin);
  near(bounds(thin)[2][1] - bounds(thin)[2][0], 0.1, 1e-9);
  assert.ok(used(thin).every((q) => q.mat === 11));
  const slack = line(createMesh(), [0, 5, 0], [10, 5, 0], { sag_m: 1, r: 0.02 });
  near(bounds(slack)[1][0], 4, 0.05);
  assert.throws(() => line(createMesh(), [0, 0, 0], [0, 0, 0]), RangeError);
});

test('propeller: n blades, turned at displayRate, never past its radius', () => {
  const opt = { at: [1, 2, 3], n: 2, d: 1.9, chord: 0.14, rps: 40 };
  const m = propeller(createMesh(), { ...opt, t_s: 0 });
  sound(m);
  for (const q of used(m)) assert.ok(Math.hypot(q.p[1] - 2, q.p[2] - 3) < 0.95 + 0.14 && Math.abs(q.p[0] - 1) < 0.2);
  /* 40 rev/s on 2 blades is drawn at 6: a sixth of a second is one turn */
  const later = propeller(createMesh(), { ...opt, t_s: 1 / 6 });
  later.v.forEach((x, i) => near(x, m.v[i], 1e-9));
  const half = propeller(createMesh(), { ...opt, t_s: 1 / 24 });
  assert.ok(half.v.some((x, i) => Math.abs(x - m.v[i]) > 0.1));
  assert.throws(() => propeller(createMesh(), { ...opt, n: 0, t_s: 0 }), RangeError);
});

/* deep water: https://en.wikipedia.org/wiki/Dispersion_(water_waves) */
test('sea: a single swell has wavelength gT^2/2pi and phase speed gT/2pi', () => {
  for (const T of [4, 6, 8, 10]) {
    const s = sea({ T_s: T, height_m: 1, chop: 0 }), L = 9.81 * T * T / (2 * Math.PI), c = 9.81 * T / (2 * Math.PI);
    for (let x = -20; x < 20; x += 3.7) {
      near(s.height(x + L, 0, 0), s.height(x, 0, 0), 1e-9);
      near(s.height(x + c * 1.3, 0, 1.3), s.height(x, 0, 0), 1e-9);
      assert.ok(Math.abs(s.height(x, 4, 2)) <= 0.5 + 1e-9);
    }
    near(s.height(0, 0, T), s.height(0, 0, 0), 1e-9);
  }
  assert.throws(() => sea({ T_s: 0, height_m: 1 }), RangeError);
  assert.throws(() => sea({ T_s: 6, height_m: -1 }), RangeError);
  assert.throws(() => sea({ T_s: 6, height_m: 1, speed_ms: 3 }), /hull/);
});

test('sea.ride: heave is the mean of bow and stern, pitch their difference over the length', () => {
  const hull = { stern: -20, bow: 20, half: 5 }, s = sea({ T_s: 6, height_m: 1.2, hull });
  for (let t = 0; t < 12; t += 0.7) {
    const b = s.height(20, 0, t), a = s.height(-20, 0, t), r = s.ride(t);
    near(r.heave_m, (a + b) / 2); near(r.pitch_deg, Math.atan2(b - a, 40) * 180 / Math.PI);
  }
  assert.throws(() => sea({ T_s: 6, height_m: 1 }).ride(0), /hull/);
});

/* https://en.wikipedia.org/wiki/Kelvin_wake_pattern */
test('sea wake: inside arcsin(1/3) of the stern, crests every 2 pi v^2 / g, fading aft', () => {
  const v = 4, L = 2 * Math.PI * v * v / 9.81, s = sea({ T_s: 6, height_m: 0, speed_ms: v, hull: { stern: -10, bow: 10, half: 3 } });
  for (const behind of [L, 2 * L, 3 * L]) {
    const x = -10 - behind, edge = behind / Math.sqrt(8);
    assert.ok(s.height(x, 0, 0) > 0, 'a crest every wavelength');
    assert.ok(s.height(x - L / 2, 0, 0) < 0, 'a trough between');
    assert.ok(s.height(x, edge * 0.8, 0) !== 0);
    near(s.height(x, edge + 3.1, 0), 0);
    near(s.height(x, -edge - 3.1, 0), 0);
    assert.ok(s.height(x - L, 0, 0) < s.height(x, 0, 0), 'fading');
  }
});

test('sea.cut: nothing is left below the water, at any heel, and a dived hull is gone', () => {
  const s = sea({ T_s: 6, height_m: 1.5, hull: { stern: -10, bow: 10, half: 3 } });
  const stations = [-10, -7, -4, -1, 2, 5, 8, 10].map((x) => ({ x, y: 1, ry: x === 10 ? 0 : 2.5, rz: x === 10 ? 0 : 3 }));
  for (const roll of [0, 8, 15]) for (let t = 0; t < 6; t += 1.1) {
    const m = loftHull(createMesh(), stations);
    turn(m, [0, 0, 0], [1, 0, 0], roll);
    s.cut(m, t);
    sound(m);
    for (const q of used(m)) assert.ok(q.p[1] >= s.height(q.p[0], q.p[2], t) - 0.06, `below water by ${s.height(q.p[0], q.p[2], t) - q.p[1]}`);
  }
  const sunk = loftHull(createMesh(), stations);
  for (let i = 1; i < sunk.v.length; i += 10) sunk.v[i] -= 20;
  assert.equal(s.cut(sunk, 0).i.length, 0);
  const dry = loftHull(createMesh(), stations);
  for (let i = 1; i < dry.v.length; i += 10) dry.v[i] += 20;
  const n = dry.i.length;
  assert.equal(s.cut(dry, 0).i.length, n);
});

test('sea.draw: ink on the surface, inside the frame, bounded, moving smoothly', () => {
  const view = { yaw: 25, pitch: 10, at: [0, 6, 0], span: [70, 36] };
  const s = sea({ T_s: 6, height_m: 1, speed_ms: 4, hull: { stern: -22, bow: 22, half: 5 } });
  const right = [Math.cos(25 * Math.PI / 180), 0, -Math.sin(25 * Math.PI / 180)];
  const a = s.draw(3, { view, pixel_m: 0.1 });
  sound(a);
  assert.ok(a.v.length / 10 > 500 && a.v.length / 10 < 12000, `${a.v.length / 10} vertices`);
  for (const q of used(a)) {
    assert.equal(q.mat, 11);
    near(q.p[1], s.height(q.p[0], q.p[2], 3), 0.25);
    assert.ok(Math.abs(dot(q.p, right)) <= 35 + 1e-6, `off the frame at ${q.p}`);
  }
  assert.deepEqual(s.draw(3, { view, pixel_m: 0.1 }).v, a.v);
  /* no popping: a frame later the ink's area has barely changed */
  const ink = (m) => { let sum = 0; for (let t = 0; t < m.i.length; t += 3) { const [p, q, r] = m.i.slice(t, t + 3).map((k) => vert(m, k).p); sum += len(cross(sub(q, p), sub(r, p))) / 2; } return sum; };
  let last = ink(a);
  for (let f = 1; f <= 120; f++) {
    const now = ink(s.draw(3 + f / 60, { view, pixel_m: 0.1 }));
    assert.ok(Math.abs(now - last) / last < 0.03, `frame ${f} jumps from ${last} to ${now}`);
    last = now;
  }
  /* a dived hull: no reflection and no foam */
  const bare = s.draw(3, { view, pixel_m: 0.1, image: 0, foam: 0 });
  assert.ok(ink(bare) < ink(a) * 0.95 && bare.i.length < a.i.length);
  assert.throws(() => s.draw(0, { view: { ...view, pitch: 0 }, pixel_m: 0.1 }), RangeError);
  assert.throws(() => s.draw(0, { view }), RangeError);
});

/* the schooner's wake, seen from her own camera: stroke half widths summed by distance off the near arm */
const WAKE = { T_s: 6, height_m: 0.9, speed_ms: 4, hull: { stern: -23.6, bow: 22.9, half: 5.5 } };
const SEEN = { view: { yaw: 31, pitch: 15, at: [-5, 13, 0], span: [80, 43] }, pixel_m: 0.07 };
const inkOff = (m, from, to) => {
  let sum = 0;
  for (let k = 0; k < m.v.length; k += 10) {
    const d = WAKE.hull.bow - m.v[k], off = Math.abs(m.v[k + 2] - (WAKE.hull.half * 0.2 + d / Math.sqrt(8)));
    if (d > 15 && d < 55 && off >= from && off < to) sum += Math.abs(m.v[k + 8]);
  }
  return sum;
};

test('sea: arms set the V apart, more ink along each arm and less beside it, and are off unless asked', () => {
  const plain = sea(WAKE).draw(3, SEEN), marked = sea(WAKE).draw(3, { ...SEEN, arms: 1 });
  assert.deepEqual(sea(WAKE).draw(3, { ...SEEN, arms: 0, weight: 1 }), plain);
  assert.ok(inkOff(marked, 0, 0.8) > 1.3 * inkOff(plain, 0, 0.8), `${inkOff(marked, 0, 0.8)} on the arm against ${inkOff(plain, 0, 0.8)}`);
  assert.ok(inkOff(marked, 1.5, 3) < 0.6 * inkOff(plain, 1.5, 3), `${inkOff(marked, 1.5, 3)} beside it against ${inkOff(plain, 1.5, 3)}`);
});

test('sea: weight thins every stroke for a small drawing', () => {
  const plain = sea(WAKE).draw(3, SEEN), light = sea(WAKE).draw(3, { ...SEEN, weight: 0.5 });
  assert.equal(light.v.length, plain.v.length);
  for (let k = 8; k < plain.v.length; k += 10) near(light.v[k], plain.v[k] * 0.5);
});

test('sea.cut: an edge starting just above the highest water is cut where one starting just below it is', () => {
  const s = sea({ T_s: 6, height_m: 0.9 }), highest = 0.45 * (1 + 0.36 + 0.24);
  const at = (y) => {
    const mesh = createMesh();
    for (const p of [[0, y, 0], [10, -5, 0], [10, -5, 1]]) mesh.v.push(...p, 0, 0, 1, 0, 0, 1, 25);
    mesh.i.push(0, 1, 2);
    s.cut(mesh, 0);
    return Math.max(...mesh.i.filter((k) => k > 2 && mesh.v[k * 10 + 2] === 0).map((k) => mesh.v[k * 10]));
  };
  const over = at(highest + 0.001), under = at(highest - 0.001);
  assert.ok(Math.abs(over - under) < 0.05, `cut at x ${over.toFixed(3)} from just above, ${under.toFixed(3)} from just below`);
});
