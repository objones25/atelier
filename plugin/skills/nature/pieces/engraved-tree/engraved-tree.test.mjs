import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('../../assets/tree-geom.js');
await import('./engraved-tree.js');
const C = globalThis.atelierCreature, T = C.engravedTree;

const make = (o, tree_px) => T.build(T.plan(o), { tree_px });
const materials = (b) => { const m = new Map(); for (let k = 9; k < b.v.length; k += 10) { const n = Math.round(b.v[k]); m.set(n, (m.get(n) ?? 0) + 1); } return m; };
const moved = (b, motion) => { const out = Float32Array.from(b.v); T.move(b, out, motion); return out; };
const ALL = [{}, { bare: true }, { form: 'spruce' }, { form: 'snag' }];

test('defaults are the oak, 14 m, in full leaf', () => {
  assert.deepEqual(T.plan({}), { form: 'oak', height_m: 14, seed: 7, bare: false, lean: 0 });
  assert.deepEqual(T.plan({ form: 'spruce', height_m: '20', seed: '4' }), { form: 'spruce', height_m: 20, seed: 4, bare: false, lean: 0 });
  /* a boolean attribute: present is "", absent is null */
  assert.equal(T.plan({ bare: '' }).bare, true);
  assert.equal(T.plan({ bare: null }).bare, false);
});

test('rejects what the table does not accept, and bare on anything but an oak', () => {
  for (const bad of [{ form: 'birch' }, { height_m: 'tall' }, { height_m: 25 }, { lean: -1 }, { form: 'spruce', bare: '' }, { form: 'snag', bare: '' }])
    assert.throws(() => T.plan(bad), RangeError, JSON.stringify(bad));
});

test('every mesh is finite, indexed within itself, weighted vertex for vertex, and bounded', () => {
  for (const o of ALL) {
    const b = make(o, 600), n = b.v.length / 10;
    assert.ok(b.v.every(Number.isFinite), JSON.stringify(o));
    assert.ok(n > 500 && n < 80000, `${n} vertices for ${JSON.stringify(o)}`);
    assert.ok(b.i.every((i) => i < n));
    assert.equal(b.who.length, n);
    assert.equal(b.far.length, n);
    assert.ok(b.who.every((w) => w >= -1 && w < b.limbs) && b.far.every((f) => f >= 0 && f <= 1));
  }
});

test('leaves only on the oak in leaf, needled boughs only on the spruce, ink twigs only on the bare oak', () => {
  const full = make({}), bare = make({ bare: true }), spruce = make({ form: 'spruce' });
  assert.equal(materials(full).get(36), full.cards * 4);
  /* ink at the foot is the grass; twigs are the ink above it */
  assert.ok(full.v.every((v, k) => k % 10 !== 9 || v !== 11 || full.v[k - 8] < 0.5), 'twigs on a full oak');
  assert.ok(full.cards > 20);
  assert.equal(bare.cards, 0);
  assert.ok(materials(bare).get(11) > 5000, 'no fine twigs');
  assert.ok(materials(spruce).get(39) > 2000 && !materials(full).has(39));
  assert.ok(!materials(spruce).has(36));
});

test('a small drawing drops the finest twigs', () => {
  assert.ok(materials(make({ bare: true }, 200)).get(11) < 0.5 * materials(make({ bare: true }, 600)).get(11));
});

/* bark whose third coordinate is below -100 is wood among leaves, which the renderer does not rule round */
const unruled = (b) => { let n = 0; for (let k = 0; k < b.v.length; k += 10) if (Math.round(b.v[k + 9]) === 32 && b.v[k + 8] < -100) n++; return n; };
test('limbs in a leafed crown are not outlined; the trunk and the bare oak are', () => {
  assert.ok(unruled(make({})) > 500);
  assert.equal(unruled(make({ bare: true })), 0);
  const b = make({});
  for (let k = 0; k < b.v.length; k += 10) if (Math.round(b.v[k + 9]) === 32 && b.v[k + 1] < 1) assert.ok(b.v[k + 8] < 0 && b.v[k + 8] > -100);
});

