// Run: node --test plugin/skills/dataviz/pieces/string-timetable/string-timetable.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/viz-core.js', './string-timetable.js']) await import(f);
const v = globalThis.atelierViz;

const stops = [{ name: 'A', at: 0 }, { name: 'B', at: 3 }, { name: 'C', at: 10 }];
const out = { name: '1', calls: [{ stop: 'A', depart: 420 }, { stop: 'B', arrive: 430, depart: 435 }, { stop: 'C', arrive: 460 }] };
const back = { name: '2', calls: [{ stop: 'C', depart: 440 }, { stop: 'A', arrive: 480 }] };
const trips = (calls) => v.timetableTrips([{ name: 'x', calls }], stops);

test('direction comes from the order of the calls, and a dwell keeps both times', () => {
  const [a, b] = v.timetableTrips([out, back], stops);
  assert.equal(a.dir, 'out');
  assert.equal(b.dir, 'back');
  assert.deepEqual(a.calls[1], { stop: 1, arrive: 430, depart: 435 });
  assert.deepEqual(a.calls[0], { stop: 0, arrive: undefined, depart: 420 });
});

test('a call with one time in the middle of a trip passes without waiting', () => {
  const [a] = trips([{ stop: 'A', depart: 0 }, { stop: 'B', depart: 5 }, { stop: 'C', arrive: 9 }]);
  assert.deepEqual(a.calls[1], { stop: 1, arrive: 5, depart: 5 });
});

test('a call out of time order throws and names the trip and stop', () => {
  assert.throws(() => trips([{ stop: 'A', depart: 420 }, { stop: 'C', arrive: 410 }]), /x.*C.*time order/);
  assert.throws(() => trips([{ stop: 'A', depart: 420 }, { stop: 'B', arrive: 430, depart: 429 }, { stop: 'C', arrive: 460 }]), /x.*B.*time order/);
  assert.throws(() => trips([{ stop: 'A', arrive: 421, depart: 420 }, { stop: 'C', arrive: 460 }]), /time order/);
});

test('bad input throws', () => {
  const ends = [{ stop: 'A', depart: 1 }, { stop: 'C', arrive: 9 }];
  assert.throws(() => trips([{ stop: 'A', depart: 1 }]), /two calls/);
  assert.throws(() => trips([{ stop: 'A', depart: 1 }, { stop: 'Z', arrive: 2 }]), /Z/);
  assert.throws(() => trips([{ stop: 'A', arrive: 1 }, ends[1]]), /depart/);
  assert.throws(() => trips([ends[0], { stop: 'C', depart: 9 }]), /arrive/);
  assert.throws(() => trips([{ stop: 'A', depart: '7.00' }, ends[1]]), TypeError);
  assert.throws(() => trips([{ stop: 'A', depart: '48:00' }, ends[1]]), TypeError);
  // a turn back is two trips
  assert.throws(() => trips([{ stop: 'A', depart: 1 }, { stop: 'C', depart: 5 }, { stop: 'B', arrive: 9 }]), /one direction/);
  assert.throws(() => v.timetableTrips([out], [stops[0]]), /two stops/);
  assert.throws(() => v.timetableTrips([out], [stops[1], stops[0], stops[2]]), /increas/);
  assert.throws(() => v.timetableTrips([out], [...stops, { name: 'A', at: 12 }]), /twice/);
  assert.throws(() => v.timetableTrips([], stops), RangeError);
});

test('next departure: the soonest at or after now, from any stop but a trip end, ties together', () => {
  const all = v.timetableTrips([out, back], stops);
  assert.deepEqual(v.nextDepartures(all, 421), [{ time: 435, trip: '1', from: 1, to: 2 }]);
  assert.deepEqual(v.nextDepartures(all, 440), [{ time: 440, trip: '2', from: 2, to: 0 }]);
  assert.deepEqual(v.nextDepartures(all, 441), []);
  const tied = v.timetableTrips([out, { name: '3', calls: [{ stop: 'C', depart: 420 }, { stop: 'A', arrive: 450 }] }], stops);
  assert.equal(v.nextDepartures(tied, 0).length, 2);
});

test('times are minutes after midnight, and run past it', () => {
  assert.deepEqual([0, 425, 1439, 1500].map(v.clock), ['00:00', '07:05', '23:59', '01:00']);
});

test('the hour labels are bounded: times days apart, such as `now` in another unit, throw', () => {
  const draw = (depart, now) => () => v.stringTimetable([{ name: 'x', calls: [{ stop: 'A', depart }, { stop: 'C', arrive: depart + 60 }] }], { stops, now });
  assert.throws(draw(29_800_000, 440), { name: 'RangeError', message: /20\d{3} days.*16 at most.*minutes after midnight/ });
  // so large that adding a step changes nothing
  assert.throws(draw(1e20), RangeError);
});

test('times may be "HH:MM" strings, past midnight as "25:00", mixed with minutes', () => {
  const [t] = v.timetableTrips([{ name: 'x', calls: [{ stop: 'A', depart: '07:00' }, { stop: 'B', arrive: '7:20', depart: 445 }, { stop: 'C', arrive: '25:05' }] }], stops);
  assert.deepEqual(t.calls.map((c) => [c.arrive, c.depart]), [[undefined, 420], [440, 445], [1505, undefined]]);
});
