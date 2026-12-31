import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/solar.js');
await import('./daylight-year.js');
const D = globalThis.atelierNature.daylightYear;
/* expected clock times: the US Naval Observatory's one-day tables, read 30 December 2026 */
const USNO = 'https://aa.usno.navy.mil/api/rstt/oneday';
const TOL_MIN = 6;
const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
const near = (got_h, want, what) => assert.ok(Math.abs(got_h * 60 - mins(want)) <= TOL_MIN, `${what}: ${(got_h * 60).toFixed(0)} min, wanted ${want}`);
const OSLO = { latitude: '59.91', longitude: '10.75', zone: 'Europe/Oslo', year: '2026' };
const SYDNEY = { latitude: '-33.87', longitude: '151.21', zone: 'Australia/Sydney', year: '2026' };
const dayOf = (m, iso) => { const d = m.days.find((x) => x.date === iso); assert.ok(d, iso); return d; };
const at = (input, iso) => { const m = D.model(input); return D.sunTimes(dayOf(m, iso)); };

test(`Oslo sunrise, sunset and civil twilight in clock time, with daylight saving from the zone (${USNO})`, () => {
  const rows = [['2026-12-21', '08:21', '09:18', '15:12', '16:10'], ['2026-03-20', '05:38', '06:19', '18:31', '19:13']];
  for (const [iso, dawn, rise, set, dusk] of rows) {
    const t = at(OSLO, iso);
    near(t.dawn, dawn, `${iso} dawn`); near(t.rise, rise, `${iso} rise`); near(t.set, set, `${iso} set`); near(t.dusk, dusk, `${iso} dusk`);
  }
});

test(`Oslo midsummer: civil dusk falls after midnight and there is no night (${USNO})`, () => {
  const t = at(OSLO, '2026-06-21');
  near(t.rise, '03:54', 'rise'); near(t.set, '22:44', 'set'); near(t.dawn, '02:10', 'dawn'); near(t.dusk, '00:28', 'dusk');
  const day = dayOf(D.model(OSLO), '2026-06-21');
  assert.deepEqual(day.above.nautical, [[0, 24]]);
});

test(`Sydney: seasons reversed and daylight saving wraps the new year (${USNO})`, () => {
  const w = at(SYDNEY, '2026-06-21'), s = at(SYDNEY, '2026-12-21');
  near(w.rise, '07:00', 'June rise'); near(w.set, '16:54', 'June set');
  near(s.rise, '05:41', 'December rise'); near(s.set, '20:05', 'December set');
});

test(`70 north: the sun stays up in June and down in December, with civil twilight at noon (${USNO})`, () => {
  const north = { latitude: '70', longitude: '19', zone: 'Europe/Oslo', year: '2026' };
  const june = at(north, '2026-06-21'), dec = at(north, '2026-12-21');
  assert.equal(june.sun, 'up'); assert.equal(june.daylight_h, 24); assert.equal(june.rise, null);
  assert.equal(dec.sun, 'down'); assert.equal(dec.daylight_h, 0); assert.equal(dec.set, null);
  near(dec.dawn, '09:38', 'dawn'); near(dec.dusk, '13:46', 'dusk');
});

test(`70 south: the other way round (${USNO})`, () => {
  const south = { latitude: '-70', longitude: '0', zone: 'UTC', year: '2026' };
  const june = at(south, '2026-06-21'), dec = at(south, '2026-12-21');
  assert.equal(june.sun, 'down'); near(june.dawn, '09:58', 'dawn'); near(june.dusk, '14:05', 'dusk');
  assert.equal(dec.sun, 'up');
});

test(`Singapore stays near twelve hours all year (${USNO})`, () => {
  const m = D.model({ latitude: '1.35', longitude: '103.82', zone: 'Asia/Singapore', year: '2026' });
  const t = D.sunTimes(dayOf(m, '2026-10-03'));
  near(t.rise, '06:51', 'rise'); near(t.set, '18:57', 'set');
  for (const d of m.days) { const h = D.sunTimes(d).daylight_h; assert.ok(h > 11.9 && h < 12.3, `${d.date}: ${h}`); }
});

test('a year has a day per date, leap years too', () => {
  assert.equal(D.model(OSLO).days.length, 365);
  assert.equal(D.model({ ...OSLO, year: '2028' }).days.length, 366);
});

