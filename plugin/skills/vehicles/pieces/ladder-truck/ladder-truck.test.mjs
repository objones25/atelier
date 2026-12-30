import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['creature-geom', 'machine-geom', 'vehicle-geom', 'turntable']) await import(`../../../creatures/assets/${f}.js`);
await import('./ladder-truck.js');
const C = globalThis.atelierCreature, m = C.ladderTruck;

const SUTPHEN = 'https://dealers.sutphen.com/wp-content/uploads/sutphen-slr-108-literature.pdf';
const PIERCE = 'https://metrofire.ca.gov/files/64e75b3d5/7.25.2024+Board+Attachment+Item+3+-+Ladder+Truck+Aerial+Proposal+Package+-+17+July+24.pdf';
const NFPA = 'https://miweblink.metro-inet.us/LakeElmoPublic/0/edoc/340115/Fire%20apparatus%20standards.pdf';
const EONE = 'https://www.greenwoodev.com/GEV/wp-content/uploads/2021/05/HP-100-Platform_site.pdf';

const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b} (within ${eps})`);
const pct = (a, b, what) => near(a, b, Math.abs(b) * 0.03, what);
const run = (s, seconds, p = null) => { for (let i = 0; i < Math.round(seconds * 60); i++) s = m.advance(s, 1 / 60, false, p); return s; };
const build = (s, pixel_m = 0.02) => { const mesh = C.createMesh(), marks = {}; m.model(mesh, s, { pixel_m, marks }); return { mesh, marks }; };
const points = (mesh, [from, to]) => { const out = []; for (let i = from; i < to; i++) out.push(mesh.v.slice(i * 10, i * 10 + 3)); return out; };
const all = ({ mesh }) => points(mesh, [0, mesh.v.length / 10]);
const extent = (pts, j) => pts.reduce(([lo, hi], p) => [Math.min(lo, p[j]), Math.max(hi, p[j])], [Infinity, -Infinity]);
const wide = ([lo, hi]) => hi - lo;
const bedded = () => m.at(0);

test(`four nested sections, each narrower and shallower: inside widths 1.064 0.886 0.708 0.549, handrails 0.667 0.576 0.510 0.440 (${PIERCE})`, () => {
  assert.deepEqual(m.SECTIONS.map((s) => s.width_m), [1.064, 0.886, 0.708, 0.549]);
  assert.deepEqual(m.SECTIONS.map((s) => s.rail_m), [0.667, 0.576, 0.51, 0.44]);
  const s = bedded(), { mesh, marks } = build(s);
  const z = m.SECTIONS.map((_, i) => wide(extent(points(mesh, marks[`section${i}`]), 2)));
  for (let i = 1; i < 4; i++) assert.ok(z[i] < z[i - 1] - 0.1, `section ${i} is ${z[i]} wide inside ${z[i - 1]}`);
  /* nested: each inner handrail runs under the one around it */
  const y = m.SECTIONS.map((_, i) => extent(points(mesh, marks[`section${i}`]), 1)[1]);
  for (let i = 1; i < 4; i++) assert.ok(y[i] < y[i - 1], `${y}`);
});

test(`reach: 31.2 m from the heel gives 32.9 m up at 74 degrees and 30.1 m out at level (${SUTPHEN}); elevation -10 to 77 (${PIERCE})`, () => {
  near(m.ladderLength(1), 31.2, 0.05);
  near(m.ladderLength(0), 11.77, 0.05);
  near(m.tip(74, 1)[1], 32.9, 0.2);
  near(m.tip(0, 1)[0], 30.1, 0.05);
  assert.deepEqual(m.ELEV_RANGE, [-10, 77]);
});

test(`measured from the bedded mesh: length 12.67, travel height 3.66, their ratio, width 2.49, within 3% (${SUTPHEN} p.2)`, () => {
  const s = bedded(), built = build(s), pts = all(built);
  const long = wide(extent(pts, 0)), high = extent(pts, 1)[1];
  pct(long, 12.67, 'length'); pct(high, 3.66, 'height'); pct(long / high, 12.67 / 3.66, 'length : height');
  pct(wide(extent(points(built.mesh, built.marks.body), 2)), 2.49, 'width');
});

test(`landmarks: cab roof 2.74, wheelbase 5.99, turntable axis 1.02 behind the rearmost axle, ladder 0.56 past the bumper (${SUTPHEN} p.2)`, () => {
  const s = bedded(), { mesh, marks } = build(s);
  pct(extent(points(mesh, marks.cabShell), 1)[1], 2.74, 'cab roof');
  const axle = (name) => { const e = extent(points(mesh, marks[name]), 0); return (e[0] + e[1]) / 2; };
  pct(axle('wheelFront') - (axle('wheelMid') + axle('wheelRear')) / 2, 5.99, 'wheelbase');
  pct(axle('wheelRear'), 1.02, 'rear axle ahead of the turntable axis');
  const ladder = Math.max(...[0, 1, 2, 3].map((i) => extent(points(mesh, marks[`section${i}`]), 0)[1]));
  near(ladder - extent(points(mesh, marks.bumper), 0)[1], 0.56, 0.08, 'overhang');
});

test(`jack spread 4.88 m over pads on the ground (${SUTPHEN}), and they take the weight: the tyres leave the road`, () => {
  const set = build(m.at(30)), pads = points(set.mesh, set.marks.pads);
  near(wide(extent(pads, 2)) - 2 * m.PAD_r, 4.88, 0.03, 'spread');
  near(extent(pads, 1)[0], 0, 0.005, 'pads down');
  assert.ok(extent(points(set.mesh, set.marks.wheelFront), 1)[0] > 0.02, 'weight is off the tyres');
  const stowed = build(bedded()), up = points(stowed.mesh, stowed.marks.pads);
  assert.ok(extent(up, 1)[0] > 0.3 && wide(extent(up, 2)) < 2.9);
  near(extent(points(stowed.mesh, stowed.marks.wheelFront), 1)[0], 0, 0.01, 'on its tyres');
});

test(`order of the mechanism: no raising or turning until the jacks are down, no extending until raised and turned; jacks 30 s (under 45, ${EONE}), bedded to full within 120 s (${NFPA} 19.2.12)`, () => {
  const Q = m.SEQUENCE_s;
  assert.equal(Q.jacks, 30);
  assert.ok(Q.jacks < 45);
  assert.ok(Q.raise + Q.rotate + Q.extend <= 120, 'NFPA');
  for (let at = 0; at <= m.END_s; at += 0.5) {
    const p = m.at(at);
    if (p.elev_deg > 0 || p.swing_deg !== 0) assert.equal(p.jack, 1, `raised at ${at} with jacks ${p.jack}`);
    if (p.swing_deg !== 0) near(p.elev_deg, m.RAISED_deg, 1e-9, 'turns before raised');
    if (p.ext > 0) near(p.swing_deg, m.SWUNG_deg, 1e-9, 'extends before turned');
    assert.ok(p.elev_deg >= m.ELEV_RANGE[0] && p.elev_deg <= m.ELEV_RANGE[1]);
  }
  assert.ok(Math.abs(m.SWUNG_deg) >= 90);
});

test('it plays at 3 times real time, both ways, and the idle cycle beds and sets out again', () => {
  assert.equal(m.SPEEDUP, 3);
  near(run(m.rest(), 0).at_s, m.END_s, 1e-9, 'rest is deployed');
  let s = m.advance(m.rest(), 1 / 60, true, null);
  near(s.at_s, 0, 0.1, 'replay starts bedded');
  near(run(s, 10).at_s, 30, 0.1, 'jacks in 10 s on screen');
  assert.equal(run(s, 45).at_s, m.END_s);
  let low = Infinity, high = 0, last = m.rest();
  for (let i = 0; i < 120 * 30; i++) {
    const next = m.advance(last, 1 / 30, false, null);
    assert.ok(Math.abs(next.at_s - last.at_s) <= 3 / 30 + 1e-9);
    low = Math.min(low, next.at_s); high = Math.max(high, next.at_s); last = next;
  }
  assert.deepEqual([low, high], [0, m.END_s]);
});

test('the lift cylinders raise it: elevation follows the pin distance, inside the stroke', () => {
  const { closed_m, stroke_m } = m.LIFT;
  for (let deg = -10; deg <= 77; deg += 3) {
    const l = m.liftLength(deg);
    assert.ok(l >= closed_m - 1e-9 && l <= closed_m + stroke_m + 1e-9, `${deg}: ${l}`);
    near(m.liftAngle(l), deg, 1e-4);
  }
});

test('cable ratio: the three inner sections slide out together, each by the same amount on its parent', () => {
  const x = (ext) => m.sectionStarts(ext);
  for (const ext of [0.3, 1]) {
    const d = x(ext).map((v, i) => v - x(0)[i]);
    near(d[0], 0, 1e-9); near(d[1], ext * 6.48, 0.03); near(d[2] - d[1], d[1], 1e-9); near(d[3] - d[2], d[1], 1e-9);
  }
  /* and they stay engaged at full extension */
  x(1).slice(1).forEach((start, i) => assert.ok(x(1)[i] + m.SECTIONS[i].length_m - start > 3, `section ${i + 1} is off its parent`));
});

test('progress sets the extension on a deployed truck, moves there at 3x, and refuses bad values', () => {
  assert.equal(m.parseProgress(null), null);
  assert.equal(m.parseProgress('0.25'), 0.25);
  for (const bad of ['', ' ', '-0.1', '1.01', 'half', 'NaN']) assert.throws(() => m.parseProgress(bad), RangeError, `"${bad}"`);
  for (const p of [0, 0.4, 1]) {
    const s = m.rest(p);
    near(m.at(s.at_s).ext, p, 1e-9);
    assert.equal(m.at(s.at_s).jack, 1);
    assert.equal(run(s, 3, p).at_s, s.at_s, 'holds');
  }
  near(m.at(run(m.rest(0.2), 2, 0.8).at_s).ext, 0.2 + 6 / 45, 1e-6);
  const replayed = run(m.advance(m.rest(0.5), 1 / 60, true, 0.5), 60, 0.5);
  near(m.at(replayed.at_s).ext, 0.5, 1e-9, 'a replay ends at the value');
});

test('the still: deployed, two thirds out, or at the page value', () => {
  near(m.at(m.still().at_s).ext, 2 / 3, 1e-9);
  near(m.at(m.still(0.1).at_s).ext, 0.1, 1e-9);
});

test('rungs are never drawn closer than 6 pixels, so they cannot turn to moire', () => {
  for (const ppm of [4, 9, 14, 20, 40, 120]) {
    const k = m.rungEvery(ppm);
    assert.ok(Number.isInteger(k) && k >= 1 && k * m.RUNG_m * ppm >= 6, `${ppm}: every ${k}`);
  }
  assert.equal(m.rungEvery(120), 1);
});

test('the accent is one stripe on the body sides, never on the cab front', () => {
  const { mesh } = build(bedded());
  const lit = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 9] === 4 || mesh.v[i + 9] === 5) lit.push(mesh.v.slice(i, i + 3));
  assert.ok(lit.length > 0);
  assert.ok(extent(lit, 0)[1] < 6.1, 'behind the cab');
  assert.ok(wide(extent(lit, 1)) < 0.2, 'one band');
  assert.ok(wide(extent(lit, 0)) > 6, 'large enough to see');
});

const toward = (v) => { const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180; return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; };
const framed = (s, turn, aspect) => {
  const v = m.frame(s, turn, aspect), y = v.yaw * Math.PI / 180;
  const to = toward({ yaw: v.yaw + turn, pitch: v.pitch }), right = [Math.cos(y + turn * Math.PI / 180), 0, -Math.sin(y + turn * Math.PI / 180)], up = C.v.cross(to, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const q of all(build(s, v.span[0] / 900))) {
    const d = C.v.sub(q, v.at), x = C.v.dot(d, right) / (v.span[0] / 2), h = C.v.dot(d, up) / (v.span[1] / 2);
    box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], h); box[3] = Math.max(box[3], h);
  }
  return { v, box };
};

test('framed through the whole sequence and from every side: nothing cropped, and it fills the box bedded and fully out', () => {
  for (const at of [...Array.from({ length: 20 }, (_, i) => i * 6.5), m.END_s]) for (const turn of [-180, -135, -90, -45, 0, 45, 90, 135]) {
    const { box, v } = framed(m.at(at), turn, 1.45);
    near(v.span[0] / v.span[1], 1.45, 1e-9);
    const seen = `${at} s, turn ${turn}: ${box.map((n) => n.toFixed(2)).join(' ')}`;
    assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped at ${seen}`);
    /* between those the camera holds the room the whole ladder needs */
    if (turn === 0 && (at <= 30 || m.at(at).ext === 1)) assert.ok(Math.max(box[1] - box[0], box[3] - box[2]) / 2 > 0.82, `lost at ${seen}`);
  }
});

