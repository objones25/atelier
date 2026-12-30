import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['creature-geom', 'machine-geom', 'vehicle-geom']) await import(`../../../creatures/assets/${f}.js`);
await import('./excavator.js');
const C = globalThis.atelierCreature, m = C.excavator;
const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b} (within ${eps})`);
const CAT = 'https://www.zeppelin.cz/fileadmin/helios_files/JPG/ToM/HEXMD/320/320-07E_AEXQ2214-05_Tech_Specs.pdf';
const BOOK = 'https://wheelercat.com/wp-content/uploads/2025/03/Cat-Performance-Handbook-Edition-50-June-2022.pdf';
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const run = (s, seconds, held = false, p = null) => { for (let i = 0; i < Math.round(seconds * 60); i++) s = m.advance(s, 1 / 60, held, p); return s; };
/* every frame of a cycle, then a hover in the middle of one and the return */
function* frames(p = null) {
  let s = m.rest();
  for (const [seconds, held] of [[41, false], [6, true], [6, false], [4, false], [9, true], [8, false]]) {
    for (let i = 0; i < seconds * 30; i++) { s = m.advance(s, 1 / 30, held, p); yield s; }
  }
}
const build = (s, p = null) => { const mesh = C.createMesh(), marks = {}; m.model(mesh, s, p, marks); return { mesh, marks }; };
const points = (mesh, [from, to]) => { const out = []; for (let i = from; i < to; i++) out.push(mesh.v.slice(i * 10, i * 10 + 3)); return out; };
const extent = (pts, j) => [Math.min(...pts.map((p) => p[j])), Math.max(...pts.map((p) => p[j]))];

test(`sizes: boom 5.70, stick 2.90, bucket tip 1.57, gauge 2.38, shoe 0.60, rollers 3.65 apart, 49 shoes, 8 + 2 rollers, strokes 1.260 1.504 1.104 (${CAT})`, () => {
  assert.deepEqual([m.BOOM_m, m.STICK_m, m.TIP_m, m.GAUGE_m, m.SHOE_m, m.WHEELBASE_m], [5.7, 2.9, 1.57, 2.38, 0.6, 3.65]);
  assert.deepEqual([m.SHOES, m.ROLLERS.length, m.CARRIERS.length], [49, 8, 2]);
  assert.deepEqual([m.RAMS.boom.stroke_m, m.RAMS.stick.stroke_m, m.RAMS.bucket.stroke_m], [1.26, 1.504, 1.104]);
  assert.deepEqual([m.RAMS.boom.bore_m, m.RAMS.stick.bore_m, m.RAMS.bucket.bore_m], [0.12, 0.14, 0.12]);
});

test(`measured from the mesh, transport pose: length 9.53, cab top 2.96, their ratio, the boom-stick pin and the counterweight's rear within 3% (${CAT}, side view p.4)`, () => {
  const { mesh, marks } = build(m.transport(), 0);
  const machine = ['tracks', 'house', 'cab', 'boom', 'stick', 'bucket'].flatMap((k) => points(mesh, marks[k]));
  const x = extent(machine, 0), cab = extent(points(mesh, marks.cab), 1)[1], rear = extent(points(mesh, marks.house), 0)[0];
  near(x[1] - x[0], 9.53, 9.53 * 0.03, 'length');
  near(cab, 2.96, 2.96 * 0.03, 'cab top');
  near((x[1] - x[0]) / cab, 9.53 / 2.96, 9.53 / 2.96 * 0.03, 'length to height');
  near(rear, -2.80, 2.80 * 0.03, 'counterweight rear');
  const pin = points(mesh, marks.pinS), mid = [0, 1].map((j) => (extent(pin, j)[0] + extent(pin, j)[1]) / 2);
  near(mid[0], 5.92, 5.92 * 0.03, 'pin x'); near(mid[1], 1.51, 1.51 * 0.03, 'pin y');
  const track = points(mesh, marks.tracks);
  near(extent(track, 0)[1] - extent(track, 0)[0], 4.45, 4.45 * 0.03, 'track length');
  near(extent(track, 1)[0], 0, 0.01, 'the shoes stand on the ground');
});

