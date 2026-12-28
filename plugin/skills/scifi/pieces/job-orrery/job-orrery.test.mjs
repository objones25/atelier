import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./job-orrery.js');
const C = globalThis.atelierCreature, m = C.orrery;
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const at = (s) => Date.parse(s);
const NOW = '2026-12-27T00:00:00Z', H = 3600, D = 86400;
const job = (id, o = {}) => ({ id, label: id, period_s: D, next_at: '2026-12-27T02:00:00Z', duration_s: 600, last: 'ok', ...o });
const read = (jobs, as_of = NOW) => m.read({ as_of, jobs });

test('ISO 8601 with an offset is read; a local time without one is refused (it is ambiguous at a DST change)', () => {
  assert.equal(m.parseTime('2026-12-27T02:00:00Z'), at('2026-12-27T02:00:00Z'));
  assert.equal(m.parseTime('2026-12-27T02:00+05:30'), at('2026-12-26T20:30:00Z'));
  for (const bad of ['2026-12-27T02:00:00', '2026-12-27', '02:00', '2026-02-30T00:00:00Z', '2026-12-27T25:00:00Z', 1, null]) assert.throws(() => m.parseTime(bad), RangeError, String(bad));
});

test('across the US spring-forward and fall-back changes, offsets give the true gap', () => {
  assert.equal(m.parseTime('2026-03-08T03:00:00-05:00') - m.parseTime('2026-03-08T01:59:00-06:00'), 60e3);
  assert.equal(m.parseTime('2026-11-01T01:30:00-06:00') - m.parseTime('2026-11-01T01:30:00-05:00'), 3600e3);
  assert.equal(m.clockText(at('2026-03-08T08:00:00Z'), 'America/Chicago'), '03:00');
  assert.equal(m.clockText(at('2026-03-08T07:59:00Z'), 'America/Chicago'), '01:59');
});

test('one turn is one period, clockwise from the striker', () => {
  near(m.angle(at(NOW) + 6 * H * 1e3, at(NOW), D), 270);
  near(m.angle(at(NOW) + 18 * H * 1e3, at(NOW), D), 90);
});

test('a job due exactly now sits at the striker; one just past has started its next turn', () => {
  assert.equal(m.angle(at(NOW), at(NOW), D), 0);
  near(m.angle(at(NOW) - H * 1e3, at(NOW), D), 15);
  assert.equal(m.runs(read([job('a', { next_at: NOW })]).jobs[0], at(NOW), D)[0].from_ms, at(NOW));
});

test('a late job is held just past the striker and does not move', () => {
  const [j] = read([job('a', { last: 'late', next_at: '2026-12-26T23:00:00Z' })]).jobs;
  const a = m.armAngle(j, at(NOW));
  assert.ok(a > 0 && a < 30);
  assert.equal(m.armAngle(j, at(NOW) + 5 * H * 1e3), a);
  assert.deepEqual(m.runs(j, at(NOW), D), []);
});

test('invalid input throws, never becomes zero', () => {
  const bad = [{ period_s: 0 }, { period_s: -1 }, { period_s: NaN }, { period_s: '60' }, { duration_s: -1 }, { duration_s: undefined }, { next_at: 'soon' }, { last: 'fine' }, { id: '' }, { label: 3 }];
  for (const o of bad) assert.throws(() => read([job('a', o)]), RangeError, JSON.stringify(o));
  assert.throws(() => read([job('a'), job('a')]), /twice/);
  assert.throws(() => read([job('a')], null), RangeError);
  assert.throws(() => m.read({ as_of: NOW, jobs: 'x' }), RangeError);
});

test('nine jobs throw; eight do not; none is empty', () => {
  const n = (k) => Array.from({ length: k }, (_, i) => job(`j${i}`));
  assert.equal(read(n(8)).jobs.length, 8);
  assert.throws(() => read(n(9)), /8/);
  assert.equal(m.read(null), null);
  assert.equal(read([]), null);
});

