// Run: node --test plugin/skills/evidence/pieces/target-path/target-path.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await import(f);
const v = globalThis.atelierViz;
const close = (a, b) => assert.ok(a !== null && a !== undefined && Math.abs(a - b) < 1e-9, `expected ${b}, got ${a}`);
const data = (pairs, target, milestones) => ({ values: pairs.map(([t, value]) => ({ t, value })), target: { t: target[0], value: target[1] }, milestones });
const fall = data([[2010, 100], [2017, 80], [2024, 62]], [2030, 40]);

test('hand case: required pace from the latest actual, observed pace between the ends of the window, shortfall at the deadline', () => {
  const r = v.targetPace(fall, { window: [2010, 2024] });
  close(r.required, -22 / 6); close(r.observed, -38 / 14);
  close(r.continued.value, 62 - (38 / 14) * 6); assert.equal(r.continued.t, 2030);
  close(r.shortfall, 62 - (38 / 14) * 6 - 40);
  assert.equal(r.state, 'look');
  assert.match(r.text, /Needs a fall of 3\.7 a year from 2024/);
  assert.match(r.text, /averaged 2\.7 over 2010 to 2024/);
  assert.doesNotMatch(r.text, /will miss|on track/i);
});

// "Achieving 43 GW by 2030 ... will require around 4.5 GW to be added each year"; onshore 27 GW needs "more than 1.8 GW"
test('CCC 2025 progress report: offshore wind 16 to 43 GW needs 4.5 GW a year, onshore 16 to 27 more than 1.8 (https://www.theccc.org.uk/publication/progress-in-reducing-emissions-2025-report-to-parliament/)', () => {
  const off = v.targetPace(data([[2024, 16]], [2030, 43]));
  close(off.required, 4.5);
  assert.ok(Math.abs(v.targetPace(data([[2024, 16]], [2030, 27])).required - 1.8333) < 1e-3);
  assert.equal(off.observed, null); assert.equal(off.state, 'cannot-tell'); assert.match(off.text, /4\.5/);
});

test('compound on request: 100 to 121 in two years is 10% a year, and 161.051 three years on needs the same', () => {
  const r = v.targetPace(data([[2020, 100], [2022, 121]], [2025, 161.051]), { path: 'compound', window: [2020, 2022] });
  close(r.observed, 0.1); close(r.required, 0.1);
  assert.equal(r.shortfall, null, 'a 2-year window cannot carry 3 years');
  assert.equal(r.continued.t, 2024);
  assert.equal(r.state, 'quiet'); assert.match(r.text, /10%/); assert.match(r.text, /compound/);
  const long = v.targetPace(data([[2019, 100 / 1.1], [2022, 121]], [2025, 161.051]), { path: 'compound' });
  close(long.shortfall, 0);
});

test('compound is refused when any value is at or below zero, naming it', () => {
  for (const [d, where] of [[data([[1, 0], [2, 3]], [3, 9]), /actual row 1/], [data([[1, 1], [2, 3]], [3, 0]), /target/], [data([[1, 1], [2, 3]], [4, 9], [{ t: 3, value: -1 }]), /milestone row 1/]])
    assert.throws(() => v.targetPace(d, { path: 'compound' }), (e) => where.test(e.message) && /above 0/.test(e.message));
});

test('targets above today and at zero', () => {
  const up = v.targetPace(data([[2022, 10], [2024, 20]], [2026, 50]));
  close(up.required, 15); close(up.shortfall, 20); assert.match(up.text, /Needs a rise of 15/);
  const zero = v.targetPace(data([[2020, 30], [2024, 10]], [2025, 0]));
  close(zero.required, -10); close(zero.shortfall, 5);
});

test('a target already reached, and a pace running the other way', () => {
  const met = v.targetPace(data([[2020, 30], [2024, 8]], [2030, 10]));
  assert.equal(met.state, 'quiet'); assert.equal(met.shortfall, null); assert.match(met.text, /reached/);
  const away = v.targetPace(data([[2020, 30], [2024, 34]], [2027, 10], undefined), { good: 'down' });
  assert.equal(away.state, 'look'); assert.match(away.text, /the other way/); close(away.shortfall, 27);
});

test('a window too short to reach the deadline draws no further and states no shortfall', () => {
  const r = v.targetPace(fall, { window: [2017, 2024] });
  assert.equal(r.continued.t, 2030, '7 years cover the 6 left');
  const short = v.targetPace(data([[2022, 70], [2024, 62]], [2030, 40]));
  assert.equal(short.continued.t, 2026); assert.equal(short.shortfall, null); assert.match(short.text, /too short/);
});

test('an expected newer actual that is missing makes it cannot-tell', () => {
  const r = v.targetPace(fall, { expected: 2026 });
  assert.equal(r.state, 'cannot-tell'); assert.match(r.text, /2024.*2026/);
});

