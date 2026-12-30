// Run: node --test plugin/skills/motion/pieces/route-follow/route-follow.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './route-follow.js';

const { table, locate, lean, describe, lateness, timeline, describeRun, layoutRuns } = globalThis.routeFollow;
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const corner = [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }];
const circle = (r, n = 720) => Array.from({ length: n + 1 }, (_, i) => ({ x: r * Math.cos((i / n) * 2 * Math.PI), y: r * Math.sin((i / n) * 2 * Math.PI) }));

test('the table holds the distance travelled to every point', () => {
  const t = table(corner);
  assert.deepEqual(t.along, [0, 30, 70]);
  assert.equal(t.length, 70);
});

test('a table needs two finite points and some length', () => {
  assert.throws(() => table([{ x: 0, y: 0 }]), RangeError);
  assert.throws(() => table([{ x: 0, y: 0 }, { x: NaN, y: 1 }]), RangeError);
  assert.throws(() => table([{ x: 2, y: 2 }, { x: 2, y: 2 }]), RangeError);
});

test('equal steps of distance are equal steps along the road, however the points are spaced', () => {
  const uneven = table([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 100, y: 0 }]);
  for (let d = 0; d <= 100; d += 12.5) close(locate(uneven, d).x, d);
});

test('the heading is the direction of travel, y down, in degrees', () => {
  const t = table(corner);
  close(locate(t, 10).heading_deg, 0);
  close(locate(t, 55).heading_deg, 90);
  close(locate(t, 0).heading_deg, 0);
  close(locate(t, 70).heading_deg, 90);
  const at = locate(t, 30).heading_deg;
  assert.ok(at > 0 && at < 90, `the corner is turned through, not snapped: ${at}`);
});

test('distance outside the route is held at its ends, and a repeated point is not a heading', () => {
  const t = table([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: -10, y: 0 }, { x: -10, y: 0 }]);
  assert.deepEqual([locate(t, -5).x, locate(t, 99).x], [0, -10]);
  close(Math.abs(locate(t, 0).heading_deg), 180);
  close(Math.abs(locate(t, 10).heading_deg), 180);
  assert.throws(() => locate(t, NaN), RangeError);
});

test('lean is atan(v2 / g r), signed by the turn, zero on the straight', () => {
  // 10 m/s on a 10 m radius: 45.6 degrees
  close(lean(table(circle(10)), 15, { speed_mps: 10, metres_per_unit: 1, max_deg: 60 }), 45.55, 0.1);
  close(lean(table(circle(10).reverse()), 15, { speed_mps: 10, metres_per_unit: 1, max_deg: 60 }), -45.55, 0.1);
  close(lean(table(corner), 10, { speed_mps: 10, metres_per_unit: 1 }), 0);
});

test('lean is clamped, to 35 degrees unless told otherwise', () => {
  assert.equal(lean(table(circle(10)), 15, { speed_mps: 40, metres_per_unit: 1 }), 35);
  assert.equal(lean(table(circle(10).reverse()), 15, { speed_mps: 40, metres_per_unit: 1, max_deg: 12 }), -12);
});

test('the words say how far, and between which places', () => {
  const places = [{ at: 0, name: 'Depot' }, { at: 0.5, name: 'Reading' }, { at: 1, name: 'Newbury' }];
  assert.equal(describe(0.62, places), '62% of the way, between Reading and Newbury');
  assert.equal(describe(0.5, places), '50% of the way, at Reading');
  assert.equal(describe(0, places), 'At the start, Depot');
  assert.equal(describe(1, places), 'Arrived at Newbury');
  assert.equal(describe(0.3, []), '30% of the way');
});

// timed runs: [[time, share of route], ...]
const plan = [[0, 0], [18, 0.24], [30, 0.36], [36, 0.36], [84, 0.96]];
const held = [[0, 0], [18, 0.24], [30, 0.36], [60, 0.36], [84, 0.7]];

test('behind: how long ago the plan reached where the run is now', () => {
  // 0.70 is reached by the plan at 36 + (0.34 / 0.6) * 48 = 63.2
  close(lateness(held, plan, 84), 20.8);
});

test('ahead: how long until the plan gets where the run is, as a negative lateness', () => {
  close(lateness([[0, 0], [10, 0.5], [20, 1]], [[0, 0], [40, 1]], 16), -16); // the run is at 0.8, where the plan is due at 32
});

