import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./mended-manta.js');
const C = globalThis.atelierCreature, m = C.manta;
const FISH = 'https://wordpress.lehigh.edu/kwm213/files/2017/01/Fish_2016-1smh7sk.pdf';
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (s, seconds, held) => { for (let i = 0; i < Math.round(seconds * 120); i++) s = m.advance(s, 1 / 120, held); return s; };
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n));
const span = (a) => Math.max(...a) - Math.min(...a);
const dist = (a, b) => C.v.len(C.v.sub(a, b));
const PHASES = range(48, (p) => p), TIMES = [0, 0.3, 0.6, 1.2, 1.8, 2.6, 3.6, 4, 9];

test(`stroke frequency is 0.189 + 0.223 U Hz, at U = 0.36 body lengths a second about 0.27 Hz (${FISH})`, () => {
  near(m.beatHz(0.36), 0.189 + 0.223 * 0.36, 1e-12);
  assert.equal(m.U, 0.36);
  near(run(m.rest(), 10, false).phase, 10 * m.beatHz(0.36), 1e-6);
});

test(`span 3.50 m on a body of 1.85 m (${FISH})`, () => {
  assert.equal(m.BL, 1.85);
  near(m.wing(1, 1, 0, 0.3, 0)[2] - m.wing(-1, 1, 0, 0.3, 0)[2], 3.5, 1e-9);
});

test(`each tip travels 0.824 body lengths peak to peak, within the stated spread of 0.225 (${FISH})`, () => {
  for (const side of [-1, 1]) {
    const travel = span(range(240, (p) => m.wing(side, 1, 0, p, 1)[1])) / m.BL;
    near(travel, 0.824, 0.225);
    near(travel, 0.824, 0.01);
  }
});

test(`the wing twists about 30 degrees at three quarters of the half span (${FISH}, from one photograph)`, () => {
  const twist = Math.max(...range(240, (p) => {
    const a = m.wing(1, 0.75, 0, p, 1), b = m.wing(1, 0.75, 1, p, 1);
    return Math.atan2(Math.abs(a[1] - b[1]), Math.abs(a[0] - b[0])) * 180 / Math.PI;
  }));
  near(twist, 30, 4);
});

test('at cruise both drawn wings, living and frame, agree in phase and tip travel', () => {
  /* the outermost vertex on each side of the built model */
  const tips = range(16, (phase) => {
    const mesh = m.model(C.createMesh(), { ...m.rest(), phase });
    const out = [[0, 0], [0, 0]];
    for (let i = 0; i < mesh.v.length; i += 10) {
      const z = mesh.v[i + 2], k = z > 0 ? 1 : 0;
      if (Math.abs(z) > out[k][0]) out[k] = [Math.abs(z), mesh.v[i + 1]];
    }
    return out.map((o) => o[1]);
  });
  for (const [living, frame] of tips) near(living, frame, 0.07);
  near(span(tips.map((t) => t[0])) / span(tips.map((t) => t[1])), 1, 0.05);
});

test('the frame stays joined: every ray runs from the leading spar to the trailing beam, the spar from the collar', () => {
  for (const phase of PHASES) for (const t of TIMES) {
    const f = m.frame(phase, m.turnAt(t));
    for (const ray of f.rays) for (const beam of [ray.top, ray.bottom]) {
      assert.ok(Math.min(...f.spar.map((p) => dist(p, beam[0]))) < 0.05, 'root off the spar');
      assert.ok(Math.min(...f.trail.map((p) => dist(p, beam.at(-1)))) < 0.05, 'end off the trailing beam');
    }
    assert.ok(dist(f.spar.at(-1), f.trail.at(-1)) < 1e-6, 'the beams meet at the tip');
    assert.ok(Math.abs(f.spar[0][2] - m.ROOT_z) < 0.05 && Math.abs(f.trail[0][2] - m.ROOT_z) < 0.05, 'root off the collar');
  }
});

test('members never cross through the cycle or the turn: rays stay apart and each keeps two beams with depth', () => {
  for (const phase of PHASES) for (const t of TIMES) {
    const f = m.frame(phase, m.turnAt(t));
    assert.equal(f.rays.length, 5);
    f.rays.forEach((ray, i) => {
      const mid = Math.floor(ray.top.length / 2);
      assert.ok(ray.top[mid][1] - ray.bottom[mid][1] > 0.02, `ray ${i} has no depth`);
      for (let k = 0; k < ray.top.length; k++) assert.ok(ray.top[k][1] >= ray.bottom[k][1] - 1e-9, `ray ${i} beams cross`);
      const next = f.rays[i + 1];
      if (next) for (let k = 0; k < ray.top.length; k++) {
        assert.ok(next.top[k][2] - ray.top[k][2] > 0.03, `rays ${i} and ${i + 1} cross at phase ${phase}, t ${t}`);
        assert.ok(dist(next.top[k], ray.top[k]) > 0.06);
      }
    });
  }
});