test(`published envelope at the pinned joint limits: dig 6.72, reach 9.86, cut 9.37, load 6.49 (research residual 0.13), min load 2.17 (${CAT} p.6)`, () => {
  const { boom: B, stick: S, bucket: K } = m.LIMITS;
  let low = 0, high = 0, reach = 0;
  for (let a = B[0]; a <= B[1]; a += 1) for (let b = S[0]; b <= S[1]; b += 1) for (let c = K[0]; c <= K[1]; c += 1) {
    const [x, y] = m.tipAt(a, b, c);
    low = Math.min(low, y); high = Math.max(high, y);
    if (Math.abs(y) < 0.05) reach = Math.max(reach, x);
  }
  near(-low, 6.72, 0.02, 'dig depth');
  near(reach, 9.86, 0.05, 'reach at ground');
  near(high, 9.37, 0.02, 'cut height');
  /* loading height: the boom up and the bucket hanging, tip 1.57 m under the stick pin */
  near(m.stickTip(B[1], S[1])[1] - m.TIP_m, 6.49, 0.13, 'max load height');
  near(m.stickTip(B[1], S[0])[1] - m.TIP_m, 2.17, 0.02, 'min load height');
});

test('each joint range is reached inside its cylinder stroke, and length and angle invert each other', () => {
  for (const joint of ['boom', 'stick', 'bucket']) {
    const { closed_m, stroke_m } = m.RAMS[joint];
    let last;
    for (let k = 0; k <= 40; k++) {
      const [lo, hi] = m.LIMITS[joint], deg = lo + (hi - lo) * k / 40, len = m.lengthOf(joint, deg);
      assert.ok(len >= closed_m && len <= closed_m + stroke_m, `${joint} ${deg}: ${len}`);
      near(m.angleOf(joint, len), deg, 1e-4, joint);
      if (k > 1) assert.ok((len - last[1]) * (last[1] - last[0]) > 0, `${joint} folds back at ${deg}`);
      last = [last?.[1] ?? len, len];
    }
  }
  near(Math.abs(m.lengthOf('bucket', m.LIMITS.bucket[1]) - m.lengthOf('bucket', m.LIMITS.bucket[0])), 1.104, 0.02, 'bucket stroke used');
});

test(`motion comes from the cylinders: in every frame each length is inside its stroke and equals the distance between its drawn pins; the bucket links keep 0.63, 0.59, 0.44 and 0.40 (four-bar computed from ${CAT} p.4)`, () => {
  for (const s of frames()) {
    const p = m.pins(s);
    for (const [name, base, rod] of [['boom', p.boomBase, p.boomRod], ['stick', p.stickBase, p.stickRod], ['bucket', p.bucketBase, p.D]]) {
      const { closed_m, stroke_m } = m.RAMS[name];
      assert.ok(s[name] >= closed_m - 1e-9 && s[name] <= closed_m + stroke_m + 1e-9, `${name} ${s[name]}`);
      near(dist(base, rod), s[name], 1e-5, name);
    }
    near(dist(p.G, p.D), 0.63, 1e-6); near(dist(p.D, p.C), 0.59, 1e-5); near(dist(p.C, p.T), 0.44, 1e-6); near(dist(p.G, p.T), 0.40, 0.01);
    near(dist(p.F, p.S), 5.7, 1e-9); near(dist(p.S, p.T), 2.9, 1e-9);
  }
});

