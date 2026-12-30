// Run: node --test plugin/skills/structures/pieces/interchange/interchange-sim.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/facade.js');
await import('./interchange-sim.js');
const { CFG, idm, point, create } = globalThis.interchangeSim;
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} is not ${b} +/- ${tol}`);
const LEN = 4.5, DT = 0.25;

/* one westbound approach: through and loop-exit on the mainline, `enter` veh/h arriving by the loop */
const approach = (total, { seed = 1, loops = true } = {}) => {
  const through = Math.round((total * 24) / 34), turn = total - through, out = Math.round(turn / 2);
  return create(loops
    ? { seed, only: 'westbound', volumes: { westbound: { through, left: out, right: 0 } }, enter: turn - out }
    : { seed, only: 'westbound', volumes: { westbound: { through: total, left: 0, right: 0 } }, enter: 0 });
};

/* every follower's bumper gap, inside each lane and across a diverge or merge */
function minGap(sim) {
  let min = Infinity;
  for (const link of sim.links) for (const lane of link.lanes) for (let i = 1; i < lane.length; i++) min = Math.min(min, lane[i - 1].x - LEN - lane[i].x);
  for (const j of sim.joins) {
    const up = j.from.lanes[j.fromLane][0], down = j.to.lanes[j.toLane].findLast((v) => v.x >= j.toAt);
    if (up && down) min = Math.min(min, (j.fromAt - up.x) + (down.x - j.toAt) - LEN);
  }
  return min;
}

const stopped = (sim) => sim.links.reduce((n, l) => n + l.lanes.flat().filter((v) => v.v < 5).length, 0);
const queued = (sim) => stopped(sim) + sim.waiting();

/* one run: minutes simulated, the first `warm` discarded; checks gaps and conservation at every step */
function run(sim, minutes, warm) {
  const steps = minutes * 240, skip = warm * 240, samples = [], road = [];
  let gap = Infinity, broken = 0;
  for (let i = 0; i < steps; i++) {
    sim.step();
    gap = Math.min(gap, minGap(sim));
    if (sim.totals.spawned !== sim.totals.exited + sim.count() + sim.waiting()) broken++;
    if (i >= skip && i % 20 === 0) { samples.push(queued(sim)); road.push(stopped(sim)); }
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const third = Math.floor(samples.length / 3);
  return { gap, broken, road: mean(road), mean: mean(samples), first: mean(samples.slice(0, third)), last: mean(samples.slice(-third)), spawned: sim.totals.spawned };
}

test('MOBIL paper IDM set, https://mtreiber.de/publications/MOBIL_TRB.pdf: T 1.2 s, a 1.5, b 2, s0 2 m, a_th 0.1, b_safe 4', () => {
  assert.deepEqual([CFG.T, CFG.a, CFG.b, CFG.s0, CFG.a_th, CFG.b_safe], [1.2, 1.5, 2, 2, 0.1, 4]);
});

test('IDM equilibrium: a ring lane settles at the speed that solves s = s*(v, v) / sqrt(1 - (v/v0)^4), within 1%', () => {
  for (const count of [10, 20, 40, 80]) {
    const length = 1000, gap = length / count - LEN, v0 = 29;
    let lo = 0, hi = v0;
    for (let i = 0; i < 60; i++) { const v = (lo + hi) / 2; if ((2 + v * 1.2) / Math.sqrt(1 - (v / v0) ** 4) > gap) hi = v; else lo = v; }
    const sim = create({ ring: length });
    for (let i = 0; i < count; i++) sim.add(sim.links[0], 0, length - (i * length) / count - 1, 0, 1);
    for (let i = 0; i < 2400; i++) sim.step();
    const speeds = sim.links[0].lanes[0].map((v) => v.v);
    assert.equal(speeds.length, count);
    for (const v of speeds) near(v, lo, lo * 0.01, `${count} veh/km:`);
  }
  near(idm(0, 29, Infinity, 0), 1.5, 1e-9);
});

test('fundamental relation: flow counted at the midpoint is within 5% of Edie k x u over 600 s', () => {
  const sim = approach(2800, { loops: false });
  for (let i = 0; i < 240 * 4; i++) sim.step();
  const main = sim.links[0], a = 100, b = 400, mid = 250, last = new Map();
  let crossed = 0, t = 0, d = 0;
  for (let i = 0; i < 600 * 4; i++) {
    sim.step();
    for (const v of main.lanes.flat()) {
      const was = last.get(v.id);
      if (was !== undefined) {
        if (was < mid && v.x >= mid) crossed++;
        if (was >= a && v.x <= b) { t += DT; d += v.x - was; }
      }
      last.set(v.id, v.x);
    }
  }
  const k = t / (600 * (b - a)), u = d / t;
  near(crossed / 600, k * u, 0.05 * k * u, 'veh/s:');
  near(crossed / 600, 2800 / 3600, 0.1, 'flow is the demand:');
});

test('determinism: same seed and input, same final state; another seed differs', () => {
  const state = (seed) => {
    const sim = approach(3800, { seed });
    for (let i = 0; i < 1200; i++) sim.step();
    return JSON.stringify([sim.totals, sim.links.map((l) => l.lanes.map((lane) => lane.map((v) => [v.id, v.x, v.v])))]);
  };
  assert.equal(state(3), state(3));
  assert.notEqual(state(3), state(4));
});

// Onset measured on this model, one approach, through : loop-exit : loop-enter = 24 : 5 : 5 (see README)
const ONSET = 3800;

test('below capacity (0.8 x onset), 5 seeds: fewer than 5 queued on average; no overlap; every vehicle accounted for', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const r = run(approach(0.8 * ONSET, { seed }), 15, 5);
    assert.ok(r.spawned > 500, `spawned ${r.spawned}`);
    assert.ok(r.mean < 5, `seed ${seed}: mean queued ${r.mean}`);
    assert.ok(r.gap >= 0, `seed ${seed}: gap ${r.gap}`);
    assert.equal(r.broken, 0);
  }
});

test('above capacity (1.25 x onset), every seed: more than 20 queued, growing; no overlap', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const r = run(approach(1.25 * ONSET, { seed }), 15, 5);
    assert.ok(r.mean > 20, `seed ${seed}: mean queued ${r.mean}`);
    assert.ok(r.last > r.first, `seed ${seed}: ${r.first} then ${r.last}`);
    assert.ok(r.gap >= 0, `seed ${seed}: gap ${r.gap}`);
    assert.equal(r.broken, 0);
  }
});

test('cause: the same volume with the loop movements moved to through queues at least 5 times less, counting vehicles stopped on the road and not the entry queue', () => {
  for (let seed = 1; seed <= 3; seed++) {
    const weave = run(approach(1.1 * ONSET, { seed }), 15, 5).road, plain = run(approach(1.1 * ONSET, { seed, loops: false }), 15, 5).road;
    console.log(`cause seed ${seed}: stopped on road ${weave.toFixed(1)} with loops, ${plain.toFixed(1)} without`);
    assert.ok(weave > 20 && weave >= 5 * plain, `seed ${seed}: ${weave} with loops, ${plain} without`);
  }
});

test('no deadlock: far above capacity the weave never goes 60 s without a vehicle leaving it', () => {
  const sim = create({ seed: 2, only: 'westbound', volumes: { westbound: { through: 3000, left: 1200, right: 0 } }, enter: 1200 });
  const inside = () => new Set(sim.links[0].lanes.flat().filter((v) => v.x >= 800 && v.x < 971.6).map((v) => v.id));
  let was = new Set(), quiet = 0, worst = 0;
  for (let i = 0; i < 240 * 20; i++) {
    sim.step();
    const now = inside();
    quiet = [...was].some((id) => !now.has(id)) ? 0 : quiet + DT;
    if (i > 240 * 3) worst = Math.max(worst, quiet);
    was = now;
  }
  assert.ok(worst < 60, `${worst} s with nothing leaving`);
  assert.ok(sim.totals.exited > 1000, `${sim.totals.exited} exited`);
});

/* geometry: every real-world number is tied to its source */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
test('12 ft lanes (3.6 m), https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1232.pdf', () => {
  near(dist(point('main0', 0, 500), point('main0', 1, 500)), 3.6, 1e-9);
  near(dist(point('main0', 1, 450), point('main0', 2, 450)), 3.6, 1e-9);
});
test('loop radius 75 m is within 150 to 250 ft and above the 230 ft minimum for 30 mph, https://connect.ncdot.gov/projects/Roadway/Roadway%20Design%20Manual/08.%20Interchanges.pdf', () => {
  for (const s of [0, 100, 353]) near(dist(point('loop3', 0, s), [85.8, 85.8]), 75, 1e-9);
  assert.ok(75 >= 150 * 0.3048 && 75 <= 250 * 0.3048);
  near(CFG.loop_m, 353.4, 0.1);
});
test('235 m (770 ft) acceleration lane and 91 m (300 ft) taper, https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1360.pdf', () => {
  near(CFG.accel.end - CFG.accel.start, 235, 0.5);
  near(CFG.taper_m, 91, 0.5);
});
test('weave 171.6 m, short of the 305 m for new cloverleafs, https://scdot.org/business/pdf/roadway/revisedChapters/Chapter%2010%20-%20Interchanges.pdf', () => {
  near(CFG.weave.end - CFG.weave.start, 171.6, 1e-9);
  assert.ok(CFG.weave.end - CFG.weave.start < 305);
});
test('ramps meet the mainlines end to end: loop and outer ramp join their lanes within 0.2 m', () => {
  for (let a = 0; a < 4; a++) {
    near(dist(point(`loop${a}`, 0, 0), point(`main${a}`, 3, CFG.weave.end)), 0, 0.2);
    near(dist(point(`loop${a}`, 0, CFG.loop_m), point(`main${(a + 1) % 4}`, 3, CFG.weave.start)), 0, 0.2);
    near(dist(point(`outer${a}`, 0, 0), point(`main${a}`, 2, CFG.decel.end)), 0, 0.2);
    near(dist(point(`outer${a}`, 0, CFG.outer_m), point(`main${(a + 3) % 4}`, 4, CFG.accel.start)), 0, 0.2);
  }
});

test('end to end, full plate: 12 movements run, turns arrive, no overlap, conserved, queues sit in the weaves', () => {
  const v = { through: 2700, left: 650, right: 350 };
  const sim = create({ seed: 1, volumes: { westbound: v, southbound: v, eastbound: v, northbound: v } });
  const r = run(sim, 8, 4);
  assert.equal(sim.links.length, 12);
  assert.ok(r.gap >= 0, `gap ${r.gap}`);
  assert.equal(r.broken, 0);
  const q = sim.queues();
  assert.ok(q.some((x) => x.place === 'weave'), JSON.stringify(q));
  assert.ok(sim.totals.turned > 300, `turned ${sim.totals.turned}`);
});

test('a queue is the largest run of vehicles under 5 m/s no more than 40 m apart, measured nose of the first to tail of the last', () => {
  const none = { through: 0, left: 0, right: 0 }, sim = create({ only: 'westbound', volumes: { westbound: none }, enter: 0 });
  for (const s of [100, 110, 120, 130, 140, 150, 191, 201, 211, 221, 231, 241, 251, 292]) sim.add(sim.links[0], 1, s, 0);
  const [q] = sim.queues();
  assert.deepEqual([q.head, q.tail, q.vehicles, q.length_m], [251, 191, 7, 64.5]);
});
