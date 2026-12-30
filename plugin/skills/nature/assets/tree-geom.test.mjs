// Trees: crown rules after https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf. Ranges, not exact values.
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../creatures/assets/creature-geom.js');
await import('./tree-geom.js');
const C = globalThis.atelierCreature;

const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b}`);
const inside = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v} is not in ${lo}..${hi}`);
const oak = C.skeleton('oak', { height_m: 14, seed: 7 }), spruce = C.skeleton('spruce', { height_m: 15, seed: 3 });
const span = (nodes, k) => { let lo = Infinity, hi = -Infinity; for (const n of nodes) { lo = Math.min(lo, n.p[k]); hi = Math.max(hi, n.p[k]); } return [lo, hi]; };
const wide = (t) => { const [a, b] = span(t.nodes, 0); return (b - a) / span(t.nodes, 1)[1]; };
/* diameter at 1.3 m, or at the fork if that is lower */
const dbh = (t) => {
  const trunk = t.nodes.filter((n) => n.order === 0), want = Math.min(1.3, trunk.at(-1).p[1]);
  return 2 * trunk.reduce((a, b) => Math.abs(b.p[1] - want) < Math.abs(a.p[1] - want) ? b : a).r;
};
const kids = (t) => { const k = t.nodes.map(() => []); t.nodes.forEach((n, i) => n.parent >= 0 && k[n.parent].push(i)); return k; };

test('rejects a form, height or seed outside the table', () => {
  for (const [form, o] of [['palm', {}], ['oak', { height_m: 5 }], ['oak', { height_m: 21 }], ['spruce', { height_m: 2 }], ['snag', { height_m: 61 }], ['birch', { height_m: 31 }], ['oak', { height_m: NaN }], ['oak', { seed: 1.5 }]])
    assert.throws(() => C.skeleton(form, o), RangeError, `${form} ${JSON.stringify(o)}`);
});

test('defaults: oak 14 m seed 7, spruce 15 m seed 3; the same seed grows the same tree', () => {
  assert.deepEqual(C.skeleton('oak').nodes, oak.nodes);
  assert.deepEqual(C.skeleton('spruce').nodes, spruce.nodes);
  assert.notDeepEqual(C.skeleton('oak', { seed: 8 }).nodes, oak.nodes);
});

test('base at the origin, parents before children, tips are the childless nodes', () => {
  for (const form of ['oak', 'spruce', 'snag', 'birch']) {
    const t = C.skeleton(form);
    assert.deepEqual(t.nodes[0].p, [0, 0, 0]);
    t.nodes.forEach((n, i) => { assert.ok(i ? n.parent >= 0 && n.parent < i : n.parent === -1); assert.ok(n.p.every(Number.isFinite) && n.r > 0); });
    const k = kids(t);
    assert.deepEqual(t.tips, k.flatMap((c, i) => c.length ? [] : [i]));
  }
});

test('radii: r squared is the sum over the children, from a twig of 12 mm (oak 14 m) or 6 mm (spruce 15 m)', () => {
  for (const [t, r0] of [[oak, 0.012], [spruce, 0.006], [C.skeleton('birch'), 0.005]]) {
    kids(t).forEach((c, i) => c.length ? near(t.nodes[i].r ** 2, c.reduce((s, j) => s + t.nodes[j].r ** 2, 0), 1e-9) : near(t.nodes[i].r, r0, 1e-9));
  }
});

test('oak silhouette: first fork 0.15 to 0.4 of H, width 1.05 to 1.25 of H (estimated from photographs), about 8,000 nodes', () => {
  const trunk = oak.nodes.filter((n) => n.order === 0);
  inside(trunk.at(-1).p[1] / span(oak.nodes, 1)[1], 0.15, 0.4, 'fork');
  inside(oak.nodes.length, 6000, 10000, 'nodes');
  for (const h of [6, 13, 20]) { const t = C.skeleton('oak', { height_m: h }); inside(wide(t), 1.05, 1.25, `width at ${h}`); inside(h / dbh(t), 10, 100, `H/D at ${h}`); }
});