test('at the deadline there is no pace left to need', () => {
  const r = v.targetPace(data([[2020, 30], [2025, 12]], [2025, 10]));
  assert.equal(r.required, null); close(r.shortfall, 2); assert.equal(r.state, 'look');
});

test('milestones are judged only once their date has passed', () => {
  const r = v.targetPace({ ...fall, milestones: [{ t: 2017, value: 75 }, { t: 2027, value: 50 }] });
  assert.deepEqual(r.milestones.map((m) => m.status), ['missed by 5', 'not yet due']);
});

test('bad input is refused, naming the row and the reason', () => {
  const bad = (d, why, o) => assert.throws(() => v.targetPace(d, o), why);
  bad(data([[2020, 1], [2020, 2]], [2030, 5]), /actual row 2: repeats/);
  bad(data([[2020, 1], [2021, NaN]], [2030, 5]), /actual row 2: value/);
  bad(data([[2020, 1], [2031, 2]], [2030, 5]), /actual row 2: .*deadline/);
  bad(data([[2020, 1], [2021, null], [2022, 3]], [2030, 5]), /window: no actual at 2021/, { window: [2021, 2022] });
  bad(data([[2020, 1], [2021, 2]], [2030, 5]), /window: .*before/, { window: [2021, 2020] });
  bad(data([[2020, 5]], [2030, 5]), /good/);
  bad(data([[2020, 5]], [2030, 6]), /path/, { path: 'log' });
  bad(data([[2020, null]], [2030, 5]), /at least one/);
});

test('the shortfall is dimensioned in the drawing, the finding leads, and nothing is joined across a gap', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(() => document.body.append(atelierViz.targetPath({ values: [{ t: 2010, value: 100 }, { t: 2015, value: null }, { t: 2024, value: 62 }], target: { t: 2030, value: 40 } }, { title: 'Emissions', unit: 'Mt' })));
    assert.match(await page.locator('.viz__finding').innerText(), /Look.*Needs a fall of 3\.7 Mt a year/);
    assert.equal(await page.locator('.target-path__dim-text').textContent(), '5.71 Mt short');
    assert.equal((await page.locator('.target-path__actual').getAttribute('d')).match(/M/g).length, 2);
    assert.equal(await page.locator('.target-path__continued').count(), 1);
    assert.deepEqual((await page.locator('.viz__finding .target-path__n').allTextContents()).slice(0, 2), ['3.7 Mt', '40 Mt']);
    assert.deepEqual(await page.locator('.viz-frame__x > span').allTextContents(), ['2010', '2024', '2030']);
  } finally { await browser.close(); }
});

test('with no shortfall to draw, the gutter says why in words', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(() => document.body.append(atelierViz.targetPath({ values: [{ t: 2022, value: 70 }, { t: 2024, value: 62 }], target: { t: 2030, value: 40 } })));
    assert.equal(await page.locator('.target-path__why').textContent(), 'window too short for 2030');
    assert.equal(await page.locator('.target-path__dim').count(), 0);
  } finally { await browser.close(); }
});

test('a day is a day: paces use the real fraction of the year, leap years included', () => {
  const perYear = (a, b) => v.targetPace(data([[a, 0], [b, 1]], ['2030', 5000])).observed;
  for (const [a, b] of [['2025-02-28', '2025-03-01'], ['2025-03-15', '2025-03-16'], ['2025-12-31', '2026-01-01']]) assert.ok(Math.abs(perYear(a, b) - 365) < 1e-6, `${a} to ${b}: ${perYear(a, b)}`);
  for (const [a, b] of [['2024-02-28', '2024-02-29'], ['2024-02-29', '2024-03-01']]) assert.ok(Math.abs(perYear(a, b) - 366) < 1e-6, `${a} to ${b}: ${perYear(a, b)}`);
  close(perYear('2025', '2026'), 1);
  close(perYear('2024-01', '2025-01'), 1);
});

test('a month without a day means its first day', () => {
  const at = (t) => v.targetPace(data([[t, 1]], ['2030', 5])).latest.at;
  assert.equal(at('2025-03'), at('2025-03-01'));
  assert.equal(at('2025'), 2025);
  assert.equal(at('2025-01'), 2025);
});

test('a date that does not exist is refused by name', () => {
  for (const t of ['2025-02-30', '2025-02-29', '2025-04-31', '2025-13', '2025-00-01']) {
    assert.throws(() => v.targetPace(data([[t, 1]], ['2030', 5])), (e) => e instanceof TypeError && e.message.includes(t), t);
  }
  assert.ok(v.targetPace(data([['2024-02-29', 1]], ['2030', 5])));
});