test('equal: the same share is on plan, even while both are stopped there', () => {
  assert.equal(lateness(plan, plan, 84), 0);
  assert.equal(lateness([[0, 0], [30, 0.36], [35, 0.36]], plan, 35), 0);
});

test('stopped: lateness grows with every hour held', () => {
  close(lateness(held, plan, 48), 12); // the plan was at 0.36 from 30 until 36
  close(lateness(held, plan, 60), 24);
});

test('finished early or late: the two finish times are compared, however long ago that was', () => {
  const early = [[0, 0], [30, 1]], late = [[0, 0], [50, 1]], due = [[0, 0], [40, 1]];
  close(lateness(early, due, 30), -10);
  close(lateness(early, due, 90), -10);
  close(lateness(late, due, 90), 10);
});

test('a plan that has not started: ahead by the time until it gets where the run is', () => {
  close(lateness([[0, 0], [5, 0.3]], [[10, 0], [20, 1]], 5), -8);
  assert.equal(lateness([[0, 0], [5, 0]], [[10, 0], [20, 1]], 5), 0);
});

test('a run that has not left is late by the time since the plan left, not since the clock began', () => {
  close(lateness([[0, 0], [8, 0]], [[0, 0], [5, 0], [15, 1]], 8), 3);
});

test('one mark every interval while moving; a stop is one mark with the time it was held', () => {
  const t = timeline({ run: held, plan, interval: 6 });
  assert.equal(t.now, 84);
  assert.equal(t.interval, 6);
  assert.deepEqual(t.actual.dots.map((d) => d.time), [0, 6, 12, 18, 24, 66, 72, 78, 84]);
  assert.deepEqual(t.actual.stops, [{ share: 0.36, from: 30, to: 60 }]);
  assert.deepEqual(t.plan.stops, [{ share: 0.36, from: 30, to: 36 }]);
  close(t.late, 20.8);
});

test('now cuts both runs, and a stop still going on ends at now', () => {
  const t = timeline({ run: held, plan, interval: 6, now: 48 });
  close(t.actual.share, 0.36);
  close(t.plan.share, 0.51);
  assert.deepEqual(t.actual.stops, [{ share: 0.36, from: 30, to: 48 }]);
  assert.ok(t.actual.dots.every((d) => d.time <= 48));
});

test('a finished run drops no more marks and arriving is not a stop', () => {
  const t = timeline({ run: [[0, 0], [10, 1], [12, 1]], plan: [[0, 0], [40, 1]], interval: 5, now: 40 });
  assert.deepEqual(t.actual.dots.map((d) => d.time), [0, 5, 10]);
  assert.deepEqual(t.actual.stops, []);
});

test('with no plan there is one run and no lateness', () => {
  const t = timeline({ run: held, interval: 6 });
  assert.equal(t.plan, null);
  assert.equal(t.late, null);
});

test('at most 100 marks a run: the interval is coarsened by a whole multiple', () => {
  const t = timeline({ run: [[0, 0], [1000, 1]], interval: 1 });
  assert.equal(t.interval, 11);
  assert.equal(t.asked, 1);
  assert.equal(t.actual.dots.length, 91);
  assert.equal(timeline({ run: [[0, 0], [99, 1]], interval: 1 }).actual.dots.length, 100);
});

test('bad input is refused', () => {
  const ok = { run: [[0, 0], [10, 1]], interval: 1 };
  const bad = [
    { run: null }, { run: [[0, 0]] }, { run: [[0, 0], [0, 0.5]] }, { run: [[0, 0], [10, 1.2]] }, { run: [[0, 0], [5, 0.6], [10, 0.4]] },
    { run: [[0, 0], [NaN, 1]] }, { run: [[0, 0], ['10', 1]] }, { run: [[0, 0, 1], [10, 1]] }, { run: [[0, 0.2], [10, 1]] },
    { plan: [[0, 0], [0, 1]] }, { interval: 0 }, { interval: undefined }, { now: -1 }, { now: NaN },
    // nothing is known past a run's last checkpoint short of the end
    { run: [[0, 0], [10, 0.5]], now: 11 },
  ];
  for (const b of bad) assert.throws(() => timeline({ ...ok, ...b }), RangeError, JSON.stringify(b));
});

