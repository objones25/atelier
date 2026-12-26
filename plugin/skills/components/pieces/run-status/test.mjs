// Behaviour check for run-status. Run from the repo root: node plugin/skills/components/pieces/run-status/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./run-status.js');
const { todayIn, classify, phrase, group } = globalThis.runStatus;

// ---- pure date logic ----
const at = (today, start = '2026-11-25', end = '2027-01-24', opts) => classify(start, end, today, opts).state;
assert.equal(at('2026-11-24'), 'upcoming');
assert.equal(at('2026-11-25'), 'new', 'opening day');
assert.equal(at('2026-12-01'), 'new', 'seventh day');
assert.equal(at('2026-12-02'), 'open');
assert.equal(at('2027-01-10'), 'open', '14 days left is not yet last chance');
assert.equal(at('2027-01-11'), 'last', '13 days left');
assert.equal(at('2027-01-24'), 'last', 'closing day is still open');
assert.equal(at('2027-01-25'), 'closed');
assert.equal(at('2027-01-20', undefined, undefined, { lastDays: 3 }), 'open');
assert.equal(at('2027-01-22', undefined, undefined, { lastDays: 3 }), 'last');
assert.equal(at('2027-01-24', undefined, undefined, { lastDays: 0 }), 'open');
assert.equal(at('2026-11-27', undefined, undefined, { newDays: 0 }), 'open');
assert.equal(at('2026-03-01', '2026-02-28', '2026-03-01'), 'last', 'month boundary');

// same day open and close
assert.equal(at('2026-12-24', '2026-12-25', '2026-12-25'), 'upcoming');
assert.equal(at('2026-12-25', '2026-12-25', '2026-12-25'), 'today');
assert.equal(at('2026-12-26', '2026-12-25', '2026-12-25'), 'closed');

// open-ended
assert.equal(at('2030-01-01', '2026-11-25', null), 'open');
assert.equal(at('2026-11-20', '2026-11-25', null), 'upcoming');

// words
const say = (today, start = '2026-11-25', end = '2027-01-24') => phrase(start, end, today, 'en-GB');
assert.equal(say('2026-11-01'), 'Opens 25 Nov');
assert.equal(say('2026-12-25', '2027-01-30', '2027-03-01'), 'Opens 30 Jan 2027', 'another year is written');
assert.equal(say('2026-11-26'), 'Now open, through 24 Jan 2027');
assert.equal(say('2026-12-25'), 'Through 24 Jan 2027');
assert.equal(say('2027-01-20'), 'Last chance, through 24 Jan');
assert.equal(say('2027-01-24'), 'Last chance, closes today');
assert.equal(say('2027-02-01'), 'Closed 24 Jan');
assert.equal(say('2026-12-25', '2026-12-25', '2026-12-25'), 'Today only');
assert.equal(say('2026-12-25', '2026-12-01', null), 'Now open');

// invalid input throws
for (const bad of ['2026-02-30', '2026-13-01', '2026-1-5', '2026-12-25T10:00Z', 'soon', '', undefined]) {
  assert.throws(() => classify(bad, '2027-01-01', '2026-12-25'), TypeError, `start ${bad}`);
  assert.throws(() => classify('2026-01-01', '2027-01-01', bad), TypeError, `today ${bad}`);
}
assert.throws(() => classify('2026-01-01', 'soon', '2026-12-25'), TypeError);
assert.throws(() => classify('2027-01-02', '2027-01-01', '2026-12-25'), RangeError, 'ends before it starts');
assert.throws(() => classify('2026-01-01', '2027-01-01', '2026-12-25', { lastDays: -1 }), RangeError);
assert.throws(() => classify('2026-01-01', '2027-01-01', '2026-12-25', { lastDays: NaN }), RangeError);

// time zones: the same instant is a different calendar day
const instant = Date.parse('2026-12-25T23:30:00Z');
assert.equal(todayIn(instant, 'UTC'), '2026-12-25');
assert.equal(todayIn(instant, 'Pacific/Auckland'), '2026-12-26');
assert.equal(todayIn(Date.parse('2026-12-25T03:00:00Z'), 'America/Los_Angeles'), '2026-12-24');
assert.throws(() => todayIn(instant, 'Mars/Olympus'), RangeError);
assert.throws(() => todayIn(NaN, 'UTC'), RangeError);

// grouping: current by closing date, upcoming by opening date, past newest first
const runs = [
  { id: 'a', start: '2026-12-01', end: null }, { id: 'b', start: '2026-12-01', end: '2027-03-01' },
  { id: 'c', start: '2026-11-01', end: '2027-01-01' }, { id: 'd', start: '2027-05-01', end: '2027-06-01' },
  { id: 'e', start: '2027-02-01', end: '2027-03-01' }, { id: 'f', start: '2025-01-01', end: '2025-02-01' },
  { id: 'g', start: '2026-01-01', end: '2026-02-01' },
];
const ids = Object.fromEntries(Object.entries(group(runs, '2026-12-25')).map(([k, v]) => [k, v.map((r) => r.id).join('')]));
assert.deepEqual(ids, { current: 'cba', upcoming: 'ed', past: 'gf' });

// ---- the element ----
const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ timezoneId: 'Europe/London' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>t</title><body></body>' }));
await page.clock.install({ time: new Date('2026-12-25T23:50:00Z') });
await page.goto('http://piece.test/');
const run = (attrs) => `<run-status ${attrs}><time datetime="2026-12-01">1 December</time> to <time datetime="2026-12-25">25 December</time></run-status>`;
await page.evaluate((m) => { document.body.innerHTML = m; }, run('id="here"') + run('id="there" time-zone="Pacific/Auckland"') + run('id="kept" keep-dates'));
await page.addStyleTag({ path: file('run-status.css') });
await page.addScriptTag({ path: file('run-status.js') });
const text = (id) => page.textContent(`#${id} .run-status__text`);
assert.equal(await text('here'), 'Last chance, closes today');
assert.equal(await text('there'), 'Closed 25 Dec', 'the venue zone wins');
assert.equal(await page.getAttribute('#here', 'data-state'), 'last');
assert.equal((await page.locator('#here .run-status__dates').boundingBox()).width <= 1, true, 'dates stay for screen readers only');
assert.equal((await page.textContent('#here .run-status__dates')).replace(/\s+/g, ' '), '1 December to 25 December');
assert.equal((await page.locator('#kept .run-status__dates').boundingBox()).width > 40, true);
// midnight passes while the page is open
await page.clock.runFor(20 * 60_000);
assert.equal(await text('here'), 'Closed 25 Dec');
assert.equal(await page.locator('#here .run-status__text').count(), 1);
await browser.close();
assert.deepEqual(errors, []);
console.log('run-status: all checks passed');