test('property: at any place the bands nest, stay inside the clock day and agree with kindAt', () => {
  let seed = 7;
  const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const places = [[90, 0], [-90, 0], [66.56, 180], [0, -180], ...Array.from({ length: 8 }, () => [r() * 180 - 90, r() * 360 - 180])];
  const inside = (spans, h) => spans.some(([a, b]) => h > a && h < b);
  for (const [latitude, longitude] of places) {
    const m = D.model({ latitude, longitude, zone: 'UTC', year: 2026 });
    for (let i = 0; i < 365; i += 13) {
      const day = m.days[i];
      for (let h = 0.05; h < 24; h += 0.77) {
        const kinds = ['day', 'civil', 'nautical', 'astronomical'];
        const flags = kinds.map((k) => inside(day.above[k], h));
        for (let k = 1; k < 4; k++) assert.ok(!flags[k - 1] || flags[k], `${latitude},${longitude} ${day.date} ${h}: not nested`);
        const first = flags.indexOf(true), banded = first < 0 ? 'night' : kinds[first];
        const exact = D.kindAt(m, i, h);
        const edge = kinds.some((k) => day.above[k].some(([a, b]) => Math.min(Math.abs(h - a), Math.abs(h - b)) < 0.2));
        if (!edge) assert.equal(banded, exact, `${latitude},${longitude} ${day.date} ${h}`);
      }
      for (const spans of Object.values(day.above)) for (const [a, b] of spans) assert.ok(a >= 0 && b <= 24 && b > a, `${a} ${b}`);
    }
  }
});

test('events: a daily start time is counted by the light it falls in', () => {
  const m = D.model({ ...OSLO, events: '[{"label":"Opening","from":"12:00","to":"13:00"},{"label":"Night run","from":"00:30","to":"01:00","start":"2026-12-01","end":"2026-12-31"}]' });
  const [noon, night] = D.eventSummaries(m);
  assert.deepEqual(noon.counts, { day: 365, twilight: 0, night: 0 });
  assert.equal(night.counts.night, 31);
  assert.equal(noon.text, 'Opening, 12:00: in daylight on all 365 days.');
  assert.equal(night.text, 'Night run, 00:30: in the dark on all 31 days.');
});

test('events: a one-off says which light it falls in', () => {
  const m = D.model({ ...OSLO, events: [{ label: 'Launch', date: '2026-12-21', at: '15:40' }] });
  assert.equal(D.eventSummaries(m)[0].text, 'Launch, 21\u00a0December at 15:40: civil twilight.');
});

test('today is marked only when it falls in the year, and is read in the zone', () => {
  assert.equal(D.model({ ...OSLO, date: '2026-12-30' }).today, 363);
  assert.equal(D.model({ ...OSLO, date: '2027-01-02' }).today, null);
  const late = new Date('2026-03-01T23:30:00Z');
  assert.equal(D.model(OSLO, late).today, 60, 'already 2 March in Oslo');
  assert.equal(D.model({ ...OSLO, year: undefined }, late).year, 2026);
});

test('describe: one sentence for the chosen day', () => {
  const m = D.model({ ...OSLO, name: 'Oslo' });
  assert.match(D.describe(m, 354), /^Oslo, 21\u00a0December: sunrise 09:1\d, sunset 15:1\d, 5\u00a0h\u00a05\d\u00a0min of daylight\.$/);
  const north = D.model({ ...OSLO, latitude: '70', name: 'Tromso' });
  assert.match(D.describe(north, 171), /the sun does not set/);
  assert.match(D.describe(north, 354), /the sun does not rise/);
});

test('bad input throws a RangeError that names it', () => {
  const bad = [
    [{ latitude: '' }, /latitude/], [{ latitude: '91' }, /latitude/], [{ longitude: undefined }, /longitude/], [{ longitude: 'east' }, /longitude/],
    [{ zone: undefined }, /zone/], [{ zone: 'Europe/Atlantis' }, /zone/], [{ year: '26' }, /year/], [{ date: '2026-02-30' }, /date/],
    [{ events: '{' }, /events/], [{ events: '[{"label":"x"}]' }, /events/], [{ events: '[{"label":"x","from":"25:00"}]' }, /events/],
    [{ events: '[{"from":"09:00"}]' }, /events/], [{ events: '[{"label":"x","from":"09:00","start":"2026-05-01","end":"2026-04-01"}]' }, /events/],
    [{ events: '[{"label":"x","date":"2027-01-01","at":"09:00"}]' }, /events/],
    [{ events: JSON.stringify(Array(7).fill({ label: 'x', from: '09:00' })) }, /events/],
  ];
  for (const [extra, what] of bad) assert.throws(() => D.model({ ...OSLO, ...extra }), (e) => e instanceof RangeError && what.test(e.message), JSON.stringify(extra));
});