/* where a value belongs is worked out from the axis labels as drawn, never from the piece's own scale */
test('the drawn marks sit where their values are on the drawn axes', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.css', './target-path.css']) await page.addStyleTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    for (const file of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    const off = await page.evaluate(() => {
      const fig = atelierViz.targetPath({ values: [{ t: 2010, value: 100 }, { t: 2017, value: 80 }, { t: 2024, value: 62 }], target: { t: 2030, value: 40 }, milestones: [{ t: 2027, value: 50 }] });
      document.body.append(fig);
      const all = (sel) => [...fig.querySelectorAll(sel)];
      const box = (el) => el.getBoundingClientRect();
      const mid = (el) => { const b = box(el); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const axis = (pairs) => { const [[a, pa], [b, pb]] = [pairs[0], pairs.at(-1)]; return (value) => pa + ((value - a) / (b - a)) * (pb - pa); };
      const X = axis(all('.viz-frame__x > span').map((s) => [Number(s.textContent), s.classList.contains('is-first') ? box(s).left : s.classList.contains('is-last') ? box(s).right : mid(s)[0]]));
      const Y = axis(all('.viz-frame__y > span').map((s) => [parseFloat(s.textContent), mid(s)[1]]));
      const vertices = (sel) => {
        const path = fig.querySelector(sel), ctm = path.getScreenCTM();
        // the h0 after a first point adds no vertex of its own
        return path.getAttribute('d').replace(/h0/g, '').match(/[ML][^ML]+/g).map((part) => {
          const p = new DOMPoint(...part.slice(1).trim().split(' ').map(Number)).matrixTransform(ctm);
          return [p.x, p.y];
        });
      };
      const out = [];
      const at = (name, [x, y], t, value) => { if (Math.hypot(x - X(t), y - Y(value)) > 1.5) out.push(`${name} at ${t}: ${Math.round(x - X(t))}, ${Math.round(y - Y(value))} px off`); };
      const actual = [[2010, 100], [2017, 80], [2024, 62]];
      const continued = 62 - (38 / 14) * 6;
      all('.target-path__dot').forEach((dot, i) => at('dot', mid(dot), ...actual[i]));
      vertices('.target-path__actual').forEach((point, i) => at('actual line', point, ...actual[i]));
      for (const [cls, end] of [['required', 40], ['continued', continued]]) {
        const points = vertices(`.target-path__${cls}`);
        at(`${cls} start`, points[0], 2024, 62);
        at(`${cls} end`, points.at(-1), 2030, end);
      }
      at('target', mid(fig.querySelector('.target-path__goal')), 2030, 40);
      at('milestone', mid(fig.querySelector('.target-path__milestone')), 2027, 50);
      const marks = fig.querySelector('.target-path__dim > path'), b = marks.getBBox(), m = marks.getScreenCTM();
      const [top, bottom] = [b.y, b.y + b.height].map((y) => new DOMPoint(b.x, y).matrixTransform(m).y);
      if (Math.abs(top - Y(continued)) > 1.5 || Math.abs(bottom - Y(40)) > 1.5) out.push(`dimension spans ${Math.round(top - Y(continued))}, ${Math.round(bottom - Y(40))} px off`);
      return out;
    });
    assert.deepEqual(off, []);
  } finally { await browser.close(); }
});

test('small differences are not rounded away: values, end value, gap and ticks', async () => {
  const fine = v.targetPace(data([[2023, 1], [2025, 1.004]], [2027, 1.01]));
  assert.match(fine.text, /from 2025 to reach 1\.01 by 2027/);
  assert.match(fine.text, /would end at 1\.008, 0\.002 short/);
  const big = v.targetPace(data([[2023, 999.8], [2025, 1000.2]], [2027, 1001]));
  assert.match(big.text, /would end at 1,000\.6, 0\.4 short/);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(() => document.body.append(atelierViz.targetPath({ values: [{ t: 2023, value: 1 }, { t: 2025, value: 1.004 }], target: { t: 2027, value: 1.01 } })));
    const ticks = await page.locator('.viz-frame__y > span').allTextContents();
    assert.equal(new Set(ticks).size, ticks.length, ticks.join());
    assert.match(await page.locator('.viz__key').innerText(), /Target 1\.01 by 2027/);
    assert.equal(await page.locator('.target-path__dim-text').textContent(), '0.002 short');
  } finally { await browser.close(); }
});

/* a window carries forward by its calendar span: months and days, never a count of days */
const carried = (from, to, deadline, options) => v.targetPace(data([[from, 66.1], [to, 68.9]], [deadline, 75]), options);

test('two years back carries two years forward, though 29 February makes the second pair a day longer', () => {
  const r = carried('2024-09', '2026-09', '2028-09', { unit: '%' });
  assert.equal(r.continued.whole, true); assert.equal(r.continued.t, '2028-09');
  assert.match(r.text, /would end at 71\.7%, 3\.3 pts short/);
});

