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

/* a page with the piece and its CSS, for the tests that read where things were drawn */
async function onPage(width, run) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './cohort-grid.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await run(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

/* data ends 5 March */
const ENDS_5_MARCH = [
  { start: '2026-03-01', size: 100, retained: [100, 50, 40, 30, 20] },
  { start: '2026-03-02', size: 100, retained: [100, 50, 40, 30] },
  { start: '2026-03-03', size: 100, retained: [100, 50] },
];

test('an event outside the dates shown is drawn in neither view and said to be outside; inside, it is drawn in both', async () => {
  await onPage(1000, async (page) => {
    for (const [at, inside] of [['2026-03-06', false], ['2026-02-28', false], ['2026-03-05', true], ['2026-03-01', true]]) {
      await page.evaluate(([c, date]) => document.body.replaceChildren(atelierViz.cohortGrid(c, { period: 'day', measure: 'on', events: [{ at: date, text: 'price rise' }] })), [ENDS_5_MARCH, at]);
      for (const view of ['Age', 'Calendar date']) {
        await page.getByRole('button', { name: view }).click();
        const got = await page.evaluate(() => ({ lines: document.querySelectorAll('.cohort-grid__table .is-event').length, names: document.querySelectorAll('.cohort-grid__label').length, legend: document.querySelector('.cohort-grid__events').textContent }));
        assert.equal(got.lines > 0, inside, `${at} ${view}: ${got.lines} cells carry the line`);
        assert.equal(got.names, inside ? 1 : 0, `${at} ${view}: names`);
        assert.equal(/outside the dates shown/.test(got.legend), !inside, `${at} ${view}: ${got.legend}`);
      }
    }
  });
});

test('an event no cohort has reached by age is said so in the age view, and drawn by date', async () => {
  await onPage(1000, async (page) => {
    await page.evaluate(() => document.body.append(atelierViz.cohortGrid([
      { start: '2026-03-01', size: 10, retained: [10] }, { start: '2026-03-06', size: 10, retained: [10] },
    ], { period: 'day', measure: 'on', events: [{ at: '2026-03-03', text: 'price rise' }] })));
    const read = () => page.evaluate(() => [document.querySelectorAll('.cohort-grid__table .is-event').length > 0, document.querySelector('.cohort-grid__events').textContent]);
    const [drawnAge, age] = await read();
    assert.equal(drawnAge, false);
    assert.match(age, /no cohort has reached that age/);
    await page.getByRole('button', { name: 'Calendar date' }).click();
    const [drawnDate, byDate] = await read();
    assert.equal(drawnDate, true);
    assert.doesNotMatch(byDate, /no cohort|outside/);
  });
});

test('a share just short of everyone never prints as 100%, nor one just over as exactly 100%', async () => {
  await onPage(1000, async (page) => {
    const got = await page.evaluate(() => {
      const fig = atelierViz.cohortGrid([{ start: '2026-03-01', size: 1000, retained: [1000, 999] }, { start: '2026-03-02', size: 1000, retained: [1000, 997] }], { period: 'day', measure: 'on' });
      const over = atelierViz.cohortGrid([{ start: '2026-01-01', size: 1000, retained: [1000, 1002] }], { period: 'month', measure: 'on', basis: 'revenue' });
      document.body.append(fig, over);
      const text = (root, sel) => [...root.querySelectorAll(sel)].map((c) => c.textContent);
      return { finding: fig.finding.text, cells: text(fig, '.cohort-grid__table tbody td:nth-child(3)'), average: text(fig, 'tfoot td:nth-child(3)'), data: text(fig, '.viz__data tbody td:nth-child(6)'), over: text(over, '.cohort-grid__table tbody td:nth-child(3)') };
    });
    assert.match(got.finding, />99%/);
    assert.doesNotMatch(got.finding, /100%/);
    assert.deepEqual(got.cells, ['>99%', '>99%']);
    assert.deepEqual(got.average, ['>99%of\u00a02']);
    assert.deepEqual(got.data, ['100%', '>99%', '100%', '>99%']);
    assert.deepEqual(got.over, ['>100%']);
  });
});

test('drawing: each cell stands under its own date, the line at its week, and a higher share is shaded more', async () => {
  await onPage(1200, async (page) => {
    await page.evaluate(() => document.body.append(atelierViz.cohortGrid([
      { start: '2026-03-02', size: 100, retained: [100, 80, 20, 50] },
      { start: '2026-03-09', size: 100, retained: [100, 61, 42] },
      { start: '2026-03-23', size: 100, retained: [100] },
    ], { period: 'week', measure: 'on', view: 'calendar', events: [{ at: '2026-03-18', text: 'outage' }] })));
    const got = await page.evaluate(() => {
      const table = document.querySelector('.cohort-grid__table');
      /* the date whose header spans the middle of a mark, read from the drawn page */
      const heads = [...table.querySelectorAll('thead tr:last-child th')].slice(1).map((h) => ({ date: h.textContent.replace('\u00a0', ' '), ...h.getBoundingClientRect().toJSON() }));
      const under = (x) => heads.find((h) => x >= h.left && x < h.right)?.date;
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const cells = [...table.querySelectorAll('tbody .cohort-grid__cell')].map((c) => {
        const r = c.getBoundingClientRect();
        ctx.fillStyle = getComputedStyle(c).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        return { text: c.textContent, date: under(r.left + r.width / 2), rgb: [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3) };
      });
      const marked = table.querySelector('tbody .is-event');
      const line = marked.getBoundingClientRect().left;
      const edges = [getComputedStyle(marked).borderLeftWidth, getComputedStyle(marked).borderRightWidth];
      return { cells, edges, line: [under(line + 1), under(line - 2)] };
    });
    assert.deepEqual(got.cells.map((c) => `${c.text} ${c.date}`), ['100% 2 Mar', '80% 9 Mar', '20% 16 Mar', '50% 23 Mar', '100% 9 Mar', '61% 16 Mar', '42% 23 Mar', '100% 23 Mar']);
    assert.deepEqual(got.line, ['16 Mar', '9 Mar']); // 18 March is in the week of the 16th
    assert.deepEqual(got.edges, ['3px', '0px']); // on the edge between the two weeks, not the far side
    // distance from the unshaded cell (period 0) grows with the share
    const plain = got.cells[0].rgb;
    const depth = (text) => Math.hypot(...got.cells.find((c) => c.text === text).rgb.map((x, i) => x - plain[i]));
    const order = ['20%', '42%', '50%', '61%', '80%'].map(depth);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(order.at(-1) > order[0] * 2, String(order));
  });
});