test('uprights close a band only where it really begins or ends, not where it crosses midnight', () => {
  const oslo = D.model(OSLO).days;
  assert.deepEqual(D.tips(oslo, 'day'), []);
  assert.deepEqual(D.tips(oslo, 'civil'), [], 'the summer dusk moves past midnight, nothing starts or ends');
  const north = D.model({ ...OSLO, latitude: '70' }).days;
  const months = D.tips(north, 'day').map(([i]) => new Date(Date.UTC(2026, 0, 1 + i)).getUTCMonth() + 1);
  assert.ok(months.includes(1) && months.includes(11), `the polar night starts and ends: ${months}`);
});

test('clock changes: the last Sundays of March and October in Oslo, none where the zone has no daylight saving', () => {
  const at = (m) => D.clockChanges(m).map((c) => [m.days[c.day].date, c.delta_h]);
  assert.deepEqual(at(D.model(OSLO)), [['2026-03-29', 1], ['2026-10-25', -1]]);
  assert.deepEqual(at(D.model({ ...OSLO, zone: 'Asia/Singapore' })), []);
  assert.deepEqual(at(D.model({ ...OSLO, zone: 'UTC' })), []);
});

/* Labels on the plot. A stand-in for the font: every character 0.6 em wide. */
const FS = 12;
const measure = (text) => text.length * 0.6 * FS;
const EVENTS = {
  shift: '[{"label":"Early shift","from":"07:00","to":"15:00"}]',
  station: '[{"label":"Sampling","from":"22:00","start":"2026-05-01","end":"2026-09-30"},{"label":"Supply flight","date":"2026-11-18","at":"14:30"}]',
  crowded: '[{"label":"Early shift","from":"07:00"},{"label":"Harbour pilot","from":"07:00"},{"label":"Ferry","from":"07:20"},{"label":"Launch","date":"2026-10-20","at":"07:10"},{"label":"Survey","date":"2026-10-21","at":"07:10"}]',
};
const CASES = [['Oslo', OSLO, EVENTS.shift], ['70 north', { ...OSLO, latitude: '70', longitude: '19' }, EVENTS.station], ['crowded', OSLO, EVENTS.crowded]];
/* the plot at a 1440 window and at a 390 one */
const PLOTS = [{ left: 42, span: 806, top: 22, bottom: 428 }, { left: 42, span: 296, top: 22, bottom: 301 }];
const boxOf = (l) => {
  const w = measure(l.text), x0 = l.x - { start: 0, middle: w / 2, end: w }[l.anchor];
  return [x0, l.y - 0.75 * FS, x0 + w, l.y + 0.2 * FS];
};
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
/* both clock changes, the year's ends, the demo's today, and a sweep */
const DAYS = [...new Set([0, 1, 2, 3, 86, 87, 88, 89, 286, 295, 296, 297, 298, 299, 362, 363, 364, ...Array.from({ length: 73 }, (_, i) => i * 5)])];