test('extension reads in the frame: from empty to full the tip moves at least a quarter of the box', () => {
  const where = (p) => {
    const s = m.rest(p), v = m.frame(s, 0, 1.45), y = v.yaw * Math.PI / 180, right = [Math.cos(y), 0, -Math.sin(y)], up = C.v.cross(toward(v), right);
    const d = C.v.sub(m.tipWorld(s), v.at);
    return [C.v.dot(d, right) / v.span[0], C.v.dot(d, up) / v.span[1]];
  };
  const a = where(0), b = where(1);
  assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.25, `${a} ${b}`);
});

test('the mesh is finite and bounded at every size', () => {
  for (const pixel_m of [0.006, 0.02, 0.1]) for (const at of [0, 45, 70, m.END_s]) {
    const { mesh } = build(m.at(at), pixel_m);
    assert.ok(mesh.v.every(Number.isFinite));
    assert.ok(mesh.v.length / 10 < 60000, `${mesh.v.length / 10} vertices`);
  }
});

test('describe() says the stage, the ladder and the value, the speed-up and the side', () => {
  assert.match(m.describe(m.rest(0.4), 0), /outriggers set.*raised 40\u00a0degrees.*extended 40\u00a0percent/i);
  assert.match(m.describe(m.rest(0.4), 0), /seen from the (front |rear )?(left|right)/i);
  assert.match(m.describe(m.at(10), 0), /setting its outriggers/i);
  assert.match(m.describe(m.at(45), 0), /raising/i);
  assert.match(m.describe(m.at(70), 0), /turning/i);
  assert.match(m.describe(bedded(), 0), /bedded/i);
  assert.match(m.describe(bedded(), 0), /3 times real speed/i);
});