test('scaled, twice on one page, resized and removed: each keeps its own view and the reader keeps their place', async () => {
  await onPage(390, async (page) => {
    await page.evaluate(() => {
      window.timers = 0;
      for (const name of ['setTimeout', 'setInterval', 'requestAnimationFrame']) {
        const real = window[name].bind(window);
        window[name] = (...a) => { window.timers += 1; return real(...a); };
      }
      const weeks = ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30', '2026-04-06', '2026-04-13', '2026-04-20'];
      const make = () => atelierViz.cohortGrid(weeks.map((start, i) => ({ start, size: 10, retained: [10, 5, 4, 3, 2, 2, 1, 1].slice(0, 8 - i) })),
        { period: 'week', measure: 'on', view: 'calendar', events: [{ at: '2026-04-01', text: 'outage' }] });
      const scaled = document.body.appendChild(document.createElement('div'));
      scaled.style.cssText = 'transform: scale(0.5); transform-origin: top left';
      scaled.append(make());
      document.body.append(make());
    });
    const settle = () => page.waitForTimeout(300);
    await settle();
    const state = () => page.evaluate(() => [...document.querySelectorAll('.cohort-grid__scroll')].map((s) => [s.clientWidth, s.scrollLeft, s.style.maxWidth]));
    const [scaled, flat] = await state();
    assert.deepEqual(scaled, flat, 'a scaled ancestor changes nothing');
    // scroll to the end, then grow the figure in height: the box must not move under the reader
    await page.evaluate(() => { document.querySelector('.cohort-grid__scroll').scrollLeft = 9999; });
    await settle();
    const end = (await state())[0];
    await page.evaluate(() => { document.querySelector('.cohort-grid .viz__data').open = true; });
    await settle();
    assert.deepEqual((await state())[0], end, 'opening the data table moved the scroll');
    assert.deepEqual((await state())[1], flat, 'the other instance moved');
    await page.locator('.cohort-grid').nth(0).getByRole('button', { name: 'Age' }).click();
    assert.equal(await page.locator('.cohort-grid__table').nth(1).getAttribute('data-view'), 'calendar');
    await page.setViewportSize({ width: 1200, height: 800 });
    await settle();
    assert.deepEqual((await state()).map((s) => s[2]), ['', '']);
    await page.setViewportSize({ width: 390, height: 800 });
    await settle();
    assert.ok((await state()).every((s) => s[2].endsWith('px')), 'snapping is set up again after a resize');
    await page.evaluate(() => document.querySelectorAll('.cohort-grid').forEach((f) => f.remove()));
    await settle();
    assert.equal(await page.evaluate(() => window.timers), 0, 'the piece starts no timers');
  });
});

test('at 390 an event name is shown whole or not at all, wherever the grid rests', async () => {
  await onPage(390, async (page) => {
    await page.evaluate(() => {
      document.body.style.margin = '0 33px';
      const weeks = ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30', '2026-04-06', '2026-04-13', '2026-04-20'];
      document.body.append(atelierViz.cohortGrid(weeks.map((start, i) => ({ start, size: 10, retained: [10, 5, 4, 3, 2, 2, 1, 1].slice(0, 8 - i) })),
        { period: 'week', measure: 'on', events: [{ at: '2026-04-01', text: 'new list price for annual plans' }] }));
    });
    const cut = () => page.evaluate(() => {
      const box = document.querySelector('.cohort-grid__scroll').getBoundingClientRect();
      const frozen = Math.max(...[...document.querySelectorAll('.cohort-grid__table thead tr:last-child th')].filter((c) => getComputedStyle(c).position === 'sticky').map((c) => c.getBoundingClientRect().right));
      return [...document.querySelectorAll('.cohort-grid__label')].filter((l) => getComputedStyle(l).visibility === 'visible')
        .map((l) => l.getBoundingClientRect()).filter((r) => r.left < frozen - 1 || r.right > box.right + 1).map((r) => [r.left - frozen, r.right - box.right]);
    });
    for (const view of ['Age', 'Calendar date']) {
      await page.getByRole('button', { name: view }).click();
      for (const x of [null, 0, 75, 150, 9999]) {
        if (x !== null) await page.evaluate((left) => { document.querySelector('.cohort-grid__scroll').scrollLeft = left; }, x);
        await page.waitForTimeout(200);
        assert.deepEqual(await cut(), [], `${view} at ${x ?? 'opening'}`);
      }
    }
  });
});
