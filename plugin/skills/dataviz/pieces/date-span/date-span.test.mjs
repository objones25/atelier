// Run: node --test plugin/skills/dataviz/pieces/date-span/date-span.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/viz-core.js', './date-span.js']) await import(f);
const { parseDate, dateWords } = globalThis.atelierViz;

test('the words for each form in the subset', () => {
  const cases = {
    '1890': '1890', '1890~': 'c. 1890', '1890?': 'possibly 1890', '1890%': 'possibly c. 1890',
    '1924-03': 'March 1924', '1924-03-09': '9 March 1924', '189X': '1890s', '18XX': '1800 to 1899, year not known',
    '[..1720]': '1720 or before', '[2001..]': '2001 or after', '[..1720~]': 'c. 1720 or before',
    '1809/1820': '1809 to 1820', '1660~/1662~': 'c. 1660 to c. 1662', '2001/..': '2001 onward', '../1720': 'up to 1720',
    '1985/': '1985 to an unknown date', '/1720': 'an unknown date to 1720', '': 'date unknown',
  };
  for (const [edtf, words] of Object.entries(cases)) assert.equal(dateWords(edtf), words, edtf);
});

test('parsed ends carry their kind and their range in decimal years', () => {
  assert.deepEqual(parseDate('1890~'), { type: 'date', start: { kind: 'date', lo: 1890, hi: 1891, approx: true, uncertain: false, decade: false } });
  assert.equal(parseDate('189X').start.hi, 1900);
  assert.equal(parseDate('189X').start.decade, true);
  assert.equal(parseDate('1924-07').start.lo, 1924.5);
  assert.equal(parseDate('2001/..').end.kind, 'open');
  assert.equal(parseDate('2001/').end.kind, 'unknown');
  assert.equal(parseDate('[..1720]').type, 'before');
  assert.equal(parseDate('[2001..]').type, 'after');
  assert.equal(parseDate('').type, 'unknown');
});

test('leap days', () => {
  assert.ok(parseDate('2024-02-29'));
  assert.ok(parseDate('2000-02-29'));
  assert.throws(() => parseDate('1900-02-29'), /day/);
});

test('anything outside the subset throws and names the input', () => {
  for (const bad of ['c. 1890', '1890s', '90', '19900', '-1890', ' 1890', '1890 ', '~1890', '1890??', '1890~?',
    '1924-13', '1924-00', '1924-3', '1924-03-32', '1924-04-31', '1X90', 'XXXX', '1924-XX', '189X-03',
    '1809/1820/1830', '1820/1809', '../..', '../', '/..', '..', '[1720]', '[..1720', '[1720..1730]', '[..]', '{1667,1668}',
    '1924-03-09T10:00', 'Y170000002', '2001-21', '1890/unknown']) {
    assert.throws(() => parseDate(bad), (e) => e instanceof RangeError && e.message.includes(JSON.stringify(bad)), bad);
  }
  for (const bad of [null, undefined, 1890, ['1890']]) assert.throws(() => parseDate(bad), TypeError, String(bad));
});

test('any year, any qualifier, round-trips to a range that holds it', () => {
  let seed = 5;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 2000; i++) {
    const a = 1000 + rnd(1000), b = a + rnd(50), q = ['', '?', '~', '%'][rnd(4)];
    const p = parseDate(`${a}${q}/${b}`);
    assert.ok(p.start.lo === a && p.end.hi === b + 1);
    assert.equal(p.start.approx, q === '~' || q === '%');
    assert.equal(p.start.uncertain, q === '?' || q === '%');
  }
});