test('the frame tapers to the tip and its rays are unevenly spaced (design)', () => {
  const f = m.frame(0.2, m.turnAt(99));
  const depth = f.rays.map((r) => Math.max(...r.top.map((p, k) => p[1] - r.bottom[k][1])));
  assert.ok(depth[0] > depth[4] * 2, `${depth}`);
  assert.ok(new Set(m.RAY_s.slice(1).map((s, i) => (s - m.RAY_s[i]).toFixed(3))).size > 1);
});

test('the turn: struts close by 0.6 s, the machine wing halves and the body rolls 25 degrees, then it matches again (design beats)', () => {
  near(m.turnAt(0).close, 0, 1e-9);
  near(m.turnAt(0.6).close, 1, 1e-9);
  near(m.turnAt(1.8).amp, 0.5, 0.01);
  near(Math.abs(m.turnAt(1.8).roll_rad) * 180 / Math.PI, 25, 0.5);
  assert.deepEqual(m.turnAt(m.TURN_s), m.turnAt(0));
  near(m.turnAt(m.TURN_s - 0.01).amp, 1, 0.02);
});

test('attention starts one turn; the living wing keeps beating and the phase stays shared', () => {
  let s = m.advance(m.rest(), 1 / 60, true);
  assert.ok(s.t_s < 0.1);
  s = run(s, 6, true);
  assert.ok(s.t_s >= m.TURN_s, 'one turn per visit');
  near(s.phase, (6 + 1 / 60) * m.BEAT_Hz, 1e-6);
});

test('a turn begins and ends without any part jumping', () => {
  const at = (now) => m.model(C.createMesh(), now).v;
  const far = (a, b) => a.reduce((max, v, i) => (i % 10 < 3 ? Math.max(max, Math.abs(v - b[i])) : max), 0);
  const before = run(m.rest(), 6, false);
  const started = m.advance(before, 1e-4, true);
  assert.ok(started.t_s < 0.01);
  assert.ok(far(at(before), at(started)) < 0.01, `start: ${far(at(before), at(started))}`);
  const after = run(started, 6, true);
  assert.ok(far(at(after), at({ ...after, t_s: m.TURN_s - 1e-4 + 0.45 })) < 0.01, 'the tail has settled by the end');
});

test('the reduced-motion still is at the top of the stroke', () => {
  near(m.wing(1, 1, 0, m.STILL.phase, 1)[1], Math.max(...range(240, (p) => m.wing(1, 1, 0, p, 1)[1])), 0.01);
  assert.ok(m.STILL.t_s >= m.TURN_s);
});

test('a smooth trailing edge: concave toward the tip, no bat scallops', () => {
  const x = range(61, (p) => m.wing(-1, p * 61 / 60, 1, 0, 0)[0]);
  const bends = x.slice(2).map((v, i) => Math.sign(v - 2 * x[i + 1] + x[i])).filter(Boolean);
  assert.ok(bends.filter((b, i) => i && b !== bends[i - 1]).length <= 2);
});

test('the head: lobes reach ahead of a straight mouth, a small dark eye at each side', () => {
  const mesh = m.model(C.createMesh(), m.rest()), head = C.landmarks(mesh);
  assert.ok(m.LOBE.tip[0] > m.MOUTH[0][0] + 0.2);
  assert.equal(new Set(m.MOUTH.map((p) => p[1])).size, 1, 'a mouth that smiles');
  assert.ok(m.EYE_r < 0.03 * m.BL);
  assert.ok(Math.abs(head.eyes[1][2]) > Math.abs(m.MOUTH[0][2]), 'eyes at the sides');
  for (let i = 0; i < mesh.v.length; i += 10) if (dist(mesh.v.slice(i, i + 3), head.eyes[1]) < 0.04) assert.notEqual(mesh.v[i + 9], 9);
});

test('one accent: a transponder at the collar, on the machine side', () => {
  const mesh = m.model(C.createMesh(), m.rest()), at = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 9] === 4) at.push(mesh.v.slice(i, i + 3));
  assert.ok(at.length && at.every((p) => p[2] > 0 && p[2] < m.ROOT_z + 0.1));
});

