import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-turtle.js');
const C = globalThis.atelierCreature, m = C.turtle;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (state, seconds, held) => { for (let i = 0; i < Math.round(seconds * 240); i++) state = m.advance(state, 1 / 240, held); return state; };
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n));
const span = (a) => Math.max(...a) - Math.min(...a);

const elevation = (p) => m.stroke(p).elevation;

test('one limb beat takes 4.2 s (van der Geest et al. 2022)', () => {
  assert.equal(m.BEAT_s, 4.2);
  near(run(m.rest(), 8.4, false).phase, 2, 1e-6);
});

test('five stages share the beat 20, 19, 19, 28 and 14 percent (van der Geest et al. 2022)', () => {
  assert.deepEqual(m.STAGES.map((s) => s.share), [0.2, 0.19, 0.19, 0.28, 0.14]);
  assert.deepEqual(m.STAGES.map((s) => s.name), ['downstroke', 'sweep', 'first recovery', 'upstroke', 'second recovery']);
  assert.equal(m.stageAt(0.1), 'downstroke'); assert.equal(m.stageAt(0.3), 'sweep');
  assert.equal(m.stageAt(0.5), 'first recovery'); assert.equal(m.stageAt(0.7), 'upstroke'); assert.equal(m.stageAt(0.95), 'second recovery');
});

test('the upstroke runs at about half the speed of the downstroke (van der Geest et al. 2022)', () => {
  const speed = (from, to) => Math.abs(elevation(to) - elevation(from)) / ((to - from) * m.BEAT_s);
  const ratio = speed(0.58, 0.86) / speed(0, 0.2);
  assert.ok(ratio > 0.4 && ratio < 0.65, `${ratio}`);
});

test('the flipper twists from -72 degrees going down to +28 going up, the elbow to 28 in the first recovery (van der Geest et al. 2022)', () => {
  const twist = range(1000, (p) => m.stroke(p).twist);
  near(Math.min(...twist), -72, 0.5); near(Math.max(...twist), 28, 0.5);
  const elbow = range(1000, (p) => m.stroke(p).elbow);
  near(Math.max(...elbow), 28, 0.5);
  assert.equal(m.stageAt(elbow.indexOf(Math.max(...elbow)) / 1000 - 0.001), 'first recovery');
});

test('the stroke is a closed loop with no jumps', () => {
  for (const k of ['elevation', 'sweep', 'twist', 'elbow']) {
    const a = range(1000, (p) => m.stroke(p)[k]);
    a.forEach((v, i) => assert.ok(Math.abs(v - a[(i + 1) % 1000]) < 1.2, `${k} jumps at ${i}`));
  }
});

/* estimated from a Borowski plate, https://commons.wikimedia.org/w/index.php?search=Chelonia+mydas+illustration+plate&title=Special:MediaSearch&type=image */
test('proportions (estimated from a Borowski plate): width 0.67 of the shell, fore flipper 0.6, hind 0.27, head and neck 0.3', () => {
  near(2 * Math.max(...range(200, (p) => m.halfWidth(p * m.CL - m.CL / 2))) / m.CL, 0.67, 0.02);
  near(m.FORE_m / m.CL, 0.6, 0.01); near(m.HIND_m / m.CL, 0.27, 0.01); near(m.HEAD_m / m.CL, 0.3, 0.01);
});

test('a green turtle shell: 5 vertebral, 4 costal a side, marginals round the rim; a low dome, not a tortoise', () => {
  const count = (kind) => m.SEEDS.filter((s) => s[2] === kind).length;
  assert.equal(count('vertebral'), 5); assert.equal(count('costal'), 8);
  assert.ok(count('marginal') >= 22);
  assert.ok(m.HEIGHT_m / m.CL < 0.25);
});

test('attention lifts its head to breathe, and it goes back down after', () => {
  const up = run(m.rest(), 3, true);
  assert.ok(up.breathe > 0.9);
  assert.ok(run(up, 3, false).breathe < 0.05);
});

test('the still has the fore flippers at the top of the stroke', () => {
  near(elevation(m.STILL.phase), Math.max(...range(1000, elevation)), 0.5);
});

