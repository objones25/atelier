// Run: node --test plugin/skills/evidence/pieces/forecast-record/forecast-record.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await import(f);
const v = globalThis.atelierViz;
const close = (a, b, say) => assert.ok(a !== null && a !== undefined && Math.abs(a - b) < 1e-9, `${say ?? ''} expected ${b}, got ${a}`);

const actuals = [10, 12, 11, 15, 14, 18].map((value, i) => ({ t: i + 1, value }));
const f = (issued, target, value) => ({ issued, target, value, horizon: target - issued === 1 ? 'one ahead' : 'two ahead' });
const forecasts = [f(1, 2, 11), f(1, 3, 12), f(2, 3, 13), f(2, 4, 13), f(3, 4, 12), f(3, 5, 12), f(5, 6, 15), f(5, 7, 16)];

test('a hand table with several issue dates: mean error, mean absolute error and n per horizon, beside the last value known at issue', () => {
  const { horizons: [one, two], state } = v.forecastScores({ actuals, forecasts });
  assert.equal(one.horizon, 'one ahead');
  assert.equal(one.n, 4); close(one.meanError, 1.25); close(one.meanAbsError, 2.25);
  assert.equal(one.naiveN, 4); close(one.naiveMeanError, 2.25); close(one.naiveMeanAbsError, 2.75);
  assert.equal(two.n, 3); assert.equal(two.pending, 1); close(two.meanError, 1); close(two.meanAbsError, 5 / 3);
  close(two.naiveMeanAbsError, 7 / 3);
  assert.equal(state, 'info');
});

test('the naive forecast uses only what was published by the issue date', () => {
  const late = actuals.map((a) => ({ ...a, published: a.t + 1 }));
  const { rows } = v.forecastScores({ actuals: late, forecasts });
  assert.equal(rows[0].naive, null, 'nothing was published by period 1');
  assert.equal(rows[2].naive, 10);
});

// outturn minus forecast, https://obr.uk/forecast-evaluation-report-june-2026/ table 3.2 (the five-year column was a scenario)
test('OBR table 3.2, real GDP growth 2024-25: differences +0.3 one year ahead and -0.6 two years ahead (https://obr.uk/forecast-evaluation-report-june-2026/)', () => {
  const { rows, horizons, state } = v.forecastScores({
    actuals: [{ t: '2025-03', value: 1.5, published: '2026-06' }],
    forecasts: [
      { issued: '2023-03', target: '2025-03', value: 2.1, horizon: '2 years ahead' },
      { issued: '2024-03', target: '2025-03', value: 1.2, horizon: '1 year ahead' },
    ],
  });
  close(rows[0].error, -0.6); close(rows[1].error, 0.3);
  assert.deepEqual(horizons.map((h) => [h.horizon, h.n]), [['1 year ahead', 1], ['2 years ahead', 1]]);
  assert.equal(state, 'cannot-tell', 'one outcome per horizon is too few for a mean');
});

// guide +/- 2% and reported revenue, $bn:
// https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2026 and the four releases before it
test('NVIDIA revenue guidance: errors 1.1, 1.7, 3.0, 3.1 and none inside the band; the open quarter is not yet known (https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2026)', () => {
  const guide = [43, 45, 54, 65, 78].map((value, i) => ({ issued: i, target: i + 1, value, lo: value * 0.98, hi: value * 1.02, horizon: 'next quarter' }));
  const { rows, horizons: [h] } = v.forecastScores({ actuals: [44.1, 46.7, 57, 68.1].map((value, i) => ({ t: i + 1, value })), forecasts: guide });
  [1.1, 1.7, 3, 3.1].forEach((e, i) => close(rows[i].error, e));
  assert.equal(rows[4].error, null);
  assert.equal(h.n, 4); assert.equal(h.pending, 1); assert.equal(h.ranged, 4); assert.equal(h.inside, 0); close(h.meanError, 2.225);
});

test('a range without a point is scored at its midpoint; an outcome on an end is inside', () => {
  const { rows, horizons: [h], note } = v.forecastScores({ actuals: [{ t: 2, value: 8 }, { t: 3, value: 20 }], forecasts: [
    { issued: 1, target: 2, lo: 4, hi: 8, horizon: 'a' }, { issued: 2, target: 3, lo: 4, hi: 8, horizon: 'a' }] });
  assert.equal(rows[0].forecast, 6); assert.equal(rows[0].inside, true); assert.equal(rows[1].inside, false);
  assert.equal(h.inside, 1);
  assert.match(note, /midpoint/);
});

