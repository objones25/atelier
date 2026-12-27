// Run: node --test plugin/skills/evidence/pieces/cohort-grid/cohort-grid.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const SRC = ['../../../dataviz/assets/viz-core.js', './cohort-grid.js'];
for (const f of SRC) await import(f);
const v = globalThis.atelierViz;

const OPT = { period: 'day', measure: 'on' };
const MIX = [
  { start: '2026-03-01', size: 1000, retained: [1000, 500] },
  { start: '2026-03-02', size: 500, retained: [500, 400] },
  { start: '2026-03-03', size: 700, retained: [700, { value: 10, incomplete: true }] },
];

test('pooled 60% from the inputs on https://docs.mixpanel.com/docs/reports/retention (the page prints 56% by its own weighting)', () => {
  const t = v.cohortTable(MIX, OPT);
  assert.deepEqual(t.averages[1], { share: 0.6, n: 2 });
  assert.equal(t.rows[2].cells[1].state, 'so-far');
  assert.equal(v.cohortTable(MIX, { ...OPT, average: 'simple' }).averages[1].share, (0.5 + 0.8) / 2);
});

// hand table: day 2 has one complete cohort, one gap and one unfinished cell
const RAGGED = [
  { start: '2026-03-01', size: 100, retained: [100, 50, 20, 10] },
  { start: '2026-03-02', size: 300, retained: [300, 90, null] },
  { start: '2026-03-04', size: 200, retained: [200, 40, { value: 4, incomplete: true }] },
];

test('a gap and an unfinished cell stay out of the average (hand table)', () => {
  const t = v.cohortTable(RAGGED, OPT);
  assert.deepEqual(t.averages.map((a) => a && [+a.share.toFixed(4), a.n]), [[1, 3], [0.3, 3], [0.2, 1], [0.1, 1]]);
  assert.equal(t.rows[1].cells[2].state, 'gap');
  assert.equal(t.rows[1].cells[2].share, null);
  assert.equal(t.rows[2].cells.length, 3);
});