test('the frame holds the whole cycle, and the animal fills it', () => {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const state of Array.from({ length: 20 }, (_, i) => ({ phase: i / 20, breathe: i % 3 === 0 ? 1 : 0 }))) {
    const mesh = m.model(C.createMesh(), state);
    for (let i = 0; i < mesh.v.length; i += 10) {
      const p = [mesh.v[i] - v.at[0], mesh.v[i + 1] - v.at[1], mesh.v[i + 2] - v.at[2]];
      const x = C.v.dot(p, right) / (v.span[0] / 2), y = C.v.dot(p, up) / (v.span[1] / 2);
      box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
    }
    assert.ok(mesh.v.every(Number.isFinite), 'a vertex is not a number');
  }
  const seen = box.map((n) => n.toFixed(2)).join(' ');
  assert.ok(box[0] >= -1 && box[1] <= 1 && box[2] >= -1 && box[3] <= 1, `cropped: ${seen}`);
  assert.ok((box[1] - box[0]) / 2 > 0.8 && (box[3] - box[2]) / 2 > 0.7, `lost in its frame: ${seen}`);
});

/* how much of the near flipper, past its shoulder, is drawn over the shell's outline on screen */
function overShell(phase) {
  const v = m.VIEW, yaw = v.yaw * Math.PI / 180, pitch = v.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
  const on = (p) => [C.v.dot(p, right), C.v.dot(p, up)];
  const shell = [];
  for (let i = 0; i <= 60; i++) {
    const x = -1 + i / 30, w = m.halfWidth(x);
    for (let j = 0; j <= 20; j++) { const t = -1 + j / 10; shell.push(on([x, 0.015 + m.HEIGHT_m * (1 - Math.abs(t) ** 2.3) ** 0.75 * (1 - 0.5 * (x - 0.08) ** 2), t * w])); }
  }
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (pts) => pts.reduce((h, p) => { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); return h; }, []).slice(0, -1);
  const sorted = shell.sort((a, b) => a[0] - b[0] || a[1] - b[1]), hull = [...half(sorted), ...half([...sorted].reverse())];
  const path = C.resample(m.foreShaft(phase, 1), 60).slice(15);
  return path.filter((p) => { const q = on(p); return hull.every((a, i) => turn(a, hull[(i + 1) % hull.length], q) >= 0); }).length / path.length;
}

test('in the still the near flipper stands clear of the shell: under a fifth of it is drawn across', () => {
  assert.ok(overShell(m.STILL.phase) < 0.2, `${overShell(m.STILL.phase)}`);
});

test('a flipper never folds: at every stage its tip stays well out from the shoulder and no part points back inward', () => {
  for (let p = 0; p < 1; p += 0.01) {
    const path = m.foreShaft(p, 1), tip = path.at(-1);
    assert.ok(tip[2] - path[0][2] > 0.3 * m.FORE_m, `tip ${(tip[2] - path[0][2]).toFixed(2)} out at ${p.toFixed(2)}`);
    path.slice(1).forEach((q, i) => assert.ok(q[2] - path[i][2] > 0, `turns in at ${p.toFixed(2)}`));
  }
});

const materials = (mesh) => mesh.v.filter((_, i) => i % 10 === 9);

test('the shell is rayed shields (growth striations from each plate, not rings), head and flippers polygonal plates', () => {
  const have = new Set(materials(m.model(C.createMesh(), m.STILL)).map((n) => Math.floor(n + 1e-9)));
  assert.ok(have.has(C.RAYED) && have.has(C.SKIN_PLATE));
  assert.ok(!have.has(C.SCUTE));
});

test('shellAt: offset from the plate\'s own centre, distance to its seam, a shade for the whole plate', () => {
  const [x0, z0] = m.SEEDS[1], at = m.shellAt(x0 + 0.03, 0.04 / m.halfWidth(x0 + 0.03));
  near(at[0], 0.03, 1e-9); near(at[1], 0.04, 1e-9);
  assert.ok(at[2] > 0.02 && at[3] >= 0 && at[3] <= 1);
  near(m.shellAt(x0, 0)[3], at[3], 1e-12);
});

/* head shields of Chelonia mydas, from https://commons.wikimedia.org/wiki/File:Chelonia_mydas_head_scutes.png */
const shields = (name) => m.SHIELDS.filter((c) => c.name === name);
const extent = (c, k) => span(c.poly.map((p) => p[k])); /* [along from the nape, across round the head], metres */

test('one pair of elongated prefrontals between the eyes, meeting on the midline', () => {
  const pair = shields('prefrontal');
  assert.equal(pair.length, 2);
  for (const c of pair) {
    assert.ok(extent(c, 0) > 1.6 * extent(c, 1), `${extent(c, 0)} long, ${extent(c, 1)} wide`);
    assert.ok(Math.min(...c.poly.map((p) => Math.abs(p[1]))) < 1e-9, 'off the midline');
    assert.ok(Math.min(...c.poly.map((p) => p[0])) < m.EYE.d && Math.max(...c.poly.map((p) => p[0])) > m.EYE.d + 0.04);
  }
});

