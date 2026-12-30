// Run: node --test plugin/skills/evidence/pieces/season-envelope/season-envelope.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const FILES = ['../../../dataviz/assets/viz-core.js', './season-envelope.js'];
for (const f of FILES) await import(f);
const v = globalThis.atelierViz;

const PAST = [412, 398, 455, 430, 401, 477, 389, 420, 444, 415, 436, 408];
// 4 January is always in ISO week 1
const week1 = (values, current, from = 2014) => [
  ...values.map((value, i) => ({ date: `${from + i}-01-04`, value })),
  { date: `${from + values.length}-01-04`, value: current },
];

test('quantiles match Python statistics.quantiles(method="inclusive") (independent implementation: https://docs.python.org/3/library/statistics.html#statistics.quantiles)', () => {
  const q = v.seasonStats(week1(PAST, 420)).slots[0].q;
  const want = [398.3, 406.25, 417.5, 437.99999999999994, 453.90000000000003];
  [q.p10, q.p25, q.p50, q.p75, q.p90].forEach((x, i) => assert.ok(Math.abs(x - want[i]) < 1e-9, `${x} vs ${want[i]}`));
});

test('the current year is left out of the reference', () => {
  const r = v.seasonStats(week1(PAST, 9999));
  assert.equal(r.slots[0].past.length, 12);
  assert.ok(r.slots[0].q.p90 < 500);
  assert.deepEqual(r.reference, [2014, 2025]);
});

test('rank counts the current year, names the near end, and says joint for ties', () => {
  const rank = (x) => v.seasonStats(week1(PAST, x)).text;
  assert.match(rank(500), /highest of 13 years/);
  assert.match(rank(460), /2nd highest of 13 years/);
  assert.match(rank(477), /joint highest of 13 years/);
  assert.match(rank(380), /lowest of 13 years/);
  assert.match(rank(399), /3rd lowest of 13 years/);
  assert.match(rank(417), /7th highest of 13 years/); // six above and six below: named from the top
  for (const x of [500, 477, 420, 380]) assert.doesNotMatch(rank(x), /record|unusual/i);
});

test('outside the middle 80% is flagged, inside is quiet', () => {
  assert.equal(v.seasonStats(week1(PAST, 500)).state, 'look');
  assert.equal(v.seasonStats(week1(PAST, 420)).state, 'quiet');
  const low = v.seasonStats(week1(PAST, 380));
  assert.equal(low.state, 'look');
  assert.match(low.text, /Below the middle 80%/);
});

test('fewer than 10 past years: no bands, cannot tell', () => {
  const nine = v.seasonStats(week1(PAST.slice(0, 9), 500));
  assert.equal(nine.slots[0].q, null);
  assert.equal(nine.state, 'cannot-tell');
  assert.match(nine.text, /9 past years.*10/);
  assert.ok(v.seasonStats(week1(PAST.slice(0, 10), 500)).slots[0].q);
});

test('a stale source and a missing latest value cannot tell', () => {
  assert.equal(v.seasonStats(week1(PAST, 420), { stale: true }).state, 'cannot-tell');
  assert.equal(v.seasonStats(week1(PAST, null)).state, 'cannot-tell');
});

test("week 53: a past year's is not used, the current year's is compared with week 52", () => {
  // 2020 and 2026 both have an ISO week 53 (31 December)
  const rows = [];
  for (let y = 2014; y <= 2026; y++) rows.push({ date: `${y}-12-24`, value: y });
  rows.push({ date: '2020-12-31', value: -1 }, { date: '2026-12-31', value: 3000 });
  const r = v.seasonStats(rows);
  assert.equal(r.slots.length, 53);
  assert.equal(r.latest, 52);
  assert.equal(r.slots[52].label, 'week 53');
  assert.deepEqual(r.slots[52].past, r.slots[51].past);
  assert.ok(r.slots[51].past.every((p) => p.value > 0));
});

test("29 February: a past year's is not used, the current year's is compared with 28 February", () => {
  const rows = [];
  for (let y = 2013; y <= 2024; y++) rows.push({ date: `${y}-02-28`, value: y });
  rows.push({ date: '2016-02-29', value: -1 }, { date: '2024-02-29', value: 3000 });
  const r = v.seasonStats(rows, { period: 'day' });
  assert.equal(r.slots.length, 366);
  assert.equal(r.slots[r.latest].label, '29 Feb');
  assert.deepEqual(r.slots[r.latest].past, r.slots[r.latest - 1].past);
  assert.ok(r.slots[r.latest].past.every((p) => p.value > 0));
  assert.equal(v.seasonStats(rows.filter((x) => !x.date.startsWith('2024')), { period: 'day' }).slots.length, 365);
});