test('a horizon with nothing scored says not yet known, and nothing scored at all cannot be told', () => {
  const r = v.forecastScores({ actuals: [{ t: 1, value: 5 }, { t: 2, value: null }], forecasts: [{ issued: 1, target: 2, value: 6, horizon: 'one ahead' }] });
  assert.equal(r.horizons[0].meanError, null); assert.equal(r.horizons[0].pending, 1);
  assert.equal(r.state, 'cannot-tell'); assert.match(r.text, /not yet known/);
});

test('asOf hides later publications, and a missing expected outcome is stale', () => {
  assert.equal(v.forecastScores({ actuals, forecasts }, { asOf: 3 }).horizons[0].n, 2);
  const stale = v.forecastScores({ actuals, forecasts }, { expected: 8 });
  assert.equal(stale.state, 'cannot-tell'); assert.match(stale.text, /6.*8/);
});

test('the finding leads with the longest scored horizon in one sentence; sign, naive and the scored actual go to the note', () => {
  const { text, note, picked, horizons } = v.forecastScores({ actuals, forecasts }, { scored: 'first estimate', unit: 'k' });
  assert.equal(picked, 'two ahead');
  assert.equal(text, 'Two ahead, outcomes averaged 1.0 k above the forecast (3 scored); the typical miss was 1.7 k, against 2.3 k for repeating the last known value.');
  assert.equal(horizons[0].text, 'One ahead, outcomes averaged 1.3 k above the forecast (4 scored); the typical miss was 2.3 k, against 2.8 k for repeating the last known value.');
  assert.match(note, /outcome minus forecast/); assert.match(note, /above/); assert.match(note, /last value known at issue/); assert.match(note, /first estimate/);
  assert.doesNotMatch(text + note, /biased|tends? to/i);
});

test('a longer horizon with nothing scored is not the one led with', () => {
  const r = v.forecastScores({ actuals, forecasts: [...forecasts, { issued: 5, target: 12, value: 1, horizon: 'seven ahead' }] });
  assert.equal(r.picked, 'two ahead');
});

test('bad input is refused, naming the row and the reason', () => {
  const one = { issued: 1, target: 2, value: 11, horizon: 'a' };
  const bad = (forecasts, why, a = actuals) => assert.throws(() => v.forecastScores({ actuals: a, forecasts }), why);
  bad([{ ...one, value: NaN }], /forecast row 1: value/);
  bad([one, { ...one, target: 3, value: undefined, lo: 5, hi: 4 }], /forecast row 2: lo 5 is above hi 4/);
  bad([one, one], /forecast row 2: repeats/);
  bad([{ ...one, horizon: undefined }], /forecast row 1: .*horizon/);
  bad([{ ...one, issued: 3 }], /forecast row 1: .*after/);
  bad([{ ...one, issued: 'March' }], /forecast row 1: issued/);
  bad([{ ...one, issued: '2024-01' }], /forecast row 1: .*mix/);
  bad([one], /actual row 2: repeats/, [{ t: 1, value: 1 }, { t: 1, value: 2 }]);
  bad([], /at least one/);
});

test('beyond the cap, whole issue dates are thinned, the latest is kept and the hidden count is given', () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({ issuedAt: Math.floor(i / 2), i }));
  const { drawn, hidden } = v.forecastThin(rows, 20);
  assert.ok(drawn.length <= 20 && drawn.length >= 10);
  assert.equal(hidden, 100 - drawn.length);
  assert.ok(drawn.some((r) => r.issuedAt === 49));
  for (const r of drawn) assert.equal(drawn.filter((d) => d.issuedAt === r.issuedAt).length, 2);
  assert.equal(v.forecastThin(rows.map((r) => ({ ...r, issuedAt: 0 })), 20).drawn.length, 20, 'one huge issue is still capped');
  assert.equal(v.forecastThin(rows.slice(0, 5), 20).hidden, 0);
});