test('a period under window / 6.7 is a fixed ring, not a ball', () => {
  const edge = D / 6.7;
  const [a, b] = read([job('a', { period_s: edge - 1 }), job('b', { period_s: edge })]).jobs;
  assert.equal(a.ring, true);
  assert.equal(b.ring, false);
  assert.deepEqual(m.collisions(read([job('a', { period_s: 300, next_at: NOW }), job('b', { next_at: NOW })]).jobs, at(NOW)), []);
});

test('a collision is a job firing while another still runs: both meet at the striker', () => {
  const jobs = read([job('backup', { next_at: '2026-12-27T01:50:00Z', duration_s: 19 * 60 }), job('reindex', { duration_s: H })]).jobs;
  assert.deepEqual(m.collisions(jobs, at(NOW)), [{ from_ms: at('2026-12-27T02:00:00Z'), to_ms: at('2026-12-27T02:09:00Z'), ids: ['backup', 'reindex'] }]);
});

test('arms at the same angle away from the striker are not a collision', () => {
  /* a 12 h job due in 3 h and a 24 h job due in 6 h both stand at 270 degrees */
  const jobs = read([job('a', { period_s: D / 2, next_at: '2026-12-27T03:00:00Z' }), job('b', { next_at: '2026-12-27T06:00:00Z' })]).jobs;
  near(m.armAngle(jobs[0], at(NOW)), m.armAngle(jobs[1], at(NOW)));
  assert.deepEqual(m.collisions(jobs, at(NOW)), []);
});

test('runs that only touch end to end do not collide; two that fire together do, even if instant', () => {
  const end = read([job('a', { duration_s: 600 }), job('b', { next_at: '2026-12-27T02:10:00Z' })]).jobs;
  assert.deepEqual(m.collisions(end, at(NOW)), []);
  const both = read([job('a', { duration_s: 0 }), job('b', { duration_s: 0 })]).jobs;
  assert.equal(m.collisions(both, at(NOW)).length, 1);
});

test('a run already going when the window opens counts, but not for a job that never ran', () => {
  const jobs = (last) => read([job('a', { next_at: '2026-12-27T23:00:00Z', duration_s: 2 * H, last }), job('b', { next_at: '2026-12-27T00:10:00Z' })]).jobs;
  assert.equal(m.collisions(jobs('ok'), at(NOW)).length, 1);
  assert.equal(m.collisions(jobs('never'), at(NOW)).length, 0);
});

test('stale after stale_after seconds, not at exactly that age', () => {
  assert.equal(m.stale(at(NOW), at(NOW) + 180e3, 180), false);
  assert.equal(m.stale(at(NOW), at(NOW) + 181e3, 180), true);
});

test('wind forward: dips 0.3 s, runs the window in 6.7 s of motion plus 1 s at each collision, returns in 1 s', () => {
  const none = m.windPlan([]);
  near(none.total_s, 8);
  assert.equal(none.at(0.2).offset_s, 0);
  near(none.at(0.3 + 6.7 / 2).offset_s, D / 2, 1e-6);
  near(none.at(7).offset_s, D, 1e-6);
  assert.equal(none.at(7.5).phase, 'back');
  assert.equal(none.at(8).phase, 'done');
  const two = m.windPlan([H * 2, H * 14]);
  near(two.total_s, 10);
  const stop = 0.3 + (2 / 24) * 6.7;
  near(two.at(stop + 0.01).offset_s, 2 * H, 1e-6);
  near(two.at(stop + 0.99).offset_s, 2 * H, 1e-6);
  assert.equal(two.at(stop + 0.5).stop, 0);
  near(two.at(two.total_s - 1).offset_s, D, 1e-6);
});