test('the drawn rams reach their pins: each ram mesh has its eye centred on both', () => {
  for (const s of [m.rest(), m.still(), m.transport(), run(m.rest(), 3), run(m.rest(), 14)]) {
    const { mesh, marks } = build(s), p = m.pins(s);
    for (const [key, base, rod, z] of [['ramBoom', p.boomBase, p.boomRod, m.Z.boomRam], ['ramStick', p.stickBase, p.stickRod, m.Z.arm], ['ramBucket', p.bucketBase, p.D, m.Z.arm]]) {
      const pts = points(mesh, marks[key]);
      for (const pin of [base, rod]) {
        const at = m.world(s, [pin[0], pin[1], z]);
        assert.ok(Math.min(...pts.map((q) => Math.hypot(q[0] - at[0], q[1] - at[1], q[2] - at[2]))) < 0.13, `${key} is off its pin`);
      }
    }
  }
});

test(`a 20 s cycle (typical 18 to 21 s for 20 t, ${BOOK} p.5-25), swing under 11.3 rpm (${CAT}), eased and continuous`, () => {
  assert.equal(m.CYCLE_s, 20);
  const a = run(m.rest(), 1), b = run(a, 20);
  for (const k of ['boom', 'stick', 'bucket', 'swing']) near(a[k], b[k], 1e-6, k);
  let prev, widest = 0;
  for (const s of frames()) {
    if (prev) {
      assert.ok(Math.abs(s.swing - prev.swing) * 30 <= m.SWING_RPM * 6 + 1e-9, `swing ${(s.swing - prev.swing) * 30} deg/s`);
      for (const k of ['boom', 'stick', 'bucket']) assert.ok(Math.abs(s[k] - prev[k]) * 30 < 1, `${k} jumps`);
    }
    widest = Math.max(widest, Math.abs(s.swing));
    prev = s;
  }
  assert.ok(widest >= 60 && widest <= 90, `the dump is ${widest} degrees round`);
});

test('soil leaves the ground in the bucket, is carried round, falls, and the pile grows', () => {
  const at = (t) => run(m.rest(), t - m.rest().t);
  assert.ok(m.pins(at(4.5)).tip[1] < -0.2, 'the teeth are in the ground');
  assert.equal(m.load(at(1)), 0);
  assert.equal(m.load(at(10)), 1);
  assert.ok(m.pins(at(10)).tip[1] > 1.5, 'carried above the ground');
  assert.equal(m.load(at(19)), 0);
  assert.ok(m.falling(at(14.5), null).length > 3);
  assert.equal(m.falling(at(10), null).length, 0);
  assert.ok(m.done(at(19), null) > m.done(at(9), null));
  assert.ok(m.done(run(m.rest(), 20 * 30), null) <= 1);
});

test(`tracking: shoes on the ground stay where they touched it (no skating), at 5.7 km/h (${CAT})`, () => {
  let prev, fastest = 0, travelled = 0;
  for (const s of frames()) {
    if (prev) {
      const v = (s.s - prev.s) * 30;
      fastest = Math.max(fastest, Math.abs(v)); travelled += Math.abs(s.s - prev.s);
      for (let i = 0; i < m.SHOES; i++) {
        const a = m.shoe(i, prev.s), b = m.shoe(i, s.s);
        if (a.y < 0.05 && b.y < 0.05 && Math.abs(a.x) < 1.7 && Math.abs(b.x) < 1.7) near(a.x + prev.s, b.x + s.s, 1e-9, `shoe ${i}`);
      }
    }
    prev = s;
  }
  near(fastest, m.TRAVEL_ms, 0.02); near(m.TRAVEL_ms, 5.7 / 3.6, 0.005);
  assert.ok(travelled > 6);
  assert.equal(prev.s, 0, 'and it comes back to its trench');
});

test('attention tucks the arm, then tracks back from the trench; letting go returns and takes up the cycle where it left off', () => {
  const before = run(m.rest(), 2);
  const held = run(before, 3, true);
  assert.equal(held.w, 1);
  assert.ok(held.s < -0.5, `${held.s}`);
  assert.equal(held.t, before.t);
  const after = run(held, 6);
  assert.equal(after.s, 0); assert.equal(after.w, 0);
  assert.ok(after.t > before.t);
});