test('the camera holds still while the ladder extends, so the extension reads', () => {
  for (const turn of [0, 90]) {
    const views = [0, 0.3, 0.6, 1].map((p) => m.frame(m.rest(p), turn, 1.15));
    for (const v of views.slice(1)) assert.deepEqual([v.span, v.at], [views[0].span, views[0].at]);
  }
});

/* looking square at the left side, the ladder bedded */
const LEFT = [0, 0, -1];
const seen = (now, how) => { const mesh = C.createMesh(), marks = {}; m.model(mesh, now, { toward: LEFT, marks, ...how }); return { mesh, marks }; };
const verts = (built, name) => { const [from, to] = built.marks[name]; return Array.from({ length: to - from }, (_, i) => built.mesh.v.slice((from + i) * 10, (from + i) * 10 + 10)); };

test('the ladder is not a tangle: the far truss is rails only, and a covered inner section draws no truss over the outer one', () => {
  const built = seen(m.at(0), { pixel_m: 0.03 });
  /* above the rungs, which cross from side to side */
  const above = (b) => verts(b, 'section0').filter((v) => v[1] > 3.2);
  const s0 = verts(built, 'section0'), near = above(built).filter((v) => v[2] < -0.45).length, far = above(built).filter((v) => v[2] > 0.45).length;
  assert.ok(far * 3 < near, `${far} far, ${near} near`);
  for (const i of [1, 2]) assert.ok(verts(built, `section${i}`).length * 3 < s0.length, `section ${i}`);
  /* from the other side the far side is the other one */
  const other = above(seen(m.at(0), { pixel_m: 0.03, toward: [0, 0, 1] }));
  assert.ok(other.filter((v) => v[2] < -0.45).length * 3 < other.filter((v) => v[2] > 0.45).length);
  /* seen along its width both trusses stand apart, so both are drawn */
  const square = verts(seen(m.at(0), { pixel_m: 0.03, toward: [1, 0, 0] }), 'section0');
  assert.equal(square.filter((v) => v[2] < -0.45).length, square.filter((v) => v[2] > 0.45).length);
});