for (const [what, place, events] of CASES) test(`${what}: no plot label lies on another, on the chosen day's line or on the daylight boundary`, () => {
  const m = D.model({ ...place, events, date: '2026-10-14' });
  for (const g of PLOTS) {
    const X = (i) => g.left + (i / 365) * g.span, Y = (h) => g.top + (h / 24) * (g.bottom - g.top);
    for (const day of DAYS) {
      const where = `${what}, width ${g.span}, ${m.days[day].date}`;
      const labels = D.layout(m, day, g, FS, measure);
      const t = D.sunTimes(m.days[day]);
      assert.equal(labels.filter((l) => l.kind === 'time').length, [t.rise, t.set].filter((h) => h !== null).length, `${where}: times`);
      assert.equal(labels.filter((l) => l.kind === 'event').length, m.events.length, `${where}: event names`);
      const boundary = m.days.flatMap((d, i) => { const s = D.sunTimes(d); return [s.rise, s.set].filter((h) => h !== null).map((h) => [X(i + 0.5), Y(h)]); });
      labels.forEach((l, i) => {
        const b = boxOf(l);
        assert.ok(b[0] >= g.left && b[2] <= g.left + g.span && b[1] >= g.top && b[3] <= g.bottom, `${where}: "${l.text}" leaves the plot`);
        for (const o of labels.slice(i + 1)) assert.ok(!overlap(b, boxOf(o)), `${where}: "${l.text}" on "${o.text}"`);
        const x = X(day + 0.5);
        assert.ok(!(b[0] < x && x < b[2]), `${where}: "${l.text}" on the day's line`);
        assert.ok(!boundary.some(([px, py]) => px > b[0] && px < b[2] && py > b[1] && py < b[3]), `${where}: "${l.text}" on the daylight boundary`);
      });
    }
  }
});


test('clock-change labels sit in their own row under the plot, each over its step and inside the sides', () => {
  for (const g of PLOTS) {
    const X = (i) => g.left + (i / 365) * g.span;
    for (const input of [OSLO, { ...SYDNEY }]) {
      const m = D.model(input), labels = D.clockLabels(m, g, FS, measure), changes = D.clockChanges(m);
      assert.equal(labels.length, 2);
      labels.forEach((l, i) => {
        const b = boxOf({ ...l, anchor: 'middle' }), x = X(changes[i].day);
        assert.ok(b[1] >= g.bottom, `${l.text} is inside the plot`);
        assert.ok(b[0] >= g.left && b[2] <= g.left + g.span, `${l.text} leaves the sides`);
        assert.ok(b[0] <= x && x <= b[2], `${l.text} is not over its step`);
      });
      assert.ok(!overlap(boxOf({ ...labels[0], anchor: 'middle' }), boxOf({ ...labels[1], anchor: 'middle' })));
    }
  }
  assert.deepEqual(D.clockLabels(D.model({ ...OSLO, zone: 'UTC' }), PLOTS[0], FS, measure), []);
});

test('a one-off name pushed off its diamond does not cross the chosen day when a clear place needs no leader across it', () => {
  const m = D.model({ ...OSLO, latitude: '70', longitude: '19', events: EVENTS.station, date: '2026-10-14' });
  const g = PLOTS[0], l = D.layout(m, 286, g, FS, measure).find((x) => x.text === 'Supply flight');
  const chosen = g.left + (286.5 / 365) * g.span;
  assert.ok(boxOf(l)[0] > chosen, `the name is left of the day line: ${boxOf(l)[0]} < ${chosen}`);
});

/* Near the pole a tenth of a degree of declination is the difference between a sunset and none */
const polar = (latitude, longitude, hours, year = '2026') => ({ latitude, longitude, year,
  zone: hours ? `Etc/GMT-${hours}` : 'UTC' }); // Etc/GMT-2 is UTC+2
for (const [what, input, iso, rise, set] of [
  ['69.65 north, the night returns', polar('69.65', '18.96', 2), '2026-07-26', '01:06', '00:36'],
  ['69.65 north, two sunsets in one date', polar('69.65', '18.96', 2), '2026-07-27', '01:29', '23:59'],
  ['78.22 north, after the polar night', polar('78.22', '15.65', 1), '2026-02-16', '11:14', '13:11'],
  ['66.56 north, the night returns', polar('66.56', '25.7', 3), '2026-07-08', '01:46', '00:59'],
  ['69 south, before the polar night', polar('-69.0', '39.58', 3), '2026-05-24', '11:03', '13:33'],
  ['69 south, after the polar night', polar('-69.0', '39.58', 3), '2026-07-18', '11:20', '13:36'],
  ['77.85 south, before the polar night', polar('-77.85', '166.67', 12), '2026-04-23', '11:43', '13:58'],
  ['66.56 south, the night returns', polar('-66.56', '0', 0), '2026-01-06', '00:27', '23:34'],
  ['69.65 north in 2019', polar('69.65', '18.96', 2, '2019'), '2019-07-27', '01:24', '00:18'],
  ['78.22 north in 2019', polar('78.22', '15.65', 1, '2019'), '2019-02-16', '11:23', '13:02'],
  ['78.22 north in 2032', polar('78.22', '15.65', 1, '2032'), '2032-02-16', '11:28', '12:58'],
]) test(`${what}: ${iso} (${USNO})`, () => {
  const t = at(input, iso);
  assert.equal(t.sun, null);
  near(t.rise, rise, 'rise'); near(t.set, set, 'set');
});