test('a span across a leap year, and month ends, carry by the calendar', () => {
  assert.equal(carried('2024-03-01', '2025-03-01', '2028-03-01').continued.whole, false, 'one year cannot carry three');
  assert.equal(carried('2026-03-01', '2027-03-01', '2028-03-01').continued.whole, true, '365 days carry 366');
  assert.equal(carried('2024-02-29', '2026-02-28', '2028-02-29').continued.whole, true, 'month end to month end');
  assert.equal(carried('2024-12-31', '2025-01-31', '2025-02-28').continued.whole, true, '31 January plus one month');
  assert.equal(carried('2025-01-31', '2025-02-28', '2025-03-31').continued.whole, true, 'the end of February plus one month');
  assert.equal(carried('2025-03-01', '2025-03-15', '2025-03-29').continued.whole, true);
  assert.equal(carried('2025-03-01', '2025-03-15', '2025-03-30').continued.whole, false, 'a day window is counted in days');
});

test('a window one month short of the time left is still refused', () => {
  const r = carried('2024-10', '2026-09', '2028-09');
  assert.equal(r.continued.whole, false); assert.equal(r.shortfall, null); assert.match(r.text, /too short/);
  assert.equal(r.continued.t, 2028.58, '1 August 2028: 23 months on, one short');
});

test('a window without an end runs to the newest actual; anything else that is not [from, to] is refused', () => {
  const r = v.targetPace(fall, { window: [2017] });
  assert.deepEqual(r.window.map((p) => p.t), [2017, 2024]);
  assert.deepEqual(v.targetPace(fall, { window: [2017, null] }).window.map((p) => p.t), [2017, 2024]);
  for (const window of [[], [undefined, 2024], 2017, [2010, 2017, 2024]]) {
    assert.throws(() => v.targetPace(fall, { window }), (e) => e instanceof TypeError && /window.*\[from, to\]/.test(e.message), JSON.stringify(window));
  }
});

test('a difference between percentages is in points, in the finding, the dimension, milestones and the table', async () => {
  const d = data([[2020, 60], [2024, 66]], [2028, 80], [{ t: 2024, value: 70 }]);
  const r = v.targetPace(d, { unit: '%' });
  assert.match(r.text, /Needs a rise of 3\.5 pts a year/); assert.match(r.text, /would end at 72%, 8 pts short/);
  assert.equal(r.milestones[0].status, 'missed by 4 pts');
  assert.match(v.targetPace(data([[2020, 70], [2028, 77]], [2028, 80]), { unit: '%' }).text, /the actual is 77%, 3 pts short of the target 80%/);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate((d) => document.body.append(atelierViz.targetPath(d, { unit: '%' })), d);
    assert.equal(await page.locator('.target-path__dim-text').textContent(), '8 pts short');
    assert.match(await page.locator('.viz__data').textContent(), /missed by 4 pts/);
    assert.equal((await page.locator('.viz__finding .target-path__n').allTextContents()).includes('8 pts'), true);
  } finally { await browser.close(); }
});

test('formatDate prints every date, from the t the caller passed, and never splits its words', async () => {
  const d = data([['2024-09', 66], ['2025-09', 67]], ['2030-09', 80], [{ t: '2025-03', value: 66 }]);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './target-path.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    const [markup, plain, same] = await page.evaluate((d) => {
      const month = (t) => `${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[t.slice(5, 7) - 1]} ${t.slice(0, 4)}`;
      const options = { unit: '%', expected: '2026-09' };
      document.body.append(atelierViz.targetPath(d, { ...options, formatDate: month }));
      document.querySelector('.target-path__dot').dispatchEvent(new Event('pointerenter'));
      const same = (formatDate) => atelierViz.targetPath(d, { ...options, formatDate }).outerHTML.replace(/viz-[a-z]+-\d+/g, 'id').replace(/<div class="viz-frame__x".*?<\/div>/, '') // a formatter may thin the axis, and is given a date for where a short line stops
        .replace(/>(2026\.67|2026-09)<\/th>/, '>stop</th>');
      return [document.body.innerHTML, same(), same((t) => t)];
    }, d);
    assert.equal(same, plain, 'a formatter that returns t changes no words');
    assert.doesNotMatch(markup, /\d{4}-\d\d/, 'finding, as of, label, axis, key, tooltip, note and table');
    for (const piece of ['as of Sep\u00a02025', 'Sep\u00a02026 was expected', 'from Sep\u00a02025', 'by Sep\u00a02030', 'over Sep\u00a02024 to Sep\u00a02025', 'no actual at Mar\u00a02025', 'for Sep\u00a02030', 'Sep\u00a02026</']) {
      assert.ok(markup.replace(/&nbsp;/g, '\u00a0').includes(piece), piece);
    }
  } finally { await browser.close(); }
});