test('fewer members as it gets smaller on screen', () => {
  const count = (pixel_m) => seen(m.rest(1), { pixel_m }).marks.section0;
  const size = ([a, b]) => b - a;
  assert.ok(size(count(0.08)) < size(count(0.015)) * 0.75, `${size(count(0.08))} ${size(count(0.015))}`);
});

test('the four sections read by tone: solid ink and ruled metal take turns', () => {
  const built = seen(m.rest(1), { pixel_m: 0.03 });
  for (let i = 0; i < 4; i++) {
    const all = verts(built, `section${i}`), ink = all.filter((v) => v[9] === 11).length / all.length;
    assert.ok(i % 2 ? ink === 0 : ink > 0.6, `section ${i}: ${ink} ink`);
  }
});

test('start="bedded" begins the cycle on its wheels, for a page that should not repeat the deployed view', () => {
  assert.equal(m.rest(null, m.parseStart('bedded')).at_s, 0);
  assert.equal(m.still(null, true).at_s, 0);
  assert.equal(m.parseStart(null), false);
  assert.throws(() => m.parseStart('up'), RangeError);
  assert.equal(run(m.rest(null, true), 55).at_s, m.END_s, 'and it sets out: 10 s waiting, 43 s deploying');
});

test('seen end-on to the truck the road is not ruled like rain: its sheet goes, and flat dashes under the truck stay', () => {
  const view = m.frame(m.rest(1), 0, 1.15);
  const drawn = (turn) => { const mesh = C.createMesh(); m.ground(mesh, view, turn); return Array.from({ length: mesh.v.length / 10 }, (_, i) => mesh.v.slice(i * 10, i * 10 + 10)); };
  assert.ok(drawn(0).some((v) => v[9] === 10));
  const end = drawn(90 - view.yaw);
  assert.ok(end.length > 0 && end.every((v) => v[9] !== 10 && v[1] < 0.02));
});