/* from -50 to -100 is a trunk that runs up into leaves: ruled against the paper, never against the foliage or its wood */
test('a leafed oak\'s ruled wood is marked to pass into the crown without a line across it', () => {
  const thirds = (b) => { const out = []; for (let k = 0; k < b.v.length; k += 10) if (Math.round(b.v[k + 9]) === 32) out.push(b.v[k + 8]); return out; };
  const full = thirds(make({}));
  assert.ok(full.every((w) => w < -50), 'plain ruled wood in a leafed oak');
  assert.ok(full.some((w) => w > -100), 'no ruled trunk left under the crown');
  for (const o of [{ bare: true }, { form: 'snag' }]) assert.ok(thirds(make(o)).every((w) => w > -50 && w < 0), JSON.stringify(o));
});

test('the bare oak leaves air at the fork, so the limbs separate', () => {
  const b = make({ bare: true }, 1000), fork = C.skeleton('oak').nodes.filter((n) => n.order === 0).at(-1).p;
  let n = 0;
  for (let k = 0; k < b.v.length; k += 10) if (Math.hypot(b.v[k] - fork[0], b.v[k + 1] - fork[1] - 0.07 * 14, b.v[k + 2] - fork[2]) < 0.1 * 14) n++;
  assert.ok(n < 650, `${n} vertices round the fork; the first round drew 928`);
});

test('the trunk flares to twice its radius at the ground, and roots run out from it', () => {
  const b = make({}), r = C.skeleton('oak').nodes[0].r;
  let at_foot = 0, at_breast = 0;
  for (let k = 0; k < b.v.length; k += 10) {
    if (Math.round(b.v[k + 9]) !== 32) continue;
    const y = b.v[k + 1], x = Math.abs(b.v[k]);
    if (y < 0.1) at_foot = Math.max(at_foot, x);
    if (y > 2.3 * r && y < 2.7 * r) at_breast = Math.max(at_breast, x);
  }
  assert.ok(at_foot > 2.5 * r && at_foot < 3.8 * r, `foot ${at_foot / r}`);
  assert.ok(at_breast < 1.4 * r, `above the flare ${at_breast / r}`);
});

/* the most any vertex above (or below) a height is displaced from rest along x */
const travel = (b, motion, keep = () => true) => { const out = moved(b, motion); let most = 0; for (let k = 0; k < out.length; k += 10) if (keep(k)) most = Math.max(most, Math.abs(out[k] - b.v[k])); return most; };

test('idle wind stays calm: the foot stays, nothing travels more than 1.5% of the height, the built mesh is kept', () => {
  const b = make({}), rest = Float32Array.from(b.v);
  let most = 0, foot = 0;
  for (let t = 0; t < 20; t += 0.25) {
    most = Math.max(most, travel(b, { t_s: t }));
    foot = Math.max(foot, travel(b, { t_s: t }, (k) => rest[k + 1] < 0.5));
  }
  assert.ok(most > 0.02 && most <= 0.015 * 14, `${most} m`);
  assert.ok(foot < 0.001, `${foot} m at the foot`);
  assert.deepEqual(b.v, rest);
});

/* design value: a sent gust carries the top about 5% of the height downwind, then back past upright */
test('a sent gust leans the crown, swings it back and dies away', () => {
  const b = make({}), at = (motion) => moved(b, motion);
  const push = (t) => { const a = at({ t_s: t }), k = at({ t_s: t, kick_s: 10 }); let lo = 0, hi = 0; for (let i = 0; i < a.length; i += 10) { lo = Math.min(lo, k[i] - a[i]); hi = Math.max(hi, k[i] - a[i]); } return [lo, hi]; };
  assert.ok(push(10.9)[1] > 0.04 * 14, `${push(10.9)}`);
  assert.ok(push(12.85)[0] < -0.02 * 14, `${push(12.85)}`);
  assert.ok(Math.max(...push(70).map(Math.abs)) < 0.02);
});

