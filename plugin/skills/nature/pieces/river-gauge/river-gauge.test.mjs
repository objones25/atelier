import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/nature-plate.js');
await import('./river-gauge.js');
const R = globalThis.atelierNature.riverGauge;
const NWPS = 'https://api.water.noaa.gov/nwps/v1/gauges/EADM7';
const TERMS = 'https://www.weather.gov/aprfc/terminology';
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a}, wanted ${b}`);
const SAMPLE = {
  name: 'Mississippi River at St. Louis', stage: '4.44', forecast: '5.6', flow: '142000', lows: '[-6.2]',
  levels: '{"action":28,"minor":30,"moderate":35,"major":40}',
  crests: '[["1993-08",49.58],["2019-06",46.02],["1973-04",43.23]]',
};

test(`datum: defaults add 10% of the span below the record low and above the top crest (${NWPS})`, () => {
  const m = R.model(SAMPLE);
  near(m.min, -6.2 - 0.1 * (49.58 + 6.2));
  near(m.max, 49.58 + 0.1 * (49.58 + 6.2));
});

test('y scale: linear in stage, datum-max at the top, datum-min at the bottom', () => {
  const y = R.yScale({ min: -10, max: 50 }, 20, 320);
  near(y(50), 20); near(y(-10), 320); near(y(20), 170);
});

test(`negative stage is a stage: the record low of -6.2 ft still shows water (${NWPS})`, () => {
  const m = R.model({ ...SAMPLE, stage: '-6.2' });
  assert.equal(m.stage, -6.2);
  const spans = R.wetted(R.section(m), -6.2);
  assert.equal(spans.length, 1);
  assert.ok(spans[0][1] - spans[0][0] > 0.05, `width ${spans[0]}`);
});

test('the water line crosses the schematic section exactly twice at every stage, and width grows with stage', () => {
  for (const extra of [{}, { bankfull: '24' }]) for (let seed = 1; seed <= 20; seed++) {
    const m = R.model({ ...SAMPLE, ...extra });
    const bed = R.section(m, seed);
    let last = 0;
    assert.ok(m.max - m.min > 10, 'a range to sweep');
    for (let z = m.min + 0.5; z < m.max - 0.5; z += 0.7) {
      const spans = R.wetted(bed, z);
      assert.equal(spans.length, 1, `seed ${seed}, stage ${z}`);
      const w = spans[0][1] - spans[0][0];
      assert.ok(w > last, `seed ${seed}: width ${w} at ${z}, was ${last}`);
      last = w;
    }
  }
});

test('the floodplain shelf is there only when bankfull is given', () => {
  const widths = (extra) => { const m = R.model({ ...SAMPLE, ...extra }), bed = R.section(m); const hi = R.wetted(bed, 26), lo = R.wetted(bed, 23); assert.equal(hi.length + lo.length, 2); return hi[0][1] - lo[0][1]; };
  assert.ok(widths({ bankfull: '24' }) > 2.5 * widths({}), 'the water spreads over the shelf');
});

test('a surveyed bed with an island wets two spans', () => {
  const m = R.model({ stage: '5', bed: '[[0,20],[10,0],[20,12],[30,1],[40,20]]' });
  assert.equal(R.wetted(R.section(m), 5).length, 2);
});

test('bad input throws a RangeError that names it', () => {
  const bad = [
    [{ 'datum-min': '0' }, /datum-min/],
    [{ 'datum-min': '-6.2' }, /datum-min/],
    [{ 'datum-max': '40' }, /datum-max/],
    [{ levels: '{"action":30,"minor":28}' }, /minor.*below action/],
    [{ levels: '{"action":30,"moderate":28}' }, /moderate.*below action/],
    [{ levels: '{"minr":30}' }, /levels/],
    [{ levels: '{' }, /levels/],
    [{ stage: 'high' }, /stage/],
    [{ stage: 'Infinity' }, /stage/],
    [{ flow: '-5' }, /flow/],
    [{ crests: '[["August",49]]' }, /crests/],
    [{ crests: '[["1993-08","x"]]' }, /crests/],
    [{ lows: '[null]' }, /lows/],
    [{ bed: '[[0,10],[0,0],[5,10]]' }, /bed/],
    [{ crests: JSON.stringify(Array(13).fill(['1993-08', 40])) }, /crests/],
  ];
  for (const [extra, what] of bad) assert.throws(() => R.model({ ...SAMPLE, ...extra }), (e) => e instanceof RangeError && what.test(e.message), JSON.stringify(extra));
});

test(`-9999 means absent, and so does a flow of 0 (${NWPS})`, () => {
  const m = R.model({ ...SAMPLE, stage: '-9999', forecast: '-9999', flow: '0', bankfull: '-9999',
    levels: '{"action":-9999,"minor":30}', crests: '[["1785-04",42,0],["1993-08",49.58,-9999]]', lows: '[-9999,-6.2]' });
  assert.equal(m.stage, null); assert.equal(m.forecast, null); assert.equal(m.flow, null); assert.equal(m.bankfull, null);
  assert.deepEqual(m.levels, [['minor', 30]]);
  assert.deepEqual(m.crests.map((c) => c.flow), [null, null]);
  assert.deepEqual(m.lows, [-6.2]);
});

test(`category at the boundaries: a level is reached at its stage, not above it (${TERMS})`, () => {
  const levels = R.model(SAMPLE).levels;
  const at = (s) => R.category(s, levels);
  assert.equal(at(27.99), null);
  assert.equal(at(28), 'action'); assert.equal(at(29.99), 'action');
  assert.equal(at(30), 'minor'); assert.equal(at(35), 'moderate');
  assert.equal(at(39.99), 'moderate'); assert.equal(at(40), 'major'); assert.equal(at(49.58), 'major');
});

test('status in words: the distance to the next level below it, or past the one reached', () => {
  const levels = R.model(SAMPLE).levels;
  assert.equal(R.status(4.44, levels), '23.6\u00a0ft below action stage');
  assert.equal(R.status(28, levels), 'at action stage');
  assert.equal(R.status(46.02, levels), 'major flood, 6.0\u00a0ft above major flood stage');
  assert.equal(R.status(27.99, levels), 'just below action stage');
  assert.equal(R.status(12, [['minor', 30]]), '18.0\u00a0ft below minor flood stage');
  assert.equal(R.status(12, []), '');
});

test('no reading: no stage, no water, and never a zero', () => {
  const m = R.model({ ...SAMPLE, stage: undefined, forecast: undefined });
  assert.equal(m.stage, null);
  const text = R.describe(m);
  assert.equal(text, 'Mississippi River at St. Louis, no reading.');
  const bare = R.model({});
  assert.ok(bare.max > bare.min);
  assert.equal(R.describe(bare), 'River gauge, no reading.');
});

test(`describe: place, stage, standing and forecast (${NWPS})`, () => {
  assert.equal(R.describe(R.model(SAMPLE)), 'Mississippi River at St. Louis, 4.4\u00a0ft, 23.6\u00a0ft below action stage. Forecast 5.6\u00a0ft.');
  assert.equal(R.describe(R.model(SAMPLE), R.model(SAMPLE).crests[0]), 'Mississippi River at St. Louis, past crest of August 1993, 49.6\u00a0ft, major flood, 9.6\u00a0ft above major flood stage.');
});

test('labels keep their order, stay the gap apart and inside the plate', () => {
  const out = R.placeLabels([100, 100, 103, 12], 14, 10, 200);
  assert.equal(out.length, 4);
  const sorted = [...out].sort((a, b) => a - b);
  assert.equal(out[3], sorted[0]);
  assert.ok(out[0] < out[1] && out[1] < out[2], `order ${out}`);
  sorted.slice(1).forEach((v, i) => assert.ok(v - sorted[i] >= 14 - 1e-9, `gap ${v - sorted[i]}`));
  assert.ok(sorted[0] >= 10 && sorted.at(-1) <= 200);
  assert.throws(() => R.placeLabels(Array(20).fill(100), 14, 8, 200), RangeError);
});

test(`at 390 wide the sample's labels keep order and do not touch (${NWPS})`, () => {
  const m = R.model(SAMPLE), want = [...m.crests.map((c) => c.stage), ...m.levels.map((l) => l[1]), m.forecast];
  const H = R.plateHeight(350, want.length), y = R.yScale(m, 12, H - 12);
  const out = R.placeLabels(want.map(y), 24, 0, H);
  const order = (vals) => vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  assert.deepEqual(order(out), order(want.map(y)));
  const sorted = [...out].sort((a, b) => a - b);
  assert.equal(sorted.length, 8);
  sorted.slice(1).forEach((v, i) => assert.ok(v - sorted[i] >= 24 - 1e-9));
  assert.ok(sorted[0] >= 12 && sorted.at(-1) <= H - 12, `${sorted} in ${H}`);
});