test('progress sets the depth dug and the pile, live; bad values are refused', () => {
  assert.equal(m.parseProgress(null), null);
  assert.equal(m.parseProgress('0.25'), 0.25);
  for (const bad of ['', ' ', '-0.1', '1.2', 'half', 'NaN']) assert.throws(() => m.parseProgress(bad), RangeError, `"${bad}"`);
  const s = run(m.rest(), 4.5, false, 0);
  assert.equal(m.done(s, 0.3), 0.3);
  const heap = (p) => { const { mesh, marks } = build(s, p); return extent(points(mesh, marks.heap), 1)[1]; };
  assert.ok(heap(0.9) > heap(0.3) * 1.3, `${heap(0.3)} ${heap(0.9)}`);
  assert.ok(m.pins(m.advance(s, 1 / 60, false, 1)).tip[1] < m.pins(m.advance(s, 1 / 60, false, 0)).tip[1] - 0.5, 'deeper');
});

test('describe() says what it is doing, the boom angle and how much of the job is done', () => {
  assert.match(m.describe(run(m.rest(), 10.5 - m.rest().t), null), /swinging a full bucket, boom at \d+ degrees/i);
  assert.match(m.describe(run(m.rest(), 1), 0.4), /40 percent of the job/);
  assert.match(m.describe(run(m.rest(), 14.5 - m.rest().t), null), /dumping/i);
  assert.match(m.describe(run(m.rest(), 3, true), null), /tracking.*5\.7 km\/h|tracking/i);
});

test('the reduced-motion still is mid-swing with a full bucket and soil falling from the teeth', () => {
  const s = m.still();
  assert.equal(m.load(s), 1);
  assert.ok(Math.abs(s.swing) > 15 && Math.abs(s.swing) < 60);
  assert.equal(m.falling(s, null).length, 2);
});