/* A night shorter than the piece's ten-minute step needs the sun within 0.005 degrees of the limit, finer than any
   two almanacs agree (USNO gives 69.685 north a ten-minute night where NOAA's method gives none). So the answer to
   match is solar.js read every five seconds. */
test('a sunset and sunrise, or a rise and set, less than ten minutes apart are both found', () => {
  /* a night at midnight north of Tromso, and a day at noon on Svalbard as the polar night ends */
  for (const [base, step, iso, hours, from] of [[69.678, 0.0002, '2026-07-26', 2, 0], [78.18, 0.0005, '2026-02-15', 1, 11]]) {
    let short = 0;
    for (let k = 0; k < 300 && short < 5; k++) {
      const latitude = base + k * step, longitude = 18.085;
      const start = Date.parse(`${iso}T00:00Z`) - hours * 36e5;
      const up = (s) => globalThis.atelierNature.solar.elevationAt(latitude, longitude, start + s * 1000) > -0.833;
      const edges = [];
      for (let s = from * 3600, end = s + 7200; s < end; s += 5) if (up(s) !== up(s + 5)) edges.push(s / 3600);
      if (edges.length !== 2 || edges[1] - edges[0] >= 1 / 6) continue;
      short++;
      const day = dayOf(D.model(polar(String(latitude), String(longitude), hours)), iso);
      const found = day.above.day.flat().filter((h) => h > 0 && h < 24);
      assert.equal(found.length, 2, `${iso} ${latitude}: ${found} for ${edges}`);
      found.forEach((h, i) => assert.ok(Math.abs(h - edges[i]) < 1 / 60, `${iso} ${latitude}: ${h} for ${edges[i]}`));
    }
    assert.equal(short, 5, `${iso}: only ${short} short cases`);
  }
});

test('latitude and longitude are plain decimal numbers: blank and hexadecimal fail like a missing value', () => {
  for (const name of ['latitude', 'longitude']) for (const v of ['  ', '\t', '0x10', '1e1', 'Infinity']) {
    assert.throws(() => D.model({ ...OSLO, [name]: v }), (e) => e instanceof RangeError && e.message.includes(name), `${name}=${JSON.stringify(v)}`);
  }
  assert.equal(D.model({ ...OSLO, latitude: '+59.', longitude: '-.5' }).longitude, -0.5);
});

test('events: a key that means nothing fails and is named', () => {
  for (const [row, key] of [[{ label: 'x', until: '10:00', from: '09:00' }, 'until'], [{ label: 'x', from: '09:00', strat: '2026-05-01' }, 'strat'],
    [{ label: 'x', date: '2026-05-01', at: '09:00', to: '10:00' }, 'to']]) {
    assert.throws(() => D.model({ ...OSLO, events: [row] }), (e) => e instanceof RangeError && e.message.includes(`"${key}"`), key);
  }
});

test('clock-change labels a few weeks apart do not overlap (Africa/Casablanca, 2026)', () => {
  const m = D.model({ latitude: '33.6', longitude: '-7.6', zone: 'Africa/Casablanca', year: '2026' });
  assert.ok(D.clockChanges(m).length >= 2); // tzdata releases differ on how many
  for (const g of PLOTS) {
    const boxes = D.clockLabels(m, g, FS, measure).map((l) => boxOf({ ...l, anchor: 'middle' }));
    boxes.forEach((a, i) => { for (const b of boxes.slice(i + 1)) assert.ok(!overlap(a, b), `width ${g.span}: ${a} on ${b}`); });
  }
});

const LONG = 'Harbour pilot and tug crew standby for the Copenhagen ferry arrival';

