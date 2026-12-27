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
  assert.deepEqual(T.model({ ...tide, threshold: 5 }).windows, [{ start: 360, end: 360 }], 'touching the limit for an instant is a window of that instant');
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

const plain = (m) => T.sentence(m).replaceAll('\u00a0', ' ');

test('a one-day flood on the year scale is a window of that day', () => {
  const m = T.model({ scale: 'year', threshold: 5, points: [['03-01', 1], ['03-02', 6], ['03-03', 1]], from: '03-01', to: '03-03' });
  assert.deepEqual(m.windows, [{ start: 60, end: 60 }]);
  assert.equal(plain(m), 'At or above 5 on 2 Mar.');
});

test('a high exactly at the limit is a window of that instant', () => {
  const m = T.model({ threshold: 3, points: [['06:00', 1], ['12:00', 3], ['18:00', 1]] });
  assert.deepEqual(m.windows, [{ start: 720, end: 720 }]);
  assert.equal(plain(m), 'At or above 3 at 12:00.');
  const ends = T.model({ threshold: 3, points: [['06:00', 3], ['12:00', 1], ['18:00', 3]] });
  assert.equal(plain(ends), 'At or above 3 at 06:00 and at 18:00.');
});

test('a day after an exclusive year-scale `to` is never named as a window', () => {
  const m = T.model({ scale: 'year', threshold: 5, from: '03-01', to: '03-02', points: [['03-01', 1], ['03-02', 1], ['03-03', 6]] });
  assert.deepEqual(m.windows, []);
});

test('a year scale without `to` includes the last day of the data', () => {
  const m = T.model({ scale: 'year', threshold: 0, points: [['03-01', 1], ['03-10', 5]] });
  assert.equal(m.to, 69);
  assert.equal(plain(m), 'At or above 0 the whole time, 1 Mar to 10 Mar.');
  assert.equal(T.model({ scale: 'year', threshold: 0, points: [['01-01', 1], ['12-31', 5]] }).to, 365);
});

test('a range from 29 February to 29 February is one day, not a year', () => {
  const m = T.model({ scale: 'year', threshold: 0, from: '02-29', to: '02-29', points: [['02-01', 1], ['03-31', 5]] });
  assert.deepEqual([m.from, m.to], [59, 60]);
});

test('a year-scale now one day past `to` is off the axis, as `to` is exclusive there', () => {
  const year = { scale: 'year', threshold: 0, points: [['01-01', 1], ['06-01', 5]], from: '01', to: '03' };
  assert.equal(T.model({ ...year, now: '04-01' }).now, null);
  assert.equal(T.model({ ...year, now: '03-31' }).now, 89);
});

async function inBrowser(run, { time, width = 900 } = {}) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    if (time) await page.clock.install({ time });
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', '../lane-timeline/lane-timeline.css', './threshold-curve.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../assets/viz-core.js', '../lane-timeline/lane-timeline.js', './threshold-curve.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await run(page, async (html) => {
      await page.evaluate((h) => { document.body.innerHTML = h; }, html);
      if (time) await page.clock.runFor(200);
      else await page.waitForTimeout(50);
    }, errors);
  } finally { await browser.close(); }
}

test('in a browser: with nothing above a zero limit, curve and limit stay inside the plot', () => inBrowser(async (page, put) => {
  await put(`<threshold-curve threshold="0" now="off" points='[["00:00",-5],["06:00",-1],["12:00",-4]]'></threshold-curve>`);
  const box = (c) => page.locator(`.threshold-curve__${c}`).evaluate((n) => { const r = n.getBoundingClientRect(); return [r.top, r.bottom]; });
  const [top, bottom] = await box('plot');
  for (const c of ['curve', 'limit']) {
    const [a, b] = await box(c);
    assert.ok(a >= top - 1 && b <= bottom + 1, `${c} ${a}..${b} outside plot ${top}..${bottom}`);
  }
}));

test('in a browser: a window of one instant is shaded wide enough to see, inside the axis', () => inBrowser(async (page, put) => {
  await put(`<threshold-curve threshold="3" now="off" points='[["06:00",1],["12:00",3],["18:00",3],["20:00",1],["22:00",3]]'></threshold-curve>`);
  for (const c of ['window', 'on']) {
    const widths = await page.locator(`.threshold-curve__${c}`).evaluateAll((all) => all.map((n) => n.getBoundingClientRect().width));
    assert.equal(widths.length, 2, c);
    assert.ok(widths[1] >= 2, `${c} instant is ${widths[1]}px`);
  }
  const [end, edge] = await page.evaluate(() => ['.threshold-curve__on:last-of-type', '.threshold-curve__strip'].map((s) => document.querySelector(s).getBoundingClientRect().right));
  assert.ok(end <= edge + 0.5);
}));