test('the camera makes one slow move, out with the raise, and holds through the swing and the extension', () => {
  for (const turn of [0, 90]) {
    let last = m.frame(m.at(0), turn);
    for (let at = 1; at <= m.END_s; at++) {
      const v = m.frame(m.at(at), turn), grew = v.span[0] - last.span[0];
      assert.ok(grew >= -1e-9 && grew < last.span[0] * 0.06, `${turn}, ${at} s: ${last.span[0]} to ${v.span[0]}`);
      if (at > m.SEQUENCE_s.jacks + m.SEQUENCE_s.raise + m.SEQUENCE_s.rotate) assert.deepEqual([v.span, v.at], [last.span, last.at], `${at} s`);
      last = v;
    }
  }
});

test('in front of and behind the truck the eye comes down, smoothly, so the truck is drawn larger', () => {
  const pitch = (turn) => m.frame(m.rest(1), turn).pitch, yaw = m.frame(m.rest(1), 0).yaw;
  for (const end of [90, 270]) assert.ok(pitch(end - yaw) <= 14, `${pitch(end - yaw)}`);
  assert.equal(pitch(0), 26);
  for (let turn = -180; turn < 180; turn += 2) assert.ok(Math.abs(pitch(turn + 2) - pitch(turn)) <= 1.5, `${turn}`);
});