test('spruce: a cone 0.5 to 0.65 as wide as tall, a single spike on top, H/D 10 to 100', () => {
  for (const h of [3, 31.5, 60]) { const t = C.skeleton('spruce', { height_m: h }); inside(wide(t), 0.5, 0.65, `width at ${h}`); inside(h / dbh(t), 10, 100, `H/D at ${h}`); }
  near(span(spruce.nodes, 1)[1], 15, 1e-9);
  assert.ok(spruce.limbs.length > 100);
});

test('snag: 0.68 of the height stands, with the living trunk radius and a splintered top', () => {
  const dead = C.skeleton('snag', { height_m: 15, seed: 11 }), live = C.skeleton('spruce', { height_m: 15, seed: 11 });
  const trunk = dead.nodes.filter((n) => n.order === 0);
  inside(trunk.at(-1).p[1], 0.68 * 15 - 0.6, 0.68 * 15, 'trunk top');
  near(dbh(dead), dbh(live), 1e-9, 'dbh');
  inside(Math.max(...dead.splinters.map((p) => p[1])), 10.2 + 0.5, 10.2 + 0.115 * 15 * 1.15 + 1e-6, 'splinters');
});

test('birch: 13 m, fifty limbs', () => {
  const t = C.skeleton('birch');
  inside(span(t.nodes, 1)[1], 12.9, 15, 'height');
  assert.equal(t.limbs.length, 50);
});

test('lean shifts each node toward +x by 0.15 H amount (y/H) squared and leaves the original alone', () => {
  const before = structuredClone(oak.nodes), out = C.lean(oak.nodes, 0.5), H = span(oak.nodes, 1)[1];
  assert.deepEqual(oak.nodes, before);
  out.forEach((n, i) => near(n.p[0] - before[i].p[0], 0.15 * H * 0.5 * (before[i].p[1] / H) ** 2, 1e-9));
  assert.throws(() => C.lean(oak.nodes, 1.1), RangeError);
});

test('gust: within -1..1, still before the first kick, decays at the damping, repeats for a seed', () => {
  const o = { f_hz: 0.26, damping: 0.086, seed: 7 };
  assert.equal(C.gust(0, o), 0);
  const run = Array.from({ length: 2000 }, (_, i) => C.gust(i / 20, o));
  assert.ok(run.every((v) => v >= -1 && v <= 1));
  assert.ok(Math.max(...run.map(Math.abs)) > 0.25, 'never moves');
  assert.deepEqual(run.slice(0, 100), Array.from({ length: 100 }, (_, i) => C.gust(i / 20, o)));
  const mean = (damping) => Array.from({ length: 2000 }, (_, i) => Math.abs(C.gust(i / 20, { ...o, damping }))).reduce((a, b) => a + b) / 2000;
  assert.ok(mean(0.5) < mean(0.04), `damping ${mean(0.5)} ${mean(0.04)}`);
  for (const bad of [{ ...o, f_hz: 0 }, { ...o, damping: 0 }, { ...o, damping: 1 }]) assert.throws(() => C.gust(1, bad), RangeError);
  assert.throws(() => C.gust(NaN, o), RangeError);
});

test('sway frequency and damping by form (Jackson 2019: oak; Moore and Maguire 2004: conifer fit)', () => {
  near(C.sway(oak).f_hz, 0.26, 1e-12); near(C.sway(oak).damping, 0.086, 1e-12); near(C.sway(oak, true).damping, 0.039, 1e-12);
  near(C.sway(spruce).f_hz, 0.0948 + 3.4317 * dbh(spruce) * 100 / 15 ** 2, 1e-9);
  assert.equal(C.sway(C.skeleton('snag')), null);
  near(C.sway(C.skeleton('birch')).f_hz, 0.4, 1e-12);
});