test('one horizon is drawn at a time; a date steps the outcome only as far as it was known, then the miss', async () => {
  const browser = await chromium.launch();
  try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      await page.setContent('<!doctype html><style>:root{--dur-3:200ms;--dur-4:400ms}</style><body></body>');
      await page.addStyleTag({ path: fileURLToPath(new URL('./forecast-record.css', import.meta.url)) });
      for (const file of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
      await page.evaluate(([actuals, forecasts]) => document.body.append(atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x', max: 2 })), [actuals, forecasts]);
      const points = (sel) => page.locator(sel).evaluate((p) => (p.getAttribute('d').match(/[ML]/g) || []).length);
      const dots = page.locator('.forecast-record__dot'), misses = page.locator('.forecast-record__miss');
      const finding = page.locator('.viz__finding');
      assert.match(await finding.innerText(), /^Two ahead/);
      assert.match(await page.locator('figure').innerText(), /2 of 4 forecasts at this horizon are not drawn/);
      assert.equal(await dots.count(), 2);
      assert.equal(await points('.forecast-record__actual'), 6);

      await page.getByRole('radio', { name: 'one ahead' }).check();
      assert.match(await finding.innerText(), /^One ahead/);
      assert.equal(await finding.count(), 1);
      await page.getByRole('radio', { name: 'two ahead' }).check();

      const slider = page.locator('input[type=range]'), all = page.getByRole('button', { name: 'All dates' });
      assert.equal(await all.getAttribute('aria-pressed'), 'true');
      await slider.focus();
      await page.keyboard.press('ArrowRight'); // the first press lands on the first date
      assert.match(await slider.getAttribute('aria-valuetext'), /Issued 1/);
      await page.keyboard.press('ArrowRight'); // second issue date: period 2
      assert.match(await slider.getAttribute('aria-valuetext'), /Issued 2/);
      assert.equal(await all.getAttribute('aria-pressed'), 'false');
      assert.equal(await points('.forecast-record__actual'), 2, 'the outcome stops at period 2');
      assert.equal(await misses.count(), 1);
      const opacity = Number(await page.locator('.forecast-record__later').first().evaluate((e) => getComputedStyle(e).opacity));
      assert.equal(opacity, reducedMotion === 'reduce' ? 1 : 0);
      assert.match(await page.locator('output').innerText(), /for 4: forecast 13\.0, outcome 15\.0, 2\.0 above/);

      await all.click();
      assert.equal(await points('.forecast-record__actual'), 6);
      await page.close();
    }
  } finally { await browser.close(); }
});

test('at a picked date no later forecast exists, the miss is marked as known later, ticks are bare and units stay with numbers', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.setContent('<!doctype html><body></body>');
    await page.addStyleTag({ path: fileURLToPath(new URL('./forecast-record.css', import.meta.url)) });
    for (const file of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(([actuals, forecasts]) => document.body.append(atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x', unit: 'k' })), [actuals, forecasts]);
    const dots = page.locator('.forecast-record__dot');
    assert.equal(await dots.count(), 4);
    assert.equal(await page.locator('.forecast-record__date').textContent(), '');
    const slider = page.locator('input[type=range]');
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await dots.count(), 1, 'only the forecast made on the first date');
    await page.keyboard.press('ArrowRight');
    assert.equal(await dots.count(), 2);
    assert.equal(await page.locator('.forecast-record__date').textContent(), '2');
    assert.equal(await page.locator('.forecast-record__range.is-faded, .forecast-record__miss').count(), 1);
    assert.equal(await page.locator('.forecast-record__known').textContent(), 'known later');
    assert.match(await page.locator('output').innerText(), /known later/);
    const ticks = await page.locator('.viz-frame__y > span').allTextContents();
    assert.ok(ticks.length > 1 && ticks.every((t) => /^\d+ k$/.test(t)), ticks.join());
    assert.equal(await page.locator('.viz__finding .forecast-record__n').first().evaluate((e) => getComputedStyle(e).whiteSpace), 'nowrap');
  } finally { await browser.close(); }
});

test('the figure announces the picked issue date, and null for all dates', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(([actuals, forecasts]) => {
      const fig = atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x' });
      window.seen = [];
      fig.addEventListener('forecast-record:date', (e) => window.seen.push(e.detail.issued));
      document.body.append(fig);
    }, [actuals, forecasts]);
    await page.locator('input[type=range]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'All dates' }).click();
    await page.getByRole('radio', { name: 'one ahead' }).check();
    assert.deepEqual(await page.evaluate(() => window.seen), [1, 2, null, null]);
  } finally { await browser.close(); }
});

const months = (values) => values.map((value, i) => ({ t: `2026-0${i + 1}`, value }));
const monthly = (values) => values.map((value, i) => ({ issued: `2026-0${i + 1}`, target: `2026-0${i + 2}`, value, horizon: '1 month ahead' }));

test('a forecaster low by 0.04 every time is not reported as exact: precision follows the misses', () => {
  const r = v.forecastScores({ actuals: months([1.08, 1.12, 1.16, 1.2]), forecasts: monthly([1.08, 1.12, 1.16]) });
  assert.match(r.text, /averaged 0\.040 above the forecast/);
  assert.match(r.text, /typical miss was 0\.040, against 0\.040 /);
  assert.doesNotMatch(r.text, /the same as/);
  assert.equal(r.format(1.12), '1.120');
});

