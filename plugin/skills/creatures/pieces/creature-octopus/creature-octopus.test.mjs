import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-octopus.js');
const C = globalThis.atelierCreature, m = C.octopus;

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const length = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1], q[2] - p[i][2]), 0);

test('eight arms about 4 mantle lengths, the dorsal pair a little shorter (Wikipedia; FAO catalogue)', () => {
  assert.equal(m.ARMS.length, 8);
  const mean = m.ARMS.reduce((s, a) => s + a.long, 0) / 8 / m.ML;
  near(mean, 4, 0.2);
  const dorsal = m.ARMS.filter((a) => a.dorsal), rest = m.ARMS.filter((a) => !a.dorsal);
  assert.equal(dorsal.length, 2);
  for (const d of dorsal) assert.ok(rest.every((a) => a.long > d.long));
  assert.equal(new Set(m.ARMS.map((a) => a.long)).size, 8, 'no two alike');
  for (let i = 0; i < 8; i++) near(length(m.armPath(i, 2.3, 0)), m.ARMS[i].long, m.ARMS[i].long * 0.04);
});

test('suckers sit in two rows, about 40 an arm, shrinking to the tip (FAO catalogue: two rows)', () => {
  const s = m.SUCKERS;
  assert.ok(s.length >= 34 && s.length <= 48);
  assert.deepEqual([...new Set(s.map((x) => x.row))].sort(), [-1, 1]);
  assert.ok(s.at(-1).size < s[0].size / 3);
  assert.ok(new Set(s.slice(1).map((x, i) => (x.at - s[i].at).toFixed(4))).size > 10, 'not evenly spaced like a zipper');
});

test('crawls at 1.54 mantle lengths a second (Huffard 2006, Abdopus aculeatus)', () => {
  assert.equal(m.CRAWL_ML_s, 1.54);
  let s = m.rest();
  for (let i = 0; i < 600; i++) s = m.advance(s, 1 / 60, false);
  near(s.ground / m.ML / 10, 1.54, 0.01);
});

test('jets at 45.3 cm/s against a 7.3 cm/s crawl (Huffard 2006), about 6 times faster', () => {
  near(m.JET_ML_s / m.CRAWL_ML_s, 45.3 / 7.3, 0.01);
  let peak = 0;
  for (let t = 0; t < m.JET_s; t += 0.01) peak = Math.max(peak, -m.jet(t).speed_ML_s);
  near(peak, m.JET_ML_s, 0.05);
  near(m.jet(m.JET_s).speed_ML_s, m.CRAWL_ML_s, 1e-6);
});

test('an anchored arm holds its spot on the ground: no skating', () => {
  let held = 0;
  for (let i = 0; i < 600; i++) {
    const t = i / 100;
    for (let a = 0; a < 8; a++) {
      const p = m.anchor(a, t), q = m.anchor(a, t + 0.01);
      if (!p.planted || !q.planted || p.step !== q.step) continue;
      held++;
      near(q.at[0] + m.crawled(t + 0.01), p.at[0] + m.crawled(t), 1e-9);
      assert.equal(q.at[1], p.at[1]);
    }
  }
  assert.ok(held > 2000);
});

test('crawling has no rhythm: arms are recruited at different moments and no arm repeats within 5 s (Levy & Hochner 2017)', () => {
  const lifts = (a) => { const out = []; let last = m.anchor(a, 0).planted; for (let i = 1; i < 3000; i++) { const now = m.anchor(a, i / 200).planted; if (last && !now) out.push(i / 200); last = now; } return out; };
  const all = m.ARMS.map((_, a) => lifts(a));
  assert.equal(new Set(all.map((l) => l[0].toFixed(2))).size, 8);
  for (const l of all) {
    const gaps = l.slice(1).map((t, i) => t - l[i]);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) > 0.2, gaps.join());
  }
  for (let t = 0; t < 12; t += 0.1) assert.ok(m.ARMS.filter((_, a) => m.anchor(a, t).planted).length >= 3);
});