const stations = [{ at: 0, name: 'the port' }, { at: 0.36, name: 'customs' }, { at: 1, name: 'the warehouse' }];
const nb = (s) => s.replace(/\u00a0/g, ' ');

test('the words say position, lateness and longest stop', () => {
  assert.equal(nb(describeRun(timeline({ run: held, plan, interval: 6 }), stations, 'h')),
    'At 84 h: 70% of the way, between customs and the warehouse. 20.8 h behind plan. Longest stop 30 h, at customs. Marks every 6 h.');
  assert.equal(nb(describeRun(timeline({ run: [[0, 0], [10, 1]], plan: [[0, 0], [16, 1]], interval: 5 }), [], 'h')),
    'At 10 h: Arrived. 6 h ahead of plan. No stops. Marks every 5 h.');
});

test('the words say when the marks were coarsened', () => {
  assert.equal(nb(describeRun(timeline({ run: [[0, 0], [500, 0.5], [700, 0.5], [1000, 1]], interval: 1 }), [], 'min')),
    'At 1000 min: Arrived. Longest stop 200 min, at 50% of the way. Marks every 11 min, not 1 min, to keep to 100 a run.');
});

// where the labels of a timed run go, on several shapes of route
const cubic = (p0, p1, p2, p3, n = 80) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, m = 1 - t, at = (k) => m * m * m * p0[k] + 3 * m * m * t * p1[k] + 3 * m * t * t * p2[k] + t * t * t * p3[k];
  return { x: at(0), y: at(1) };
});
const turn = Array.from({ length: 41 }, (_, i) => ({ x: 470 + 60 * Math.sin((i / 40) * Math.PI), y: 150 - 60 * Math.cos((i / 40) * Math.PI) }));
const shapes = {
  straight: [{ x: 30, y: 150 }, { x: 570, y: 150 }],
  'steep S': cubic([60, 270], [330, 270], [270, 30], [540, 30]),
  'loop back': [{ x: 60, y: 90 }, ...turn, { x: 60, y: 210 }],
  shipment: [...cubic([30, 190], [110, 250], [190, 240], [270, 180]), ...cubic([270, 180], [350, 120], [430, 70], [570, 130]).slice(1)],
};
const NEAR_PX = 10;
const apart = (a, b) => Math.hypot(Math.max(0, b.x - a.x - a.width, a.x - b.x - b.width), Math.max(0, b.y - a.y - a.height, a.y - b.y - b.height));
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const [shape, points] of Object.entries(shapes)) for (const u of [1, 1.7]) {
  test(`labels sit by their mark or have a leader, and hit nothing: ${shape}, ${u} units a px`, () => {
    const places = [{ x: 4, y: 284, width: 40, height: 16 }, { x: 540, y: 284, width: 56, height: 16 }];
    const box = { x: 0, y: 0, width: 600, height: 300 };
    const out = layoutRuns(table(points), timeline({ run: held, plan, interval: 6 }), { u, box, places, unit: 'h', measure: (w) => w.length * 6.5 * u });
    const stops = out.sides.flatMap((side) => side.stops);
    assert.equal(stops.length, 2);
    assert.ok(stops.every((st) => st.label), `a hold lost its label: ${out.notes}`);
    assert.ok(out.late, 'the lateness lost its label');
    assert.equal(out.late.leader, null, 'the lateness has its bracket; a leader beside it is a stray line');
    const labels = [...stops.map((st) => st.label), out.late, ...out.sides.map((side) => side.nameLabel)].filter(Boolean);
    labels.forEach((l, i) => {
      for (const m of out.marks) assert.ok(!overlap(l.box, m), `"${l.words}" is on a mark`);
      for (const p of places) assert.ok(!overlap(l.box, p), `"${l.words}" is on a place`);
      for (const other of labels.slice(i + 1)) assert.ok(!overlap(l.box, other.box), `"${l.words}" is on "${other.words}"`);
      assert.ok(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.width <= 600 && l.box.y + l.box.height <= 300, `"${l.words}" is cut off`);
    });
    for (const st of stops) {
      const { box: b, leader, words } = st.label;
      if (!leader) {
        assert.ok(apart(b, st.mark) <= NEAR_PX * u + 1e-9, `"${words}" is ${apart(b, st.mark) / u} px from its mark with no leader`);
        for (const m of out.marks) if (m !== st.mark) assert.ok(apart(b, m) >= apart(b, st.mark) - 1e-9, `"${words}" is nearer another mark`);
      } else {
        assert.ok(apart({ x: leader.x1, y: leader.y1, width: 0, height: 0 }, st.mark) < 1, `the leader of "${words}" does not start at its mark`);
        assert.ok(apart({ x: leader.x2, y: leader.y2, width: 0, height: 0 }, b) < 1, `the leader of "${words}" does not reach it`);
      }
    }
  });
}