test('the plate grows to hold the most labels it accepts', () => {
  const H = R.plateHeight(350, 12 + 4 + 2);
  assert.equal(R.placeLabels(Array(18).fill(50), 24, 0, H).length, 18);
});

/* ---------- the crest rise, on a clock the test drives ---------- */

function bench({ rest = 4.44, still = false } = {}) {
  const log = [], frames = new Map(), timers = new Map();
  let id = 0, t_ms = 0;
  const A = { stage: 49.58 }, B = { stage: 43.23 };
  const name = (c) => (c === A ? 'A' : c === B ? 'B' : 'none');
  const rise = R.riser({
    rest: () => rest, floor: -12, still: () => still,
    paint: (z) => log.push(['paint', z]), press: (c) => log.push(['press', name(c)]),
    show: (c) => log.push(['show', name(c)]), announce: (c) => log.push(['announce', name(c)]),
    frame: (f) => { frames.set(++id, f); return id; }, cancelFrame: (i) => frames.delete(i),
    timer: (f, ms) => { timers.set(++id, { f, at: t_ms + ms }); return id; }, cancelTimer: (i) => timers.delete(i),
  });
  /* run the clock on in 100 ms frames */
  const run = (ms) => {
    for (const end = t_ms + ms; t_ms < end;) {
      t_ms += 100;
      for (const [i, f] of [...frames]) { frames.delete(i); f(t_ms); }
      for (const [i, x] of [...timers]) if (x.at <= t_ms) { timers.delete(i); x.f(); }
    }
  };
  const said = (kind) => log.filter((e) => e[0] === kind).map((e) => e[1]);
  return { A, B, rise, run, log, said, busy: () => frames.size + timers.size, frames };
}

