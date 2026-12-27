// Run: node --test plugin/skills/layouts/pieces/shift-desk/shift-desk.test.mjs
// Every number is recomputed here from the data block in demo.html, not with the page's code.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const PLUGIN = new URL('../../../../', import.meta.url);
const HTML = readFileSync(new URL('demo.html', import.meta.url), 'utf8');
const BLOCK = /(<script type="application\/json" id="shift-data">)([\s\S]*?)(<\/script>)/;
const DATA = JSON.parse(HTML.match(BLOCK)[2]);

const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const by = (id) => DATA.readings.find((r) => r.id === id);
const at = (r, t) => {
  const k = r.knots, i = k.findIndex(([x]) => mins(x) >= t);
  let y = k[i][1];
  if (mins(k[i][0]) > t) y = k[i - 1][1] + ((y - k[i - 1][1]) * (t - mins(k[i - 1][0]))) / (mins(k[i][0]) - mins(k[i - 1][0]));
  return Math.round((y + (r.ripple ? r.ripple[(t - mins(DATA.from)) % r.ripple.length] : 0)) * 10) / 10;
};
const past = (band, x) => !!band && ((band[0] !== null && x < band[0]) || (band[1] !== null && x > band[1]));
const firstPast = (r, key) => { for (let t = mins(DATA.from); t <= mins(DATA.end); t++) if (past(r[key], at(r, t))) return hm(t); };
const stateAt = (r, t) => (r.lastAt && t - mins(r.lastAt) > 1 ? 'stale' : past(r.alarm, at(r, t)) ? 'alarm' : past(r.normal, at(r, t)) ? 'outside' : 'in');
const left = (t) => {
  const r = by('b2'), rate = (at(r, t) - at(r, t - 10)) / 10;
  const to = (r.alarm[1] - at(r, t)) / rate;
  return { min: Math.floor(to), when: hm(Math.floor(t + to)) };
};
const EVENING = 12 * 60; // a log time at or after noon belongs to the evening before
const happened = (t) => DATA.log.filter((l) => mins(l.at) >= EVENING || mins(l.at) <= t).length;
const firstOfRun = (r, key, t) => { let m = t; while (past(r[key], at(r, m - 1))) m--; return hm(m); };
const inAlarm = (t) => DATA.readings.filter((r) => stateAt(r, t) === 'alarm').map((r) => `${r.name} in alarm since ${firstOfRun(r, 'alarm', t)}`);
const plain = (s) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

/* the demo served from plugin/, optionally with other data in its block */
async function open(data, theme = 'paper') {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'desk.test') return route.fulfill({ contentType: 'text/css', body: '' });
    if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
    const file = new URL(`.${url.pathname}`, PLUGIN);
    let body = readFileSync(file);
    if (data && url.pathname.endsWith('shift-desk/demo.html')) body = HTML.replace(BLOCK, (_, a, __, c) => a + JSON.stringify(data) + c);
    const type = { html: 'text/html', js: 'text/javascript', css: 'text/css' }[url.pathname.split('.').pop()] || 'application/octet-stream';
    return route.fulfill({ contentType: `${type}; charset=utf-8`, body });
  });
  await page.goto('http://desk.test/skills/layouts/pieces/shift-desk/demo.html?theme=' + theme);
  await page.evaluate(() => window.shiftDesk?.seek(0));
  const text = (sel) => page.evaluate((s) => document.querySelector(s)?.textContent ?? '', sel).then(plain);
  return { page, errors, text };
}
const top = '.shift-desk__head .viz__finding';
const stateOf = (page, sel) => page.evaluate((s) => document.querySelector(s)?.dataset.state ?? '', sel);

test('the top line says what, since when and how long, and links to the panel it came from', async () => {
  const { page, errors, text } = await open();
  const now = mins(DATA.start), line = await text(top), l = left(now);
  assert.equal(await stateOf(page, top), 'act');
  assert.ok(line.includes(`Freezer B2`) && line.includes(`about ${l.min} min`) && line.includes(l.when), line);
  const order = [inAlarm(now)[0], `about ${l.min} min`, 'B3 silent'].map((s) => line.indexOf(s));
  assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], `${order}: ${line}`);
  assert.doesNotMatch(line, /low since/);
  assert.ok(line.includes(`B3 silent since ${by('b3').lastAt}`), line);
  assert.equal(await page.evaluate(() => document.querySelector('.shift-desk__head a')?.getAttribute('href')), '#sd-bank');
  assert.match(await text('.shift-desk__head a'), /Freezers and plant/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the top line is the worst finding on the page', async () => {
  const { page } = await open();
  const states = await page.evaluate(() => [...document.querySelectorAll('#sd-bank figure, #sd-now .shift-desk__left, #sd-why figure')].map((f) => f.finding?.state));
  assert.equal(states.length, 3);
  const rank = ['act', 'look', 'cannot-tell', 'quiet', 'info'];
  assert.equal(await stateOf(page, top), [...states].sort((a, b) => rank.indexOf(a) - rank.indexOf(b))[0]);
  await page.close();
});

test('the bank prints the data: counts, values, and the silent sensor as stale', async () => {
  const { page, text } = await open();
  const now = mins(DATA.start);
  const count = (s) => DATA.readings.filter((r) => stateAt(r, now) === s).length;
  const finding = await text('#sd-bank .viz__finding');
  assert.ok(finding.includes(`${count('alarm')} in alarm, ${count('outside')} outside normal, ${count('in')} in range, ${count('stale')} not reporting`), finding);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#sd-bank [role=listitem]')].map((row) => ({
    name: row.querySelector('.limit-bank__name').textContent, value: row.querySelector('.limit-bank__value').textContent,
    state: row.dataset.state, status: row.querySelector('.limit-bank__status').textContent,
  })));
  assert.equal(rows.length, DATA.readings.length);
  for (const r of DATA.readings) {
    const row = rows.find((x) => x.name === r.name);
    assert.equal(parseFloat(plain(row.value)), at(r, now), r.name);
    assert.equal(row.state, stateAt(r, now), r.name);
  }
  assert.ok(plain(rows.find((x) => x.name === by('b3').name).status).includes(`last ${by('b3').lastAt}`));
  assert.equal(rows[0].state, 'alarm', 'rows that need attention come first');
  await page.close();
});