test('a hold is a lozenge along the lane, longer the longer it was held', () => {
  const out = layoutRuns(table(shapes.straight), timeline({ run: held, plan, interval: 6 }), { u: 1, box: { x: 0, y: 0, width: 600, height: 300 }, places: [], unit: 'h', measure: (w) => w.length * 6.5 });
  const [short, long] = ['plan', 'actual'].map((name) => out.sides.find((side) => side.name === name).stops[0]);
  assert.ok(short.length > short.height);
  assert.ok(long.length > short.length);
});

test('at its last checkpoint a run has arrived, whatever the arithmetic', () => {
  const late = timeline({ run: [[0, 0], [32, 0.36], [90, 1]], plan: [[0, 0], [84, 1]], interval: 6 });
  assert.equal(late.actual.share, 1);
  assert.equal(late.late, 6);
  const off = [];
  for (let s = 5; s < 100; s++) for (let a = 10; a < 60; a++) for (const b of [90, 96, 100, 107]) {
    if (timeline({ run: [[0, 0], [a, s / 100], [b, 1]], interval: 6 }).actual.share !== 1) off.push([s, a, b]);
  }
  assert.deepEqual(off.slice(0, 3), [], `${off.length} runs never arrive`);
});

test('a planned wait is neither lag nor lead', () => {
  const waits = [[0, 0], [10, 0.5], [50, 0.5], [60, 1]];
  const run = [[0, 0], [10, 0.5], [40, 0.5], [50, 0.51]];
  close(lateness(run, waits, 40.001), -10, 0.01); // the plan leaves at 50, however long both have been there
  assert.equal(lateness(run, waits, 30), 0);
  const late = [[0, 0], [10, 0.5], [51, 0.5], [61, 1]]; // leaves an hour after the plan
  for (const now of [51, 51.001]) close(lateness(late, waits, now), 1, 0.01);
  for (const [now, hours] of [[36, 0], [36.001, 0.001], [48, 12], [84, 20.8]]) close(lateness(held, plan, now), hours);
});

test('a hair short of the end is judged against the plan arriving, not its last checkpoint', () => {
  close(lateness([[0, 0], [90, 1]], [[0, 0], [84, 1], [100, 1]], 90 - 1e-9), 6, 1e-6);
});

const short = [[0, 0], [40, 0.8]]; // a plan that ends at 80% of the way

test('past the share where the plan ends, lateness is not known', () => {
  assert.equal(lateness([[0, 0], [10, 0.9]], short, 10), null); // early
  assert.equal(lateness([[0, 0], [60, 0.9]], short, 60), null); // late
  assert.equal(lateness([[0, 0], [30, 1]], short, 90), null); // arrived
  close(lateness([[0, 0], [60, 0.6]], short, 60), 30); // short of it, the plan's moment is still known
});

test('reaching the share where a short plan ends is arriving: lateness stays what it was there', () => {
  const late = [[0, 0], [60, 0.8], [70, 0.9]];
  for (const now of [59.999999, 60]) close(lateness(late, short, now), 20, 1e-5);
  close(lateness([[0, 0], [60, 0.8], [90, 0.8]], short, 85), 20); // waiting there adds nothing
  assert.equal(lateness(late, short, 65), null); // past it
  const early = [[0, 0], [30, 0.8], [90, 0.8]];
  for (const now of [30, 35, 40, 89]) close(lateness(early, short, now), -10);
  assert.match(nb(describeRun(timeline({ run: early, plan: short, interval: 10 }), [], 'h')), /10 h ahead of plan/);
});

test('a share between checkpoints is read like the others, so float error does not carry it past a plan', () => {
  close(lateness([[0, 0], [4, 0.2]], [[0, 0], [2, 0.15]], 3), 1); // 0.2 * 3/4 is 0.15000000000000002
});