test('a long event name is cut short on the plot, and only there', () => {
  const m = D.model({ ...OSLO, events: [{ label: LONG, from: '07:00' }], date: '2026-10-14' });
  for (const g of PLOTS) {
    const l = D.layout(m, 286, g, FS, measure).find((x) => x.kind === 'event');
    assert.ok(measure(l.text) <= g.span / 2, `${l.text} is ${measure(l.text)} of ${g.span}`);
    assert.ok(l.text.endsWith('\u2026') && LONG.startsWith(l.text.slice(0, -1).trimEnd()), l.text);
  }
  assert.ok(D.eventSummaries(m)[0].text.startsWith(LONG));
});

/* the plots at the demo's widths: names are held near their diamond, never tied across the chosen day, and stay put */
for (const [what, place, events] of CASES) test(`${what}: event names stay close, never tied across the chosen day, and rarely move`, () => {
  const m = D.model({ ...place, events, date: '2026-10-14' });
  for (const g of PLOTS) {
    const X = (i) => g.left + (i / 365) * g.span, Y = (h) => g.top + (h / 24) * (g.bottom - g.top);
    const at = m.events.map(() => new Map()), strayed = m.events.map(() => 0);
    for (let day = 0; day < 365; day++) {
      const names = D.layout(m, day, g, FS, measure).filter((l) => l.kind === 'event');
      for (const e of m.events) {
        const l = names.find((x) => x.text === e.label), i = m.events.indexOf(e);
        const where = `${what}, width ${g.span}, ${m.days[day].date}, ${e.label}`;
        const key = `${Math.round(l.x)},${Math.round(l.y)},${l.anchor}`;
        at[i].set(key, (at[i].get(key) ?? 0) + 1);
        if (!e.once) continue;
        const dx = X(e.first + 0.5), dy = Y(e.at), [x0, y0, x1, y1] = boxOf(l), x = X(day + 0.5);
        const gap = Math.hypot(Math.max(x0 - dx, 0, dx - x1), Math.max(y0 - dy, 0, dy - y1));
        /* a narrow plot with the line beside the diamond can have no clear spot close by; clear then beats close */
        if (gap > 4.5 * FS) strayed[i]++;
        assert.ok(gap <= 7 * FS, `${where}: ${gap.toFixed(0)} px from its diamond`);
        if (l.leader) assert.ok((l.leader[0][0] - x) * (l.leader[1][0] - x) >= 0, `${where}: leader crosses the day`);
      }
    }
    strayed.forEach((days, i) => assert.ok(days <= 0.17 * 365, `${what}, width ${g.span}: ${m.events[i].label} is far off on ${days} days`));
    at.forEach((seen, i) => assert.ok(Math.max(...seen.values()) >= 0.6 * 365, `${what}, width ${g.span}: ${m.events[i].label} sits in one place on only ${Math.max(...seen.values())} days (${seen.size} places)`));
  }
});

test('on a dark theme a label is told whether the bands behind it are pale or dark', () => {
  const m = D.model({ ...OSLO, events: [{ label: 'Noon', from: '13:00' }, { label: 'Small hours', from: '01:00', start: '2026-01-01', end: '2026-02-28' }], date: '2026-10-14' });
  for (const g of PLOTS) for (const day of DAYS) {
    const labels = D.layout(m, day, { ...g, dark: true }, FS, measure);
    assert.equal(labels.find((l) => l.text === 'Noon').tone, 'pale');
    /* with the line over its two months the name has to reach into spring, where 01:00 is not dark everywhere */
    if (day > 150) assert.equal(labels.find((l) => l.text === 'Small hours').tone, 'dark', `${day}`);
    for (const l of labels) assert.ok(['pale', 'dark', 'mixed'].includes(l.tone), l.tone);
  }
});

test('events: a start time in twilight is counted as twilight, not as day (USNO: Oslo 21 December, set 15:12, dusk 16:10)', () => {
  const m = D.model({ ...OSLO, events: [{ label: 'Lamps', from: '15:40', start: '2026-12-21', end: '2026-12-22' }] });
  assert.deepEqual(D.eventSummaries(m)[0].counts, { day: 0, twilight: 2, night: 0 });
});

test('events: an overnight event is judged at its start, not its end', () => {
  const m = D.model({ ...OSLO, events: [{ label: 'Night watch', from: '22:00', to: '12:00', start: '2026-12-01', end: '2026-12-31' }] });
  assert.deepEqual(D.eventSummaries(m)[0].counts, { day: 0, twilight: 0, night: 31 });
});
