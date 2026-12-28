// Run: node --test plugin/skills/dataviz/pieces/limit-bank/limit-bank.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './limit-bank.js']) await import(f);
const v = globalThis.atelierViz;

const T0 = Date.parse('2026-12-27T11:39:00Z');
const r = (more) => ({ name: 'Discharge temp', unit: '°C', value: 50, at: '2026-12-27T11:39:00Z', expiresAfter_s: 30, normal: [40, 65], alarm: [20, 85], ...more });
const state = (more, after_ms = 0) => v.limitState(r(more), T0 + after_ms).state;

test('Environment Agency station 7058 on 27 December 2026: 0.98 m in 0.85 to 1.75 m is in range (https://check-for-flooding.service.gov.uk/station/7058)', () => {
  const river = { name: 'River level', unit: 'm', value: 0.98, at: '2026-12-27T18:45:00Z', expiresAfter_s: 3600, normal: [0.85, 1.75] };
  assert.equal(v.limitState(river, Date.parse('2026-12-27T18:45:00Z')).state, 'in');
});

test('fake clock: a reading expires after expiresAfter_s, not at it', () => {
  assert.equal(state({}, 0), 'in');
  assert.equal(state({}, 30000), 'in');
  assert.equal(state({}, 30001), 'stale');
  assert.equal(state({ value: 99 }, 30001), 'stale', 'stale overrides alarm');
  assert.equal(state({ value: 70 }, 30001), 'stale', 'stale overrides outside');
});

test('limits are inclusive at each boundary', () => {
  for (const [value, want] of [[40, 'in'], [65, 'in'], [65.001, 'outside'], [39.999, 'outside'], [85, 'outside'], [85.001, 'alarm'], [20, 'outside'], [19.999, 'alarm']]) {
    assert.equal(state({ value }), want, String(value));
  }
  assert.equal(state({ value: 1000, alarm: undefined }), 'outside', 'no alarm limits, no alarm');
  assert.equal(state({ value: 1000, alarm: [20, null] }), 'outside');
});

test('no data and bad quality are states of their own, and a time far in the future is not current', () => {
  assert.equal(state({ value: null }), 'no-data');
  assert.equal(state({ value: null, at: undefined }), 'no-data');
  assert.equal(state({ quality: 'bad' }), 'bad');
  assert.equal(state({ quality: 'bad' }, 60000), 'bad');
  assert.equal(state({}, -30000), 'in', 'a little clock skew');
  assert.equal(state({}, -30001), 'bad');
});

test('rescaling puts every row’s normal limits on the same two positions', () => {
  for (const [lo, hi] of [[40, 65], [0.85, 1.75], [-20, -18]]) {
    const row = r({ normal: [lo, hi], alarm: undefined });
    assert.equal(v.limitPosition(row, lo), 1 / 3);
    assert.ok(Math.abs(v.limitPosition(row, hi) - 2 / 3) < 1e-12);
  }
});

const bank = (n, more = []) => [...Array.from({ length: n }, (_, i) => r({ name: `S${i + 1}` })), ...more];

test('alarm limits land on one position each side in every row, and limits stay inclusive', () => {
  const near = (row, x, want) => assert.ok(Math.abs(v.limitPosition(row, x) - want) < 1e-9, `${x}: ${v.limitPosition(row, x)} != ${want}`);
  for (const row of [r(), r({ normal: [29.5, 30.5], alarm: [28, 32] })]) {
    near(row, row.alarm[0], 1 / 6);
    near(row, row.normal[0], 1 / 3);
    near(row, row.normal[1], 2 / 3);
    near(row, row.alarm[1], 5 / 6);
    assert.ok(v.limitPosition(row, row.alarm[1] + 0.001) > 5 / 6, 'past alarm is past the line');
    assert.ok(v.limitPosition(row, row.alarm[0] - 0.001) < 1 / 6);
  }
  near(r(), 75, 2 / 3 + 1 / 12); // half way from 65 to the alarm at 85
  near(r(), 105, 1); // beyond alarm runs on at the alarm zone's rate
  // one-sided: the side with no alarm continues the normal range's own scale
  const high = r({ alarm: [null, 85] });
  near(high, 85, 5 / 6);
  near(high, 15, 0);
  near(high, 27.5, 1 / 6);
  near(r({ alarm: [20, null] }), 90, 1);
  near(r({ alarm: undefined }), 90, 1);
  // an alarm limit on the normal limit has no zone between them
  const tight = r({ alarm: [40, 65] });
  near(tight, 65, 2 / 3);
  assert.ok(v.limitPosition(tight, 65.001) > 5 / 6);
  assert.ok(v.limitPosition(tight, 39.999) < 1 / 6);
});