test('the machine stays in the frame through the whole cycle and the site with it while it digs; meshes finite and bounded', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  let i = 0;
  for (const p of [null, 1]) for (const s of frames(p)) {
    if (i++ % 6) continue;
    const { mesh, marks } = build(s, p);
    assert.ok(mesh.v.every(Number.isFinite));
    assert.ok(mesh.v.length / 10 < 45000, `${mesh.v.length / 10} vertices`);
    for (const [key, range] of Object.entries(marks)) {
      if (s.s !== 0 && (key === 'heap' || key === 'trench' || key === 'soil')) continue;
      for (const q of points(mesh, range)) {
        if (q[1] < 0) continue; /* below ground is hidden by it */
        const d = C.v.sub(q, v.at), x = C.v.dot(d, right) / (v.span[0] / 2), y = C.v.dot(d, up) / (v.span[1] / 2);
        box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
      }
    }
  }
  const seen = box.map((n) => n.toFixed(2)).join(' ');
  assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped: ${seen}`);
  assert.ok((box[1] - box[0]) / 2 > 0.85, `lost in its frame: ${seen}`);
});

/* the ground is the piece's own, so the cut can be a real hole in it */
const groundOf = (s, p = null) => { const mesh = C.createMesh(); m.ground(mesh, s, p); return mesh; };
const covered = (mesh, x, z) => {
  for (let i = 0; i < mesh.i.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [mesh.v[mesh.i[i + k] * 10], mesh.v[mesh.i[i + k] * 10 + 2]]);
    const side = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const d = [side(a, b), side(b, c), side(c, a)];
    if (d.every((n) => n >= -1e-9) || d.every((n) => n <= 1e-9)) return true;
  }
  return false;
};

test('the trench is a hole in the ground, which covers everything else', () => {
  const g = groundOf(m.rest());
  assert.ok(g.v.every((n, i) => Number.isFinite(n) && (i % 10 !== 9 || n === 10)));
  for (const [x, z] of [[5, 0], [6.5, 0.3], [7.2, -0.3]]) assert.ok(!covered(g, x, z), `covered at ${x} ${z}`);
  for (const [x, z] of [[0, 0], [5.5, 2.5], [5.5, -2.5], [2.5, 0], [10, 0]]) assert.ok(covered(g, x, z), `open at ${x} ${z}`);
});

test('mid-drag the bucket is below ground and still seen through the opening', () => {
  const s = run(m.rest(), 4.5), { mesh, marks } = build(s), g = groundOf(s);
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const below = points(mesh, marks.bucket).filter((q) => q[1] < 0);
  const seen = below.filter((q) => { const k = -q[1] / toward[1]; return !covered(g, q[0] + toward[0] * k, q[2] + toward[2] * k); });
  assert.ok(below.length > 100, 'the bucket is in the ground');
  assert.ok(seen.length > below.length * 0.25, `${seen.length} of ${below.length} buried vertices are seen`);
});

test('the ground and the shadow on it have faded out before the canvas edge', () => {
  const g = groundOf(m.rest()), v = m.VIEW, yaw = v.yaw * Math.PI / 180;
  let beyond = 0;
  for (let i = 0; i < g.v.length; i += 10) {
    const x = ((g.v[i] - v.at[0]) * Math.cos(yaw) - (g.v[i + 2] - v.at[2]) * Math.sin(yaw)) / (v.span[0] / 2);
    if (Math.abs(x) >= 1) { beyond++; assert.ok(Math.hypot(g.v[i + 6], g.v[i + 7]) >= 0.82, `${x}`); }
  }
  assert.ok(beyond > 0);
});

test('the machine is large in its frame: no more than 12.3 m across', () => {
  assert.ok(m.VIEW.span[0] <= 12.3, `${m.VIEW.span[0]}`);
});

test('soil falls in mixed sizes onto the heap, which grows when it lands', () => {
  const at = (t) => run(m.rest(), t);
  assert.equal(m.done(at(14.2), null), m.done(at(9), null), 'nothing has landed yet');
  assert.ok(m.done(at(17), null) > m.done(at(14.2), null));
  let low = 0, smallest = Infinity, largest = 0;
  for (let t = 14; t <= 16.4; t += 0.2) {
    const s = at(t);
    for (const l of m.falling(s, null)) {
      smallest = Math.min(smallest, l.r); largest = Math.max(largest, l.r);
      if (l.at[1] > 1.4) continue;
      low++;
      const off = Math.hypot(l.at[0] - m.HEAP[0], l.at[2] - m.HEAP[2]);
      assert.ok(off < 1.3, `a lump lands ${off} m from the heap's middle`);
    }
  }
  assert.ok(low > 5, 'the stream reaches the heap');
  assert.ok(largest > smallest * 3.5, `${smallest} to ${largest}`);
});

test('a click (3 s) is mostly tracking: under way within a second, 2 m back when it ends', () => {
  assert.ok(run(m.rest(), 1, true).s < -0.15);
  assert.ok(run(m.rest(), 3, true).s < -2);
});

test('the tracks move with the distance travelled and only with it', () => {
  const tracks = (s) => { const { mesh, marks } = build(s); return points(mesh, marks.tracks).flat(); };
  const a = m.rest(), b = run(m.rest(), 2, true), first = tracks(a);
  assert.notDeepEqual(tracks(b), first);
  assert.deepEqual(tracks(a), first);
});

test('only a short handrail by the cab stands on the engine deck, as the Cat 320 side drawing shows', () => {
  const { mesh, marks } = build(m.rest()), high = points(mesh, marks.house).filter((q) => q[1] > 2.75);
  const behind = high.filter((q) => q[0] < -1.2 && !(q[0] > -1.95 && q[2] > 0.4 && q[2] < 0.7)); /* the exhaust stack */
  assert.equal(behind.length, 0, `${behind.length} vertices stand over the engine deck`);
  assert.ok(high.some((q) => Math.abs(q[0] + 1.05) < 0.08 && q[1] > 2.88 && q[1] < 2.96), 'no rail top at (-1.05, 2.93)');
});