test('jetting: mantle first, arms straight, trailing and tight together, skin smooth (Huffard 2006)', () => {
  const t = m.JET_PEAK_s, k = m.jet(t).k;
  assert.equal(k, 1);
  assert.equal(m.jet(t).papillae, 0);
  const paths = m.ARMS.map((_, i) => m.armPath(i, 1, k));
  for (const p of paths) {
    const chord = Math.hypot(p.at(-1)[0] - p[0][0], p.at(-1)[1] - p[0][1], p.at(-1)[2] - p[0][2]);
    assert.ok(chord > 0.95 * length(p), 'straight');
    assert.ok(p.at(-1)[0] > p[0][0] + 3 * m.ML, 'trailing behind');
  }
  const tips = paths.map((p) => p.at(-1));
  for (const axis of [1, 2]) assert.ok(Math.max(...tips.map((q) => q[axis])) - Math.min(...tips.map((q) => q[axis])) < 0.8 * m.ML);
  assert.ok(m.mantle(k, 0).tip[0] < paths[0][0][0] - 0.8 * m.ML, 'mantle leads');
});

test('crawling: arms spread and curled, papillae up, mantle breathing', () => {
  assert.equal(m.jet(null).papillae, 1);
  const tips = m.ARMS.map((_, i) => m.armPath(i, 0.7, 0).at(-1));
  assert.ok(Math.max(...tips.map((q) => q[0])) - Math.min(...tips.map((q) => q[0])) > 4 * m.ML);
  const widths = Array.from({ length: 40 }, (_, i) => m.mantle(0, i / 10).wide);
  assert.ok(Math.max(...widths) / Math.min(...widths) > 1.08);
});

test('nothing sinks through the ground', () => {
  for (let t = 0; t < 8; t += 0.13) for (let a = 0; a < 8; a++) for (const p of m.armPath(a, t, 0)) assert.ok(p[1] >= -0.02, `${a} ${t} ${p[1]}`);
});

test('held, it jets once, then crawls on', () => {
  let s = m.rest(), jets = 0;
  for (let i = 0; i < 360; i++) { const was = s.jet_s; s = m.advance(s, 1 / 60, true); if (was === null && s.jet_s !== null) jets++; }
  assert.equal(jets, 1);
  assert.equal(s.jet_s, null);
});

const toCam = [0, Math.sin(21 * Math.PI / 180), Math.cos(21 * Math.PI / 180)];

test('the eyes are turrets facing the viewer, apart on the drawing, crawling and jetting', () => {
  for (const k of [0, 1]) {
    const [near_, far] = m.eyes(k);
    for (const e of [near_, far]) {
      assert.ok(C.v.dot(e.out, toCam) > 0.5, `faces away: ${e.out}`);
      assert.ok(C.v.len(C.v.sub(e.at, e.base)) > e.r, 'raised');
    }
    assert.ok(far.at[0] - near_.at[0] > near_.r + far.r, 'the far eye is not hidden behind the near one');
  }
});

test('a sucker is mostly pale rim round a small dark centre (a band takes its inner ring\'s material)', () => {
  const mesh = C.createMesh();
  m.cup(mesh, [0, 0, 0], [0, 1, 0], 0.1);
  const area = {};
  for (let t = 0; t < mesh.i.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => mesh.v.slice(mesh.i[t + k] * 10, mesh.i[t + k] * 10 + 10));
    const size = C.v.len(C.v.cross(C.v.sub(b, a), C.v.sub(c, a))) / 2;
    area[c[9]] = (area[c[9]] ?? 0) + size;
  }
  const total = Object.values(area).reduce((s, v) => s + v);
  assert.ok(area[9] / total > 0.55, `pale ${area[9] / total}`);
  assert.ok(area[8] / total > 0.15, `dark ${area[8] / total}`);
});