test('choosing a crest presses its button at once; the heading waits for the water', () => {
  const b = bench();
  b.rise.choose(b.A);
  assert.deepEqual(b.said('press'), ['A']);
  assert.deepEqual(b.said('show'), []);
  b.run(700);
  assert.ok(b.rise.water > 4.44 && b.rise.water < 49.58, `half way: ${b.rise.water}`);
  assert.deepEqual(b.said('show'), []);
  assert.deepEqual(b.said('announce'), []);
  b.run(700);
  assert.equal(b.rise.water, 49.58);
  assert.deepEqual(b.said('show'), ['A']);
  assert.deepEqual(b.said('announce'), ['A']);
});

test('the heading and button go back only when the water has, with one announcement in all', () => {
  const b = bench();
  b.rise.choose(b.A);
  b.run(1300 + 2500 + 600);
  assert.ok(b.rise.water > 4.44 && b.rise.water < 49.58, `on the way down: ${b.rise.water}`);
  assert.deepEqual(b.said('show'), ['A']);
  assert.deepEqual(b.said('press'), ['A']);
  b.run(1000);
  assert.equal(b.rise.water, 4.44);
  assert.deepEqual(b.said('show'), ['A', 'none']);
  assert.deepEqual(b.said('press'), ['A', 'none']);
  assert.deepEqual(b.said('announce'), ['A']);
  assert.equal(b.busy(), 0, 'nothing is scheduled at rest');
});