test('the hose bed is low and dark, not a stack of pale pipes', () => {
  const built = seen(m.rest(1), { pixel_m: 0.03 }), hose = verts(built, 'hosebed');
  assert.ok(hose.length > 0);
  assert.ok(Math.max(...hose.map((v) => v[1])) <= 2.45, 'no higher than its walls');
  assert.equal(hose.filter((v) => v[9] === 9).length, 0, 'nothing bare white');
});

test('below the stripe the sides are mostly bare, so the body is calm', () => {
  const { mesh } = build(bedded());
  let bare = 0, total = 0;
  for (let k = 0; k < mesh.i.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => mesh.v.slice(mesh.i[k + j] * 10, mesh.i[k + j] * 10 + 10));
    const n = C.v.cross(C.v.sub(b.slice(0, 3), a.slice(0, 3)), C.v.sub(c.slice(0, 3), a.slice(0, 3))), area = Math.hypot(...n) / 2;
    /* the proudest wide faces on the left side under the stripe */
    if (![a, b, c].every((v) => v[2] < -1.25 && v[2] > -1.265 && v[1] < 1.3)) continue;
    total += area;
    if (a[9] === 9) bare += area;
  }
  assert.ok(total > 3 && bare / total > 0.9, `${bare} of ${total} m2`);
});

test('shutters stay open when small: slats never closer than 10 pixels, and a small door has none', () => {
  for (const px of [0.008, 0.02, 0.05, 0.1]) for (const tall of [0.5, 0.64, 1.7]) {
    const n = m.courses(tall, px);
    assert.ok(Number.isInteger(n) && n >= 1 && (n === 1 || tall / n >= 10 * px), `${tall} at ${px}: ${n}`);
  }
  assert.ok(m.courses(1.7, 0.008) > 3);
});

const sheet = (turn, dark) => { const view = m.frame(m.rest(1), turn), mesh = C.createMesh(); m.ground(mesh, view, turn, dark); return Array.from({ length: mesh.v.length / 10 }, (_, i) => mesh.v.slice(i * 10, i * 10 + 10)).filter((v) => v[9] === 10); };

test('the road ends unevenly, and on a dark theme there is no lit sheet, only strokes', () => {
  assert.ok(new Set(sheet(0, false).map((v) => Math.abs(v[0]).toFixed(1))).size >= 8, 'ragged ends');
  assert.ok(sheet(0, false).some((v) => Math.abs(v[7]) < 0.2), 'full on paper');
  for (const turn of [0, 45, 90]) {
    assert.equal(sheet(turn, true).length, 0, `${turn}`);
    const view = m.frame(m.rest(1), turn), mesh = C.createMesh();
    m.ground(mesh, view, turn, true);
    assert.ok(mesh.i.length / 6 > 60, `${turn}: ${mesh.i.length / 6} strokes`);
  }
});

test('seen end-on the truck still stands on something: flat strokes under its whole length', () => {
  const view = m.frame(m.rest(1), 0), mesh = C.createMesh();
  m.ground(mesh, view, 90 - view.yaw);
  const x = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (Math.abs(mesh.v[i + 2]) <= 1.5 && mesh.v[i + 1] < 0.02) x.push(mesh.v[i]);
  for (let at = -1.5; at < 10; at += 1) assert.ok(x.some((v) => Math.abs(v - at) < 0.5), `nothing near x ${at}`);
});