test('the finding names four at most, alarms first, and counts the rest', () => {
  const rows = [r({ name: 'o1', value: 70 }), r({ name: 'o2', value: 70 }), r({ name: 'o3', value: 70 }), r({ name: 'a1', value: 99 }), r({ name: 'a2', value: 99 }), r({ name: 'gone', value: null })];
  const { text } = v.limitSummary(rows, T0, {}).finding;
  assert.match(text, /^2 in alarm, 3 outside normal, 0 in range, 1 not reporting\. In alarm: a1 .*a2 .*Outside: o1 .*o2 .* and 1 more\.$/);
  assert.doesNotMatch(text, /o3|gone/);
});

test('header counts, dates itself and never says safe', () => {
  const s = v.limitSummary(bank(28, [r({ name: 'quiet probe', value: null }), r({ name: 'old probe', at: '2026-12-27T11:30:00Z' })]), T0, {});
  assert.match(s.finding.text, /^28 in range, 2 not reporting/);
  assert.equal(s.finding.text, '28 in range, 2 not reporting.');
  assert.equal(s.finding.state, 'cannot-tell');
  assert.equal(s.finding.asOf, '11:39 UTC');
  assert.doesNotMatch(s.finding.text, /safe|normal/i);
  assert.equal(v.limitSummary(bank(3), T0, {}).finding.state, 'quiet');
  assert.equal(v.limitSummary(bank(1, [r({ name: 'hot', value: 70 })]), T0, {}).finding.state, 'look');
  const act = v.limitSummary(bank(1, [r({ name: 'hot', value: 99 }), r({ name: 'gone', value: null })]), T0, {});
  assert.equal(act.finding.state, 'act');
  assert.match(act.finding.text, /^1 in alarm, 1 in range, 1 not reporting\b.*hot 99\u00a0°C/);
  assert.equal(v.limitSummary(bank(2), T0 + 31000, {}).finding.state, 'cannot-tell');
});

test('order is fixed unless attention first is asked for', () => {
  const rows = [r({ name: 'a' }), r({ name: 'b', value: null }), r({ name: 'c', value: 99 }), r({ name: 'd', value: 70 }), r({ name: 'e' })];
  assert.deepEqual(v.limitSummary(rows, T0, {}).order, [0, 1, 2, 3, 4]);
  assert.deepEqual(v.limitSummary(rows, T0, { sort: true }).order, [2, 3, 1, 0, 4]);
});

test('bad input is refused, naming the row and the reason', () => {
  const bad = (rows, why) => assert.throws(() => v.limitSummary(rows, T0, {}), why);
  bad([], /1 to 100/);
  bad(bank(101), /1 to 100/);
  bad([r(), r()], /Discharge temp.*twice/);
  bad([r({ normal: undefined })], /Discharge temp.*normal/);
  bad([r({ normal: [5, 5] })], /Discharge temp.*normal/);
  bad([r({ alarm: [45, 85] })], /Discharge temp.*alarm/);
  bad([r({ value: '50' })], /Discharge temp.*value/);
  bad([r({ at: '2026-12-27 11:39' })], /Discharge temp.*zone/);
  bad([r({ at: undefined })], /Discharge temp.*at/);
  bad([r({ expiresAfter_s: undefined })], /Discharge temp.*expiresAfter_s/);
  bad([r({ quality: 'meh' })], /Discharge temp.*quality/);
  bad([r({ unit: undefined })], /Discharge temp.*unit/);
  bad([r({ note: 7 })], /Discharge temp.*note/);
});

const open = async (browser) => {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  for (const f of ['../../assets/viz-core.js', './limit-bank.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
  return page;
};
// the element under a fake clock and counted timers
const mount = (page, rows) => page.evaluate(([rows, T0]) => {
  window.now = T0;
  window.timers = new Set();
  const set = window.setInterval.bind(window), clear = window.clearInterval.bind(window);
  window.setInterval = (fn) => { const id = set(fn, 20); timers.add(id); return id; };
  window.clearInterval = (id) => { timers.delete(id); clear(id); };
  const el = document.createElement('limit-bank');
  el.clock = () => window.now;
  el.readings = rows;
  document.body.append(el);
}, [rows, T0]);

test('element: one timer, expiry by the injected clock, announcements on state changes only', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser);
    await mount(page, [r({ name: 'a' }), r({ name: 'b', expiresAfter_s: 600 })]);
    await page.waitForFunction(() => timers.size === 1);
    const live = page.locator('[aria-live]');
    await page.evaluate(() => { window.said = []; new MutationObserver(() => said.push(document.querySelector('[aria-live]').textContent)).observe(document.querySelector('[aria-live]'), { childList: true, characterData: true, subtree: true }); });
    await page.evaluate((t) => { now = t + 10000; }, T0);
    await page.waitForTimeout(100);
    assert.deepEqual(await page.evaluate(() => said), [], 'ages move, nothing is announced');
    await page.evaluate((t) => { now = t + 240000; }, T0);
    await page.waitForFunction(() => said.length > 0);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => said.length), 1);
    assert.match(await live.textContent(), /^a: stale/);
    assert.match(await page.locator('figure').textContent(), /last 11:39, 4\u00a0min ago/);
    assert.match(await page.locator('.viz__finding').textContent(), /1 in range, 1 not reporting/);
    assert.equal(await page.locator('.limit-bank__row[data-state=stale]').count(), 1);
    await page.evaluate(() => { document.querySelector('limit-bank').readings[1].value = 99; });
    await page.waitForFunction(() => said.length > 1);
    assert.match(await live.textContent(), /^b: in alarm, 99\u00a0°C/);
    await page.evaluate(() => { window.el = document.querySelector('limit-bank'); el.remove(); });
    assert.equal(await page.evaluate(() => timers.size), 0, 'stopped on removal');
    await page.evaluate(() => document.body.append(el));
    await page.waitForFunction(() => timers.size === 1);
  } finally { await browser.close(); }
});