test('values that differ only past the second decimal stay readable', () => {
  const r = v.seasonStats(week1(PAST.map((x) => 1 + x / 100000), 1.0042));
  assert.match(r.text, /1\.0042/);
  assert.match(r.text, /median 1\.00418/);
});

test('bad input is refused with the row and the reason', () => {
  assert.throws(() => v.seasonStats([{ date: '2024-02-30', value: 1 }]), /row 1.*date/);
  assert.throws(() => v.seasonStats([{ date: '2024-01-01', value: '3' }]), /row 1.*value/);
  assert.throws(() => v.seasonStats([{ date: '2024-01-01', value: 1 }, { date: '2024-01-03', value: 2 }]), /row 2.*week 1/);
  assert.throws(() => v.seasonStats(week1(PAST, 1), { period: 'month' }), /period/);
});

test('figure: the staff has one dot per past year and follows the keyboard from the latest point', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const data = [];
    for (let y = 2014; y <= 2026; y++) for (let w = 0; w < (y === 2026 ? 30 : 52); w++) data.push({ date: new Date(Date.UTC(y, 0, 4 + 7 * w)).toISOString().slice(0, 10), value: 100 + y - 2014 + w });
    await page.evaluate((rows) => document.body.append(atelierViz.seasonEnvelope(rows)), data);
    assert.equal(await page.locator('.season-envelope__dot').count(), 12);
    const slider = page.locator('[role=slider]');
    assert.equal(await slider.getAttribute('aria-valuenow'), '29');
    await slider.focus();
    assert.equal(await slider.getAttribute('aria-valuenow'), '29');
    await page.keyboard.press('ArrowRight');
    assert.match(await slider.getAttribute('aria-valuetext'), /week 31/);
    await slider.blur();
    assert.match(await page.locator('.season-envelope__staff-note').textContent(), /week 30/);
  } finally { await browser.close(); }
});

test('staff dots sit at their true heights, one per past year, moved only sideways so none overlap', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    // ties and near-ties, so dots have to be moved
    const past = [40, 40, 40, 40.2, 41, 41, 44, 47, 47, 47.1, 50, 54, 54, 61, 70];
    await page.evaluate((rows) => document.body.append(atelierViz.seasonEnvelope(rows)), week1(past, 30, 2011));
    const seen = await page.evaluate(() => {
      // the plot's own scale, read back from its gridlines and tick names
      const at = [...document.querySelectorAll('.viz-frame__grid')].map((l) => +l.getAttribute('y1'));
      const value = [...document.querySelectorAll('.viz-frame__y > span')].map((t) => parseFloat(t.textContent));
      const dots = [...document.querySelectorAll('.season-envelope__dot')].map((d) => ({ year: +d.dataset.year, x: +d.getAttribute('cx'), y: +d.getAttribute('cy'), r: +d.getAttribute('r') }));
      return { at, value, dots };
    });
    const y = (x) => seen.at[0] + ((x - seen.value[0]) / (seen.value.at(-1) - seen.value[0])) * (seen.at.at(-1) - seen.at[0]);
    assert.deepEqual(seen.dots.map((d) => d.year).sort(), past.map((_, i) => 2011 + i));
    for (const d of seen.dots) assert.ok(Math.abs(d.y - y(past[d.year - 2011])) < 0.01, `${d.year} is at ${d.y}, the plot puts ${past[d.year - 2011]} at ${y(past[d.year - 2011])}`);
    for (const [i, a] of seen.dots.entries()) {
      assert.ok(a.x - a.r > 0, `${a.year} is not right of the staff`);
      for (const b of seen.dots.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `${a.year} overlaps ${b.year}`);
    }
  } finally { await browser.close(); }
});

const open = async (data, run, media) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    if (media) await page.emulateMedia(media);
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './season-envelope.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((rows) => document.body.append(atelierViz.seasonEnvelope(rows)), data);
    return await page.evaluate(run);
  } finally { await browser.close(); }
};