test('no ground stroke is cut off by the edge of the picture', () => {
  for (const at of [0, 45, m.END_s]) for (let turn = -180; turn < 180; turn += 45) for (const dark of [false, true]) {
    const v = m.frame(m.at(at), turn), y = (v.yaw + turn) * Math.PI / 180, mesh = C.createMesh();
    const to = toward({ yaw: v.yaw + turn, pitch: v.pitch }), right = [Math.cos(y), 0, -Math.sin(y)], up = C.v.cross(to, right);
    m.ground(mesh, v, turn, dark);
    for (let i = 0; i < mesh.v.length; i += 10) {
      if (mesh.v[i + 9] === 10) continue; /* the sheet fades itself */
      const d = C.v.sub(mesh.v.slice(i, i + 3), v.at);
      assert.ok(Math.abs(C.v.dot(d, right)) <= v.span[0] * 0.47 && Math.abs(C.v.dot(d, up)) <= v.span[1] * 0.47, `${at} s, turn ${turn}, dark ${dark}`);
    }
  }
});

test('seen end-on the flat strokes are thick enough to see, on paper and on dark', () => {
  const yaw = m.frame(m.rest(1), 0).yaw;
  for (const turn of [90 - yaw, 270 - yaw]) for (const dark of [false, true]) {
    const view = m.frame(m.rest(1), turn), y = (view.yaw + turn) * Math.PI / 180, mesh = C.createMesh();
    const up = C.v.cross(toward({ yaw: view.yaw + turn, pitch: view.pitch }), [Math.cos(y), 0, -Math.sin(y)]);
    m.ground(mesh, view, turn, dark);
    const thick_px = [];
    for (let i = 0; i < mesh.v.length; i += 40) {
      const h = [0, 1, 2, 3].map((j) => C.v.dot(mesh.v.slice(i + j * 10, i + j * 10 + 3), up));
      thick_px.push((Math.max(...h) - Math.min(...h)) * 720 / view.span[0]);
    }
    thick_px.sort((a, b) => a - b);
    const median = thick_px[thick_px.length >> 1];
    assert.ok(median >= 1 && thick_px.at(-1) <= 2.5, `turn ${turn}, dark ${dark}: median ${median} px, most ${thick_px.at(-1)}`);
  }
});

test('describe() says it is stowing while it stows, and deploying while it deploys', () => {
  const said = (s, from_s, to_s) => { const out = []; for (; Math.min(from_s, to_s) < s.at_s && s.at_s < Math.max(from_s, to_s); s = m.advance(s, 1 / 60, false)) out.push(m.describe(s, 0)); return out; };
  const stow = (at_s) => ({ ...m.at(at_s), way: -1, hold_s: 0 }), out = (at_s) => ({ ...m.at(at_s), way: 1, hold_s: 0 });
  const { jacks, raise, rotate } = m.SEQUENCE_s;
  for (const [from, to, stowing, deploying] of [
    [0, jacks, /taking up its outriggers/, /setting its outriggers/],
    [jacks, jacks + raise, /lowering the ladder, now at/, /raising the ladder, now at/],
    [jacks + raise, jacks + raise + rotate, /turning the raised ladder back/, /turning the raised ladder, /],
  ]) {
    for (const line of said(stow(to - 0.01), from, to)) { assert.match(line, stowing); assert.doesNotMatch(line, deploying); }
    for (const line of said(out(from + 0.01), from, to)) { assert.match(line, deploying); assert.doesNotMatch(line, stowing); }
  }
  /* sent out from its wheels by a progress value, it is deploying */
  const sent = run(m.rest(0.5, true), 4, 0.5);
  assert.match(m.describe(sent, 0), /setting its outriggers/);
});