test('a plan that goes nowhere says nothing about lateness', () => {
  assert.equal(lateness([[0, 0], [5, 0], [10, 1]], [[0, 0], [3, 0]], 5), null);
});

test('a share within float error of 0 counts as 0, and draws', () => {
  const plan = [[0, 0], [20, 1]];
  close(lateness([[0, 0], [10, 1e-12], [20, 1]], plan, 10), lateness([[0, 0], [10, 0], [20, 1]], plan, 10));
  close(lateness([[0, 0], [0.3, 0], [10, 1]], plan, 0.1 + 0.2), 0.3);
  close(lateness([[0, 0], [10, 1]], [[0, 0], [5, 1e-12], [20, 1]], 0), 0); // everyone is on time until the plan leaves
});

/* a wait is a wait and an arrival an arrival, however the shares were rounded */
test('float error in the shares changes no lateness', () => {
  const rnd = random(1227);
  const rough = (k) => { let last = 0; return k.map(([t, share], i) => [t, (last = i ? Math.min(1, Math.max(last, share + [0, 1e-16, -1e-16, 1e-12, -1e-12][Math.floor(rnd() * 5)])) : 0)]); };
  for (let n = 0; n < 3000; n++) {
    const run = anySeries(rnd), due = anySeries(rnd), noisy = [rough(run), rough(due)];
    const now = rnd() < 0.5 ? run[Math.floor(rnd() * run.length)][0] : run[0][0] + rnd() * (run.at(-1)[0] + 20 - run[0][0]);
    const expected = lateness(run, due, now);
    let got;
    try { got = lateness(...noisy, now); } catch (e) { got = e.message; }
    assert.ok(Math.abs(got - expected) < 1e-4, `run ${JSON.stringify(noisy[0])} plan ${JSON.stringify(noisy[1])} now ${now}: ${got}, clean says ${expected}`);
  }
});

/* a run that stops `stops` times, `held` long, moving `moving` between */
const halting = (stops, moving, held) => {
  const run = [[0, 0]];
  for (let i = 1; i <= stops; i++) run.push([i * moving + (i - 1) * held, i / (stops + 1)], [i * (moving + held), i / (stops + 1)]);
  return [...run, [(stops + 1) * moving + stops * held, 1]];
};
const bars = (run, extra = {}) => {
  const t = table(shapes.straight), m = timeline({ run, interval: 1, ...extra });
  const out = layoutRuns(t, m, { u: 1, box: { x: 0, y: 0, width: 600, height: 300 }, places: [], unit: 'min', measure: (w) => w.length * 6.5 });
  return { length: t.length, sides: out.sides.map((s) => s.stops.map((stop) => stop.length)) };
};
const sum = (list) => list.reduce((a, b) => a + b, 0);

test('finished hold bars cover no more of the lane than the time held, unless their minimum forces it', () => {
  const often = bars(halting(12, 4, 1)); // 12 of 64 min
  assert.equal(often.sides[0].length, 12);
  for (const length of often.sides[0]) close(length, 12); // its share would be 9 px: the minimum
  const once = bars([[0, 0], [50, 0.5], [55, 0.5], [105, 1]]); // 5 of 105 min
  close(once.sides[0][0], (once.length * 5) / 105, 0.01);
});

test('a finished 30 h hold and a 6 h one are far apart, and neither reads as an interval mark', () => {
  const { sides: [[planned], [actual]] } = bars(held, { plan, interval: 6 });
  assert.ok(planned >= 12 && actual >= 2 * planned, `${planned} and ${actual}`);
});

test('the hold a marker is sitting on has the long bar', () => {
  close(bars([[0, 0], [10, 0.5], [14, 0.5]]).sides[0][0], 34 + 4 * 4); // 34 px and 4 for each interval held
});

test('lateness still refuses input that is not a series or a time', () => {
  assert.throws(() => lateness([[0, 0]], short, 10), RangeError);
  assert.throws(() => lateness(short, [[0, 0], [10, 0.5], [20, 0.4]], 10), RangeError);
  assert.throws(() => lateness(short, short, NaN), RangeError);
});

