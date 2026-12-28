import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-sling-strider.js');
const C = globalThis.atelierCreature, m = C.slingStrider;
const { sub, len, dot, norm } = C.v;

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const times = (seconds, step = 0.01) => Array.from({ length: Math.round(seconds / step) }, (_, i) => i * step);
const planted = (t) => m.legs(t / m.CYCLE_s).filter((l) => l.planted);
const toCam = () => { const y = m.VIEW.yaw * Math.PI / 180, p = m.VIEW.pitch * Math.PI / 180; return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; };

// The one sourced relation: Froude number Fr = v^2/(gL), https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/
// Fr = 0.25, L = 1.5 m and g = 1/6 g are design values.
test('walks at the speed Fr = v^2/gL gives for Fr 0.25, 1.5 m hips, 1/6 g (https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/)', () => {
  near(m.SPEED_m_s, Math.sqrt(0.25 * 9.81 / 6 * 1.5), 1e-9);
  near(m.SPEED_m_s, 0.78, 0.005);
});

test('two feet are always planted, and each leg swings once a cycle for 0.9 s (design)', () => {
  const swinging = [0, 0, 0];
  for (const t of times(m.CYCLE_s)) {
    assert.ok(planted(t).length >= 2, `${t}`);
    m.legs(t / m.CYCLE_s).forEach((l, i) => { if (!l.planted) swinging[i] += 0.01; });
  }
  for (const s of swinging) near(s, 0.9, 0.03);
});

test('a planted foot does not skate: it stays on one spot of the ground as the body passes', () => {
  let held = 0;
  const all = times(m.CYCLE_s * 3).map((t) => ({ t, legs: m.legs(t / m.CYCLE_s) }));
  for (let i = 1; i < all.length; i++) for (let k = 0; k < 3; k++) {
    const a = all[i - 1].legs[k], b = all[i].legs[k];
    if (!a.planted || !b.planted) continue;
    held++;
    near(b.foot[0] + m.SPEED_m_s * all[i].t, a.foot[0] + m.SPEED_m_s * all[i - 1].t, 1e-9);
    assert.equal(b.foot[1], a.foot[1]);
    assert.equal(b.foot[2], a.foot[2]);
  }
  assert.ok(held > 1500);
  for (const t of times(m.CYCLE_s, 0.05)) near(m.ground_m(t / m.CYCLE_s), m.SPEED_m_s * t, 1e-9);
});

test('every leg reaches its foot, with the knee well above the body', () => {
  assert.equal(m.legs(0).length, 3);
  for (const t of times(m.CYCLE_s, 0.03)) for (const l of m.legs(t / m.CYCLE_s)) {
    near(len(sub(l.knee, l.hip)), l.thigh_m, 1e-3);
    near(len(sub(l.ankle, l.knee)), l.shin_m, 1e-3);
    assert.ok(l.knee[1] > m.TRUNK_top_m + 0.25, `knee ${l.knee[1]}`);
  }
});

test('three legs, thick at the thigh', () => {
  assert.equal(m.legs(0).length, 3);
  assert.ok(m.THIGH_radius_m >= 2 * m.SHIN_radius_m);
});

test('the body hangs below the hips and lags them', () => {
  assert.ok(m.BELLY_m < m.legs(0)[0].hip[1] - 0.4);
  for (const p of [0.1, 0.45, 0.8]) assert.deepEqual(m.sag(p), m.hub(p - m.LAG));
  assert.ok(m.LAG > 0);
  const ys = times(m.CYCLE_s).map((t) => m.hub(t / m.CYCLE_s)[1]);
  assert.ok(Math.max(...ys) - Math.min(...ys) > 0.03);
});

test('asked to stop, it finishes the step and stands on three feet', () => {
  let p = 0.1;
  for (let i = 0; i < 600; i++) p = m.advance(p, 1 / 60, false);
  assert.ok(m.legs(p).every((l) => l.planted));
  near(p, 1 / 3, 1e-9);
  assert.equal(m.advance(p, 1 / 60, false), p);
  assert.ok(m.advance(p, 1 / 60, true) > p);
});

