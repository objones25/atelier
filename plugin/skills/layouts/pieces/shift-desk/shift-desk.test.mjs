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
const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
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
/* the README's rule, written again here: least squares over 10 and 3 minutes, the last digit counted as scatter */
const slope = (r, t, over) => {
  const ys = [];
  for (let m = Math.max(mins(DATA.from), t - over); m <= t; m++) ys.push(at(r, m));
  const n = ys.length, mx = (n - 1) / 2, my = ys.reduce((a, y) => a + y, 0) / n;
  const sxx = ys.reduce((a, _, x) => a + (x - mx) ** 2, 0), b = ys.reduce((a, y, x) => a + (x - mx) * (y - my), 0) / sxx;
  const sse = ys.reduce((a, y, x) => a + (y - my - b * (x - mx)) ** 2, 0);
  return { b, se: Math.sqrt((sse / (n - 2) + 0.01 / 12) / sxx) };
};
const left = (t) => DATA.readings.filter((r) => r.alarm && !['stale', 'alarm'].includes(stateAt(r, t))).flatMap((r) => [[10, 4], [3, 10]].map(([over, k]) => {
  const { b, se } = slope(r, t, over), lim = r.alarm[b > 0 ? 1 : 0];
  return { r, to: Math.abs(b) > k * se && lim !== null ? (lim - at(r, t)) / b : Infinity };
})).filter((f) => f.to <= 60).map(({ r, to }) => ({ r, min: Math.max(1, Math.floor(to)), when: hm(t + Math.max(1, Math.floor(to))) })).sort((a, b) => a.min - b.min)[0];
const happened = (t) => DATA.log.filter((l) => mins(l.at) + 1440 * (l.day ?? 0) <= t).length;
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
  assert.ok(line.includes(`${l.r.name} reaches`) && line.includes(`about ${l.min} min`) && line.includes(l.when), line);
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
  const now = mins(DATA.start), b3 = by('b3');
  const chart = await text('#sd-now .threshold-curve__says'), l = left(now);
  assert.ok(chart.includes(`until a projected ${l.when}`), chart);
  assert.ok((await text('#sd-now .viz__data tbody tr:last-child')).startsWith(`${hm(now + l.min + 15)}, projected`));
  assert.ok(chart.includes(`At ${DATA.start}: ${at(l.r, now)} ${l.r.unit}`), chart);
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
    // web fonts are blocked here, and the stand-in differs by machine; Space Mono sets 0.612em a letter against about 0.602em
    await page.addStyleTag({ content: '.shift-desk__bank * { letter-spacing: 0.012em; }' });
    await page.evaluate(() => document.fonts.ready);
    const wrapped = await page.evaluate(() => [...document.querySelectorAll('.limit-bank__list .limit-bank__limits')]
      .filter((n) => n.getBoundingClientRect().height > 1.6 * parseFloat(getComputedStyle(n).lineHeight)).map((n) => n.textContent));
    assert.deepEqual(wrapped, [], theme);
    await page.close();
  }
});

const edit = (change) => { const d = structuredClone(DATA); change(d, (id) => d.readings.find((r) => r.id === id)); return d; };
const flat = (d) => { for (const r of d.readings) { r.knots = [[d.from, r.knots[0][1]], [d.end, r.knots[0][1]]]; delete r.ripple; } d.log = []; };
const seek = (page, s) => page.evaluate((x) => new Promise((done) => { window.shiftDesk.seek(x); setTimeout(done, 30); }), s);
const panel = '.shift-desk__left', line = '.shift-desk__head .viz__finding';
const lastRow = (text) => text('#sd-now .viz__data tbody tr:last-child');

test('every reading with an alarm limit is forecast; the soonest leads, upper or lower limit', async () => {
  const rising = await open(edit((d, r) => { flat(d); r('b1').knots = [[d.from, -77], ['02:30', -77], ['02:40', -67], [d.end, -67]]; }));
  assert.match(await rising.text(line), /Freezer B1 air reaches its -65 °C alarm in about 2 min \(02:42\)/);
  assert.match(await rising.text(panel), /^2 min.*Freezer B1 air.*rising/);
  assert.match(await rising.text('#sd-now .threshold-curve__says'), /until a projected 02:42/);
  await rising.page.close();
  const falling = await open(edit((d, r) => { flat(d); r('o2').knots = [[d.from, 20], ['02:30', 20], ['02:40', 19], [d.end, 19]]; }));
  assert.match(await falling.text(line), /LN2 room oxygen reaches its 18% alarm in about 10 min \(02:50\)/);
  assert.match(await falling.text(panel), /falling/);
  assert.match(await falling.text('#sd-now .threshold-curve__says'), /At or above 18% until a projected 02:50/);
  assert.deepEqual(falling.errors, []);
  await falling.page.close();
  const none = await open(edit(flat));
  assert.match(await none.text(panel), /^None within 60 min/);
  assert.doesNotMatch(await none.text(line), /reaches/);
  assert.doesNotMatch(await none.text(panel), /No limit ahead/);
  await none.page.close();
});