test('the falling soil is a full stream that thins out, with no specks', () => {
  const at = (t) => m.falling(run(m.rest(), t), null);
  for (const t of [14.4, 14.8, 15.4]) for (const l of at(t)) assert.ok(l.r >= 0.045, `a ${l.r} m speck at ${t} s`);
  assert.ok(at(14.8).length >= 60, `${at(14.8).length} lumps`);
  assert.ok(at(15.9).length < at(14.8).length / 2, `${at(15.9).length} lumps late against ${at(14.8).length}`);
  const { mesh, marks } = build(run(m.rest(), 14.8));
  for (let i = marks.soil[0]; i < marks.soil[1]; i++) assert.notEqual(mesh.v[i * 10 + 9], 8, 'a black lump');
});

test('the trench has a wall on every side, so it is a hole from any angle', () => {
  const { mesh, marks } = build(m.rest()), faces = new Set();
  for (let i = marks.trench[0]; i < marks.trench[1]; i++) {
    const [, y, , nx, ny, nz] = mesh.v.slice(i * 10, i * 10 + 6);
    if (y < -0.3 && Math.abs(ny) < 0.1) for (const [name, n] of [['+x', nx], ['-x', -nx], ['+z', nz], ['-z', -nz]]) if (n > 0.99) faces.add(name);
  }
  assert.equal(faces.size, 4, [...faces].join(' '));
});

const eye = (view, turn) => {
  const yaw = (view.yaw + turn) * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return { toward, right, up: C.v.cross(toward, right) };
};

test('turned to any angle and tracked back, the machine and its site stay in frame', () => {
  const turns = Array.from({ length: 24 }, (_, i) => i * 15), worst = { n: 0 };
  let i = 0;
  for (const p of [null, 1]) for (const s of frames(p)) {
    if (i++ % 12) continue;
    const { mesh, marks } = build(s, p);
    const pts = Object.entries(marks).flatMap(([key, range]) => (key === 'trench' ? [] : points(mesh, range))).filter((q) => q[1] >= 0);
    for (const turn of turns) {
      const v = m.framing(turn, s.s), { right, up } = eye(v, turn), w = v.span[0] / 2, h = v.span[1] / 2;
      const at = (axis, q) => (q[0] - v.at[0]) * axis[0] + (q[1] - v.at[1]) * axis[1] + (q[2] - v.at[2]) * axis[2];
      for (const q of pts) {
        const n = Math.max(Math.abs(at(right, q)) / w, Math.abs(at(up, q)) / h);
        if (n > worst.n) Object.assign(worst, { n, turn, s: s.s });
      }
    }
  }
  assert.ok(worst.n <= 1, `cropped by ${worst.n.toFixed(2)} at turn ${worst.turn}, travel ${worst.s.toFixed(1)}`);
});

test('the rest view is unchanged and the framing moves without a jump', () => {
  assert.deepEqual(m.framing(0, 0), m.VIEW);
  assert.deepEqual(m.framing(360, 0), m.VIEW);
  const ratio = m.VIEW.span[0] / m.VIEW.span[1];
  for (let turn = -180; turn <= 180; turn++) {
    const a = m.framing(turn, 0), b = m.framing(turn + 1, 0);
    assert.ok(Math.abs(a.span[0] / a.span[1] - ratio) < 1e-9, 'the canvas keeps its shape');
    assert.ok(Math.abs(a.span[0] - b.span[0]) < 0.25, `a jump at ${turn}`);
  }
});