test('in a browser: End reaches the last day of a year axis and the last minute of an uneven clock axis', () => inBrowser(async (page, put) => {
  await put(`<threshold-curve scale="year" threshold="0" now="off" points='[["03-01",1],["03-10",5]]'></threshold-curve>
    <threshold-curve threshold="1" now="off" from="06:00" to="12:09" points='[["06:00",0],["12:05",0.5],["12:09",3]]'></threshold-curve>`);
  const sliders = page.locator('[role="slider"]');
  const last = [];
  for (const i of [0, 1]) {
    await sliders.nth(i).focus();
    await page.keyboard.press('End');
    last.push((await sliders.nth(i).getAttribute('aria-valuetext')).split('\n')[0]);
  }
  assert.deepEqual(last, ['10 Mar', '12:09']);
}));

test('in a browser: on 29 February the clock line reads 28 Feb, as on lane-timeline', () => inBrowser(async (page, put) => {
  await put(`<threshold-curve scale="year" from="02" to="03" threshold="1" points='[["02-01",0],["03-31",3]]'></threshold-curve>`);
  assert.equal(await page.locator('.threshold-curve__now-text').textContent(), 'now 28 Feb');
}, { time: new Date(2028, 1, 29, 12) }));

test('in a browser: a changed now moves the line and keeps focus on the slider', () => inBrowser(async (page, put, errors) => {
  await put(`<threshold-curve threshold="1" now="07:00" points='[["06:00",0],["12:00",3]]'></threshold-curve>`);
  await page.locator('[role="slider"]').focus();
  const el = page.locator('threshold-curve');
  await el.evaluate((n) => n.setAttribute('now', '09:00'));
  assert.equal(await page.locator('.threshold-curve__plot .threshold-curve__now').getAttribute('x1'), '50%');
  assert.match(await el.innerText(), /At 09:00/);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'slider');
  assert.deepEqual(errors, []);
}));

test('in a browser: a bad update throws and leaves nothing drawn, and a good one draws again', () => inBrowser(async (page, put, errors) => {
  await put(`<threshold-curve threshold="1" now="07:00" points='[["06:00",0],["12:00",3]]'></threshold-curve>`);
  const el = page.locator('threshold-curve');
  for (const [name, bad, good] of [['threshold', 'x', '1'], ['now', 'soon', '07:00'], ['points', '[', '[["06:00",0],["12:00",3]]']]) {
    await el.evaluate((n, [k, x]) => n.setAttribute(k, x), [name, bad]);
    assert.equal(await page.locator('threshold-curve figure').count(), 0, `bad ${name}`);
    await el.evaluate((n, [k, x]) => n.setAttribute(k, x), [name, good]);
    assert.equal(await page.locator('threshold-curve figure').count(), 1, `good ${name}`);
  }
  assert.equal(errors.length, 3);
}));

test('in a browser: stacked under lane-timeline the now lines agree on both sides of the narrow width', () => inBrowser(async (page, put) => {
  for (const [width, root] of [[576, 16], [650, 20], [900, 16]]) {
    await page.evaluate((r) => { document.documentElement.style.fontSize = `${r}px`; }, root);
    await put(`<div style="width:${width}px"><lane-timeline from="06:00" to="12:00" now="09:00"><ol><li>A<ol><li data-start="07:00" data-end="08:00">x</li></ol></li></ol></lane-timeline>
      <threshold-curve from="06:00" to="12:00" now="09:00" threshold="1" points='[["06:00",0],["12:00",3]]'></threshold-curve></div>`);
    const [lane, curve] = await page.evaluate(() => ['.lane-timeline__now', '.threshold-curve__plot .threshold-curve__now'].map((s) => document.querySelector(s).getBoundingClientRect().left));
    assert.ok(Math.abs(lane - curve) <= 2, `${width}px at ${root}px: lane ${lane}, curve ${curve}`);
  }
}, { width: 1200 }));

const RISE = { points: [['01:00', 1], ['02:00', 2], ['03:00', 3]], threshold: 2.5, side: 'below' };

test('hand case: an end past projectedFrom is worded as projected, one before it is not', () => {
  assert.equal(T.sentence(T.model({ ...RISE, projectedFrom: '02:00' })), 'At or below 2.5 until a projected 02:30.');
  assert.equal(T.sentence(T.model({ ...RISE, projectedFrom: '02:45' })), 'At or below 2.5 until 02:30.');
  assert.equal(T.sentence(T.model(RISE)), 'At or below 2.5 until 02:30.');
  assert.throws(() => T.model({ ...RISE, projectedFrom: 'soon' }), /threshold-curve/);
});