test('element: the timer stops offscreen and starts again in view', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser);
    await mount(page, [r()]);
    await page.waitForFunction(() => timers.size === 1);
    await page.evaluate(() => { document.querySelector('limit-bank').style.cssText = 'display:block;margin-top:5000px'; });
    await page.waitForFunction(() => timers.size === 0);
    await page.evaluate(() => scrollTo(0, 6000));
    await page.waitForFunction(() => timers.size === 1);
  } finally { await browser.close(); }
});

test('drawn: a note sits on the row it concerns and in the table; without notes there is no column; the heads share a baseline', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser);
    await page.addStyleTag({ path: fileURLToPath(new URL('../../assets/viz-core.css', import.meta.url)) });
    await page.addStyleTag({ path: fileURLToPath(new URL('./limit-bank.css', import.meta.url)) });
    await page.evaluate(([rows, T0]) => {
      document.body.style.width = '1100px';
      document.body.append(atelierViz.limitBank(rows, { now: T0 }), atelierViz.limitBank([{ ...rows[0] }], { now: T0 }));
    }, [[r({ name: 'a' }), r({ name: 'b', note: 'Valve sticking since 10:50.' })], T0]);
    const [noted, plain] = await page.locator('figure').all();
    assert.equal(await noted.locator('.limit-bank__row[role=listitem]').nth(1).locator('.limit-bank__note-cell').textContent(), 'Valve sticking since 10:50.');
    assert.match(await noted.locator('table').textContent(), /Note.*Valve sticking since 10:50\./s);
    assert.equal(await plain.locator('.limit-bank__note-cell').count(), 0);
    assert.doesNotMatch(await plain.locator('table').textContent(), /Note/);
    const bottoms = await plain.locator('.limit-bank__row--head > span').evaluateAll((spans) => spans.map((span) => {
      const text = [...span.childNodes].find((n) => n.nodeType === 3);
      if (!text || span.offsetParent === null) return null;
      const range = document.createRange();
      range.selectNodeContents(text);
      return range.getBoundingClientRect().bottom;
    }).filter((y) => y !== null));
    assert.equal(bottoms.length, 4);
    assert.ok(Math.max(...bottoms) - Math.min(...bottoms) <= 2, `heads end at ${bottoms.join(', ')}`);
  } finally { await browser.close(); }
});

test('element: a reading that turns unreadable is marked, the rest stay live, the error is raised once', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mount(page, [r({ name: 'Pump A', expiresAfter_s: 30 }), r({ name: 'Pump B', expiresAfter_s: 7200 })]);
    await page.evaluate((t) => { document.querySelector('limit-bank').readings[1].value = NaN; now = t + 3600e3; }, T0);
    await page.waitForTimeout(200);
    const rows = page.locator('.limit-bank__row[role=listitem]');
    assert.equal(await rows.nth(0).getAttribute('data-state'), 'stale', 'the good row kept ageing');
    assert.equal(await rows.nth(1).getAttribute('data-state'), 'invalid');
    assert.match(await rows.nth(1).textContent(), /cannot tell.*value is a finite number or null/);
    const finding = page.locator('.viz__finding');
    assert.equal(await finding.getAttribute('data-state'), 'cannot-tell');
    assert.match(await finding.textContent(), /2 not reporting.*Cannot be read: Pump B.*as of 12:39/);
    assert.equal(errors.length, 1, errors.join(' | '));
    assert.match(errors[0], /Pump B: value/);
    // rebuilding the figure must not blank it: sorting, moving it, a new label
    for (const rebuild of ["el.setAttribute('sort', 'attention')", "el.setAttribute('label', 'Pumps')", "el.remove(); document.body.append(el)"]) {
      await page.evaluate((js) => new Function('el', js)(document.querySelector('limit-bank')), rebuild);
      assert.equal(await rows.count(), 2, rebuild);
    }
    await page.evaluate(() => document.querySelector('limit-bank').removeAttribute('sort'));
    // mended in place, it is read again
    await page.evaluate(() => { const b = document.querySelector('limit-bank').readings[1]; b.value = 50; });
    await page.waitForTimeout(100);
    assert.equal(await rows.nth(1).getAttribute('data-state'), 'in');
  } finally { await browser.close(); }
});