test('"the same as" only when the mean error really is zero', () => {
  const say = (outcomes, made) => v.forecastScores({ actuals: months(outcomes), forecasts: monthly(made) }).text;
  assert.match(say([9, 11, 9, 10], [10, 10, 10]), /averaged the same as the forecast/);
  assert.match(say([1, 1.16, 1.08, 1.12], [1.12, 1.12, 1.12]), /averaged the same as the forecast/, 'float noise is zero');
  const tiny = say([9, 11, 9.001, 10], [10, 10, 10]);
  assert.match(tiny, /averaged less than 0\.01 above the forecast/);
  assert.doesNotMatch(tiny, /the same as/);
});

test('a date that does not exist is refused by name', () => {
  for (const t of ['2026-02-30', '2025-02-29', '2026-13']) {
    assert.throws(() => v.forecastScores({ actuals: [{ t, value: 1 }], forecasts: [{ issued: '2025-01', target: t, value: 1, horizon: 'h' }] }), (e) => e instanceof TypeError && e.message.includes(t), t);
  }
});

test('axis ticks stay distinct when the values differ in the third decimal', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(([actuals, forecasts]) => document.body.append(atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x' })), [months([1.001, 1.003, 1.004, 1.006]), monthly([1.002, 1.003, 1.005])]);
    const ticks = await page.locator('.viz-frame__y > span').allTextContents();
    assert.equal(new Set(ticks).size, ticks.length, ticks.join());
  } finally { await browser.close(); }
});

test('errors between percentages are in points; forecasts and outcomes stay in percent', async () => {
  const actuals = months([40, 42, 44, 46]), forecasts = monthly([38, 40, 42]).map((f) => ({ ...f, lo: f.value - 1, hi: f.value + 1 }));
  const r = v.forecastScores({ actuals, forecasts }, { unit: '%' });
  assert.match(r.text, /averaged 4\.0 pts above the forecast \(3 scored\); the typical miss was 4\.0 pts, against 2\.0 pts for/);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    await page.evaluate(([actuals, forecasts]) => document.body.append(atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x', unit: '%' })), [actuals, forecasts]);
    assert.deepEqual(await page.locator('.forecast-record__scores tbody td').allTextContents(), ['3', '+4.0 pts', '4.0 pts', '0 of 3', '3', '+2.0 pts', '2.0 pts', '']);
    const data = await page.locator('.viz__data tbody tr').first().locator('td, th').allTextContents();
    assert.deepEqual(data.slice(3), ['38.0%', '37.0% to 39.0%', '42.0%', '4.0 pts above', '40.0%', '2.0 pts above']);
    await page.locator('input[type=range]').focus();
    await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('output').innerText(), /forecast 38\.0%, outcome 42\.0%, 4\.0 pts above/);
  } finally { await browser.close(); }
});

test('formatDate prints every date, from the t the caller passed, and never splits its words', async () => {
  const actuals = months([40, 42, 44, 46]), forecasts = monthly([38, 40, 42]);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const file of ['../../../dataviz/assets/viz-core.js', './forecast-record.js']) await page.addScriptTag({ path: fileURLToPath(new URL(file, import.meta.url)) });
    const [plain, same] = await page.evaluate(([actuals, forecasts]) => [undefined, (t) => t].map((formatDate) => {
      const host = document.createElement('div');
      host.append(atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x', formatDate }));
      return host.innerHTML.replace(/(viz|forecast)[-a-z]*-\d+/g, '$1');
    }), [actuals, forecasts]);
    assert.equal(same, plain, 'a formatter that returns t changes nothing');
    await page.evaluate(([actuals, forecasts]) => {
      const month = (t) => `M ${t.slice(5, 7)}/${t.slice(0, 4)}`;
      document.body.append(atelierViz.forecastRecord({ actuals, forecasts }, { scored: 'x', expected: '2031-01', formatDate: month }));
    }, [actuals, forecasts]);
    await page.locator('input[type=range]').focus();
    await page.keyboard.press('ArrowRight');
    const markup = await page.evaluate(() => document.body.innerHTML);
    assert.doesNotMatch(markup, /\d{4}-\d\d/, 'finding, as of, axis, live readout, slider and table');
    for (const piece of ['as of M&nbsp;', 'M&nbsp;01/2031 was expected', 'Issued M&nbsp;', 'aria-valuetext="Issued M&nbsp;', 'for M&nbsp;']) assert.ok(markup.includes(piece), piece);
  } finally { await browser.close(); }
});

