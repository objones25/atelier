import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./courier-beetle.js');
const C = globalThis.atelierCreature, m = C.courierBeetle;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const at = (flight_s, extra = {}) => ({ ...m.rest(), flight_s, ...extra });
const PAPER = 'https://people.eecs.berkeley.edu/~pabbeel/papers/2015-CurrentBiology-Steering.pdf';

test(`${PAPER}: a beetle of about 6 cm and 8 g carries a 1.2 g backpack, 15% of its mass`, () => {
  assert.equal(m.BEETLE.length_cm, 6);
  assert.equal(m.BEETLE.mass_g, 8);
  assert.equal(m.BEETLE.backpack_g, 1.2);
  near(m.BEETLE.backpack_g / m.BEETLE.mass_g, 0.15, 1e-9);
});

test(`${PAPER}: stimulating one side shrinks that side's stroke and leaves the other alone`, () => {
  const cruise = m.strokes(at(1.1)), turning = m.strokes(at(1.8));
  near(turning.left.amplitude_deg, cruise.left.amplitude_deg, 1e-9);
  assert.ok(turning.right.amplitude_deg < 0.75 * turning.left.amplitude_deg, `${turning.right.amplitude_deg}`);
});

test(`${PAPER}: it turns toward the stimulated side, banking and yawing right 20 degrees (angle is a design value)`, () => {
  const p = m.pose(at(2.1));
  near(p.bank_deg, 20, 1);
  assert.ok(p.yaw_deg > 5, `yaw ${p.yaw_deg}`);
  /* +z is the animal's right: it goes down */
  assert.ok(m.place(p, [0, 0, 1])[1] < m.place(p, [0, 0, -1])[1]);
  /* and the nose comes round to the right */
  assert.ok(m.place(p, [1, 0, 0])[2] > m.place(p, [0, 0, 0])[2]);
});

test('the wingbeat is drawn at 8 a second, slow enough for crisp wings; no true rate is claimed', () => {
  assert.equal(m.BEAT_drawn_Hz, 8);
  assert.ok(m.BEAT_drawn_Hz < 15);
  const s = m.advance(at(0.9), 1 / 16, false);
  near(Math.abs(s.phase - at(0.9).phase), 0.5, 1e-9);
  for (const t of [null, 0.9, 1.8]) {
    const line = m.describe(at(t));
    assert.match(line, /8 (beats )?a second/);
    assert.match(line, /slowed/);
    assert.deepEqual(line.match(/\d+(\.\d+)?\s*(Hz|beats|a second)/g)?.map((x) => parseFloat(x)), [8], line);
  }
});

test('take-off order: wing cases, then hind wings, then the legs and the lift; the cases shut last', () => {
  const p = (t) => m.pose(at(t));
  assert.equal(p(0).open.right, 0);
  assert.ok(p(0.4).open.right > 0.99 && p(0.4).unfold === 0, 'cases open before the wings come out');
  assert.ok(p(0.7).unfold > 0.99 && p(0.7).lift === 0, 'wings out before it leaves the twig');
  assert.ok(p(1.2).lift > 0.99);
  assert.ok(p(0.2).open.left < p(0.2).open.right, 'the left case lags');
  assert.ok(p(3.25).unfold === 0 && p(3.25).open.right > 0.3, 'wings folded while the cases are still up');
  assert.equal(p(m.FLIGHT_s).open.right, 0);
  assert.equal(p(m.FLIGHT_s).lift, 0);
});

test('held, it makes one flight and lands; let go and held again, it flies again', () => {
  let s = m.rest(), starts = 0;
  const run = (held, seconds) => { for (let i = 0; i < seconds * 60; i++) { const was = s.flight_s; s = m.advance(s, 1 / 60, held); if (was === null && s.flight_s !== null) starts++; } };
  run(true, 5);
  assert.equal(starts, 1);
  assert.equal(s.flight_s, null);
  run(false, 0.5); run(true, 1);
  assert.equal(starts, 2);
});

const mats = (mesh) => { const set = new Map(); for (let i = 0; i < mesh.v.length; i += 10) { const k = Math.floor(mesh.v[i + 9]); (set.get(k) ?? set.set(k, []).get(k)).push(mesh.v.slice(i, i + 3)); } return set; };