test('hand case: past midnight projectedFrom "00:00" is read as now is', () => {
  const o = { points: [['23:00', 1], ['24:00', 2], ['25:00', 3]], threshold: 2.5, side: 'below' };
  const m = T.model({ ...o, projectedFrom: '00:00', now: '00:00' });
  assert.equal(m.projected, m.now);
  assert.equal(T.sentence(m), T.sentence(T.model({ ...o, projectedFrom: '24:00' })));
});

test('drawn: from projected-from the line is dashed, and the strip and table say projected', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', './threshold-curve.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../assets/viz-core.js', './threshold-curve.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const read = (from) => page.evaluate(([o, from]) => {
      const el = document.createElement('threshold-curve');
      el.setAttribute('threshold', o.threshold);
      el.setAttribute('side', o.side);
      el.setAttribute('now', '02:00');
      el.setAttribute('points', JSON.stringify(o.points));
      if (from) el.setAttribute('projected-from', from);
      document.body.replaceChildren(el);
      const xs = (sel) => (el.querySelector(sel)?.getAttribute('d').match(/-?[\d.]+ -?[\d.]+/g) ?? []).map((p) => +p.split(' ')[0]);
      const dashed = el.querySelector('.threshold-curve__curve--projected');
      return {
        solid: xs('.threshold-curve__curve:not(.threshold-curve__curve--projected)'), ahead: xs('.threshold-curve__curve--projected'),
        dash: dashed && getComputedStyle(dashed).strokeDasharray, strip: el.querySelector('.threshold-curve__strip').textContent,
        rows: [...el.querySelectorAll('tbody tr')].map((tr) => tr.firstChild.textContent), all: el.textContent,
      };
    }, [RISE, from]);
    const got = await read('02:00');
    assert.equal(Math.max(...got.solid), 500);
    assert.equal(Math.min(...got.ahead), 500);
    assert.notEqual(got.dash, 'none');
    assert.match(got.strip, /projected 02:30/);
    assert.deepEqual(got.rows, ['01:00', '02:00', '03:00, projected']);
    const plain = await read(null);
    assert.equal(plain.ahead.length, 0);
    assert.equal(Math.max(...plain.solid), 1000);
    assert.doesNotMatch(plain.all, /projected/);
  } finally { await browser.close(); }
});

test("in a browser: a tick label that would touch the limit's is left out, and its gridline kept", () => inBrowser(async (page, put, errors) => {
  await put(`<threshold-curve unit="°C" threshold="32" side="below" now="off" style="--threshold-curve-height:7rem" points='[["06:00",22],["07:00",33.8]]'></threshold-curve>`);
  const read = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const limit = document.querySelector('.threshold-curve__limit-text').getBoundingClientRect();
    const ticks = [...document.querySelectorAll('.threshold-curve__gutter text:not(.threshold-curve__limit-text)')];
    const shown = ticks.filter((t) => getComputedStyle(t).visibility !== 'hidden');
    done({
      touching: shown.filter((t) => { const b = t.getBoundingClientRect(); return b.top < limit.bottom && limit.top < b.bottom; }).map((t) => t.textContent),
      shown: shown.map((t) => t.textContent.replace('\u00a0', ' ')),
      rules: document.querySelectorAll('.threshold-curve__plot .threshold-curve__rule').length,
    });
  }))));
  const small = await read();
  assert.deepEqual(small.touching, []);
  assert.ok(!small.shown.includes('30 °C') && small.shown.includes('25 °C'), String(small.shown));
  assert.equal(small.rules, 4);
  // with room for both, it comes back
  await page.locator('threshold-curve').evaluate((n) => n.style.setProperty('--threshold-curve-height', '20rem'));
  assert.ok((await read()).shown.includes('30 °C'));
  assert.deepEqual(errors, []);
}));

test('in a browser: a value short of the limit is never printed as the limit', () => inBrowser(async (page, put) => {
  await put(`<threshold-curve unit="m" digits="1" threshold="1.5" now="12:30" points='[["12:00",1.46],["13:00",1.46]]'></threshold-curve>`);
  assert.match(await page.locator('.threshold-curve__says').innerText(), /At 12:30: 1\.46\s+m/);
  await page.locator('[role="slider"]').focus();
  assert.match(await page.locator('[role="slider"]').getAttribute('aria-valuetext'), /1\.46/);
}));
