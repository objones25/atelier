// Run: node --test plugin/skills/instruments/pieces/hold-count/hold-count.test.mjs
// Behaviour of a countdown with built-in holds, as NASA describes it:
// https://www.nasa.gov/missions/artemis/nasas-artemis-iii-short-stack-tanking-test-countdown-explained/
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./hold-count.js');
const h = globalThis.holdCount;

const MIN = 60_000;
const at = (hhmm) => Date.UTC(2026, 11, 30, ...hhmm.split(':').map(Number));
const marks = [{ t_ms: 120 * MIN, hold_ms: 0 }, { t_ms: 60 * MIN, hold_ms: 30 * MIN }, { t_ms: 10 * MIN, hold_ms: 0 }, { t_ms: 0, hold_ms: 0 }];
const plan = { at_ms: at('16:00'), marks };
// [work left, wall left, late, kind of hold] in minutes, at a wall time
const see = (now, holds = []) => {
  const s = h.count(plan, holds, at(now));
  return [s.t_ms / MIN, s.l_ms / MIN, s.late_ms / MIN, s.held?.kind ?? null];
};

test('on plan, work left and wall left differ by the built-in holds still to come', () => {
  assert.deepEqual(see('13:30'), [120, 150, 0, null]);
  assert.deepEqual(see('14:00'), [90, 120, 0, null]);
  assert.deepEqual(see('15:30'), [30, 30, 0, null]);
  assert.deepEqual(see('13:00'), [150, 180, 0, null], 'before the first milestone');
});

test('a built-in hold stops work left while wall left goes on, and releases itself', () => {
  assert.deepEqual(see('14:30'), [60, 90, 0, 'planned']);
  assert.deepEqual(see('14:45'), [60, 75, 0, 'planned']);
  assert.equal(h.count(plan, [], at('14:45')).held.until_ms, at('15:00'));
  assert.deepEqual(see('15:00'), [60, 60, 0, null]);
});

test('an unplanned hold costs its whole length, counted as if released now', () => {
  const open = [{ from_ms: at('14:00'), to_ms: null, reason: 'Weather' }];
  assert.deepEqual(see('14:20', open), [90, 100, 20, 'unplanned']);
  const s = h.count(plan, open, at('14:20'));
  assert.deepEqual([s.held.reason, s.held.since_ms], ['Weather', at('14:00')]);
  const closed = [{ from_ms: at('14:00'), to_ms: at('14:20'), reason: 'Weather' }];
  assert.deepEqual(see('14:50', closed), [60, 70, 20, 'planned'], 'the built-in hold moves 20 minutes later');
});

test('an unplanned hold inside a built-in hold is free until the built-in one would have ended', () => {
  assert.deepEqual(see('15:30', [{ from_ms: at('14:40'), to_ms: at('14:50'), reason: 'x' }]), [30, 30, 0, null]);
  assert.deepEqual(see('15:10', [{ from_ms: at('14:40'), to_ms: at('15:10'), reason: 'x' }]), [60, 50, 10, null]);
  assert.deepEqual(see('14:50', [{ from_ms: at('14:40'), to_ms: null, reason: 'x' }]), [60, 70, 0, 'unplanned']);
});

test('wall left goes negative past the scheduled time while work remains', () => {
  assert.deepEqual(see('16:05', [{ from_ms: at('15:30'), to_ms: null, reason: 'x' }]), [30, -5, 35, 'unplanned']);
});

test('zero is reached once and stays reached', () => {
  const s = h.count(plan, [], at('16:30'));
  assert.deepEqual([s.t_ms, s.done_ms, s.late_ms, s.held], [0, at('16:00'), 0, null]);
  assert.equal(h.count(plan, [], at('15:59')).done_ms, null);
  const late = h.count(plan, [{ from_ms: at('15:00'), to_ms: at('15:07'), reason: 'x' }], at('17:00'));
  assert.deepEqual([late.done_ms, late.late_ms / MIN], [at('16:07'), 7]);
});

// the bar: what is still to come from now, in order, assuming any unplanned hold is released now
const ahead = (now, holds = []) => h.count(plan, holds, at(now)).ahead.map((x) => `${x.kind} ${x.ms / MIN}`);

test('ahead puts each built-in hold where it falls in the work left', () => {
  assert.deepEqual(ahead('14:00'), ['work 30', 'hold 30', 'work 60']);
  assert.deepEqual(ahead('14:45'), ['hold 15', 'work 60'], 'inside a built-in hold only its remainder is ahead');
  assert.deepEqual(ahead('15:30'), ['work 30']);
  assert.deepEqual(ahead('14:20', [{ from_ms: at('14:00'), to_ms: null, reason: 'x' }]), ['work 30', 'hold 30', 'work 60']);
  assert.deepEqual(ahead('16:30'), [], 'nothing is ahead after zero');
});

test('after zero, wall time stops at the moment zero was reached', () => {
  assert.equal(h.count(plan, [], at('16:30')).l_ms, 0);
  assert.equal(h.count(plan, [{ from_ms: at('15:00'), to_ms: at('15:07'), reason: 'x' }], at('17:00')).l_ms / MIN, -7);
});

