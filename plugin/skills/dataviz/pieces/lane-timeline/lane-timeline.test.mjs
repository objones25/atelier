// Run: node --test plugin/skills/dataviz/pieces/lane-timeline/lane-timeline.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./lane-timeline.js');
const { parseTime, parseRange, segments, nowAt, ticks, pack, timeWords, durationWords, onAndNext } = globalThis.atelierLaneTimeline;

test('clock is minutes, and hours run past midnight', () => {
  assert.equal(parseTime('18:30', 'clock'), 1110);
  assert.equal(parseTime('6:05', 'clock'), 365);
  assert.equal(parseTime('25:00', 'clock'), 1500);
  assert.equal(parseTime('18:30'), 1110, 'clock is the default');
});

test('elapsed is seconds as m:ss', () => {
  assert.equal(parseTime('0:00', 'elapsed'), 0);
  assert.equal(parseTime('7:42', 'elapsed'), 462);
  assert.equal(parseTime('75:00', 'elapsed'), 4500);
});

test('year is days of a 365-day year, and an end includes its month or day', () => {
  assert.equal(parseTime('01', 'year'), 0);
  assert.equal(parseTime('03', 'year'), 59);
  assert.equal(parseTime('03', 'year', 'end'), 90);
  assert.equal(parseTime('03-15', 'year'), 73);
  assert.equal(parseTime('03-15', 'year', 'end'), 74);
  assert.equal(parseTime('12', 'year', 'end'), 365);
});

test('bad times and scales throw and name the input', () => {
  for (const [text, scale] of [['', 'clock'], ['1830', 'clock'], ['18:60', 'clock'], ['48:00', 'clock'], ['7:4', 'elapsed'], ['13', 'year'], ['3', 'year'], ['02-30', 'year'], ['18:30', 'year'], [null, 'clock']]) {
    assert.throws(() => parseTime(text, scale), (e) => e instanceof RangeError && e.message.includes(JSON.stringify(text)), `${text} ${scale}`);
  }
  assert.throws(() => parseTime('1', 'weeks'), /scale/);
});

test('a range runs forward; only the year wraps', () => {
  assert.deepEqual(parseRange('06:00', '14:00', 'clock'), { from: 360, to: 840, span: 480 });
  assert.deepEqual(parseRange('01', '12', 'year'), { from: 0, to: 365, span: 365 });
  assert.equal(parseRange('09', '04', 'year').span, 242); // September to the end of April
  assert.throws(() => parseRange('14:00', '06:00', 'clock'), /after/);
  assert.throws(() => parseRange('06:00', '06:00', 'clock'), /after/);
});

test('a block is a fraction of the axis, clipped to it', () => {
  const r = parseRange('06:00', '10:00', 'clock');
  assert.deepEqual(segments('07:00', '08:00', r, 'clock'), [[0.25, 0.5]]);
  assert.deepEqual(segments('05:00', '07:00', r, 'clock'), [[0, 0.25]]);
  assert.deepEqual(segments('11:00', '12:00', r, 'clock'), []);
  assert.throws(() => segments('08:00', '08:00', r, 'clock'), /after/);
});

test('a season that wraps past December is drawn in two parts', () => {
  const r = parseRange('01', '12', 'year');
  assert.deepEqual(segments('11', '02', r, 'year'), [[304 / 365, 1], [0, 59 / 365]]);
  // on a winter axis the same season is one bar
  assert.equal(segments('11', '02', parseRange('09', '04', 'year'), 'year').length, 1);
});

test('now comes from the attribute, else the clock; off and out of range draw nothing', () => {
  const at = new Date(2026, 4, 20, 9, 45);
  const day = parseRange('06:00', '14:00', 'clock');
  assert.equal(nowAt(null, day, 'clock', at), 585);
  assert.equal(nowAt('12:00', day, 'clock', at), 720);
  assert.equal(nowAt('off', day, 'clock', at), null);
  assert.equal(nowAt('15:00', day, 'clock', at), null);
  assert.equal(nowAt(null, parseRange('18:00', '26:00', 'clock'), 'clock', new Date(2026, 4, 20, 1, 0)), 1500, 'after midnight');
  assert.equal(nowAt(null, parseRange('01', '12', 'year'), 'year', at), 139);
  assert.equal(nowAt(null, parseRange('0:00', '40:00', 'elapsed'), 'elapsed', at), null, 'elapsed has no wall clock');
});

