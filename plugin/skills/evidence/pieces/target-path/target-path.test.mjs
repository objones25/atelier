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