test('standing, six feet are on the twig and the hind wings are put away', () => {
  const s = m.rest();
  for (const leg of m.legs(s)) near(leg.tip[1], m.boughTop(leg.tip[2]), 0.06);
  assert.equal(m.legs(s).length, 6);
  assert.ok(!mats(m.model(C.createMesh(), s)).has(C.GLASS));
  assert.ok(mats(m.model(C.createMesh(), at(0.9))).has(C.GLASS), 'clear wings');
});

test('the reduced-motion still is mid lift-off: cases lifted, wings out at the top of the stroke', () => {
  const p = m.pose(m.STILL);
  assert.ok(p.open.left > 0.99 && p.unfold > 0.99 && p.lift > 0.3 && p.lift < 1);
  const k = m.strokes(m.STILL).left;
  near(k.elevation_deg, k.top_deg, 1e-9);
});

test('the accent is on the board lamp and nowhere else; the eyes are dark', () => {
  const mesh = m.model(C.createMesh(), m.rest()), have = mats(mesh);
  const tinted = [4, 5, 12].flatMap((k) => have.get(k) ?? []);
  assert.ok(tinted.length > 0);
  for (const q of tinted) assert.ok(Math.hypot(...q.map((v, i) => v - m.LAMP[i])) < 0.15, `${q}`);
  assert.ok(have.has(C.METAL), 'a machined board');
  const head = C.landmarks(mesh);
  assert.ok(head.radius > 0.1 && head.radius < 1.6);
  for (const eye of head.eyes) assert.ok(have.get(8).some((q) => Math.hypot(...q.map((v, i) => v - eye[i])) < 0.12), 'a dark eye at the landmark');
});

const project = (view, q) => {
  const yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const d = q.map((v, i) => v - view.at[i]);
  return [C.v.dot(d, right) / (view.span[0] / 2), C.v.dot(d, up) / (view.span[1] / 2)];
};

test('nothing crops through the whole cycle, and every frame stays light', () => {
  const times = [null, ...Array.from({ length: 36 }, (_, i) => i * 0.1)];
  for (const t of times) for (let phase = 0; phase < 1; phase += t === null ? 1 : 0.125) {
    const s = at(t, { phase, t_s: phase * 3 }), mesh = m.model(C.createMesh(), s), view = m.view(s);
    let worst = [0, 0];
    for (let i = 0; i < mesh.v.length; i += 10) project(view, mesh.v.slice(i, i + 3)).forEach((x, j) => { worst[j] = Math.max(worst[j], Math.abs(x)); });
    assert.ok(worst[0] <= 1 && worst[1] <= 1, `clipped at ${t} phase ${phase}: ${worst}`);
    assert.ok(mesh.v.length / 10 < 16000, `${mesh.v.length / 10}`);
    assert.ok(mesh.v.every(Number.isFinite), `not finite at ${t}`);
  }
});

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FLOWER_CHAFERS = 'https://en.wikipedia.org/wiki/Cetoniinae';
const CETONIA = 'https://commons.wikimedia.org/wiki/File:Cetonia_aurata_in_flight_01_05172009.jpg';

test(`${FLOWER_CHAFERS} and ${CETONIA}: the wing cases stay all but closed in flight`, () => {
  for (const side of [-1, 1]) for (const s of [0.5, 1]) for (const t of [0, 0.5, 1]) {
    const moved = gap(m.caseAt(side, s, t, 0), m.caseAt(side, s, t, 1));
    assert.ok(moved < 0.25, `side ${side} s ${s} t ${t}: ${moved}`);
  }
});

const wing = (flight_s, f, c, side = 1) => m.wingAt(side, f, c, at(flight_s, { phase: (flight_s * 8) % 1 }));
const unit = (a, b) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return d.map((v) => v / l); };

test('unfolding and folding, the wing never flips or jumps from one frame to the next', () => {
  for (const [from, to] of [[0.4, 0.72], [2.83, 3.17]]) for (let t = from; t < to; t += 1 / 60) for (const side of [-1, 1]) {
    const a = unit(wing(t, 0.3, 0, side), wing(t, 0.3, 1, side)), b = unit(wing(t + 1 / 60, 0.3, 0, side), wing(t + 1 / 60, 0.3, 1, side));
    const turned = Math.acos(Math.min(1, C.v.dot(a, b))) * 180 / Math.PI;
    assert.ok(turned < 25, `chord turned ${turned.toFixed(0)} degrees at ${t.toFixed(3)}`);
  }
});