test('the ground has faded before the canvas edge at any angle', () => {
  for (let turn = 0; turn < 360; turn += 45) {
    const g = C.createMesh();
    m.ground(g, m.rest(), null, turn);
    const v = m.framing(turn, 0), { right } = eye(v, turn);
    for (let i = 0; i < g.v.length; i += 10) {
      const x = C.v.dot(C.v.sub([g.v[i], 0, g.v[i + 2]], v.at), right) / (v.span[0] / 2);
      if (Math.abs(x) >= 1) assert.ok(Math.hypot(g.v[i + 6], g.v[i + 7]) >= 0.82, `turn ${turn}: ${x}`);
    }
  }
});

await import('../../../creatures/assets/turntable.js');
test('the words name the side it is seen from as it is turned', () => {
  for (const [turn, side] of [[0, 'left'], [90, 'rear'], [180, 'right'], [-90, 'front']]) {
    assert.ok(m.describe(m.rest(), null, turn).endsWith(`Seen from the ${side}.`), m.describe(m.rest(), null, turn));
  }
});

/* where a vertex falls in the picture, in half widths and half heights */
const onScreen = (view, turn) => {
  const { right, up } = eye(view, turn), w = view.span[0] / 2, h = view.span[1] / 2;
  return (q) => [((q[0] - view.at[0]) * right[0] + (q[2] - view.at[2]) * right[2]) / w,
    ((q[0] - view.at[0]) * up[0] + (q[1] - view.at[1]) * up[1] + (q[2] - view.at[2]) * up[2]) / h];
};

test('turned, the camera stays put and the model turns: the same picture, and the ground strokes lie as they do at rest', () => {
  const s = run(m.rest(), 4.5);
  for (const turn of [0, 45, 90, 225, -100]) {
    const drawn = C.createMesh(), view = m.shot(drawn, s, null, turn);
    near((((view.yaw + turn - m.VIEW.yaw) % 360) + 540) % 360 - 180, 0, 1e-9, `camera at turn ${turn}`);
    const still = groundOf(s), from = still.v.length / 10;
    m.model(still, s, null, {});
    const framed = m.framing(turn, s.s), ours = onScreen(view, turn), theirs = onScreen(framed, turn);
    for (let i = from; i < still.v.length / 10; i += 97) {
      const k = i - from, a = theirs(still.v.slice(i * 10, i * 10 + 3));
      const b = ours(drawn.v.slice(drawn.v.length - still.v.length + from * 10 + k * 10).slice(0, 3));
      near(a[0], b[0], 1e-6, `x at turn ${turn}`); near(a[1], b[1], 1e-6, `y at turn ${turn}`);
    }
  }
});

/* the screen box of everything above ground over the whole cycle, standing at its trench, at one turn */
const cycleBoxes = (turns) => {
  const boxes = turns.map(() => [Infinity, -Infinity, Infinity, -Infinity]), maps = turns.map((t) => onScreen(m.framing(t, 0), t));
  let i = 0;
  for (const p of [null, 1]) for (const s of frames(p)) {
    if (s.s !== 0 || i++ % 8) continue;
    const { mesh } = build(s, p);
    for (let j = 0; j < mesh.v.length; j += 20) {
      if (mesh.v[j + 1] < 0) continue;
      const q = [mesh.v[j], mesh.v[j + 1], mesh.v[j + 2]];
      for (let t = 0; t < turns.length; t++) {
        const [x, y] = maps[t](q), b = boxes[t];
        if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; if (y > b[3]) b[3] = y;
      }
    }
  }
  return boxes;
};

test('at every angle the whole cycle, trench and heap are uncropped, and turned it is centred and fills the frame', () => {
  const turns = Array.from({ length: 72 }, (_, i) => i * 5);
  cycleBoxes(turns).forEach(([x0, x1, y0, y1], i) => {
    const turn = turns[i], seen = `turn ${turn}: ${[x0, x1, y0, y1].map((n) => n.toFixed(2)).join(' ')}`;
    assert.ok(x0 >= -1 && x1 <= 1 && y0 >= -1 && y1 <= 1, `cropped at ${seen}`);
    if (turn < 30 || turn > 330) return; /* the rest view keeps its own framing, with headroom for the boom */
    assert.ok(Math.max(x1 - x0, y1 - y0) / 2 > 0.86, `small at ${seen}`);
    assert.ok(Math.abs(x0 + x1) / 2 < 0.1 && Math.abs(y0 + y1) / 2 < 0.1, `off centre at ${seen}`);
  });
});