test('another crest chosen mid-rise: the first is never shown or announced, and the water does not jump', () => {
  const b = bench();
  b.rise.choose(b.A);
  b.run(700);
  const from = b.rise.water;
  b.rise.choose(b.B);
  assert.deepEqual(b.said('press'), ['A', 'B']);
  assert.equal(b.frames.size, 1, 'one animation, not two');
  b.run(100);
  assert.ok(Math.abs(b.rise.water - from) < 1, `jumped from ${from} to ${b.rise.water}`);
  b.run(1300);
  assert.equal(b.rise.water, 43.23);
  assert.deepEqual(b.said('show'), ['B']);
  assert.deepEqual(b.said('announce'), ['B']);
});

test('another crest chosen while one is held: the heading keeps the first until the water reaches the second', () => {
  const b = bench();
  b.rise.choose(b.A);
  b.run(1500);
  b.rise.choose(b.B);
  b.run(600);
  assert.deepEqual(b.said('show'), ['A']);
  b.run(800);
  assert.deepEqual(b.said('show'), ['A', 'B']);
  assert.deepEqual(b.said('announce'), ['A', 'B']);
});

test('the same crest chosen again does not restart its rise, but calls the water back up on its way down', () => {
  const b = bench();
  b.rise.choose(b.A);
  b.run(700);
  b.rise.choose(b.A);
  b.run(600);
  assert.equal(b.rise.water, 49.58);
  b.run(2500 + 600);
  b.rise.choose(b.A);
  b.run(1400);
  assert.equal(b.rise.water, 49.58);
});

test('with no motion everything changes together, and no frame is asked for', () => {
  const b = bench({ still: true });
  b.rise.choose(b.A);
  assert.deepEqual(b.log, [['press', 'A'], ['paint', 49.58], ['show', 'A'], ['announce', 'A']]);
  assert.equal(b.frames.size, 0);
  b.log.length = 0;
  b.run(2600);
  assert.deepEqual(b.log, [['paint', 4.44], ['show', 'none'], ['press', 'none']]);
  assert.equal(b.busy(), 0);
});

test('a reset mid-rise drops the water to the reading and announces nothing', () => {
  const b = bench();
  b.rise.choose(b.A);
  b.run(700);
  b.rise.reset();
  assert.equal(b.busy(), 0);
  assert.equal(b.rise.water, 4.44);
  assert.deepEqual(b.said('show'), ['none']);
  assert.deepEqual(b.said('announce'), []);
});

test('with no reading the water returns to none, not to zero', () => {
  const b = bench({ rest: null });
  assert.equal(b.rise.water, null);
  b.rise.choose(b.A);
  b.run(1300 + 2500 + 1400);
  assert.equal(b.rise.water, null);
});

/* ---------- still dashes and the staff ---------- */

test('dashes thin out with depth, stand in no rows and do not run into each other', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const d = R.ripples(600, 300, seed);
    const top = d.filter((m) => m.y < 100).length, low = d.filter((m) => m.y >= 200).length;
    assert.ok(low > 0 && top > 2.5 * low, `${top} near the surface, ${low} deep`);
    const levels = new Map();
    for (const m of d) levels.set(Math.round(m.y), (levels.get(Math.round(m.y)) ?? 0) + 1);
    assert.ok(Math.max(...levels.values()) <= Math.max(6, d.length * 0.04), `a row of ${Math.max(...levels.values())}`);
    assert.ok(d.every((m) => m.y > 2 && m.y < 300));
    for (const [i, a] of d.entries()) for (const c of d.slice(i + 1)) assert.ok(Math.abs(a.y - c.y) >= 2.5 || a.x + a.len < c.x || c.x + c.len < a.x, `overlap at ${a.x},${a.y}`);
  }
});

test('the staff stands in the water, on a surveyed bed too', () => {
  for (const input of [SAMPLE, { stage: '5', bed: '[[0,20],[10,14],[30,12],[50,16],[60,1],[70,3],[80,20]]' }, { stage: '3', bed: '[[0,20],[5,2],[20,14],[60,15],[80,22]]' }]) {
    const m = R.model(input), bed = R.section(m), x = R.staffAt(bed, !!m.bed);
    assert.ok(R.wetted(bed, m.stage).some(([a, b]) => x > a && x < b), `staff at ${x}, water ${JSON.stringify(R.wetted(bed, m.stage))}`);
  }
});