test('it slides out folded, the tip tucked under, and opens about one crease', () => {
  /* just out from under the case: the tip hangs below the plane of the inner wing */
  const folded = 0.52;
  for (const c of [0.2, 0.8]) assert.ok(wing(folded, 0.9, c)[1] < wing(folded, m.CREASE, c)[1] - 0.05, 'the tip is under');
  /* both halves stay flat plates all the way: distances within each never change */
  for (const [p, q] of [[[0.1, 0], [0.55, 1]], [[0.72, 0], [0.95, 1]], [[m.CREASE, 0], [m.CREASE, 1]]]) {
    const want = gap(wing(0.9, ...p), wing(0.9, ...q));
    for (let t = 0.45; t < 0.72; t += 0.02) near(gap(wing(t, ...p), wing(t, ...q)), want, 0.08);
  }
});

test('the leading vein is one slender vein, tapering, unbroken across the crease', () => {
  for (const t of [0.5, 0.6, 1.0]) {
    const vein = m.costa(1, at(t));
    assert.ok(vein[0][3] <= 0.045 && vein.at(-1)[3] < vein[0][3] / 3, `${vein[0][3]} to ${vein.at(-1)[3]}`);
    for (let i = 1; i < vein.length; i++) assert.ok(vein[i][3] <= vein[i - 1][3] && gap(vein[i], vein[i - 1]) < 0.3, `break at ${i}`);
  }
});

test('one framing holds from standing through the whole flight', () => {
  const first = m.view(m.rest());
  for (let t = 0; t < m.FLIGHT_s; t += 0.05) assert.deepEqual(m.view(at(t)), first, `${t}`);
});

test('the stimulated wing shrinks enough to see: at most half the other stroke (design value)', () => {
  const k = m.strokes(at(1.8));
  assert.ok(k.right.amplitude_deg <= 0.5 * k.left.amplitude_deg, `${k.right.amplitude_deg} of ${k.left.amplitude_deg}`);
});

test('the far forefoot stands well back of the near one, so it is not a loose post in front of the face', () => {
  const [far, nearer] = [-1, 1].map((side) => m.legs(m.rest()).find((l) => l.name === 'fore' && l.side === side));
  assert.ok(far.tip[0] < nearer.tip[0] - 0.4, `${far.tip[0]} ${nearer.tip[0]}`);
});

test('parts built once are not changed by later frames', () => {
  const fresh = m.model(C.createMesh(), m.rest()).v.slice();
  m.model(C.createMesh(), at(1.8));
  assert.deepEqual(m.model(C.createMesh(), m.rest()).v, fresh);
});

const BODY_LENGTH = 1.76 + 1.78; /* head end to the tips of the cases */
const DORE = 'https://commons.wikimedia.org/wiki/File:C%C3%A9toine_dor%C3%A9e_vol.jpg';

test(`estimated from ${DORE}: a spread hind wing reaches about one body length from the midline`, () => {
  const tip = m.wingAt(1, 1, 0.5, at(0.9, { phase: 0.25 }));
  const reach = Math.hypot(tip[0] - 0.1, tip[1] - 0.14, tip[2]) / BODY_LENGTH;
  assert.ok(reach > 0.85 && reach < 1.15, `${reach}`);
});

test('standing, the beetle and its bough fill at least three quarters of the frame', () => {
  const view = m.view(m.rest()), mesh = m.model(C.createMesh(), m.rest()), x = [];
  for (let i = 0; i < mesh.v.length; i += 10) x.push(project(view, mesh.v.slice(i, i + 3))[0]);
  const fill = (Math.max(...x) - Math.min(...x)) / 2;
  assert.ok(fill >= 0.75, `${fill.toFixed(2)}`);
});