test('a plan that stops short may be over before now: it rests at its end, unmarked from then on, and the words say so', () => {
  const m = timeline({ run: [[0, 0], [60, 0.9]], plan: short, interval: 10 });
  assert.equal(m.late, null);
  assert.equal(m.plan.share, 0.8);
  assert.deepEqual(m.plan.dots.map((d) => d.time), [0, 10, 20, 30, 40]);
  assert.match(nb(describeRun(m, [], 'h')), /The plan ends at 80% of the way, so lateness isn't known here\./);
  assert.doesNotMatch(describeRun(m, [], 'h'), /behind|ahead/);
});

/* seeded, so a failure replays */
const random = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
/* a series that reaches 1, with waits at the start, in the middle or after arriving */
function anySeries(rnd) {
  const k = [[Math.floor(rnd() * 5), 0]];
  const then = (share) => k.push([k.at(-1)[0] + 1 + Math.floor(rnd() * 20), share]);
  if (rnd() < 0.4) then(0);
  let twentieths = 0, share = 0; // counted whole, so the shares don't drift
  while (share < 1) {
    twentieths = Math.min(20, twentieths + 1 + Math.floor(rnd() * 8));
    share = twentieths / 20;
    then(share);
    if (share < 1 && rnd() < 0.4) then(share);
  }
  if (rnd() < 0.3) then(1);
  return k;
}

test('lateness matches the rule worked out by halving, over random plans and runs', () => {
  const at = (k, t) => {
    if (t <= k[0][0]) return 0;
    const i = k.findIndex((c) => c[0] >= t);
    if (i < 0) return k.at(-1)[1];
    return k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (t - k[i - 1][0])) / (k[i][0] - k[i - 1][0]);
  };
  /* the last moment in [-1000, 1000] before `true` turns false */
  const edge = (holds) => { let lo = -1000, hi = 1000; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (holds(mid)) lo = mid; else hi = mid; } return lo; };
  const rnd = random(20261227);
  for (let n = 0; n < 3000; n++) {
    const run = anySeries(rnd), due = anySeries(rnd);
    // on a checkpoint half the time, where the waits begin and end
    const now = rnd() < 0.5 ? run[Math.floor(rnd() * run.length)][0] : run[0][0] + rnd() * (run.at(-1)[0] + 20 - run[0][0]);
    const share = at(run, now);
    const stood = share >= 1 ? edge((t) => at(run, t) < 1 - 1e-12) : now;
    const first = share <= 0 ? -Infinity : edge((t) => at(due, t) < share - 1e-12);
    const last = share >= 1 ? first : edge((t) => at(due, t) <= share + 1e-12);
    const expected = stood > last ? stood - last : stood < first ? stood - first : 0;
    assert.ok(Math.abs(lateness(run, due, now) - expected) < 1e-6, `run ${JSON.stringify(run)} plan ${JSON.stringify(due)} now ${now}: ${lateness(run, due, now)}, rule says ${expected}`);
  }
});

test('rounding never states a false amount', () => {
  const say = (input, unit = 'h') => nb(describeRun(timeline(input), [], unit));
  assert.match(say({ run: [[0, 0], [2, 1]], interval: 0.25 }), /Marks every 0\.25 h\./);
  assert.match(say({ run: [[0, 0], [2, 1]], interval: 0.02 }), /Marks every 0\.04 h, not 0\.02 h,|Marks every 0\.02 h\./);
  assert.match(say({ run: [[0, 0], [1 + 58 / 1440, 1]], plan: [[0, 0], [1, 1]], interval: 0.5 }, 'd'), /0\.0403 d behind plan/);
  assert.match(say({ run: [[0, 0], [5, 0.5], [5.04, 0.5], [10, 1]], interval: 5 }), /Longest stop 0\.04 h/);
  assert.doesNotMatch(say({ run: [[0, 0], [1.000001 * 84, 1]], plan: [[0, 0], [84, 1]], interval: 6 }), /On plan/);
  assert.match(say({ run: [[0, 0], [0.1 + 0.2, 1]], plan: [[0, 0], [0.3, 1]], interval: 0.1 }), /On plan/);
});

test('a share short of the end never reads as 100%', () => {
  const words = nb(describeRun(timeline({ run: [[0, 0], [5, 0.5], [10, 0.997]], interval: 5 }), [{ at: 1, name: 'your door' }], 'h'));
  assert.match(words, /^At 10 h: 99% of the way\./);
});