test('time left, the group line and the signal lags agree with the data and with each other', async () => {
  const { page, text } = await open();
  const now = mins(DATA.start), b2 = by('b2'), b3 = by('b3');
  const chart = await text('#sd-now .threshold-curve__says');
  assert.ok(chart.includes(`until a projected ${left(now).when}`), chart);
  assert.ok((await text('#sd-now .viz__data tbody tr:last-child')).startsWith(`${DATA.curveTo}, projected`));
  assert.ok(chart.includes(`At ${DATA.start}: ${at(b2, now)} °C`), chart);
  const group = await text('.shift-desk__group');
  const loop = DATA.readings.filter((r) => r.loop2);
  assert.ok(group.includes(`${loop.filter((r) => stateAt(r, now) !== 'stale').length} of ${loop.length} reporting`), group);
  assert.ok(group.includes(`${at(b3, now)} °C at ${b3.lastAt}`), group);
  const why = await text('#sd-why .viz__finding');
  const event = mins(DATA.events[0].at);
  const lags = DATA.trends.map(by).map((r) => ({ r, lag: mins(firstPast(r, 'normal')) - event })).sort((a, b) => a.lag - b.lag);
  for (const { r, lag } of lags.slice(0, 3)) assert.ok(why.includes(`${r.name} +${lag} min`), why);
  assert.ok(why.includes(`as of ${DATA.start} ${DATA.zone}`), why);
  await page.close();
});

test('the log times are the minutes the data crossed, and the live page ages and then stops', async () => {
  const { page, errors, text } = await open();
  for (const line of DATA.log.filter((l) => l.series)) assert.equal(firstPast(by(line.series), line.crossed), line.at, line.text);
  const log = () => page.evaluate(() => [...document.querySelectorAll('#sd-log li')].map((li) => li.textContent));
  assert.equal((await log()).length, happened(mins(DATA.start)));
  await page.evaluate(() => window.shiftDesk.seek(10_000));
  const end = mins(DATA.end);
  assert.equal((await log()).length, DATA.log.length);
  assert.equal(await text('.shift-desk__time'), DATA.end);
  assert.match(await text('.shift-desk__clock'), /stopped/);
  const line = await text(top);
  assert.ok(line.includes(`about ${left(end).min} min`) && line.includes(left(end).when), line);
  assert.ok((await text('#sd-bank .viz__finding')).includes(`${DATA.readings.filter((r) => stateAt(r, end) === 'alarm').length} in alarm`));
  assert.ok((await text('#sd-why .viz__finding')).includes(`as of ${DATA.end}`));
  assert.deepEqual(errors, []);
  await page.close();
});

test('a silent sensor blocks the all-clear; with it reporting, the same calm night is quiet', async () => {
  const calm = structuredClone(DATA);
  for (const r of calm.readings) { r.knots = [[DATA.from, r.knots[0][1]], [DATA.end, r.knots[0][1]]]; delete r.ripple; }
  calm.log = [];
  const silent = await open(calm);
  assert.equal(await stateOf(silent.page, top), 'cannot-tell');
  assert.match(await silent.text(top), /B3/);
  assert.doesNotMatch(await silent.text('.shift-desk__head'), /Nothing needs you/);
  assert.deepEqual(silent.errors, []);
  await silent.page.close();
  delete calm.readings.find((r) => r.id === 'b3').lastAt;
  const all = await open(calm);
  assert.equal(await stateOf(all.page, top), 'quiet');
  assert.deepEqual(all.errors, []);
  await all.page.close();
});

test('a panel is not redrawn under keyboard focus, and catches up when focus leaves', async () => {
  const { page, text } = await open();
  await page.focus('#sd-now [role=slider]');
  await page.evaluate(() => window.shiftDesk.seek(10_000));
  assert.ok((await text('#sd-now .threshold-curve__says')).includes(`At ${DATA.start}`));
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'slider');
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForFunction((end) => document.querySelector('#sd-now .threshold-curve__says').textContent.includes(`At ${end}`), DATA.end, { timeout: 2000 });
  await page.close();
});

test('every reading in alarm is named as in alarm, with its start, as alarms arrive', async () => {
  const { page, text } = await open();
  for (const t of [mins(DATA.start), mins(DATA.end)]) {
    await page.evaluate((s) => window.shiftDesk.seek(s), (t - mins(DATA.start)) * 60);
    const line = await text(top), alarms = inAlarm(t);
    assert.ok(alarms.length >= 1);
    for (const words of alarms) assert.ok(line.includes(words) && line.indexOf(words) < line.indexOf('reaches its'), `${words} | ${line}`);
  }
  await page.close();
});

test('at 1440 no row\'s limits wrap, in the widest-set themes either', async () => {
  for (const theme of ['nocturne', 'riso']) {
    const { page } = await open(undefined, theme);
    await page.evaluate(() => document.fonts.ready);
    const wrapped = await page.evaluate(() => [...document.querySelectorAll('.limit-bank__list .limit-bank__limits')]
      .filter((n) => n.getBoundingClientRect().height > 1.6 * parseFloat(getComputedStyle(n).lineHeight)).map((n) => n.textContent));
    assert.deepEqual(wrapped, [], theme);
    await page.close();
  }
});