/* the ground's fade coordinate under a point of the plane, interpolated as the rasteriser does; null in the trench */
const fadeAt = (mesh, x, z) => {
  for (let i = 0; i < mesh.i.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => mesh.v.slice(mesh.i[i + k] * 10, mesh.i[i + k] * 10 + 10));
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
    if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) return Math.hypot(...[6, 7].map((j) => a[j] + u * (b[j] - a[j]) + v * (c[j] - a[j])));
  }
  return null;
};

test('turned, the ground has faded out before the bottom edge of the picture', () => {
  for (let turn = 0; turn < 360; turn += 15) {
    const g = C.createMesh();
    m.ground(g, m.rest(), null, turn);
    const view = m.framing(turn, 0), { right, up, toward } = eye(view, turn), at = onScreen(view, turn);
    for (let k = -1; k <= 1; k += 0.1) {
      /* the point of the ground seen at (k, -1) */
      const q = [0, 1, 2].map((j) => view.at[j] + right[j] * k * view.span[0] / 2 - up[j] * view.span[1] / 2);
      const down = -q[1] / toward[1], x = q[0] + toward[0] * down, z = q[2] + toward[2] * down;
      near(at([x, 0, z])[1], -1, 1e-6, 'on the bottom edge');
      const fade = fadeAt(g, x, z);
      assert.ok(fade === null || fade >= 0.78, `turn ${turn}, across ${k.toFixed(1)}: ${fade.toFixed(2)}`);
    }
  }
});

test('the sprocket turns with the shoes that pass over it, both ways', () => {
  const at = (s) => { const { mesh, marks } = build({ ...m.rest(), s }); return points(mesh, marks.tracks); };
  const AXLE = [-m.WHEELBASE_m / 2, 0.41], turned = (a, b) => ((b - a + 540) % 360) - 180;
  const angle = ([x, y]) => Math.atan2(y - AXLE[1], x - AXLE[0]) * 180 / Math.PI;
  for (const step of [0.02, -0.02]) {
    const from = at(-1), to = at(-1 + step);
    const over = Array.from({ length: m.SHOES }, (_, i) => i).filter((i) => m.shoe(i, -1).x < AXLE[0] - 0.1 && m.shoe(i, -1 + step).x < AXLE[0] - 0.1);
    assert.ok(over.length > 2, `${over.length} shoes on the sprocket`);
    const shoes = turned(m.shoe(over[0], -1).deg, m.shoe(over[0], -1 + step).deg);
    /* its bolts: outside the side frame, and nearer the axle than any shoe */
    const bolts = from.flatMap((p, i) => (Math.abs(p[2]) > m.GAUGE_m / 2 + 0.15 && Math.abs(Math.hypot(p[0] - AXLE[0], p[1] - AXLE[1]) - 0.135) < 0.03 ? [turned(angle(p), angle(to[i]))] : []));
    assert.ok(bolts.length > 20, `${bolts.length} bolt vertices`);
    for (const b of bolts) near(b, shoes, 0.01, `step ${step}: bolts and shoes`);
  }
});

test('two machines with different progress do not redraw each other\'s trench and heap', () => {
  const draw = (own, p) => { const marks = {}, mesh = C.createMesh(); m.model(mesh, m.rest(p), p, marks, own); return own; };
  const a = draw(new Map(), 0.3), heap = a.get('heap'), trench = a.get('trench');
  assert.ok(heap && trench);
  draw(new Map(), 0.8);
  draw(a, 0.3);
  assert.equal(a.get('heap'), heap);
  assert.equal(a.get('trench'), trench);
});