test('element: when the whole update fails, the figure stops claiming to be current', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mount(page, [r({ name: 'Pump A' }), r({ name: 'Pump B' })]);
    await page.evaluate(() => { document.querySelector('limit-bank').clock = () => NaN; });
    await page.waitForTimeout(200);
    const finding = page.locator('.viz__finding');
    assert.equal(await finding.getAttribute('data-state'), 'cannot-tell');
    assert.match(await finding.textContent(), /Not current/);
    for (const text of await page.locator('.limit-bank__row[role=listitem]').allTextContents()) {
      assert.match(text, /not current/);
      assert.doesNotMatch(text, /in range|ago/);
    }
    assert.match(await page.locator('[aria-live]').textContent(), /not current/i);
    assert.equal(errors.length, 1, errors.join(' | '));
    await page.evaluate((t) => { document.querySelector('limit-bank').clock = () => t; }, T0);
    await page.waitForTimeout(100);
    assert.match(await finding.textContent(), /2 in range/);
  } finally { await browser.close(); }
});

test('drawn: each pointer sits where its value belongs between the drawn limit marks', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser);
    await page.addStyleTag({ path: fileURLToPath(new URL('./limit-bank.css', import.meta.url)) });
    // normal 40 to 65, alarm 20 to 85
    const values = [40, 52.5, 65, 75, 30, 95];
    const seen = await page.evaluate(([rows, T0]) => {
      document.body.style.width = '1000px';
      document.body.append(atelierViz.limitBank(rows, { now: T0 }));
      const mid = (node) => { const b = node.getBoundingClientRect(); return b.x + b.width / 2; };
      return [...document.querySelectorAll('.limit-bank__row[role=listitem]')].map((row) => {
        const c = row.querySelector('.limit-bank__corridor').getBoundingClientRect();
        const [lo, hi] = [...row.querySelectorAll('.limit-bank__limit')].map(mid);
        return { at: mid(row.querySelector('.limit-bank__pointer')), marks: [lo, c.left, c.right, hi] };
      });
    }, [values.map((value, i) => r({ name: `s${i}`, value })), T0]);
    const knots = [20, 40, 65, 85];
    values.forEach((value, i) => {
      const k = value < 40 ? 0 : value > 85 ? 2 : value > 65 ? 2 : 1;
      const { at, marks } = seen[i];
      const want = marks[k] + ((value - knots[k]) / (knots[k + 1] - knots[k])) * (marks[k + 1] - marks[k]);
      assert.ok(Math.abs(at - want) < 1.5, `${value}: drawn at ${at}, belongs at ${want}`);
    });
  } finally { await browser.close(); }
});

test('drawn: rows whose text wraps keep clear of each other, and the name column takes width from the track', async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 800]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0"></body>');
      for (const f of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', './limit-bank.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
      for (const f of ['../../assets/viz-core.js', './limit-bank.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
      const got = await page.evaluate(() => {
        const row = (name, more) => ({ name, unit: '°C', value: 37, at: new Date().toISOString(), expiresAfter_s: 60, normal: [36.5, 37.5], alarm: [36, 38.5], ...more });
        const long = 'Second floor incubator bay, left hand shelf, temperature probe';
        document.body.append(atelierViz.limitBank([row(long + ' one'), row(long + ' two'), row('Short')]));
        const rows = [...document.querySelectorAll('.limit-bank__list > .limit-bank__row')].map((r) => {
          const boxes = [...r.querySelectorAll('.limit-bank__name, .limit-bank__limits, .limit-bank__value, .limit-bank__status')].map((n) => n.getBoundingClientRect());
          return [Math.min(...boxes.map((b) => b.top)), Math.max(...boxes.map((b) => b.bottom))];
        });
        const short = document.querySelectorAll('.limit-bank__list .limit-bank__limits')[2];
        return { gaps: rows.slice(1).map((r, i) => r[0] - rows[i][1]), lines: short.getBoundingClientRect().height / parseFloat(getComputedStyle(short).lineHeight) };
      });
      assert.ok(got.gaps.every((g) => g >= 4), `${width}: gaps ${got.gaps}`);
      if (width === 800) assert.ok(got.lines < 1.5, `limits wrap over ${got.lines} lines`);
      await page.close();
    }
  } finally { await browser.close(); }
});