test('consecutive checkpoints at one share are one hold', () => {
  const t = timeline({ run: [[0, 0], [10, 0.5], [20, 0.5], [30, 0.5], [40, 1]], interval: 5 });
  assert.deepEqual(t.actual.stops, [{ share: 0.5, from: 10, to: 30 }]);
});

test('the longest stop is the longest, wherever it comes', () => {
  const words = nb(describeRun(timeline({ run: [[0, 0], [2, 0.2], [3, 0.2], [5, 0.5], [14, 0.5], [16, 0.8], [18, 0.8], [20, 1]], interval: 5 }), [], 'h'));
  assert.match(words, /Longest stops: 9 h at 50% of the way, 2 h at 80% of the way, 1 h at 20% of the way\./);
});

const many = (holds) => {
  const run = [[0, 0]];
  for (let i = 0; i < holds; i++) { const s = (i + 1) / (holds + 1); run.push([3 * i + 1, s], [3 * i + 2 + (i < 4 ? 1 : 0), s]); }
  run.push([3 * holds + 3, 1]);
  return run;
};

test('many stops: the four longest are labelled and the rest counted, on screen and in words', () => {
  const m = timeline({ run: many(100), interval: 5 });
  const out = layoutRuns(table(shapes.straight), m, { u: 1, box: { x: 0, y: 0, width: 600, height: 300 }, places: [], unit: 'h', measure: (w) => w.length * 6.5 });
  const [side] = out.sides;
  const labelled = side.stops.filter((st) => st.label);
  assert.ok(labelled.length <= 4);
  assert.ok(labelled.every((st) => st.to - st.from === 2));
  assert.ok(out.notes.length <= 5, `${out.notes.length} notes`);
  assert.equal(nb(out.notes.at(-1)), 'and 96 more stops');
  const words = nb(describeRun(m, [], 'h'));
  assert.match(words, /Longest stops: .*, and 96 more stops\./);
  assert.ok(words.length < 300, `${words.length} characters`);
});

test('the words name the plan\'s longest stops too before counting the rest, and never speak of the drawing', () => {
  const slow = many(6).map(([time, share]) => [time * 100, share]); // so the plan's hundred stops are all past
  const m = timeline({ run: slow, plan: many(100), interval: 100 });
  const words = nb(describeRun(m, [], 'h'));
  assert.match(words, /Longest stops: (\d+ h at \d+% of the way, ){4}and 2 more stops\./);
  assert.match(words, /Plan stops: (\d+ h at \d+% of the way, ){4}and \d+ more stops\./);
  assert.doesNotMatch(words, /shorter|label/);
});

test('jitter in a parked share is still one stop, and a hair short of the end is the end', () => {
  const parked = timeline({ run: [[0, 0], [10, 0.5], [14, 0.5 + 1e-12], [18, 0.5 + 2e-12], [28, 1]], interval: 5 });
  assert.deepEqual(parked.actual.stops.map((s) => [s.from, s.to]), [[10, 18]]);
  const there = timeline({ run: [[0, 0], [10, 1 - 1e-12], [50, 1]], interval: 5 });
  assert.deepEqual(there.actual.stops, []);
  assert.match(nb(describeRun(there, [], 'h')), /Arrived\. No stops\./);
});

test('float error in the shares changes no stop, mark, arrival or word', () => {
  const rnd = random(4);
  const rough = (k) => { let last = 0; return k.map(([t, share], i) => [t, (last = i ? Math.min(1, Math.max(last, share + [0, 1e-16, -1e-16, 1e-12, -1e-12][Math.floor(rnd() * 5)])) : 0)]); };
  const seen = (run, plan, now) => {
    const m = timeline({ run, plan, interval: 5, now });
    return JSON.stringify([m.late, ...[m.actual, m.plan].map((s) => [s.share, s.stops, s.dots]), describeRun(m, [], 'h')]);
  };
  for (let n = 0; n < 1000; n++) {
    const run = anySeries(rnd), due = anySeries(rnd);
    const now = rnd() < 0.5 ? run.at(-1)[0] : run[1][0] + rnd() * (run.at(-1)[0] - run[1][0]);
    const noisy = [rough(run), rough(due)];
    assert.equal(seen(...noisy, now), seen(run, due, now), JSON.stringify([...noisy, now]));
  }
});