test('a column of postoculars behind the eye, each larger than any scale of the eyelids', () => {
  const area = (c) => Math.abs(c.poly.reduce((a, p, i) => { const q = c.poly[(i + 1) % c.poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const post = shields('postocular'), lid = shields('lid');
  assert.ok(post.length >= 6, 'three or more a side');
  assert.ok(post.every((c) => Math.max(...c.poly.map((p) => p[0])) < m.EYE.d));
  assert.ok(Math.min(...post.map(area)) > Math.max(...lid.map(area)));
});

const near_eye = (mesh, radius) => {
  const eye = C.landmarks(mesh).eyes[1], out = [];
  for (let i = 0; i < mesh.v.length; i += 10) {
    const p = mesh.v.slice(i, i + 3);
    if (C.v.len(C.v.sub(p, eye)) < radius) out.push({ p, material: mesh.v[i + 9], uvw: mesh.v.slice(i + 6, i + 9), eye });
  }
  return out;
};

test('no pale lid rim: nothing round the eye is painted pale', () => {
  for (const q of near_eye(m.model(C.createMesh(), m.STILL), 1.25 * m.EYE.r)) {
    assert.ok(q.material !== 9 && q.material !== 11, `material ${q.material}`);
    if (Math.floor(q.material) === m.SHIELD) assert.ok(q.uvw[2] <= 0.45, `pale ${q.uvw[2]}`);
  }
});

test('the eye sits under an overhanging shelf: the skin above reaches further out than the eyeball', () => {
  const mesh = m.model(C.createMesh(), m.STILL), around = near_eye(mesh, 2.2 * m.EYE.r);
  const eye = around[0].eye, side = C.v.norm(C.v.sub(eye, C.landmarks(mesh).eyes[0])), top = C.landmarks(mesh).up;
  const out = (q) => C.v.dot(C.v.sub(q.p, eye), side), high = (q) => C.v.dot(C.v.sub(q.p, eye), top);
  const ball = around.filter((q) => C.v.len(C.v.sub(q.p, eye)) < 1.05 * m.EYE.r && Math.abs(high(q)) < 0.3 * m.EYE.r);
  const shelf = around.filter((q) => high(q) > 0.7 * m.EYE.r && high(q) < 1.6 * m.EYE.r);
  assert.ok(Math.max(...shelf.map(out)) > Math.max(...ball.map(out)) + 0.003, `${Math.max(...shelf.map(out))} against ${Math.max(...ball.map(out))}`);
});

test('scales are seams and hatching in the material: no ink line is ruled on the head', () => {
  assert.ok(!materials(m.model(C.createMesh(), m.STILL)).includes(11));
});

test('a head built once is posed every frame without drifting', () => {
  const first = m.model(C.createMesh(), m.STILL).v.slice();
  m.model(C.createMesh(), { phase: 0.4, breathe: 1 });
  assert.deepEqual(m.model(C.createMesh(), m.STILL).v, first);
});

test('a beak, not a smile: the cutting edge runs back and down from the tip to a corner below the eye, never sagging', () => {
  const t = m.TOMIUM; /* [along from the nape, height] */
  const [d0, y0] = t[0], [d1, y1] = t.at(-1);
  assert.ok(y1 < y0 && d1 < d0, 'back and down');
  assert.ok(Math.abs(d1 - m.EYE.d) < 0.06 && y1 < m.EYE.y - 0.06, 'the corner is under the eye');
  for (const [d, y] of t) assert.ok(y >= y0 + (y1 - y0) * (d - d0) / (d1 - d0) - 1e-9, `sags at ${d}`);
});

test('the eye sits back from the beak on the skull ratio, dark, with no white and no brow line to scowl with', () => {
  near((m.BEAK_d - m.EYE.d) / (m.BEAK_d - m.SKULL_d), C.SKULLS.turtle.eye, 0.04);
  const mesh = m.model(C.createMesh(), m.STILL), eye = C.landmarks(mesh).eyes[1];
  for (let i = 0; i < mesh.v.length; i += 10) {
    if (C.v.len(C.v.sub(mesh.v.slice(i, i + 3), eye)) > 0.05) continue;
    assert.ok(mesh.v[i + 9] !== 9, 'white at the eye');
  }
});