test('jetting, the arms trail as one tapered bundle', () => {
  const paths = m.ARMS.map((_, a) => m.armPath(a, 1, 1));
  const spread = (i) => {
    const q = paths.map((p) => p[i]), mid = [1, 2].map((j) => q.reduce((s, p) => s + p[j], 0) / 8);
    return Math.max(...q.map((p) => Math.hypot(p[1] - mid[0], p[2] - mid[1])));
  };
  const n = paths[0].length - 1;
  assert.ok(spread(Math.round(n * 0.75)) < spread(Math.round(n * 0.12)) * 0.6, `${spread(Math.round(n * 0.12))} ${spread(Math.round(n * 0.75))}`);
});

test('jetting, a ripple runs down the bundle from mouth to tips', () => {
  const a = 3, wave = (t, i) => m.armPath(a, t, 1)[i][1] - m.armPath(a, t, 1)[0][1];
  const n = m.armPath(a, 1, 1).length - 1, i = Math.round(n * 0.8);
  const heights = Array.from({ length: 60 }, (_, f) => wave(1 + f / 60, i));
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.12);
});

test('at jet speed the pebbles are streaks longer than a frame\'s travel, so they do not strobe', () => {
  let s = m.rest(), fast = 0;
  for (let f = 0; f < 200; f++) {
    const was = s;
    s = m.advance(s, 1 / 60, true);
    const travel = Math.abs(s.ground - was.ground);
    assert.ok(2 * m.streak(was.jet_s) >= travel - 1e-9 || travel < 0.04, `frame ${f}: ${travel} ${m.streak(was.jet_s)}`);
    assert.ok(Math.abs(s.drift - was.drift) <= 0.055, `floor dashes jump ${s.drift - was.drift}`);
    if (travel > 0.1) fast++;
  }
  assert.ok(fast > 30);
  assert.equal(m.streak(null), 0);
});

test('a small eye on a much wider turret: smaller than a tenth of the mantle length (design value)', () => {
  for (const k of [0, 1]) for (const e of m.eyes(k)) {
    assert.ok(e.r < 0.1 * m.ML && e.r > 0.06 * m.ML, `${e.r / m.ML}`);
    assert.ok(e.turret >= 1.5 * e.r);
  }
});

test('no white in the eye: a mid-toned iris, a level bar pupil, a skin lid over the top', () => {
  for (const eye of m.eyes(0)) {
    const mesh = C.createMesh();
    m.eyeball(mesh, eye);
    const across = C.v.norm(C.v.cross([0, 1, 0], eye.out)), over = C.v.cross(eye.out, across);
    const verts = Array.from({ length: mesh.v.length / 10 }, (_, i) => {
      const v = mesh.v.slice(i * 10, i * 10 + 10), d = C.v.sub(v, eye.at);
      return { x: C.v.dot(d, across), y: C.v.dot(d, over), z: C.v.dot(d, eye.out), paint: v[8], material: v[9] };
    });
    assert.ok(!verts.some((v) => v.material === 9), 'no light-in-every-theme part');
    const iris = verts.filter((v) => v.material === 19), pupil = verts.filter((v) => v.material === 8);
    assert.ok(iris.length && iris.every((v) => v.paint > 0.2 && v.paint < 0.65), 'iris a mid tone, not black or white');
    const span = (axis) => Math.max(...pupil.map((v) => v[axis])) - Math.min(...pupil.map((v) => v[axis]));
    assert.ok(span('x') > 3 * span('y'), 'a horizontal bar');
    const front = Math.max(...iris.map((v) => v.z));
    const lid = verts.filter((v) => v.material >= 40 && Math.abs(v.x) < 0.25 * eye.r && v.z > front && v.y > 0);
    const edge = Math.min(...lid.map((v) => v.y));
    assert.ok(edge > 0.15 * eye.r && edge < 0.6 * eye.r, `lid edge at ${edge / eye.r}`);
  }
});