/* made Jan 2022 to Jan 2024 for three years each; all eight that can be checked were too high */
const planned = () => ({
  actuals: [104, 109, 113, 119].map((value, i) => ({ t: String(2022 + i), value, published: `${2023 + i}-02` })),
  forecasts: [[110, 125, 140], [118, 130, 145], [121, 133, 147]].flatMap((said, y) => said.map((value, k) => ({ issued: `${2022 + y}-01`, target: String(2022 + y + k), value, horizon: `${k + 1} years ahead` }))),
});

test('it opens on the longest horizon with enough outcomes, unless the caller picks one', () => {
  const r = v.forecastScores(planned());
  assert.deepEqual(r.horizons.map((h) => h.n), [3, 3, 2]);
  assert.equal(r.picked, '2 years ahead');
  const long = v.forecastScores(planned(), { horizon: '3 years ahead' });
  assert.equal(long.picked, '3 years ahead'); assert.match(long.text, /3 years ahead, outcomes averaged/);
  assert.throws(() => v.forecastScores(planned(), { horizon: '4 years ahead' }), (e) => e instanceof RangeError && /1 years ahead.*3 years ahead/.test(e.message));
});

test('when every scored forecast missed the same way, the finding says so first, with count and range', () => {
  const r = v.forecastScores(planned());
  assert.match(r.text, /^All 8 scored forecasts were too high, by 6 to 27\. 2 years ahead,/);
  assert.equal(r.state, 'info');
  for (const h of r.horizons) { assert.match(h.text, /^All 8 scored/); assert.equal(h.state, 'info', 'three outcome years stand behind the first sentence'); }
  const low = planned(); low.forecasts.forEach((f) => { f.value -= 100; });
  assert.match(v.forecastScores(low).text, /^All 8 scored forecasts were too low, by /);
});

test('an exact hit, a miss the other way, or fewer than three outcome dates says nothing about all of them', () => {
  for (const value of [104, 90]) {
    const d = planned(); d.forecasts[0].value = value;
    assert.doesNotMatch(v.forecastScores(d).text, /All \d/);
  }
  const two = planned(); two.actuals.length = 2;
  const r = v.forecastScores(two);
  assert.doesNotMatch(r.text, /All \d/, 'three forecasts, but only two outcomes among them');
  assert.equal(r.state, 'cannot-tell');
  assert.equal(r.picked, '2 years ahead', 'none has enough: the longest with an outcome');
});

test('against the last value, both misses are taken over the forecasts that have one', () => {
  const r = v.forecastScores(planned());
  const two = r.horizons.find((h) => h.horizon === '2 years ahead');
  assert.equal(two.pairedMeanAbsError, 14); // only Jan 2024 for 2025 had an earlier value: 133 said, 119 came, 104 known
  assert.match(two.text, /the typical miss was 15\.7; on the one that can be compared, it was 14\.0, against 15\.0 for repeating the last known value\.$/);
  assert.match(r.note, /smaller n .*can't be compared/);
  const none = r.horizons.find((h) => h.horizon === '3 years ahead');
  assert.equal(none.pairedMeanAbsError, null);
  assert.doesNotMatch(none.text, /compared|repeating/);
  const equal = v.forecastScores({ actuals: months([40, 42, 44, 46]), forecasts: monthly([38, 40, 42]) });
  assert.doesNotMatch(equal.text + equal.note, /compared/);
});

test('whole-number misses print their range without decimals; means keep theirs', () => {
  assert.match(v.forecastScores(planned()).text, /too high, by 6 to 27\. .*15\.7/);
  assert.match(v.forecastScores(planned(), { unit: '%' }).text, /by 6 pts to 27 pts\./);
  const half = planned(); half.forecasts[0].value += 0.5;
  assert.match(v.forecastScores(half).text, /by 6\.5 to 27\.0\./);
});

test('a later period published before the forecast was made is not the last value known for an earlier one', () => {
  // 2022 is published late, after 2023 already is
  const actuals = [{ t: '2021', value: 10, published: '2022-02' }, { t: '2022', value: 20, published: '2024-06' }, { t: '2023', value: 99, published: '2024-01' }];
  const r = v.forecastScores({ actuals, forecasts: [{ issued: '2024-02', target: '2022', value: 18, horizon: 'late' }] });
  assert.equal(r.rows[0].naive, 10);
});