test('the brow overhangs the eye: further out than it, and down over its top', () => {
  const eyeTop = m.EYE[1] + m.EYE_r, eyeOut = m.EYE[2] + m.EYE_r;
  assert.ok(Math.max(...m.BROW.map(([, , z, , rx]) => z + rx)) >= eyeOut + 0.03, 'out past the eye');
  const over = m.BROW.filter(([x]) => Math.abs(x - m.EYE[0]) < 0.09).map(([, y, , ry]) => y - ry);
  assert.ok(over.length && Math.min(...over) <= eyeTop - 0.02, `${over} against ${eyeTop}`);
});

test('the far forefoot\'s knee stays under the top of the head, so no knob shows above it', () => {
  const far = m.legs(m.rest()).find((l) => l.name === 'fore' && l.side === -1);
  assert.ok(far.knee[1] + 0.14 < 0.2, `${far.knee[1]}`);
});

test('the ridges of a shut case run clean from shoulder to tail, without a bend at the wing notch', () => {
  for (const t of [0.27, 0.79]) {
    const ratio = [0.05, 0.2, 0.4, 0.6, 0.8, 0.9].map((s) => m.caseAt(1, s, t, 0)[2] / m.caseAt(1, s, 0.5, 0)[2]);
    near(Math.max(...ratio) - Math.min(...ratio), 0, 0.012);
  }
});

test('the bough is round, not a plank: it is at least half as deep as it is wide', () => {
  assert.ok(m.BOUGH.ry / m.BOUGH.rz >= 0.5, `${m.BOUGH.ry} by ${m.BOUGH.rz}`);
});

test('nothing by the far eye shows above the outline of the head', () => {
  const uy = Math.cos(20 * Math.PI / 180), uz = Math.sin(20 * Math.PI / 180) * Math.cos(30 * Math.PI / 180);
  const headTop = (x) => {
    const i = Math.max(1, m.HEAD.findIndex((r) => r[0] >= x)), a = m.HEAD[i - 1], b = m.HEAD[i], f = (x - a[0]) / (b[0] - a[0]);
    const [y0, ry, rx] = [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * f);
    return y0 * uy + Math.hypot(ry * uy, rx * uz);
  };
  for (const [x, y, z, ry, rx] of m.FAR_BROW) assert.ok((y + ry) * uy + (z + rx) * uz <= headTop(x) + 0.005, `at ${x}`);
});

test('standing, the margins left and right of the beetle and its bough are within 8% of the frame of each other', () => {
  const view = m.view(m.rest()), mesh = m.model(C.createMesh(), m.rest()), x = [];
  for (let i = 0; i < mesh.v.length; i += 10) x.push(project(view, mesh.v.slice(i, i + 3))[0]);
  const skew = Math.abs((Math.min(...x) + 1) - (1 - Math.max(...x))) / 2;
  assert.ok(skew <= 0.08, `${skew.toFixed(3)}`);
});

test('the hind wings carry none of the glass glints, which read as painted bars across them', () => {
  const v = m.model(C.createMesh(), at(0.9)).v;
  for (let i = 0; i < v.length; i += 10) if (v[i + 9] === C.GLASS) assert.ok(Math.abs(v[i + 7]) >= 0.8 * v[i + 8], `${v[i + 7]} of ${v[i + 8]}`);
});

test('the outline of a spread hind wing curves without corners', () => {
  for (const c of [0, 1]) {
    const p = Array.from({ length: 201 }, (_, i) => m.wingAt(1, i / 200, c, at(0.9, { phase: 0.25 })));
    for (let i = 2; i < p.length; i++) {
      const a = C.v.sub(p[i - 1], p[i - 2]), b = C.v.sub(p[i], p[i - 1]);
      const turn = Math.acos(Math.min(1, C.v.dot(a, b) / Math.hypot(...a) / Math.hypot(...b))) * 180 / Math.PI;
      assert.ok(turn < 4, `${turn.toFixed(1)} degrees at ${(i - 1) / 200}, edge ${c}`);
    }
  }
});

test('a pointer or focus already on the beetle when motion returns does not start a flight', () => {
  let now = m.advance(m.STILL, 0.016, true);
  assert.equal(now.flight_s, null);
  now = m.advance(now, 0.016, false);
  assert.equal(m.advance(now, 0.016, true).flight_s !== null, true, 'a new hover still starts one');
});
