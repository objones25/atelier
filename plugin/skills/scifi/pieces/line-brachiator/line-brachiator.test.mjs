import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./line-brachiator.js');
const C = globalThis.atelierCreature, m = C.brachiator;
const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b}`);
const DEG = Math.PI / 180, DT = 1 / 120;

/* steps a state, calling see(state, before) each frame, until done(state); fails rather than loop for ever */
function run(s, done, { held = false, see = () => {}, max_s = 30 } = {}) {
  for (let i = 0; i < max_s / DT; i++) {
    if (done(s)) return s;
    const before = s;
    s = m.advance(s, DT, held);
    see(s, before);
  }
  assert.fail(`not done after ${max_s} s: ${JSON.stringify(s)}`);
}
const arrived = (x) => (s) => s.mode === 'hang' && Math.abs(s.pivot - x) < 1e-9;
const dist = (a, b) => C.v.len(C.v.sub(a, b));
const travel = (from, to, see, then) => {
  let s = m.retarget(m.place(from), to);
  return run(s, arrived(to), { see });
};

test('Reda et al. Table 1 (https://arxiv.org/html/2205.03943): arm and torso lengths, and 9.75 kg of links', () => {
  assert.deepEqual([m.ARM.upper, m.ARM.fore, m.ARM.hand, m.TORSO], [0.26, 0.26, 0.08, 0.31]);
  near(m.MASS_kg.torso + 2 * (m.MASS_kg.upper + m.MASS_kg.fore + m.MASS_kg.hand) + m.MASS_kg.box, 9.75, 1e-9);
});

test('computed from a design length of 0.55 m: a half swing is half a pendulum period, 0.74 s', () => {
  assert.equal(m.PENDULUM_m, 0.55);
  near(m.HALF_SWING_s, Math.PI * Math.sqrt(0.55 / 9.81), 1e-9);
  near(m.HALF_SWING_s, 0.74, 0.01);
});

test('the swing is integrated: release to catch takes about the half period, fast below the hand and slow at the ends', () => {
  let t = 0, rates = [], from = null;
  travel(0, 0.7, (s) => { if (s.mode === 'swing') { from ??= t; rates.push(Math.abs(s.om)); } t += DT; });
  near(rates.length * DT, m.HALF_SWING_s, 0.05, 'swing time');
  assert.ok(Math.max(...rates) > 5 * Math.max(rates[0], rates.at(-1)), 'not a constant rate');
});

test('the gripping hook stays where it gripped through every swing, within reach of its shoulder', () => {
  travel(-1.4, 1.4, (s) => {
    const r = m.rig(s);
    near(dist(r.hooks[s.grip], [s.pivot, 0, 0]), 0, 1e-9, 'gripping hook');
    assert.ok(dist(r.shoulders[s.grip], r.hooks[s.grip]) <= m.ARM.upper + m.ARM.fore + m.ARM.hand - 1e-3, 'the arm reaches it');
    near(dist(r.wrists[s.grip], r.hooks[s.grip]), m.ARM.hand, 1e-6, 'hand');
  });
});

test('the root swaps at each catch: the other arm, on the rule where the free hook arrived, never more than 0.7 m on', () => {
  const catches = [];
  travel(-1.4, 1.4, (s, was) => {
    if (s.grip === was.grip) return void near(s.pivot, was.pivot, 1e-12, 'root moves only at a catch');
    catches.push(s.pivot - was.pivot);
    near(dist(m.rig(was).hooks[s.grip], [s.pivot, 0, 0]), 0, 0.02, 'the free hook was there');
    near(dist(m.rig(s).hooks[was.grip], [was.pivot, 0, 0]), 0, 0.02, 'the old hand is still on');
  });
  assert.equal(catches.length, 4);
  for (const d of catches) assert.ok(d > 0 && d <= m.SPACING_m + 1e-9, `${d}`);
  assert.equal(m.SPACING_m, 0.7);
});

const smooth_run = (s, x) => run(m.retarget(s, x), arrived(x), {
  see: (now, was) => assert.ok(dist(m.rig(now).centre, m.rig(was).centre) < 4 * DT, `the body jumped ${dist(m.rig(now).centre, m.rig(was).centre)}`),
});

test('a value going backwards swings it back, and a short step still lands exactly', () => {
  const s = smooth_run(m.place(1.4), -0.3);
  assert.equal(s.dir, -1);
  near(smooth_run(s, -0.27).pivot, -0.27, 1e-9);
});

test('a new value mid-swing: the swing in hand finishes, then it turns or carries on, with no jump', () => {
  for (const next of [-1.4, 1.4, -0.62]) {
    const s = run(m.retarget(m.place(-1.4), 0.7), (q) => q.mode === 'swing' && q.th > 0);
    const turned = m.retarget(s, next);
    near(turned.pivot, s.pivot, 0, 'still hanging from the same hand');
    near(dist(m.rig(turned).centre, m.rig(s).centre), 0, 1e-9);
    smooth_run(turned, next);
  }
});

test('after arriving it settles to the 4 degree idle sway (design) and stays there; no energy creeps in', () => {
  let s = travel(0, 1.4);
  s = run(s, (q) => q.clock > 8, {});
  let most = 0, least = Infinity, peak = 0;
  for (let i = 0; i < 240 / DT; i++) { s = m.advance(s, DT, false); if (i * DT > 200) peak = Math.max(peak, Math.abs(s.th)); most = Math.max(most, Math.abs(s.th)); }
  near(peak, 4 * DEG, 0.4 * DEG);
  assert.ok(most < 6 * DEG, `${most / DEG}`);
});

test('held for a long time the pumped swing is bounded, and so is the battery box', () => {
  let s = m.place(0), th = 0, phi = 0;
  for (let i = 0; i < 200 / DT; i++) { s = m.advance(s, DT, true); th = Math.max(th, Math.abs(s.th)); phi = Math.max(phi, Math.abs(s.phi)); }
  assert.ok(th > 12 * DEG && th < 26 * DEG, `${th / DEG}`);
  assert.ok(phi < 50 * DEG, `${phi / DEG}`);
});

test('the battery box lags the torso: it peaks later in a swing and is bounded on a long run', () => {
  const th = [], phi = [];
  travel(-1.4, 1.4, (s) => { if (s.mode === 'swing') { th.push(s.th); phi.push(s.phi); } assert.ok(Math.abs(s.phi) < 80 * DEG, `${s.phi / DEG}`); });
  assert.ok(th.some((v, i) => Math.abs(v - phi[i]) > 8 * DEG), 'it hangs behind');
  const zero = (a) => a.findIndex((v, i) => i && v >= 0 && a[i - 1] < 0);
  assert.ok((zero(phi) - zero(th)) * DT > 0.03, `${(zero(phi) - zero(th)) * DT} s`);
});

test('every step is bounded: a huge dt or a stalled tab cannot run away', () => {
  const s = m.advance(m.retarget(m.place(0), 1), 1e9, false);
  assert.ok(Number.isFinite(s.th) && s.clock <= 1, `${s.clock}`);
  assert.throws(() => m.advance(s, NaN), RangeError);
  assert.throws(() => m.retarget(s, Infinity), RangeError);
});

test('value: unset is null, never a number; anything outside 0 to 100 is an error', () => {
  assert.deepEqual([null, '', '  ', '0', '58.5', '100'].map(m.parseValue), [null, null, null, 0, 58.5, 100]);
  for (const bad of ['abc', '-1', '101', 'NaN', '12%']) assert.throws(() => m.parseValue(bad), RangeError, bad);
});

test('text twin: no figure and no digit when unset; the value while moving, at rest and complete', () => {
  assert.doesNotMatch(m.describe(null, null), /\d/);
  assert.match(m.describe(m.retarget(m.place(0), 1), 58), /swinging .*58 percent/);
  assert.match(m.describe(m.place(0), 58.9), /hanging .*58 percent/);
  assert.match(m.describe(m.place(0), 100), /100 percent, complete/);
});

test('unset draws no figure at all', () => {
  assert.equal(m.model(C.createMesh(), null).i.length, 0);
});

const each = (mesh, f) => { for (let i = 0; i < mesh.v.length; i += 10) f(mesh.v.slice(i, i + 3), Math.floor(mesh.v[i + 9] + 0.5)); };

test('the accent is on the charge strip of the battery box alone, and the mesh stays light', () => {
  const mesh = m.model(C.createMesh(), m.place(0)), accent = [];
  each(mesh, (p, mat) => { assert.ok(p.every(Number.isFinite)); if (mat === 4 || mat === 5 || mat === 12) accent.push(p[1]); });
  assert.ok(accent.length && Math.max(...accent) < -m.PENDULUM_m - 0.25, 'low on the figure');
  assert.ok(mesh.v.length / 10 < 6000, `${mesh.v.length / 10}`);
});

test('at 390 and at 1100 px wide nothing crops: 0, 100, the travel between, and a held swing', () => {
  for (const w of [340, 600, 1100]) {
    const { length_m, span } = m.layout(w), y = m.VIEW.yaw * DEG, half = length_m / 2;
    assert.ok(length_m >= 1.4, `a rule of ${length_m} m`);
    const inside = (s) => each(m.model(C.createMesh(), s), (p) => {
      const x = p[0] * Math.cos(y) - p[2] * Math.sin(y);
      assert.ok(Math.abs(x) < span[0] / 2 - 0.02, `${w}px x ${x} of ${span[0] / 2}`);
      assert.ok(p[1] < m.VIEW.at[1] + span[1] / 2 && p[1] > m.VIEW.at[1] - span[1] / 2 + 0.02, `${w}px y ${p[1]}`);
    });
    for (const [x, v] of [[-half, 0], [half, 99], [half, 100]]) inside(m.still(x, v));
    for (const [a, b] of [[-half, half], [half, -half]]) {
      let i = 0;
      const end = run(m.retarget(m.place(a), b), arrived(b), { see: (s) => { if (i++ % 12 === 0) inside(s); } });
      let s = end;
      for (let k = 0; k < 6 / DT; k++) { s = m.advance(s, DT, k < 3 / DT); if (k % 16 === 0) inside(s); }
    }
  }
});

/* polish: the rule, the turn and the idle arm */
const L = 2.8, percent = (x) => (x / L + 0.5) * 100;

test('the fill is where the gripping hand is: it goes with the robot, both ways, and arrives when it does', () => {
  for (const [from, to] of [[-1.4, 1.4], [1.4, -1.4]]) {
    let last = percent(from);
    travel(from, to, (s) => {
      const now = m.filled(s, L);
      near(now, percent(m.rig(s).hooks[s.grip][0]), 1e-6, 'under the hand');
      assert.ok((now - last) * Math.sign(to - from) >= -1e-9, `${last} then ${now}`);
      last = now;
    });
    near(last, percent(to), 1e-6, 'arrived');
  }
});

test('a value that changes mid-swing does not move the fill until the hand moves', () => {
  const s = run(m.retarget(m.place(-0.7), 1.4), (q) => q.mode === 'swing' && q.th > 0);
  near(m.filled(m.retarget(s, -0.7), L), m.filled(s, L), 1e-9);
  assert.equal(m.filled(s, L), percent(s.pivot));
});

test('the rule takes at least 0.64 of the stage, on a phone and on a desktop', () => {
  for (const w of [342, 944]) {
    const { length_m, span } = m.layout(w);
    const share = length_m * Math.cos(m.VIEW.yaw * DEG) / span[0];
    assert.ok(share >= 0.64, `${w}px: ${share}`);
  }
});

test('mid-swing stays readable: the chest and box stay near face-on and the flying shoulder goes behind', () => {
  for (const [a, b] of [[-1.4, 1.4], [1.4, -1.4]]) {
    travel(a, b, (s) => {
      const r = m.rig(s);
      assert.ok(Math.abs(r.chest_yaw) <= 35 * DEG, `chest ${r.chest_yaw / DEG}`);
      assert.equal(r.box_yaw, 0);
      if (s.mode === 'swing') assert.ok(r.shoulders[1 - s.grip][2] <= 0.01, `flying shoulder at z ${r.shoulders[1 - s.grip][2]}`);
    });
  }
});

test('from rest it draws back no more than 25 degrees (the research beat), then pumps up to the reach it needs', () => {
  let back = 0, forward = 0;
  travel(0, 0.7, (s) => { if (s.pivot === 0) back = Math.max(back, -s.th); if (s.mode === 'swing') forward = Math.max(forward, s.th); });
  assert.ok(back <= 25.5 * DEG, `${back / DEG}`);
  assert.ok(forward > 37 * DEG, `${forward / DEG}`);
});

test('at idle the free arm hangs open, so there are plainly two equal arms', () => {
  const s = run(m.place(0), (q) => q.clock > 2), r = m.rig(s), f = 1 - s.grip;
  assert.ok(dist(r.wrists[f], r.shoulders[f]) > 0.36, `${dist(r.wrists[f], r.shoulders[f])}`);
  assert.ok(r.hooks[f][1] < r.shoulders[f][1] - 0.2, 'hanging, not folded up');
});

/* review: streams of values, continuity, whole percents, a rule that changes length */
const JOINTS = ['hooks', 'wrists', 'elbows', 'shoulders'];
/* the furthest any joint of either arm moved, in metres */
const moved = (a, b) => {
  const x = m.rig(a), y = m.rig(b); /* once each: this runs at every eighth of a frame */
  return Math.max(...JOINTS.flatMap((k) => [0, 1].map((j) => dist(x[k][j], y[k][j]))), dist(x.centre, y.centre), dist(x.hip, y.hip));
};
const pct = (s) => m.filled(s, L);
const at_pct = (v) => L * (v / 100 - 0.5);

test('the same value set again, 10 to 60 times a second, changes nothing and the robot still arrives', () => {
  for (const every of [1, 2, 6]) {
    let s = m.retarget(m.place(at_pct(0)), at_pct(90));
    for (let i = 0; i < 600; i++) {
      if (i % every === 0) s = m.retarget(s, at_pct(90));
      s = m.advance(s, 1 / 60);
    }
    near(pct(s), 90, 1e-6, `every ${every} frames`);
  }
});

test('a value rising 20 times a second is followed, not waited for', () => {
  let s = m.place(at_pct(0));
  for (let i = 0; i < 600; i++) {
    if (i % 3 === 0) s = m.retarget(s, at_pct(Math.min(80, i / 6)));
    s = m.advance(s, 1 / 60);
    if (i === 300) assert.ok(pct(s) > 25, `${pct(s)} percent after 5 s, value ${i / 6}`);
  }
  near(pct(s), 80, 1e-6);
});

/* A jump does not shrink with the step. In an eighth of a frame no joint may move 4 cm, which real motion here never
   does (the fastest hand is about 14 m/s); a whole frame may not move 24 cm (the reported pops were 27 and 53 cm) */
const near_by = (was, s, max, what) => assert.ok(moved(was, s) <= max, `${what}: ${moved(was, s).toFixed(3)} m, ${was.mode} to ${s.mode}`);
const no_pop = (s, was, what) => near_by(was, s, 0.04, what);
const frames = (s, n, held, what) => {
  for (let i = 0; i < n; i++) {
    const first = s;
    for (let j = 0; j < 8; j++) { const next = m.advance(s, 1 / 480, held); no_pop(next, s, `${what} frame ${i}.${j}`); s = next; }
    near_by(first, s, 0.24, `${what} frame ${i}`);
  }
  return s;
};

test('every joint moves continuously over journeys both ways', () => {
  for (const [a, b] of [[0, 100], [100, 0], [0, 30], [50, 40], [40, 50], [50, 51]]) frames(m.retarget(m.place(at_pct(a)), at_pct(b)), 700, false, `${a} to ${b}`);
});

test('every joint moves continuously over random new values, held or not', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let s = m.place(at_pct(50));
  for (let i = 0; i < 400; i++) {
    const next = m.retarget(s, at_pct(Math.floor(random() * 101)));
    no_pop(next, s, `retarget ${i}`);
    s = frames(next, 1 + Math.floor(random() ** 2 * 90), random() < 0.2, `after retarget ${i}`);
  }
});

test('29 of 100 is 29 percent, however the division rounds', () => {
  for (const n of [29, 57, 58]) assert.match(m.describe(m.place(0), n / 100 * 100), new RegExp(` ${n} percent`));
  assert.equal(m.percent(29 / 100 * 100), 29);
  assert.equal(m.percent(99.6), 99);
});

test('a rule that changes length mid-travel keeps the robot where it was, as a share of it, and still travelling', () => {
  const s = frames(m.retarget(m.place(at_pct(0)), at_pct(100)), 130, false, 'before');
  for (const k of [0.6, 1.5]) {
    let t = m.relength(s, k);
    near(t.pivot, s.pivot * k, 1e-9);
    near(t.target, s.target * k, 1e-9);
    assert.equal(t.mode, s.mode);
    t = run(t, arrived(at_pct(100) * k), { see: (q) => assert.ok(!q.d || q.d <= m.SPACING_m + 1e-9) });
    near(t.pivot, at_pct(100) * k, 1e-9);
  }
});

test('a swing that needs no draw-back starts from the angle it has', () => {
  for (const [off, psi] of [[0.025, 0], [-0.025, 0], [0, 0.03]]) {
    const hung = { ...m.place(at_pct(10)), psi }, gap = at_pct(30) - hung.pivot;
    const th = -m.retarget(hung, at_pct(30)).a * Math.sign(gap) + off, s = { ...hung, th, lean: th, phi: th };
    const next = m.retarget(s, at_pct(30));
    for (const [what, t] of [['at once', next], ['a step on', m.advance(next, 1 / 960)]]) assert.ok(moved(s, t) <= 0.002, `off ${off}, psi ${psi}, ${what}: ${moved(s, t).toFixed(4)} m`);
    near(run(next, arrived(at_pct(30))).pivot, at_pct(30), 1e-6);
  }
});

/* samples of the free forearm and hand inside the chest or the battery box, thickness ignored */
function inside(s) {
  const r = m.rig(s), f = 1 - s.grip;
  const local = (p, at, psi, th) => {
    const q = C.v.sub(p, at), x = q[0] * Math.cos(th) + q[1] * Math.sin(th), y = -q[0] * Math.sin(th) + q[1] * Math.cos(th);
    return [x * Math.cos(psi) + q[2] * Math.sin(psi), y, -x * Math.sin(psi) + q[2] * Math.cos(psi)];
  };
  let n = 0;
  for (const [a, b] of [[r.elbows[f], r.wrists[f]], [r.wrists[f], r.hooks[f]]]) for (let i = 0; i <= 20; i++) {
    const p = C.v.add(a, C.v.scale(C.v.sub(b, a), i / 20)), q = local(p, r.centre, r.chest_yaw, s.lean), h = local(p, r.hip, r.box_yaw, s.phi);
    if ((Math.abs(q[0]) < 0.11 && q[1] > -0.19 && q[1] < 0.04 && Math.abs(q[2]) < 0.07) || (Math.abs(h[0]) < 0.17 && h[1] < -0.11 && h[1] > -0.25 && Math.abs(h[2]) < 0.075)) n++;
  }
  return n;
}

test('the free arm stays out of the body while it reaches, lets go, and leaves a reach for a new value', () => {
  const clear = (s, seconds, held, what) => {
    for (let i = 0; i < seconds * 60; i++) { s = m.advance(s, 1 / 60, held); assert.equal(inside(s), 0, `${what}, frame ${i}, ${s.mode}`); }
    return s;
  };
  clear(clear(m.place(at_pct(50)), 3, true, 'held'), 3, false, 'let go');
  for (const [held_s, v] of [[2, 90], [2, 10], [0.2, 90], [0.3, 10]]) {
    const s = clear(m.place(at_pct(50)), held_s, true, `held ${held_s} s`);
    clear(m.retarget(s, at_pct(v)), 6, false, `held ${held_s} s then ${v}`);
  }
});