test('held: the throat lifts first, then the legs walk', () => {
  let s = m.rest();
  for (let i = 0; i < 30; i++) s = m.act(s, 1 / 60, true);
  assert.ok(s.look > 0.2 && s.phase === 0, `${s.look} ${s.phase}`);
  for (let i = 0; i < 180; i++) s = m.act(s, 1 / 60, true);
  assert.equal(s.look, 1);
  assert.ok(s.phase > 0.3);
});

test('the throat is the front: it leads every hip, stands above them and is turned to the viewer', () => {
  for (const look of [0, 1]) for (const t of [0, 1.3, 2.6]) {
    const head = m.throat({ t_s: t, look, phase: 0 });
    for (const l of m.legs(0)) {
      assert.ok(head.at[0] > l.hip[0] + 0.8, 'ahead');
      assert.ok(head.at[1] > l.hip[1] + 0.6, 'above');
    }
    assert.ok(dot(head.out, toCam()) > 0.7, `turned away: ${dot(head.out, toCam())}`);
    assert.ok(dot(head.out, toCam()) < 0.96, 'flat on to the viewer it is a flower');
  }
});

test('three petals 120 degrees apart, thick, and wider open when held', () => {
  const axis = (open) => m.petals(m.throat({ t_s: 0, look: 0, phase: 0 }), open);
  const shut = axis(0), open = axis(1);
  assert.equal(shut.length, 3);
  const head = m.throat({ t_s: 0, look: 0, phase: 0 });
  const flat = (p) => { const d = sub(p, head.at); return norm(sub(d, head.out.map((v) => v * dot(d, head.out)))); };
  for (let i = 0; i < 3; i++) near(dot(flat(open[i].tip), flat(open[(i + 1) % 3].tip)), -0.5, 0.02);
  const spread = (ps) => len(sub(ps[0].tip, ps[1].tip));
  assert.ok(spread(open) > spread(shut) * 1.3);
  assert.ok(open.every((p) => p.thick_m >= 0.05));
});

test('the only accent is the two feeler threads at the throat', () => {
  const mesh = C.createMesh(), head = m.throat(m.rest());
  m.build(mesh, m.rest());
  const at = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 9] === 4 || mesh.v[i + 9] === 5) at.push(mesh.v.slice(i, i + 3));
  assert.ok(at.length > 20);
  assert.ok(at.every((p) => len(sub(p, head.at)) < 0.9), 'accent away from the throat');
});

test('the still pose: one foot raised, petals open', () => {
  const s = m.still();
  assert.equal(s.look, 1);
  assert.equal(m.legs(s.phase).filter((l) => !l.planted).length, 1);
  assert.ok(Math.max(...m.legs(s.phase).map((l) => l.foot[1])) > 0.25);
});

test('nothing sinks through the ground', () => {
  for (const t of times(m.CYCLE_s, 0.3)) {
    const mesh = C.createMesh();
    m.build(mesh, { t_s: t, look: 1, phase: t / m.CYCLE_s });
    assert.ok(mesh.v.length > 1000);
    for (let i = 1; i < mesh.v.length; i += 10) assert.ok(mesh.v[i] > -0.03, `${mesh.v[i]}`);
  }
});

test('at rest the top petal shows the viewer its inner face, not its edge', () => {
  const head = m.throat(m.rest()), top = m.petals(head, head.open)[0];
  const turn = top.spine[8].turn; /* two thirds of the way out */
  const inner = head.out.map((v, j) => v * Math.sin(turn) - top.radial[j] * Math.cos(turn));
  assert.ok(dot(inner, toCam()) > 0.45, `${dot(inner, toCam())}`);
});

test('the far leg is not in hide the runtime pushes back into solid black', () => {
  for (const phase of [0, 0.5, 5 / 6]) {
    const mesh = C.createMesh();
    m.build(mesh, { t_s: 0, look: 0, phase });
    let dark = 0;
    for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 9] === 6 && mesh.v[i + 2] < -0.75 && mesh.v[i + 1] < 2) dark++;
    assert.equal(dark, 0);
  }
});

