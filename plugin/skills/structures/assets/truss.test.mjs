// Run: node --test plugin/skills/structures/assets/truss.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./truss.js');
const { truss, solve, deckLoads } = globalThis.structuresTruss;

const TYPES = ['pratt', 'parker', 'warren', 'k'];
// every residual is compared with this share of the total applied load
const TOL = 1e-9;
/* one unit of load on every lower joint between the supports */
const panelLoads = (t) => t.nodes.map((_, i) => (t.deck.includes(i) && i !== t.deck[0] && i !== t.deck.at(-1) ? 1 : 0));

function residuals(t, loads, { forces, reactions }) {
  const sum = t.nodes.map((_, i) => [0, -loads[i]]);
  t.members.forEach((m, k) => {
    const a = t.nodes[m.a], b = t.nodes[m.b], len = Math.hypot(b.x - a.x, b.y - a.y);
    // tension (positive) pulls each joint toward the other end
    const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    sum[m.a][0] += forces[k] * ux; sum[m.a][1] += forces[k] * uy;
    sum[m.b][0] -= forces[k] * ux; sum[m.b][1] -= forces[k] * uy;
  });
  sum[t.deck[0]][1] += reactions[0];
  sum[t.deck.at(-1)][1] += reactions[1];
  return sum.flat();
}

const solved = (type, loads) => {
  const t = truss({ type });
  const l = loads ?? panelLoads(t);
  return { t, l, ...solve(t, l) };
};
const by = (s, kind) => s.t.members.map((m, k) => ({ ...m, f: s.forces[k] })).filter((m) => m.kind === kind);
const near = (actual, expected, what, tol = 0.05) => assert.ok(Math.abs(actual - expected) <= tol, `${what}: ${actual}, expected ${expected}`);
const range = (ms) => [Math.min(...ms.map((m) => Math.abs(m.f))), Math.max(...ms.map((m) => Math.abs(m.f)))];

test('every joint is in equilibrium and the reactions equal the load, uniform and moving, all four types', () => {
  for (const type of TYPES) {
    const t = truss({ type });
    assert.ok(t.members.length > 10, `${type} has members`);
    const cases = [panelLoads(t)];
    for (let x = 0; x <= t.span; x += t.span / 37) cases.push(deckLoads(t, [{ x, load: 8 }, { x: x - 14, load: 32 }, { x: x - 28, load: 32 }]));
    for (const loads of cases) {
      const s = solve(t, loads), total = loads.reduce((a, b) => a + b, 0);
      for (const r of residuals(t, loads, s)) assert.ok(Math.abs(r) <= TOL * Math.max(1, total), `${type}: residual ${r}`);
      near(s.reactions[0] + s.reactions[1], total, `${type} reactions`, TOL * Math.max(1, total));
    }
  }
});

test('deck loads: an axle is shared by the two nearest lower joints, and off the deck it is gone', () => {
  const t = truss({ type: 'pratt' }), panel = t.span / t.panels;
  const l = deckLoads(t, [{ x: panel * 2.25, load: 8 }, { x: -1, load: 5 }, { x: t.span + 1, load: 5 }]);
  near(l[t.deck[2]], 6, 'near joint', 1e-9);
  near(l[t.deck[3]], 2, 'far joint', 1e-9);
  near(l.reduce((a, b) => a + b, 0), 8, 'total', 1e-9);
});

test('Pratt, 8 panels, depth 1.4 panel: signs and sizes of the research table (HAER poster https://www.nps.gov/subjects/heritagedocumentation/upload/HAER-Truss-Poster_508.pdf)', () => {
  const s = solved('pratt');
  assert.ok(by(s, 'top').every((m) => m.f < 0), 'top chord pushed');
  assert.ok(by(s, 'bottom').every((m) => m.f > 0), 'bottom chord pulled');
  near(range(by(s, 'top'))[0], 4.3, 'top min'); near(range(by(s, 'top'))[1], 5.7, 'top max');
  near(range(by(s, 'bottom'))[0], 2.5, 'bottom min'); near(range(by(s, 'bottom'))[1], 5.4, 'bottom max');
  for (const m of by(s, 'end')) near(m.f, -4.3, m.name);
  assert.ok(by(s, 'diagonal').every((m) => m.f > 0), 'diagonals pulled');
  near(range(by(s, 'diagonal'))[0], 0.6, 'diagonal min'); near(range(by(s, 'diagonal'))[1], 3.1, 'diagonal max');
  for (const m of by(s, 'hip')) near(m.f, 1, m.name);
  assert.ok(by(s, 'vertical').every((m) => m.f <= 1e-9), 'other verticals pushed or idle');
  assert.ok(by(s, 'counter').every((m) => m.f === 0), 'counters slack under an even load');
});