test('a silent sensor gets no countdown and nothing is drawn past its last reading', async () => {
  const { page, errors, text } = await open(edit((d) => { for (const r of d.readings) r.lastAt = '02:00'; d.log = []; }));
  for (const s of [0, 600]) {
    await seek(page, s);
    assert.doesNotMatch(await text(line), /reaches|in about/);
    assert.match(await text(panel), /^Not known.*17 sensors with alarm limits are silent/);
    assert.match(await lastRow(text), /^02:00(?!, projected)/);
    assert.doesNotMatch(await text('#sd-now .threshold-curve__says'), /projected|At 02:[1-5]/);
    const read = await page.evaluate(() => [...document.querySelectorAll('#sd-why .viz__data tbody tr th, #sd-why .viz__data tbody tr td:first-child')].map((c) => c.textContent).filter((t) => /^\d\d:\d\d$/.test(t)).sort().at(-1));
    assert.equal(read, '02:00');
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('every silent sensor is named, and one last read in alarm ranks with the alarms', async () => {
  const { page, text } = await open(edit((d, r) => { flat(d); r('o2').knots = [[d.from, 17], [d.end, 17]]; r('o2').lastAt = '02:10'; r('rh').lastAt = '02:20'; r('a1').lastAt = '02:20'; }));
  const said = await text(line);
  assert.equal(await stateOf(page, top), 'act');
  assert.ok(said.includes('LN2 room oxygen silent since 02:10, last read in alarm.'), said);
  assert.ok(said.includes('Freezer A1, Store humidity silent since 02:20.'), said);
  assert.ok(said.includes('Freezer B3 silent since 02:27.'), said);
  assert.ok(said.indexOf('oxygen') < said.indexOf('Store humidity'), said);
  assert.doesNotMatch(said, /oxygen in alarm/);
  await page.close();
});

test('a shift across midnight keeps drawing, agreeing and turns the date', async () => {
  const shift = (t) => { const m = mins(t) + 1275; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const { page, errors, text } = await open(edit((d) => {
    for (const k of ['from', 'start', 'end']) d[k] = shift(d[k]);
    d.events[0].at = shift(d.events[0].at);
    for (const r of d.readings) { r.knots = r.knots.map(([t, v]) => [shift(t), v]); if (r.lastAt) r.lastAt = shift(r.lastAt); }
    d.log = [];
  }));
  assert.match(await text('.shift-desk__clock'), /2026-12-27/);
  for (const s of [240, 300, 360, 600]) {
    await seek(page, s);
    const when = (await text(panel)).match(/about (\d\d:\d\d)/)[1];
    assert.ok((await text(line)).includes(`(${when})`), when);
    assert.ok((await text('#sd-now .threshold-curve__says')).includes(`projected ${when}`), when);
    assert.ok((await text('#sd-why .viz__finding')).includes(`as of ${await text('.shift-desk__time')}`));
  }
  assert.equal(await text('.shift-desk__time'), '00:05');
  assert.match(await text('.shift-desk__clock'), /2026-12-28/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the panel and the curve print the same time at every minute', async () => {
  const { page, text } = await open();
  for (let s = 0; s <= 600; s += 60) {
    await seek(page, s);
    const when = (await text(panel)).match(/about (\d\d:\d\d)/)[1];
    assert.ok((await text('#sd-now .threshold-curve__says')).includes(`projected ${when}`), `${s}: ${when}`);
  }
  await page.close();
});

test('focus stays on the top line link when the minute changes', async () => {
  const { page } = await open();
  await page.focus('.shift-desk__head a');
  await seek(page, 360);
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('.shift-desk__head a')), true);
  await page.close();
});

test('a chart held under focus says from when, and drops the note once it catches up', async () => {
  for (const [host, inside] of [['#sd-now', '#sd-now [role=slider]'], ['#sd-why', '#sd-why [tabindex]']]) {
    const { page, text } = await open();
    await page.focus(inside);
    await page.evaluate((s) => { window.kept = document.querySelector(s); }, inside);
    await seek(page, 600);
    assert.equal(await page.evaluate(() => window.kept.isConnected && document.activeElement === window.kept), true, host);
    assert.equal(await text(`${host} .shift-desk__held`), `Chart held at ${DATA.start} while you are in it.`);
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForFunction((h) => document.querySelector(`${h} .shift-desk__held`).textContent === '', host, { timeout: 2000 });
    await page.close();
  }
});

test('the status region speaks when the state or a name changes, not when a countdown ticks', async () => {
  const { page, text } = await open(edit((d, r) => { flat(d); r('o2').knots = [[d.from, 20.8], ['02:30', 20.8], [d.end, 18.4]]; }));
  assert.equal(await page.evaluate(() => document.querySelectorAll('.shift-desk__head [role=status]').length), 1);
  const said = await text('.shift-desk__head [role=status]');
  assert.match(said, /LN2 room oxygen/);
  assert.doesNotMatch(said, /\d+ min/);
  await page.evaluate(() => { window.changes = 0; new MutationObserver((m) => { window.changes += m.length; }).observe(document.querySelector('.shift-desk__head [role=status]'), { subtree: true, childList: true, characterData: true }); });
  const before_ = await text(panel);
  for (const s of [1, 2, 60, 120]) await seek(page, s);
  assert.notEqual(await text(panel), before_);
  assert.equal(await page.evaluate(() => window.changes), 0);
  await page.close();
});

test('the large words never say none without saying how many it does not cover', async () => {
  const some = await open(edit((d, r) => { flat(d); r('o2').lastAt = '02:00'; }));
  assert.match(plain(await some.page.textContent('.shift-desk__left b')), /^None within 60 min, 2 silent not covered$/);
  await some.page.close();
  const none = await open(edit((d) => { flat(d); for (const r of d.readings) r.lastAt = '02:00'; }));
  assert.equal(plain(await none.page.textContent('.shift-desk__left b')), 'Not known');
  await none.page.close();
  const all = await open(edit((d, r) => { flat(d); delete r('b3').lastAt; }));
  assert.equal(plain(await all.page.textContent('.shift-desk__left b')), 'None within 60 min');
  await all.page.close();
});

const spoken = '.shift-desk__said';
/* seeded, so a noisy night is the same noisy night every run */
const noise = (seed, size) => Array.from({ length: 61 }, () => Math.round(((seed = (seed * 48271) % 2147483647) / 2147483647 * 2 - 1) * size * 10) / 10);
const only = (id, base, ripple) => edit((d, r) => { flat(d); delete r('b3').lastAt; Object.assign(r(id), { knots: [[d.from, base], [d.end, base]], ripple }); });
const slide = (id, keys, ripple) => edit((d, r) => { flat(d); delete r('b3').lastAt; Object.assign(r(id), { knots: keys, ripple }); });

test('noise alone never counts down, against an upper or a lower limit', async () => {
  const ripples = [[0, 0.4, -0.4], [0, 0.3, -0.2, 0.1, -0.3], [0.4, 0.4, -0.4, -0.4], [0.1, -0.1, 0], noise(3, 0.4), noise(11, 0.4), noise(29, 0.2)];
  for (const [id, base] of [['b2', -66], ['o2', 18.6]]) {
    for (const [n, ripple] of ripples.entries()) {
      const { page, text } = await open(only(id, base, ripple));
      const counted = await page.evaluate((sel) => Array.from({ length: 11 }, (_, m) => { window.shiftDesk.seek(m * 60); return document.querySelector(sel).textContent; }).filter((t) => t.includes('until')), panel);
      assert.deepEqual(counted, [], `${id}, ripple ${n}`);
      await page.close();
    }
  }
});

test('a slow real drift is counted over 10 minutes, a sudden real rise or fall over 3', async () => {
  for (const [id, keys, word] of [['b2', [['01:40', -73], ['02:50', -66]], 'rising'], ['o2', [['01:40', 25], ['02:50', 18]], 'falling']]) {
    const { page, text } = await open(slide(id, keys, noise(5, 0.1)));
    for (const s of [0, 300, 600]) {
      await seek(page, s);
      assert.match(await text(panel), new RegExp(`until .*${word}.*over the last 10 min`), `${id} +${s}`);
    }
    await page.close();
  }
  for (const [id, keys, value] of [
    ['b2', [['01:40', -78], ['02:29', -78], ['02:30', -67], ['02:37', -77], ['02:40', -67], ['02:50', -67]], /^1 min.*rising 3\.3 °C a minute over the last 3 min/],
    ['o2', [['01:40', 23], ['02:29', 23], ['02:30', 18.5], ['02:37', 23], ['02:40', 18.5], ['02:50', 18.5]], /^1 min.*falling.*over the last 3 min/],
  ]) {
    const { page, text } = await open(slide(id, keys));
    assert.match(await text(panel), value);
    await page.close();
  }
});

test('three minutes of silence is silent, on screen and spoken', async () => {
  const { page, text } = await open(edit((d, r) => { flat(d); delete r('b3').lastAt; r('o2').lastAt = '02:37'; r('cold').knots = [[d.from, 12], [d.end, 12]]; }));
  assert.ok((await text(line)).includes('LN2 room oxygen silent since 02:37.'));
  assert.ok((await text(spoken)).includes('LN2 room oxygen silent since 02:37.'));
  await page.close();
});

test('what only looks wrong is named aloud too', async () => {
  const { page, text } = await open(edit((d, r) => { flat(d); delete r('b3').lastAt; for (const [id, v] of [['cold', 9], ['rh', 80]]) r(id).knots = [[d.from, v], [d.end, v]]; }));
  assert.match(await text(line), /Cold room.*Store humidity/);
  assert.match(await text(spoken), /^Look\. Cold room, Store humidity outside normal\.$/);
  await page.close();
});

test('an alarm that began before the window says so, and a one-minute dip does not reset the story', async () => {
  const before_ = await open(edit((d, r) => { flat(d); r('cold').knots = [[d.from, 12], [d.end, 12]]; }));
  assert.ok((await before_.text(line)).includes('Cold room in alarm since before 01:40.'));
  await before_.page.close();
  const dip = await open(edit((d, r) => { flat(d); r('cold').knots = [[d.from, 12], ['02:38', 12], ['02:39', 9], ['02:40', 12], [d.end, 12]]; }));
  assert.ok((await dip.text(line)).includes('Cold room in alarm since 02:40, and for 59 of the last 60 min.'), await dip.text(line));
  assert.ok((await dip.text(spoken)).includes('Cold room in alarm since 02:40.'));
  await dip.page.close();
});

test('sensors silent since before the window are named, all of them together as one, and the clock runs', async () => {
  for (const ids of [DATA.trends, DATA.readings.map((r) => r.id)]) {
    const { page, errors, text } = await open(edit((d, r) => { d.log = []; for (const id of ids) r(id).lastAt = '01:30'; }));
    const said = ids.length === DATA.readings.length ? /Cannot tell All 18 sensors silent since 01:30\./ : /Loop 2 water flow.*silent since 01:30/;
    assert.match(await text(line), said);
    assert.match(await text(spoken), ids.length === DATA.readings.length ? /All 18 sensors silent since 01:30\./ : said);
    assert.match(await text('#sd-why .viz__finding'), /before 01:40/);
    await seek(page, 600);
    assert.equal(await text('.shift-desk__time'), DATA.end);
    assert.deepEqual(errors, []);
    await page.close();
  }
});

test('a panel that fails says so, logs why, and takes neither the top line nor the clock', async () => {
  const breaks = {
    'sd-why': () => { atelierViz.signalStack = () => { throw new Error('boom'); }; },
    'sd-now': () => { document.querySelector('threshold-curve').render = () => { throw new Error('boom'); }; },
    'sd-bank': () => { Object.defineProperty(document.querySelector('limit-bank'), 'clock', { set() { throw new Error('boom'); } }); },
    'sd-log': () => { document.querySelector('receipt-log').push = () => { throw new Error('boom'); }; },
  };
  for (const [id, broken] of Object.entries(breaks)) {
    for (const calm of [true, false]) {
      const { page, errors, text } = await open(calm ? edit((d, r) => { flat(d); delete r('b3').lastAt; r('cold').knots = [[d.from, 9], [d.end, 9]]; d.log = [{ at: '02:45', text: 'x' }]; }) : undefined);
      await page.evaluate(broken);
      await seek(page, 360);
      assert.equal(await text('.shift-desk__time'), '02:46', id);
      assert.match(await text(`#${id} .shift-desk__failed`), /failed to draw/, id);
      assert.match(await text(line), /panel failed to draw/, id);
      assert.match(await text(spoken), /panel failed to draw/, id);
      assert.equal(await stateOf(page, top), calm ? 'cannot-tell' : 'act', id);
      assert.ok(errors.some((e) => e.includes('boom')), id);
      await page.close();
    }
  }
});