test('calendar columns: each cohort is shifted by its start, and an event date is one column for all', () => {
  const t = v.cohortTable(RAGGED, { ...OPT, events: [{ at: '2026-03-03', text: 'outage' }] });
  assert.deepEqual(t.rows.map((r) => r.offset), [0, 1, 3]);
  assert.deepEqual(t.columns, ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06']);
  assert.equal(t.events[0].column, 2);
  assert.deepEqual(t.rows.map((r) => t.events[0].column - r.offset), [2, 1, -1]); // age at the event
});

test('weeks and months', () => {
  const w = v.cohortTable([{ start: '2026-03-02', size: 9, retained: [9, 3] }, { start: '2026-03-16', size: 9, retained: [9] }], { period: 'week', measure: 'on', events: [{ at: '2026-03-12', text: 'x' }] });
  assert.equal(w.rows[1].offset, 2);
  assert.equal(w.events[0].column, 1);
  const m = v.cohortTable([{ start: '2025-12-01', size: 9, retained: [9, 3] }, { start: '2026-02-01', size: 9, retained: [9] }], { period: 'month', measure: 'on' });
  assert.equal(m.rows[1].offset, 2);
  assert.deepEqual(m.columns, ['2025-12-01', '2026-01-01', '2026-02-01']);
});

test('revenue may pass 100%, a count may not', () => {
  const c = [{ start: '2026-01-01', size: 100, retained: [100, 130] }];
  assert.equal(v.cohortTable(c, { period: 'month', measure: 'on', basis: 'revenue' }).rows[0].cells[1].share, 1.3);
  assert.throws(() => v.cohortTable(c, OPT), /2026-01-01.*period 1/);
});

test('bad input is refused, naming the row', () => {
  const one = (retained, extra) => [{ start: '2026-03-01', size: 10, retained, ...extra }];
  assert.throws(() => v.cohortTable(one([10]), { period: 'day' }), /measure/);
  assert.throws(() => v.cohortTable(one([10]), { ...OPT, average: 'median' }), /pooled/);
  assert.throws(() => v.cohortTable(one([9]), OPT), /2026-03-01.*period 0/);
  assert.throws(() => v.cohortTable(one([10, -1]), OPT), /period 1/);
  assert.throws(() => v.cohortTable(one([10, { value: 2, incomplete: true }, 1]), OPT), /after.*unfinished/);
  assert.throws(() => v.cohortTable(one([10, 4, 6]), { period: 'day', measure: 'on or after' }), /on or after.*rise/);
  assert.throws(() => v.cohortTable(one([10], { start: '2026-02-30' }), OPT), /row 1.*date/);
  assert.throws(() => v.cohortTable([...one([10]), ...one([10])], OPT), /row 2/);
  assert.throws(() => v.cohortTable([...one([10]), { start: '2026-03-04', size: 5, retained: [5] }], { period: 'week', measure: 'on' }), /row 2.*week/);
});

test('the figure: finding, hatched and empty cells, flip to calendar dates', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<!doctype html><body></body>');
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const first = await page.evaluate(([mix, ragged]) => {
      const a = atelierViz.cohortGrid(mix, { period: 'day', measure: 'on', title: 'mix' });
      const b = atelierViz.cohortGrid(ragged, { period: 'day', measure: 'on', title: 'rag', events: [{ at: '2026-03-03', text: 'Outage' }] });
      const thin = atelierViz.cohortGrid([mix[0]], { period: 'day', measure: 'on' });
      document.body.append(a, b, thin);
      const q = (s) => [...b.querySelectorAll(`.cohort-grid__table ${s}`)];
      return { a: a.finding, thin: thin.finding, soFar: q('.cohort-grid__cell--so-far').map((c) => c.textContent),
        heads: q('thead th').length, marked: q('tbody .is-event').map((c) => c.cellIndex) };
    }, [MIX, RAGGED]);
    assert.equal(first.a.state, 'info');
    assert.match(first.a.text, /pooled/i);
    assert.match(first.a.text, /60%/);
    assert.match(first.a.text, /on day 1/i);
    assert.doesNotMatch(first.a.text, /better/i);
    assert.equal(first.thin.state, 'cannot-tell');
    assert.deepEqual(first.soFar, ['2% so far']);
    assert.equal(first.heads, 5); // cohort + days 0 to 3
    assert.deepEqual(first.marked, [3, 2]); // a staircase: age 2, age 1
    await page.getByRole('button', { name: 'Calendar date' }).nth(1).click();
    const flipped = await page.evaluate(() => {
      const b = document.querySelectorAll('.cohort-grid')[1];
      return { heads: b.querySelectorAll('.cohort-grid__table thead th').length,
        marked: [...b.querySelectorAll('.cohort-grid__table tbody .is-event')].map((c) => c.cellIndex) };
    });
    assert.equal(flipped.heads, 7);
    assert.deepEqual(flipped.marked, [3, 3, 3]); // one straight line
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('event labels, start-of-period note, fixed column width, narrow period 0 and the scroll hint', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../../dataviz/assets/viz-core.css', './cohort-grid.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => {
      const weeks = ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30', '2026-04-06'];
      document.body.append(atelierViz.cohortGrid(weeks.map((start, i) => ({ start, size: 10, retained: [10, 5, 4, 3, 2, 1].slice(0, 6 - i) })),
        { period: 'week', measure: 'on', events: [{ at: '2026-03-11', text: 'outage' }] }));
    });
    const read = () => page.evaluate(() => {
      const table = document.querySelector('.cohort-grid__table');
      const label = table.querySelector('.cohort-grid__label');
      const marked = table.querySelector('tbody .is-event');
      return {
        labels: table.querySelectorAll('.cohort-grid__label').length,
        label: label.textContent,
        labelColumn: label.parentElement.cellIndex,
        markedColumn: marked.cellIndex,
        edge: getComputedStyle(marked).borderLeftWidth,
        widths: [...table.querySelectorAll('thead tr:last-child th')].slice(2).map((c) => Math.round(c.getBoundingClientRect().width)),
        zero: Math.round(table.querySelectorAll('thead tr:last-child th')[1].getBoundingClientRect().width),
        legend: document.querySelector('.cohort-grid__events').textContent,
        hint: !document.querySelector('.cohort-grid__more').hidden,
        caption: document.querySelector('.cohort-grid__note').innerText,
      };
    });
    const age = await read();
    assert.equal(age.labels, 1);
    assert.equal(age.label, 'outage');
    assert.equal(age.labelColumn, age.markedColumn); // over the first tick: week 1 of the first cohort
    assert.equal(age.markedColumn, 2);
    assert.equal(age.edge, '3px'); // the line is the left edge of the week that holds 11 March
    assert.match(age.legend, /drawn at the start of its week/);
    assert.equal(age.hint, false);
    assert.doesNotMatch(age.caption, /100% at week 0/);
    await page.getByRole('button', { name: 'Calendar date' }).click();
    const cal = await read();
    assert.equal(cal.labelColumn, 2); // week of 9 March
    assert.deepEqual([...new Set([...age.widths, ...cal.widths])], [age.widths[0]]);
    await page.getByRole('button', { name: 'Age' }).click();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForFunction(() => !document.querySelector('.cohort-grid__more').hidden);
    const narrow = await read();
    assert.ok(narrow.zero > 4 && narrow.zero < 20, `period 0 is ${narrow.zero}px`);
    assert.match(narrow.caption, /100% at week 0/);
  } finally { await browser.close(); }
});