test('Warren, 8 panels: end posts 3.7 pushed, diagonals alternate and fall from 3.7 to 0.5', () => {
  const s = solved('warren');
  // the research table gives the left half; the odd seventh top member straddles the middle and is not in it
  const left = (kind) => by(s, kind).filter((m) => s.t.nodes[m.a].x + s.t.nodes[m.b].x < s.t.span);
  assert.ok(by(s, 'top').every((m) => m.f < 0));
  assert.ok(by(s, 'bottom').every((m) => m.f > 0));
  near(range(left('top'))[0], 2.5, 'top min'); near(range(left('top'))[1], 5.4, 'top max');
  // moments about the middle lower joint: reaction 3.5 at 4 panels, less loads 3, 2 and 1 panels back, over a depth of 1.4
  const middle = by(s, 'top').find((m) => s.t.nodes[m.a].x + s.t.nodes[m.b].x === s.t.span);
  near(middle.f, -(3.5 * 4 - (3 + 2 + 1)) / 1.4, 'middle top member', 1e-9);
  near(range(by(s, 'bottom'))[0], 1.3, 'bottom min'); near(range(by(s, 'bottom'))[1], 5.5, 'bottom max');
  for (const m of by(s, 'end')) near(m.f, -3.7, m.name);
  const web = left('diagonal').sort((a, b) => Math.min(s.t.nodes[a.a].x, s.t.nodes[a.b].x) - Math.min(s.t.nodes[b.a].x, s.t.nodes[b.b].x));
  assert.deepEqual(web.map((m) => Math.sign(m.f)), [1, -1, 1, -1, 1, -1, 1]);
  near(range(web)[1], 3.7, 'first web'); near(range(web)[0], 0.5, 'last web');
});

test('Parker, Wyman Bridge shape: 170 ft in 10 panels, 17 ft at the hip, 24.8 ft at centre (estimated from https://commons.wikimedia.org/wiki/File:Cover_Sheet_and_West_Elevation_-_Wyman_Bridge,_Spanning_West_fork_of_White_River_at_County_Road_48,_Fayetteville,_Washington_County,_AR_HAER_ARK,72-FAYVI,2-_(sheet_1_of_3).png)', () => {
  const s = solved('parker');
  assert.equal(s.t.span, 170);
  assert.equal(s.t.panels, 10);
  const top = s.t.nodes.filter((n) => n.name.startsWith('U')).map((n) => n.y);
  near(Math.min(...top), 17, 'hip', 1e-9); near(Math.max(...top), 24.8, 'centre', 1e-9);
  assert.ok(by(s, 'top').every((m) => m.f < 0));
  assert.ok(by(s, 'bottom').every((m) => m.f > 0));
  near(range(by(s, 'top'))[0], 6.3, 'top min', 0.1); near(range(by(s, 'top'))[1], 8.6, 'top max', 0.1);
  near(range(by(s, 'bottom'))[0], 4.5, 'bottom min', 0.1); near(range(by(s, 'bottom'))[1], 8.3, 'bottom max', 0.1);
  for (const m of by(s, 'end')) near(m.f, -6.4, m.name, 0.1);
  assert.ok(by(s, 'diagonal').every((m) => m.f > 0));
  near(range(by(s, 'diagonal'))[0], 0.6, 'diagonal min', 0.1); near(range(by(s, 'diagonal'))[1], 2.4, 'diagonal max', 0.1);
  const centre = by(s, 'vertical').find((m) => s.t.nodes[m.a].x === 85);
  near(centre.f, 0, 'centre vertical', 0.35);
  assert.ok(by(s, 'vertical').filter((m) => m !== centre && s.t.nodes[m.a].x !== 85).every((m) => m.f < 0), 'inner verticals pushed');
});

test('K truss: in each K the upper diagonal and lower half-vertical are pulled, the other two pushed', () => {
  const s = solved('k');
  const left = (ms) => ms.filter((m) => s.t.nodes[m.a].x + s.t.nodes[m.b].x < s.t.span);
  for (const [kind, sign] of [['k-upper', 1], ['k-lower', -1], ['post-lower', 1], ['post-upper', -1]]) {
    const ms = left(by(s, kind));
    assert.equal(ms.length, 2, kind);
    for (const m of ms) assert.equal(Math.sign(m.f), sign, `${kind} ${m.name} ${m.f}`);
  }
});

test('a centre panel hands over to its counter instead of pushing its tie', () => {
  for (const type of ['pratt', 'parker']) {
    const t = truss({ type });
    let worked = false;
    for (let x = 0; x <= t.span; x += 5) {
      const s = { t, ...solve(t, deckLoads(t, [{ x, load: 40 }])) };
      for (const m of [...by(s, 'counter'), ...by(s, 'diagonal').filter((d) => d.paired)]) assert.ok(m.f >= -1e-9, `${type} ${m.name} pushed at ${x}`);
      worked ||= by(s, 'counter').some((m) => m.f > 1);
    }
    assert.ok(worked, `${type}: a counter takes load`);
  }
});

test('bad input fails loudly', () => {
  assert.throws(() => truss({ type: 'howe' }), RangeError);
  const t = truss({ type: 'pratt' });
  assert.throws(() => solve(t, [1, 2]), RangeError);
  assert.throws(() => solve(t, t.nodes.map(() => NaN)), RangeError);
});