test('wind forward never runs a ball faster than 1 turn a second, and its stops are bounded to 3', () => {
  const plan = m.windPlan([1, 2, 3, 4, 5, 6].map((k) => k * H));
  near(plan.total_s, 11);
  let last = 0;
  for (let t = 0; t <= plan.total_s - 1; t += 0.01) {
    const o = plan.at(t).offset_s;
    assert.ok(o >= last - 1e-9 && (o - last) / (D / 6.7) <= 0.0101, `at ${t}`);
    last = o;
  }
});

test('visible gear pairs have whole teeth whose ratio matches the arm to the arbor within 1 percent', () => {
  const periods = [6 * H, 12 * H, D, 7 * D];
  const { arbor_s, pairs } = m.gearPairs(periods);
  assert.ok(pairs.length >= 2 && pairs.length <= 3);
  for (const g of pairs) {
    assert.ok(Number.isInteger(g.wheel) && Number.isInteger(g.pinion) && g.pinion >= 8 && g.wheel >= 8 && g.wheel + g.pinion <= 72);
    near(g.wheel / g.pinion / (periods[g.arm] / arbor_s), 1, 0.01);
  }
  assert.deepEqual(m.gearPairs([]).pairs, []);
  assert.equal(m.gearPairs([D]).pairs.length, 1);
});

test('the pinion keeps a tooth in the wheel gap through any turn (they mesh)', () => {
  const frac = (x) => ((x % 1) + 1) % 1, phi = 0.7, wheel = 40, pinion = 16;
  for (let w = 0; w < 7; w += 0.13) {
    const p = m.meshAngle(w, wheel, pinion, phi);
    const sum = frac((phi - w) * wheel / (2 * Math.PI)) + frac((phi + Math.PI - p) * pinion / (2 * Math.PI));
    near(frac(sum - 0.5 + 1e-7), 0, 1e-6);
  }
});

test('letter tags never overlap and stay inside the plate, even with every ball in one place', () => {
  for (const W of [300, 700]) {
    const tags = m.placeTags(Array.from({ length: 8 }, () => [W / 2, 100]), 18, W, W * 0.8);
    for (const [i, a] of tags.entries()) {
      assert.ok(a[0] >= 9 && a[0] <= W - 9 && a[1] >= 9 && a[1] <= W * 0.8 - 9, `${a}`);
      for (const b of tags.slice(i + 1)) assert.ok(Math.abs(a[0] - b[0]) >= 18 || Math.abs(a[1] - b[1]) >= 18, `${a} on ${b}`);
    }
  }
});

test('the text twin names the next job, the collision and the failures, and says where a collision is counted', () => {
  const data = read([job('backup', { next_at: '2026-12-27T01:50:00Z', duration_s: 19 * 60 }), job('reindex', { duration_s: H }),
    job('report mail', { next_at: '2026-12-27T07:00:00Z', last: 'failed' }), job('invoices', { next_at: '2026-12-27T00:12:00Z', duration_s: 60, last: 'never' })]);
  const line = m.describe(data, at(NOW), { time_zone: 'UTC' });
  for (const part of ['4 scheduled jobs', 'Next: invoices in 12 min', 'backup and reindex overlap at 02:00 for 9 min', 'report mail failed', 'invoices has never run', 'at the striker']) assert.ok(line.includes(part), `${part} in ${line}`);
  assert.equal(m.describe(null, at(NOW), {}), 'No data.');
  assert.match(m.describe(data, at(NOW) + H * 1e3, { time_zone: 'UTC', stale: true }), /Stale: last reading 00:00/);
  assert.equal(m.span(90061), '1 d 1 h');
});

const state = (jobs, o = {}) => ({ data: jobs ? read(jobs) : null, now_ms: at(NOW), ...o });
const mats = (mesh) => { const s = new Set(); for (let i = 9; i < mesh.v.length; i += 10) s.add(Math.floor(mesh.v[i])); return s; };
const eight = Array.from({ length: 8 }, (_, i) => job(`j${i}`, { period_s: D * (i + 1), duration_s: 60 * 10 ** (i % 4), last: ['ok', 'failed', 'late', 'never'][i % 4], next_at: `2026-12-27T0${i}:00:00Z` }));