test("bands, median and this year's line sit where the axis ticks say their values are", async () => {
  // every week of year k is 100 + 10k, so each quantile is flat across the season; this year climbs
  const data = [];
  for (let y = 2014; y <= 2026; y++) for (let w = 0; w < (y === 2026 ? 30 : 52); w++) data.push({ date: new Date(Date.UTC(y, 0, 4 + 7 * w)).toISOString().slice(0, 10), value: y === 2026 ? 100 + 3 * w : 100 + 10 * (y - 2014) });
  const r = await open(data, () => {
    const points = (sel) => { const path = document.querySelector(sel); return [...path.getAttribute('d').matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => new DOMPoint(+m[1], +m[2]).matrixTransform(path.getScreenCTM())).map((p) => [p.x, p.y]); };
    const mid = (e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
    return {
      ticks: [...document.querySelectorAll('.viz-frame__y > span')].map((t) => ({ v: parseFloat(t.textContent), y: mid(t).y })),
      outer: points('.season-envelope__outer'), inner: points('.season-envelope__inner'), median: points('.season-envelope__median'), current: points('.season-envelope__current'), now: mid(document.querySelector('.season-envelope__now')),
    };
  });
  const [a, b] = [r.ticks[0], r.ticks.at(-1)];
  const at = (value) => a.y + ((value - a.v) / (b.v - a.v)) * (b.y - a.y);
  const close = (y, value, what) => assert.ok(Math.abs(y - at(value)) < 1, `${what} drawn at ${y}, ${value} belongs at ${at(value)}`);
  // past values 100 to 210 in steps of 10
  for (const [name, lo, hi] of [['outer', 111, 199], ['inner', 127.5, 182.5]]) {
    assert.equal(r[name].length, 104);
    r[name].forEach(([, y], i) => close(y, i < 52 ? hi : lo, `${name} band`));
  }
  for (const [, y] of r.median) close(y, 155, 'median');
  assert.equal(r.current.length, 30);
  r.current.forEach(([, y], w) => close(y, 100 + 3 * w, `week ${w + 1}`));
  close(r.now.y, 187, 'the latest point');
  const step = (r.median.at(-1)[0] - r.median[0][0]) / 51;
  r.current.forEach(([x], w) => assert.ok(Math.abs(x - (r.median[0][0] + w * step)) < 1, `week ${w + 1} at x ${x}`));
  assert.ok(Math.abs(r.now.x - r.current.at(-1)[0]) < 1);
});

test('forced colours: the two bands, and their legend swatches, stay different', async () => {
  const r = await open(week1(PAST, 420).flatMap((r) => [r, { date: r.date.replace('01-04', '01-11'), value: r.value }]), () => {
    const style = (sel, prop) => getComputedStyle(document.querySelector(sel))[prop];
    return {
      lines: ['outer', 'inner'].map((k) => `${style(`.season-envelope__${k}`, 'fill')} ${style(`.season-envelope__${k}`, 'strokeDasharray')}`),
      keys: ['outer', 'inner'].map((k) => `${style(`.season-envelope__swatch--${k}`, 'backgroundColor')} ${style(`.season-envelope__swatch--${k}`, 'borderTopStyle')}`),
      dash: style('.season-envelope__outer', 'strokeDasharray'), border: style('.season-envelope__swatch--outer', 'borderTopStyle'),
    };
  }, { forcedColors: 'active' });
  assert.notEqual(r.lines[0], r.lines[1]);
  assert.notEqual(r.keys[0], r.keys[1]);
  assert.equal(r.dash === 'none' ? 'solid' : 'dotted', r.border, 'the swatch is drawn like its band');
});

test('the legend lists only what is drawn, and the week 53 rule shows only where a week 53 exists', async () => {
  const seen = () => ({ key: [...document.querySelectorAll('.season-envelope__key li')].map((li) => li.textContent), rule: document.querySelector('.season-envelope__rule').textContent });
  const short = await open(week1(PAST.slice(0, 3), 420), seen);
  assert.deepEqual(short.key, ['2017', 'one dot per past year']);
  assert.equal(short.rule, 'Past years: 2014 to 2016.');
  const full = await open([...week1(PAST, 420), { date: '2020-12-31', value: 1 }], seen);
  assert.match(full.rule, /week 53 is not used/);
  // weekly rows, so the bands and median are drawn
  const two = week1(PAST, 420).flatMap((r) => [r, { date: r.date.replace('01-04', '01-11'), value: r.value }]);
  assert.deepEqual((await open(two, seen)).key, ['2026', 'median of past years', 'middle half', 'middle 80%', 'one dot per past year']);
});