test('reached is when a milestone was arrived at, the start of its hold and not the end', () => {
  const times = (holds) => [120, 60, 10, 0].map((m) => h.count(plan, holds, at('17:00')).reached.get(m * MIN));
  assert.deepEqual(times([]), [at('13:30'), at('14:30'), at('15:50'), at('16:00')]);
  // held 14:00 to 14:20: the first was already reached, the rest move 20 minutes
  assert.deepEqual(times([{ from_ms: at('14:00'), to_ms: at('14:20'), reason: 'x' }]), [at('13:30'), at('14:50'), at('16:10'), at('16:20')]);
  assert.equal(h.count(plan, [], at('13:30')).reached.get(120 * MIN), at('13:30'));
  assert.deepEqual([...h.count(plan, [], at('13:29')).reached], []);
});

test('a plan with only a zero mark finishes at its scheduled time', () => {
  const s = h.count({ at_ms: at('16:00'), marks: [{ t_ms: 0, hold_ms: 0 }] }, [], at('16:05'));
  assert.deepEqual([s.done_ms, s.reached.get(0)], [at('16:00'), at('16:00')]);
});

test('marks in any order give the same count', () => {
  const s = h.count({ at_ms: plan.at_ms, marks: [...marks].reverse() }, [], at('14:45'));
  assert.deepEqual([s.t_ms / MIN, s.held.kind], [60, 'planned']);
});

test('expected wall time of a milestone includes the holds before it', () => {
  const holds = [{ from_ms: at('14:00'), to_ms: null, reason: 'x' }];
  const s = h.count(plan, holds, at('14:20'));
  assert.equal(s.due(60 * MIN), at('14:50'), 'a mark with a hold is reached before the hold');
  assert.equal(s.due(10 * MIN), at('16:10'));
  assert.equal(s.due(120 * MIN), null, 'already passed');
});

test('matches a minute-by-minute simulation over random holds', () => {
  let seed = 7;
  const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let run = 0; run < 400; run++) {
    const list = [{ t_ms: 0, hold_ms: 0 }, ...Array.from({ length: rand(4) }, () => ({ t_ms: (1 + rand(8)) * 10 * MIN, hold_ms: rand(3) * 5 * MIN }))]
      .filter((m, i, all) => all.findIndex((o) => o.t_ms === m.t_ms) === i);
    const holds = [];
    for (let from = rand(100), i = rand(4); i > 0; i--) { const to = from + rand(30); holds.push({ from_ms: at('14:00') + from * MIN, to_ms: at('14:00') + to * MIN, reason: 'x' }); from = to + rand(30); }
    const now = at('14:00') + rand(250) * MIN;
    // the slow reference: walk the clock one minute at a time from before anything happens
    let t = 200, wall = plan.at_ms - 200 * MIN - list.reduce((a, m) => a + m.hold_ms, 0), done = null;
    const left = new Map(list.map((m) => [m.t_ms / MIN, m.hold_ms / MIN]));
    const marked = new Set(left.keys()), arrived = new Map();
    for (; wall < now; wall += MIN) {
      if (left.get(t) > 0) left.set(t, left.get(t) - 1);
      else if (t > 0 && !holds.some((x) => wall >= x.from_ms && wall < x.to_ms)) { t -= 1; if (!t) done = wall + MIN; if (marked.has(t)) arrived.set(t * MIN, wall + MIN); }
    }
    const s = h.count({ at_ms: plan.at_ms, marks: list }, holds.filter((x) => x.from_ms <= now).map((x) => (x.to_ms > now ? { ...x, to_ms: null } : x)), now);
    assert.deepEqual([s.t_ms / MIN, s.done_ms], [t, done], JSON.stringify({ list, holds, now }));
    assert.deepEqual(new Map([...s.reached].sort((a, b) => b[0] - a[0])), arrived, JSON.stringify({ list, holds, now }));
    // carry the slow walk on from now with nothing holding: that is what the bar draws
    const slow = [];
    const push = (kind) => (slow.at(-1)?.kind === kind ? (slow.at(-1).ms += MIN) : slow.push({ kind, ms: MIN }));
    for (let turn = 0; done === null && t > 0 && turn < 1000; turn++) {
      if (left.get(t) > 0) { left.set(t, left.get(t) - 1); push('hold'); }
      else { t -= 1; push('work'); }
    }
    assert.deepEqual(s.ahead, slow, JSON.stringify({ list, holds, now }));
    if (s.l_ms > 0) assert.equal(s.ahead.reduce((a, x) => a + x.ms, 0), s.late_ms + s.l_ms);
  }
});

test('clock and span write time without splitting a number from its unit', () => {
  assert.equal(h.clock(0), '0:00:00');
  assert.equal(h.clock(3_723_000), '1:02:03');
  assert.equal(h.clock(-65_000), '0:01:05', 'the sign is the label’s job');
  assert.equal(h.clock(90_000_000), '1\u00a0d 1:00:00');
  assert.equal(h.span(0), '0');
  assert.equal(h.span(10 * MIN), '10\u00a0min');
  assert.equal(h.span(120 * MIN), '2\u00a0h');
  assert.equal(h.span(90 * MIN), '1\u00a0h 30\u00a0min');
  assert.equal(h.span(30_000), '30\u00a0s');
});