test('shorter period, shorter and higher arm', () => {
  const { balls } = m.model(C.createMesh(), state([job('week', { period_s: 7 * D }), job('day'), job('half', { period_s: D / 2 })]));
  const r = (id) => { const b = balls.find((x) => x.id === id); return [Math.hypot(b.at[0], b.at[2]), b.at[1]]; };
  assert.ok(r('half')[0] < r('day')[0] && r('day')[0] < r('week')[0]);
  assert.ok(r('half')[1] > r('day')[1] && r('day')[1] > r('week')[1]);
});

test('each state is a different shape, not only a different colour (WCAG 1.4.1, https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)', () => {
  const count = (last) => m.model(C.createMesh(), state([job('a', { last })])).mesh.v.length;
  assert.equal(new Set(['ok', 'failed', 'late', 'never'].map(count)).size, 4);
});

test('one accent, and eight jobs stay inside the frame at any wind position', () => {
  const view = m.VIEW, p = view.pitch * Math.PI / 180;
  const up = [0, Math.cos(p), -Math.sin(p)];
  for (const jobs of [eight, null, [job('a', { period_s: 60 })]]) for (let h = 0; h < 24; h += 3) {
    const { mesh } = m.model(C.createMesh(), state(jobs, { offset_s: h * H, selected: 'j1' }));
    assert.ok(mats(mesh).has(4), 'the striker hammer');
    assert.ok(mesh.v.every(Number.isFinite));
    assert.ok(mesh.v.length / 10 < 30000, `${mesh.v.length / 10}`);
    for (let i = 0; i < mesh.v.length; i += 10) {
      const q = [0, 1, 2].map((j) => mesh.v[i + j] - view.at[j]);
      const x = q[0] / (view.span[0] / 2), y = C.v.dot(q, up) / (view.span[1] / 2);
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `clipped at ${h} h: ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
});

test('the enlarged view holds each run in the overlap on one true time scale', () => {
  const jobs = read([job('backup', { next_at: '2026-12-27T01:40:00Z', duration_s: 34 * 60 }), job('reindex', { duration_s: 25 * 60 }), job('other', { next_at: '2026-12-27T09:00:00Z' })]).jobs;
  const [spell] = m.collisions(jobs, at(NOW));
  assert.deepEqual(m.zoom(jobs, spell, at(NOW)), {
    from_ms: at('2026-12-27T01:40:00Z'), to_ms: at('2026-12-27T02:25:00Z'),
    rows: [
      { id: 'backup', runs: [{ from_ms: at('2026-12-27T01:40:00Z'), to_ms: at('2026-12-27T02:14:00Z') }] },
      { id: 'reindex', runs: [{ from_ms: at('2026-12-27T02:00:00Z'), to_ms: at('2026-12-27T02:25:00Z') }] },
    ],
  });
});

test('each arm has a pointer straight down to its own lane of the dial, at the ball\'s bearing', () => {
  const { balls } = m.model(C.createMesh(), state([job('a', { period_s: D / 2 }), job('b'), job('c', { period_s: 7 * D })]));
  const lanes = balls.map((b) => {
    assert.ok(b.foot, `${b.id} has a pointer`);
    near(Math.atan2(b.foot[0], b.foot[2]), Math.atan2(b.at[0], b.at[2]), 1e-9);
    const r = Math.hypot(b.foot[0], b.foot[2]);
    assert.ok(r > 0.6 && r < 0.84 && b.foot[1] < b.at[1] - 0.1, `${b.id}: ${r}`);
    return r.toFixed(3);
  });
  assert.equal(new Set(lanes).size, 3);
});

test('the caption says in plain words which jobs are left out of the overlap check', () => {
  const line = (ids) => m.describe(read([job('backup'), ...ids.map((id) => job(id, { period_s: 300 }))]), at(NOW), { time_zone: 'UTC' });
  assert.ok(line(['ping']).includes('ping runs too often for an arm and is not checked for overlaps.'), line(['ping']));
  assert.ok(line(['ping', 'sync']).includes('ping and sync run too often for an arm and are not checked for overlaps.'), line(['ping', 'sync']));
});

test('a pointer reaches for the dial only where there is a run to show in the next 24 h', () => {
  const { balls } = m.model(C.createMesh(), state([job('soon'), job('next week', { period_s: 7 * D, next_at: '2026-12-30T00:00:00Z' }),
    job('overdue', { period_s: 2 * D, next_at: '2026-12-26T23:00:00Z', last: 'late' })]));
  const foot = (id) => balls.find((b) => b.id === id).foot;
  assert.ok(foot('soon'));
  assert.equal(foot('next week'), undefined);
  assert.equal(foot('overdue'), undefined);
});

test('eight rings stand clear of one another on screen, and of the post', () => {
  const { balls } = m.model(C.createMesh(), state(Array.from({ length: 8 }, (_, i) => job(`r${i}`, { period_s: 600 * (i + 1) }))));
  const p = m.VIEW.pitch * Math.PI / 180, on = (b) => [b.at[0], b.at[1] * Math.cos(p) - b.at[2] * Math.sin(p)];
  for (const [i, a] of balls.entries()) {
    assert.ok(a.r >= 0.1 && Math.abs(a.at[0]) - a.r > 0.55, `${a.id}: ${a.r} at ${a.at}`);
    for (const b of balls.slice(i + 1)) assert.ok(Math.hypot(on(a)[0] - on(b)[0], on(a)[1] - on(b)[1]) >= a.r + b.r, `${a.id} on ${b.id}`);
  }
});

test('a date a week or more away is named: a weekday alone would be ambiguous', () => {
  const now = at('2026-12-27T12:00:00Z'), say = (day) => m.clockText(at(`${day}T02:00:00Z`), 'UTC', now);
  assert.equal(say('2027-01-02'), 'Sat 02:00');
  assert.match(say('2027-01-03'), /^Sun 3\sJan 02:00$/);
  assert.match(say('2027-01-20'), /^Wed 20\sJan 02:00$/);
  assert.match(say('2026-12-01'), /^Tue 1\sDec 02:00$/);
  const data = read([job('late', { period_s: 30 * D, next_at: '2026-12-01T02:00:00Z', last: 'late' })], '2026-12-27T12:00:00Z');
  assert.match(m.describe(data, now, { time_zone: 'UTC' }), /late, due Tue 1\sDec 02:00\./);
});

test('the two 01:30s of the autumn clock change do not print alike', () => {
  const zone = 'America/Chicago', [first, second] = ['-05:00', '-06:00'].map((o) => at(`2026-11-01T01:30:00${o}`));
  assert.notEqual(m.clockText(first, zone, first), m.clockText(second, zone, first));
  assert.equal(m.clockText(at('2026-11-01T03:30:00-06:00'), zone, first), '03:30');
});

test('a chain of overlaps is not told as one overlap of them all', () => {
  const data = read([job('a', { next_at: '2026-12-27T01:00:00Z', duration_s: H }), job('b', { next_at: '2026-12-27T01:50:00Z', duration_s: H }), job('c', { next_at: '2026-12-27T01:55:00Z', duration_s: H })]);
  const line = m.describe(data, at(NOW), { time_zone: 'UTC' });
  assert.ok(line.includes('Two or more of a, b and c run at once for 1 h from 01:50.'), line);
});

test('a late job whose next firing is ahead turns with the clock, so it reaches the striker when it is counted', () => {
  const [j] = read([job('a', { last: 'late' })]).jobs;
  near(m.armAngle(j, at(NOW)), 330);
  near(m.armAngle(j, j.next_ms, at(NOW)), 0);
});