test('limbs lag the trunk in a gust', () => {
  const b = make({ bare: true });
  let tip = 0, bole = 0;
  for (let k = 0, n = 0; k < b.v.length; k += 10, n++) {
    if (b.who[n] >= 0 && b.far[n] > 0.98) tip = k;
    if (b.who[n] < 0 && b.v[k + 1] > b.v[bole + 1] && Math.round(b.v[k + 9]) === 32) bole = k;
  }
  const peak = (k) => { let best = 0, when = 0; for (let t = 10; t < 12.5; t += 0.02) { const d = moved(b, { t_s: t, kick_s: 10 })[k] - moved(b, { t_s: t })[k]; if (d > best) { best = d; when = t; } } return when; };
  assert.ok(peak(tip) > peak(bole) + 0.15, `tip ${peak(tip)}, trunk ${peak(bole)}`);
});

test('clumps move a little on their own', () => {
  const b = make({});
  b.who.fill(-1); /* without the limbs, anything but the trunk's (y/H)^2 slide is the clump's own */
  const out = moved(b, { t_s: 7.3 });
  let top = 0;
  for (let k = 0; k < out.length; k += 10) if (b.v[k + 1] > b.v[top + 1]) top = k;
  const slide = (out[top] - b.v[top]) / (b.v[top + 1] / 14) ** 2;
  let most = 0;
  for (let k = 0; k < out.length; k += 10) if (Math.round(b.v[k + 9]) === 36) most = Math.max(most, Math.abs(out[k] - b.v[k] - slide * (b.v[k + 1] / 14) ** 2));
  assert.ok(most > 0.005 && most < 0.08, `${most} m`);
});

test('the snag never moves', () => {
  const b = make({ form: 'snag' });
  assert.deepEqual(moved(b, { t_s: 3.3, kick_s: 3 }), b.v);
});

test('the frame holds the whole tree through sway and lean', () => {
  for (const o of [...ALL, { lean: 1 }, { form: 'spruce', lean: 1 }, { form: 'snag', lean: 1 }, { height_m: 6 }, { form: 'spruce', height_m: 3 }, { form: 'spruce', height_m: 60 }, { height_m: 20 }]) {
    const p = T.plan(o), view = T.view(p), b = make(o);
    const pitch = view.pitch * Math.PI / 180, up = [0, Math.cos(pitch), -Math.sin(pitch)];
    let wide = 0, high = 0;
    for (const [t_s, age] of [[0, 0], [1.2, 0.9], [6.7, 0.9], [11.4, 2.8], [6, 1.2]]) {
      const v = moved(b, { t_s, kick_s: t_s && t_s - age });
      for (let k = 0; k < v.length; k += 10) {
        const d = [v[k] - view.at[0], v[k + 1] - view.at[1], v[k + 2] - view.at[2]];
        const x = d[0] / (view.span[0] / 2), y = C.v.dot(d, up) / (view.span[1] / 2);
        wide = Math.max(wide, Math.abs(x)); high = Math.max(high, Math.abs(y));
      }
    }
    assert.ok(wide <= 1 && high <= 1, `${JSON.stringify(o)} cropped: ${wide.toFixed(2)} ${high.toFixed(2)}`);
    assert.ok(Math.max(wide, high) > 0.82, `${JSON.stringify(o)} lost in its frame: ${wide.toFixed(2)} ${high.toFixed(2)}`);
  }
});

test('describe() says what the tree is and how it sways (oak 0.26 Hz, Jackson et al. 2019)', () => {
  const p = T.plan({}), sway = C.sway(C.skeleton('oak'));
  assert.equal(T.describe(p, { sway }), 'A 14\u00a0m oak in leaf, swaying once every 4\u00a0seconds.');
  assert.equal(T.describe(T.plan({ bare: '' }), { sway, still: true }), 'A 14\u00a0m oak, bare, standing still.');
  assert.match(T.describe(T.plan({ form: 'snag' })), /^A dead conifer, 15\u00a0m/);
});

test('a sway of about once a second is said that way, not "every 1.0 seconds"', () => {
  assert.match(T.describe(T.plan({ form: 'spruce' }), { sway: { f_hz: 1.02 } }), /swaying once a second\.$/);
  assert.match(T.describe(T.plan({ form: 'spruce' }), { sway: { f_hz: 1.25 } }), /once every 0\.8\u00a0seconds\.$/);
});