test('oak clumps: 20 to 80 of them; the other forms have none', () => {
  const all = C.clumps(oak);
  inside(all.length, 20, 80, 'clumps');
  for (const c of all) { inside(c.r_m, 0.7, 4.2, 'radius'); assert.ok(oak.nodes[c.node]); }
  assert.equal(C.leafed, undefined, 'the oak is in leaf or bare');
  assert.throws(() => C.clumps(spruce), RangeError);
});

test('spruce needles: two sheets a limb hung to either side, and a leader ending in a point at H', () => {
  const blades = C.needles(spruce), leader = blades.at(-1), sheets = blades.slice(0, -1);
  assert.equal(sheets.length, 2 * spruce.limbs.length);
  for (let i = 0; i < sheets.length; i += 2) {
    const { at, az } = spruce.limbs[sheets[i].limb], across = [-Math.sin(az), Math.cos(az)];
    const sideOf = (b) => b.low.reduce((s, q, k) => s + (q[0] - b.top[k][0]) * across[0] + (q[2] - b.top[k][2]) * across[1], 0);
    assert.ok(at.length === 9 && sideOf(sheets[i]) * sideOf(sheets[i + 1]) < 0, `limb ${i / 2}`);
    assert.equal(sheets[i].top.length, 24);
    sheets[i].low.forEach((q, k) => assert.ok(q[1] <= sheets[i].top[k][1] && q[1] >= 0));
  }
  near(leader.top[0][1], 15, 1e-9); near(leader.low[0][1], 15, 1e-9);
  assert.throws(() => C.needles(oak), RangeError);
});

test('spruce boughs: needled strips on every limb, hanging below their spines, and a leader pointed at H', () => {
  const all = C.boughs(spruce);
  assert.equal(new Set(all.map((b) => b.limb).filter((l) => l >= 0)).size, spruce.limbs.length);
  assert.ok(all.filter((b) => b.limb >= 0).length >= 6 * spruce.limbs.length, 'tufts, not one sheet a limb');
  for (const b of all) {
    assert.equal(b.low.length, b.top.length);
    b.low.forEach((q, k) => assert.ok(q.every(Number.isFinite) && q[1] <= b.top[k][1] + 1e-9 && b.drop_m[k] >= 0));
  }
  const highest = Math.max(...all.flatMap((b) => b.top.map((p) => p[1])));
  near(highest, 15, 1e-9, 'the leader tip');
  /* above the last whorl only the spike, narrower than a hand's breadth of the height */
  assert.ok(all.filter((b) => b.limb < 0).every((b) => b.low.every((q) => Math.abs(q[0]) < 0.03 * 15)));
  assert.throws(() => C.boughs(oak), RangeError);
});

test('snag limbs are crooked and taper to thin broken ends', () => {
  const t = C.skeleton('snag').nodes, turns = [], D = 180 / Math.PI;
  t.forEach((n, i) => {
    const p = t[n.parent];
    if (n.order !== 1 || p?.order !== 1) return;
    const a = C.v.norm(C.v.sub(p.p, t[p.parent].p)), b = C.v.norm(C.v.sub(n.p, p.p));
    turns.push(Math.acos(Math.min(1, C.v.dot(a, b))) * D);
  });
  const mean = turns.reduce((s, v) => s + v) / turns.length;
  assert.ok(mean > 28, `mean turn ${mean} degrees`);
  const base = t.filter((n) => n.order === 1 && t[n.parent].order === 0), ends = t.filter((n, i) => n.order === 1 && !t.some((m) => m.parent === i && m.order === 1));
  assert.ok(Math.max(...ends.map((n) => n.r)) < 0.4 * Math.max(...base.map((n) => n.r)));
});

test('root flare: the base radius doubles at the ground and eases out by 2.2 radii up', () => {
  near(C.flare(0, 0.5), 2, 1e-12); near(C.flare(1.1, 0.5), 1, 1e-12); near(C.flare(5, 0.5), 1, 1e-12);
  assert.ok(C.flare(0.3, 0.5) > 1 && C.flare(0.3, 0.5) < 2);
});