test('a figure that starts by calendar date opens with the event line in view once it is on the page', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../../dataviz/assets/viz-core.css', './cohort-grid.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => {
      const weeks = ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30', '2026-04-06'];
      document.body.append(atelierViz.cohortGrid(weeks.map((start, i) => ({ start, size: 10, retained: [10, 5, 4, 3, 2, 1].slice(0, 6 - i) })),
        { period: 'week', measure: 'on', view: 'calendar', events: [{ at: '2026-03-31', text: 'outage' }] }));
    });
    await page.waitForFunction(() => !document.querySelector('.cohort-grid__more').hidden);
    const at = await page.evaluate(() => {
      const box = document.querySelector('.cohort-grid__scroll').getBoundingClientRect();
      return (document.querySelector('tbody .is-event').getBoundingClientRect().left - box.left) / box.width;
    });
    assert.ok(at > 0.25 && at < 0.75, `the line sits at ${at.toFixed(2)} of the box`);
  } finally { await browser.close(); }
});

test('at 390 no percentage cell sits partly under the sticky column, on opening or after scrolling', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.setContent('<!doctype html><body style="margin:0 33px"></body>');
    for (const f of ['../../../dataviz/assets/viz-core.css', './cohort-grid.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => {
      const weeks = ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30', '2026-04-06', '2026-04-13', '2026-04-20'];
      document.body.append(atelierViz.cohortGrid(weeks.map((start, i) => ({ start, size: 10, retained: [10, 5, 4, 3, 2, 2, 1, 1].slice(0, 8 - i) })),
        { period: 'week', measure: 'on', view: 'calendar', events: [{ at: '2026-04-01', text: 'checkout outage' }] }));
    });
    await page.waitForFunction(() => !document.querySelector('.cohort-grid__more').hidden);
    /* percentage cells that straddle the left or right edge of what can be seen, in px hidden */
    const cut = () => page.evaluate(() => {
      const box = document.querySelector('.cohort-grid__scroll').getBoundingClientRect();
      return [...document.querySelectorAll('.cohort-grid__table tr')].flatMap((tr) => {
        const frozen = Math.max(box.left, ...[...tr.cells].filter((c) => getComputedStyle(c).position === 'sticky').map((c) => c.getBoundingClientRect().right));
        return [...tr.cells].filter((c) => getComputedStyle(c).position !== 'sticky' && c.textContent.includes('%'))
          .map((c) => ({ text: c.textContent, r: c.getBoundingClientRect() }))
          .filter(({ r }) => (r.left < frozen - 1.5 && r.right > frozen + 1.5) || (r.left < box.right - 1.5 && r.right > box.right + 1.5))
          .map(({ text }) => text);
      });
    });
    const scrollTo = (x) => page.evaluate(async (left) => {
      document.querySelector('.cohort-grid__scroll').scrollLeft = left;
      await new Promise((done) => setTimeout(done, 300));
    }, x);
    const line = () => page.evaluate(() => {
      const box = document.querySelector('.cohort-grid__scroll').getBoundingClientRect();
      const label = document.querySelector('.cohort-grid__label').getBoundingClientRect();
      const x = document.querySelector('tbody .is-event').getBoundingClientRect().left;
      return { line: x > box.left + 70 && x < box.right, label: label.left >= box.left + 60 && label.right <= box.right + 1 };
    });
    for (const view of ['calendar', 'age']) {
      if (view === 'age') await page.getByRole('button', { name: 'Age' }).click();
      assert.deepEqual(await cut(), [], `${view}, on opening`);
      if (view === 'calendar') assert.deepEqual(await line(), { line: true, label: true });
      for (const x of [0, 33, 101, 9999]) {
        await scrollTo(x);
        assert.deepEqual(await cut(), [], `${view}, scrolled to ${x}`);
      }
    }
  } finally { await browser.close(); }
});