test('ticks fall on round times, no more than asked for', () => {
  assert.deepEqual(ticks(parseRange('05:30', '09:00', 'clock'), 'clock', 6).map((t) => t.label), ['06:00', '07:00', '08:00', '09:00']);
  assert.deepEqual(ticks(parseRange('22:00', '26:00', 'clock'), 'clock', 8).map((t) => t.label), ['22:00', '23:00', '00:00', '01:00', '02:00']);
  assert.deepEqual(ticks(parseRange('0:00', '20:00', 'elapsed'), 'elapsed', 5).map((t) => t.label), ['0:00', '5:00', '10:00', '15:00', '20:00']);
  assert.equal(ticks(parseRange('01', '12', 'year'), 'year', 12).map((t) => t.label).join(' '), 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec');
  assert.equal(ticks(parseRange('01', '12', 'year'), 'year', 4).map((t) => t.label).join(' '), 'Jan Apr Jul Oct');
  assert.equal(ticks(parseRange('09', '02', 'year'), 'year', 12)[4].label, 'Jan');
});

test('times and lengths in words carry their units', () => {
  assert.equal(timeWords(1500, 'clock'), '01:00');
  assert.equal(timeWords(462, 'elapsed'), '7:42');
  assert.equal(timeWords(73, 'year'), '15\u00a0Mar');
  assert.equal(durationWords(45, 'clock'), '45\u00a0min');
  assert.equal(durationWords(200, 'clock'), '3\u00a0h 20\u00a0min');
  assert.equal(durationWords(120, 'clock'), '2\u00a0h');
  assert.equal(durationWords(1122, 'elapsed'), '18:42');
  assert.equal(durationWords(61, 'year'), '61\u00a0days');
});

test('blocks that overlap in a lane get rows of their own, so none is hidden', () => {
  assert.deepEqual(pack([[[0, 0.5]], [[0.4, 0.6]], [[0.5, 0.9]], [[0.55, 0.7]]]), [0, 1, 0, 2]);
  assert.deepEqual(pack([[[0.8, 1], [0, 0.1]], [[0.05, 0.2]]]), [0, 1], 'either part of a wrapped block counts');
});

test('on now and next, per lane', () => {
  const lanes = [
    { name: 'Oven 1', blocks: [{ name: 'Rye', start: 360, end: 420 }, { name: 'Buns', start: 480, end: 500 }, { name: 'Loaf', start: 420, end: 450 }] },
    { name: 'Oven 2', blocks: [{ name: 'Tin', start: 300, end: 330 }] },
  ];
  const got = onAndNext(lanes, 420, 'clock');
  assert.deepEqual(got.on.map((b) => `${b.lane}: ${b.name}`), ['Oven 1: Loaf']);
  assert.deepEqual(got.next.map((b) => b.name), ['Buns']);
  // a wrapped season is on in January
  assert.equal(onAndNext([{ name: 'Kale', blocks: [{ name: 'Pick', start: 304, end: 59 }] }], 10, 'year').on.length, 1);
});

test('a block from 02-29 to 02-29 is one day, not a whole year', () => {
  const year = parseRange('01', '12', 'year');
  assert.deepEqual(segments('02-29', '02-29', year, 'year'), [[59 / 365, 60 / 365]]);
  assert.deepEqual(parseRange('02-29', '02-29', 'year'), { from: 59, to: 60, span: 1 });
});

test('a wall clock on 29 February reads as 28 February', () => {
  assert.equal(nowAt(null, parseRange('01', '12', 'year'), 'year', new Date(2028, 1, 29)), 58);
});

test('the day after a year axis ends draws no now line', () => {
  assert.equal(nowAt('04-01', parseRange('01', '03', 'year'), 'year'), null);
  assert.equal(nowAt('03-31', parseRange('01', '03', 'year'), 'year'), 89);
  assert.equal(nowAt('05-01', parseRange('09', '04', 'year'), 'year'), null, 'across New Year');
});

test('one day is singular', () => {
  assert.equal(durationWords(1, 'year'), '1\u00a0day');
});

test('a block wholly off the axis is never named as next', () => {
  const lanes = [{ name: 'A', blocks: [{ name: 'Late', start: 660, end: 720, parts: [] }] }];
  assert.deepEqual(onAndNext(lanes, 540, 'clock'), { on: [], next: [] });
});