test('the rear leg stays in view through its step: the body never hides much of it', () => {
  const eye = toCam();
  /* is the trunk between this point and the viewer? */
  const hidden = (p) => {
    for (let d = 0.05; d < 4; d += 0.05) {
      const q = p.map((v, j) => v + eye[j] * d), i = m.TRUNK.findIndex((r) => r[0] >= q[0]);
      if (i < 1) continue;
      const a = m.TRUNK[i - 1], b = m.TRUNK[i], k = (q[0] - a[0]) / (b[0] - a[0]);
      const [y, h, w] = [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * k);
      if (((q[1] - y) / h) ** 2 + (q[2] / w) ** 2 < 1) return true;
    }
    return false;
  };
  const along = (a, b) => Array.from({ length: 10 }, (_, i) => a.map((v, j) => v + (b[j] - v) * (i + 0.5) / 10));
  for (const t of times(m.CYCLE_s, 0.05)) {
    const l = m.legs(t / m.CYCLE_s)[1];
    for (const [name, points] of [['shin', along(l.knee, l.ankle)], ['leg', [...along(l.hip, l.knee), ...along(l.knee, l.ankle)]]]) {
      const share = points.filter(hidden).length / points.length;
      assert.ok(share <= 0.3, `${name} ${share} hidden at ${t}`);
    }
  }
});

test('the rear leg swings out clear of the flank, so its shin passes in front of the body', () => {
  const mid = m.legs(0.5)[1], flank = Math.max(...m.TRUNK.map((r) => r[3]));
  assert.ok(!mid.planted);
  assert.ok(mid.ankle[2] > flank + 0.25, `${mid.ankle[2]} within the flank ${flank}`);
});

test('inside the petals is a sheet that darkens evenly into the throat, not skin a cast shadow blots', () => {
  const mesh = C.createMesh(), state = m.rest(), head = m.throat(state);
  m.build(mesh, state);
  const inside = [];
  for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 9] === C.MEMBRANE) inside.push({ far: len(sub(mesh.v.slice(i, i + 3), head.at)), dim: mesh.v[i + 8] });
  assert.ok(inside.length > 300, `${inside.length}`);
  const near_ = inside.filter((p) => p.far < 0.32), tip = inside.filter((p) => p.far > 0.7);
  assert.ok(near_.length && tip.length);
  assert.ok(Math.min(...near_.map((p) => p.dim)) > Math.max(...tip.map((p) => p.dim)));
});

test('the far leg wears the same hide as the near ones, where the runtime does not push it back', () => {
  for (const phase of [0, 0.5, 5 / 6]) {
    const mesh = C.createMesh();
    m.build(mesh, { t_s: 0, look: 0, phase });
    const low = [];
    for (let i = 0; i < mesh.v.length; i += 10) {
      const [x, y, z] = mesh.v.slice(i, i + 3);
      /* the far foot's own ground: a metre or more beyond the middle of the model */
      if (mesh.v[i + 9] === 6 && z - m.STAND_z_m < -1 && y < 2) low.push({ z, n: mesh.v.slice(i + 3, i + 6), u: mesh.v[i + 6] });
    }
    assert.ok(low.length > 200, `${low.length} vertices of hide on the far leg`);
    assert.ok(low.every((p) => p.z > -0.05), 'the runtime pushes hide behind z -0.05 into black');
    assert.ok(low.every((p) => p.u >= 19 && p.u < 29), 'the strokes of a limb, as on the near legs');
  }
});

test('the far leg is turned across the light, so the shadow the body casts on it barely shows', () => {
  const mesh = C.createMesh();
  m.build(mesh, m.rest());
  let n = 0, most = 0;
  for (let i = 0; i < mesh.v.length; i += 10) {
    if (mesh.v[i + 9] !== 6 || mesh.v[i + 2] - m.STAND_z_m >= -1 || mesh.v[i + 1] >= 2) continue;
    n++;
    most = Math.max(most, dot(mesh.v.slice(i + 3, i + 6), m.LIGHT));
  }
  assert.ok(n > 200, `${n}`);
  assert.ok(most < 0.35, `faces the light by ${most}`);
});
