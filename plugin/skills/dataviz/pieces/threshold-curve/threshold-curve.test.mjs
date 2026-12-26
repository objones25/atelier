// Run: node --test plugin/skills/dataviz/pieces/threshold-curve/threshold-curve.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './threshold-curve.js']) await import(f);
const T = globalThis.atelierViz.thresholdCurve;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ''} ${a} != ${b}`);

test('clock, elapsed and year times parse to minutes, seconds and days', () => {
  assert.equal(T.time('18:30', 'clock'), 1110);
  assert.equal(T.time('25:00', 'clock'), 1500);
  assert.equal(T.time('3:05', 'elapsed'), 185);
  assert.equal(T.time('72:00', 'elapsed'), 4320);
  // the year scale reads as on lane-timeline: 365 days, "MM" or "MM-DD", a closing month or day included
  assert.equal(T.time('01-01', 'year'), 0);
  assert.equal(T.time('03-01', 'year'), 59);
  assert.equal(T.time('02-29', 'year'), 59, '29 February sits with 1 March');
  assert.equal(T.time('03', 'year'), 59);
  assert.equal(T.time('02', 'year', true), 59);
  assert.equal(T.time('02-28', 'year', true), 59);
  assert.equal(T.time('12', 'year', true), 365);
  for (const [bad, scale] of [['18.30', 'clock'], ['18:60', 'clock'], ['48:00', 'clock'], ['3:5', 'elapsed'], ['02-30', 'year'], ['13-01', 'year'], ['Mar', 'year'], ['', 'clock'], [1110, 'clock']]) {
    assert.throws(() => T.time(bad, scale), /threshold-curve/, `${bad} ${scale}`);
  }
  assert.throws(() => T.time('1:00', 'weeks'), /scale/);
});

test('times print the way each scale is read', () => {
  assert.equal(T.clock(1110, 'clock'), '18:30');
  assert.equal(T.clock(1500, 'clock'), '01:00');
  assert.equal(T.clock(185, 'elapsed'), '3:05');
  assert.equal(T.clock(59, 'year'), '1 Mar');
  assert.equal(T.clock(365, 'year'), '1 Jan');
});

test('half cosine: ends flat at each high and low, half way at the middle, known points between', () => {
  const pts = [[0, 1], [360, 5], [720, 1]];
  near(T.valueAt(pts, 0, true), 1);
  near(T.valueAt(pts, 360, true), 5);
  near(T.valueAt(pts, 180, true), 3);
  near(T.valueAt(pts, 120, true), 2, 'a third of the way: (1 - cos 60) / 2 = 1/4 of the range');
  near(T.valueAt(pts, 240, true), 4);
  near(T.valueAt(pts, 540, true), 3);
  near(T.valueAt(pts, 120, false), 1 + 4 / 3, 'without extremes it is a straight line');
  assert.throws(() => T.valueAt(pts, 721, true), RangeError, 'no extrapolation');
});

const tide = { scale: 'clock', extremes: true, threshold: 2, points: [['00:00', 1], ['06:00', 5], ['12:00', 1]] };

test('windows start and end where the cosine meets the limit', () => {
  // value = 3 - 2 cos(pi t / 360) = 2  ->  t = 120; on the way down, 600
  assert.deepEqual(T.model(tide).windows, [{ start: 120, end: 600 }]);
  assert.deepEqual(T.model({ ...tide, side: 'below' }).windows, [{ start: 0, end: 120 }, { start: 600, end: 720 }]);
});

test('windows are clipped to from and to, and join across a high', () => {
  assert.deepEqual(T.model({ ...tide, from: '03:00', to: '09:00' }).windows, [{ start: 180, end: 540 }]);
  assert.deepEqual(T.model({ ...tide, threshold: 0 }).windows, [{ start: 0, end: 720 }]);
  assert.deepEqual(T.model({ ...tide, threshold: 6 }).windows, []);
  assert.deepEqual(T.model({ ...tide, threshold: 5 }).windows, [], 'touching the limit for an instant is no window');
});

test('crossings round inward to the minute, so a printed window is never wider than the real one', () => {
  const m = T.model({ scale: 'clock', threshold: 1, points: [['00:00', 0], ['00:10', 3], ['00:20', 0]] });
  assert.deepEqual(m.windows, [{ start: 4, end: 16 }]); // real: 3.33 to 16.67
});

test('the sentence says from, to, until and never', () => {
  // a number and its unit are joined by a no-break space
  const say = (more) => T.sentence(T.model({ ...tide, unit: 'm', ...more })).replaceAll('\u00a0', ' ');
  assert.equal(say({}), 'At or above 2 m from 02:00 to 10:00.');
  assert.equal(say({ side: 'below' }), 'At or below 2 m until 02:00 and from 10:00.');
  assert.equal(say({ threshold: 6 }), 'Not at or above 6 m at any time from 00:00 to 12:00.');
  assert.equal(say({ threshold: 0 }), 'At or above 0 m the whole time, 00:00 to 12:00.');
});

test('now and a season that wraps past December', () => {
  const m = T.model({ scale: 'year', threshold: 2, from: '11', to: '02', now: '01-10', points: [['11-01', 1], ['12-31', 3], ['01-01', 3], ['02-29', 1]] });
  assert.equal(m.from, 304);
  assert.equal(m.to, 365 + 59);
  assert.equal(m.now, 365 + 9);
  assert.equal(m.points.at(-1)[0], 365 + 59);
  assert.equal(T.model(tide).now, null);
  assert.equal(T.model({ ...tide, now: '13:00' }).now, null, 'a now outside the axis is not drawn');
});

test('bad data is refused', () => {
  const bad = (more, re) => assert.throws(() => T.model({ ...tide, ...more }), re, JSON.stringify(more));
  bad({ points: [['00:00', 1]] }, /2 to 2000/);
  bad({ points: [['06:00', 1], ['05:00', 2]] }, /order/);
  bad({ points: [['00:00', 1], ['01:00', NaN]] }, /finite/);
  bad({ points: [['00:00', 1], ['01:00', 2], ['02:00', 3]] }, /alternate/);
  bad({ threshold: undefined }, /threshold/);
  bad({ side: 'over' }, /side/);
  bad({ from: '00:00', to: '13:00' }, /cover/);
  bad({ from: '10:00', to: '09:00' }, /after/);
});

test('in a browser: element, text twin, interpolated label, keyboard, and forced-colour strokes', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ forcedColors: 'active' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.css', './threshold-curve.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../assets/viz-core.js', './threshold-curve.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => {
      document.documentElement.style.cssText = '--accent: red; --ink: blue'; // without a theme the accent rules would not apply at all
      document.body.innerHTML = `<threshold-curve label="Depth" unit="m" threshold="2" extremes now="03:00" points='[["00:00",1],["06:00",5],["12:00",1]]'></threshold-curve>`;
    });
    const el = page.locator('threshold-curve');
    assert.match(await el.innerText(), /At or above 2\u00a0m from 02:00 to 10:00\./);
    assert.match(await el.innerText(), /interpolated/i);
    assert.equal(await page.locator('[role="slider"]').count(), 1);
    await page.locator('[role="slider"]').focus();
    await page.keyboard.press('Home');
    assert.equal(await page.locator('[role="slider"]').getAttribute('aria-valuetext'), '00:00\nDepth about 1\u00a0m\nbelow the 2\u00a0m limit');
    const colours = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'CanvasText';
      const ink = getComputedStyle(probe).color;
      return ['curve', 'limit', 'now'].map((c) => getComputedStyle(document.querySelector(`.threshold-curve__${c}`)).stroke === ink);
    });
    assert.deepEqual(colours, [true, true, true]);
    const labels = await page.evaluate(() => ['limit-text', 'now-text'].map((c) => getComputedStyle(document.querySelector(`.threshold-curve__${c}`)).fill === getComputedStyle(document.querySelector('i')).color));
    assert.deepEqual(labels, [true, true], 'the limit and now labels take the system text colour');
    await el.evaluate((n) => n.setAttribute('now', '05:00'));
    assert.equal(await page.locator('threshold-curve figure').count(), 1, 'a changed attribute redraws, not appends');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('readings through the last day of a month cover that month', () => {
  const m = T.model({ scale: 'year', threshold: 2, from: '12', to: '12', points: [['12-01', 1], ['12-31', 3]] });
  assert.equal(m.to, 365);
  assert.equal(m.points.length, 2, 'the held day is not listed as a reading');
});

test('now reads as on lane-timeline: off draws nothing, and past midnight it lands on the later day', () => {
  assert.equal(T.model({ ...tide, now: 'off' }).now, null);
  const night = { scale: 'clock', threshold: 2, from: '20:00', to: '28:00', points: [['20:00', 1], ['28:00', 3]] };
  assert.equal(T.model({ ...night, now: '01:00' }).now, 1500);
});

test('the sentence names the last day of a range that runs to its end', () => {
  const m = T.model({ scale: 'year', threshold: 2, from: '11', to: '12', points: [['11-01', 1], ['11-16', 3], ['12-31', 3]] });
  assert.equal(T.sentence(m).replaceAll('\u00a0', ' '), 'At or above 2 from 9 Nov.');
});

test('in a browser: without a now attribute the line follows the clock, and keeps focus', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.clock.install({ time: new Date(2026, 0, 10, 3, 0) });
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', './threshold-curve.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => { document.body.innerHTML = `<threshold-curve threshold="2" points='[["00:00",1],["12:00",5]]'></threshold-curve>`; });
    const x = () => page.locator('.threshold-curve__plot .threshold-curve__now').getAttribute('x1');
    assert.equal(await x(), '25%');
    await page.locator('[role="slider"]').focus();
    await page.clock.fastForward('03:00:00');
    assert.equal(await x(), '50%');
    assert.match(await page.locator('threshold-curve').innerText(), /At 06:00: 3, at or above the limit/);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'slider', 'a tick moves the line without redrawing');
  } finally { await browser.close(); }
});

test('in a browser: the now line passes behind the times in the strip, not through them', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.css', './threshold-curve.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../assets/viz-core.js', './threshold-curve.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const top = await page.evaluate(() => {
      document.documentElement.style.setProperty('--accent-soft', 'pink');
      document.body.innerHTML = `<threshold-curve threshold="0" now="06:00" points='[["00:00",1],["12:00",5]]'></threshold-curve>`;
      const times = document.querySelector('.threshold-curve__times').getBoundingClientRect();
      const line = document.querySelector('.threshold-curve__over .threshold-curve__now').getBoundingClientRect();
      return document.elementFromPoint(line.x, times.y + times.height / 2)?.closest('.threshold-curve__times') !== null;
    });
    assert.ok(top);
  } finally { await browser.close(); }
});