test('the frame holds the whole cycle and the turn, and the animal fills it', () => {
  const v = m.VIEW, { right, up } = (() => {
    const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180;
    const toward = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
    const r = [Math.cos(y), 0, -Math.sin(y)];
    return { right: r, up: C.v.cross(toward, r) };
  })();
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const t_s of TIMES) for (const phase of range(12, (p) => p)) {
    const mesh = m.model(C.createMesh(), { ...m.rest(), phase, t_s });
    assert.ok(mesh.v.every(Number.isFinite), 'a vertex is not a number');
    for (let i = 0; i < mesh.v.length; i += 10) {
      const p = [mesh.v[i] - v.at[0], mesh.v[i + 1] - v.at[1], mesh.v[i + 2] - v.at[2]];
      const x = C.v.dot(p, right) / (v.span[0] / 2), y = C.v.dot(p, up) / (v.span[1] / 2);
      box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
    }
  }
  const seen = box.map((n) => n.toFixed(2)).join(' ');
  assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped: ${seen}`);
  assert.ok((box[1] - box[0]) / 2 > 0.85 && (box[3] - box[2]) / 2 > 0.8, `lost in its frame: ${seen}`);
});

/* markings and fins from https://commons.wikimedia.org/wiki/File:Manta_birostris-Thailand3.jpg (shape by eye) */
test('the shoulder patch is its own shape on the living side, with an irregular rear edge, not a gradient in the skin', () => {
  const back = m.SHOULDER.back.map((p) => p[1]), turns = back.slice(2).map((v, i) => Math.sign(v - back[i + 1]) !== Math.sign(back[i + 1] - back[i])).filter(Boolean);
  assert.ok(turns.length >= 4, 'a ruled edge');
  const mesh = m.model(C.createMesh(), m.rest()), pale = { '-1': 0, 1: 0 }, between = [];
  for (let i = 0; i < mesh.v.length; i += 10) {
    const [x, y, z] = mesh.v.slice(i, i + 3), tone = mesh.v[i + 8];
    if (mesh.v[i + 9] !== C.SCUTE || mesh.v[i + 4] < 0.5 || x < 0.1 || x > 0.5 || Math.abs(z) > 0.8 || y < -0.05) continue;
    if (tone > 0.85) pale[Math.sign(z) || 1]++; else if (tone > 0.7) between.push(tone);
  }
  assert.ok(pale['-1'] > 60, `${pale['-1']}`);
  assert.equal(pale['1'], 0);
  assert.equal(between.length, 0, 'the marking fades into the skin');
});

test('strokes cross the back and do not run to the tail', () => {
  const along = Math.abs(m.strokeAt(0.3, 0) - m.strokeAt(-0.4, 0)), across = Math.abs(m.strokeAt(0.3, 0.02) - m.strokeAt(0.3, 0));
  assert.ok(along > 0.4 && across < 0.1, `${along} ${across}`);
});

test('the head fins are flat blades with rounded ends, not horns (https://commons.wikimedia.org/wiki/File:Giant_oceanic_manta_ray.jpg)', () => {
  const wide = m.LOBE.points.map((p) => p[3]);
  assert.ok(wide.at(-2) > 0.6 * Math.max(...wide), 'pointed');
  assert.ok(m.LOBE.thick < 0.3 * Math.max(...wide));
});

test('the tail grows out of the body, tapers to a whip and lies in a slight curve (design)', () => {
  const t = m.tailPath(0.2, 0);
  assert.ok(t[0][0] > -0.8 && t[0][3] >= 0.045, 'no root in the body');
  assert.ok(t[0][3] > 8 * t.at(-1)[3]);
  t.slice(1).forEach((p, i) => assert.ok(p[3] <= t[i][3] && p[0] < t[i][0]));
  const mid = t[Math.floor(t.length / 2)], chord = t[0][2] + (t.at(-1)[2] - t[0][2]) * (mid[0] - t[0][0]) / (t.at(-1)[0] - t[0][0]);
  assert.ok(Math.abs(mid[2] - chord) > 0.025, 'a ruled stick');
});

test('the two outer bays are left open: no skin, no braces, one rung a ray (design)', () => {
  const f = m.frame(0.2, m.turnAt(99));
  assert.deepEqual(f.rays.slice(3).map((r) => r.rungs.length), [1, 1]);
  assert.deepEqual(f.rays.map((r) => r.braced), [true, true, false, false, false]);
  const mesh = m.model(C.createMesh(), m.rest());
  for (let i = 9; i < mesh.v.length; i += 10) assert.notEqual(mesh.v[i], C.MEMBRANE);
});

test('no marking stands off the body: every white vertex lies on the skin it marks', () => {
  const mesh = m.model(C.createMesh(), m.rest());
  for (let i = 0; i < mesh.v.length; i += 10) {
    if (mesh.v[i + 9] !== C.SCUTE || Math.abs(mesh.v[i + 8] - 0.9) > 1e-6) continue;
    const x = mesh.v[i], a = -mesh.v[i + 2];
    if (a > 0.3 && a < 1.3) assert.ok(x <= m.wing(-1, (a - 0.3) / 1.45, 0, 0, 0)[0] + 0.01, `off the leading edge at x ${x}, a ${a}`);
  }
});
