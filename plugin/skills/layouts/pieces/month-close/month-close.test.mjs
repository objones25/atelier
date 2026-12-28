// Run: node --test plugin/skills/layouts/pieces/month-close/month-close.test.mjs
// Every number is recomputed here from the demo's raw data, without the pieces' own arithmetic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const FILES = ['../../../dataviz/assets/viz-core.js', '../../../evidence/pieces/bridge-chart/bridge-chart.js',
  '../../../evidence/pieces/control-chart/control-chart.js', '../../../evidence/pieces/cohort-grid/cohort-grid.js'];
for (const f of FILES) await import(f);
const v = globalThis.atelierViz;
const html = readFileSync(new URL('./demo.html', import.meta.url), 'utf8');
const block = (id) => html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)</script>`))[1];
const data = JSON.parse(block('month-close-data'));
const logic = new Function('v', `${block('month-close-logic')}; return monthClose;`)(v);

const sum = (a) => a.reduce((x, y) => x + y, 0);
const one = (x) => Math.round(x * 10) / 10;
const feb = data.churn_weekly.filter(([week]) => week.startsWith(data.month));
const before = data.churn_weekly.filter(([week]) => week < data.month);
const churn = one(sum(feb.map(([, k]) => k)));
const centre = sum(before.map(([, k]) => k)) / before.length;
const mr = sum(before.slice(1).map(([, k], i) => Math.abs(k - before[i][1]))) / (before.length - 1);
const upper = centre + (3 * mr) / 1.128;
const d = data.mrr_k;
const residual = one(d.end - (d.start + d.new + d.expansion + d.contraction - churn));
const calc = (dataset) => {
  const f = logic.figures(dataset);
  return { bridge: v.bridge(...f.bridge), churn: v.controlLimits(...f.churn), cohorts: v.cohortTable(...f.cohorts) };
};
const wrap = (c) => [c.bridge, c.churn, { state: 'info', text: 'cohorts' }].map(({ state, text }) => ({ finding: { state, text } }));
const copy = () => structuredClone(data);

test('the churn step of the bridge is the four February weeks of the control chart, and is the largest step', () => {
  const c = calc(data);
  const step = c.bridge.rows.find((r) => r.label === 'Churn');
  assert.equal(feb.length, 4);
  assert.equal(step.value, -churn);
  assert.equal(c.bridge.largestFall.label, 'Churn');
  const steps = c.bridge.rows.filter((r) => r.kind === 'step');
  assert.equal(Math.max(...steps.map((r) => Math.abs(r.value))), churn);
  assert.deepEqual(c.churn.points.slice(-4).map((p) => p.value), feb.map(([, k]) => k));
});

test('the drivers do not close, and the remainder is its own row', () => {
  const c = calc(data);
  assert.notEqual(residual, 0);
  assert.equal(one(c.bridge.residual), residual);
  assert.equal(c.bridge.state, 'look');
  assert.ok(c.bridge.rows.some((r) => r.kind === 'residual'));
});

test('limits come from the weeks before February, and only February weeks are above them', () => {
  const c = calc(data);
  const seg = c.churn.segments[0];
  assert.ok(before.length >= 20);
  assert.ok(Math.abs(seg.upper[0] - upper) < 1e-9);
  assert.equal(seg.provisional, false);
  const above = data.churn_weekly.filter(([, k]) => k > upper).map(([w]) => w);
  assert.ok(above.length >= 1 && above.every((w) => w.startsWith(data.month)));
  assert.equal(above[0], data.event.at);
  assert.ok(c.churn.signals.every((s) => s.rule === 'beyond'));
});

test('the newest cohort is unfinished, is the closed month, and is the new account count the page names', () => {
  const c = calc(data);
  const newest = c.cohorts.rows.at(-1);
  assert.equal(newest.start, `${data.month}-01`);
  assert.equal(newest.cells.at(-1).state, 'so-far');
  assert.equal(newest.size, data.new_accounts);
  assert.equal(c.cohorts.events[0].at, data.event.at);
});

const written = (id) => {
  const [, month, body] = html.match(new RegExp(`<dd id="${id}" data-written="([^"]+)">([\\s\\S]*?)</dd>`));
  const word = body.match(/<strong>(.*?)<\/strong>/)[1];
  return { month, word, text: body.replace(/<strong>.*?<\/strong>/, '').replaceAll('&nbsp;', ' ').replaceAll('&rsquo;', '\u2019').replace(/\s+/g, ' ').trim() };
};
const numbers = (text) => text.match(/\d+(\.\d+)?/g).map(Number).sort((a, b) => a - b);
const sorted = (...n) => n.sort((a, b) => a - b);
const day = (week) => Number(week.slice(8));

test('the written answers are marked with the data month, and every number in them comes from the raw data', () => {
  const wobble = written('wobble'), lasting = written('lasting');
  assert.equal(wobble.month, data.month);
  assert.equal(lasting.month, data.month);
  const above = feb.filter(([, k]) => k > upper);
  const [lastWeek, last] = feb.at(-1);
  assert.equal(wobble.word, 'Yes, for churn.');
  assert.equal(above[0][0], data.event.at);
  assert.deepEqual(numbers(wobble.text), sorted(...above.flatMap(([w, k]) => [k, day(w)]), one(upper), churn, one(centre * 4), day(data.event.at)), wobble.text);
  assert.equal(lasting.word, 'Not known yet.');
  assert.ok(last < upper);
  // monthly billing: the last first renewals at the new price fall from the 1st to the day before the event's date
  assert.deepEqual(numbers(lasting.text), sorted(day(lastWeek), last, 1, day(data.event.at) - 1, data.new_accounts), lasting.text);
  for (const { text } of [wobble, lasting]) assert.ok(text.split(' ').length <= 45, `${text.split(' ').length} words: ${text}`);
  assert.match(wobble.text, /timing only/);
  // on 4 March the accounts that joined on 1 to 4 February have finished a month
  assert.match(lasting.text, /new accounts have not all finished a first month/);
  assert.doesNotMatch(`${wobble.text} ${lasting.text}`, /caused by|because|due to|still in their first month/i);
});

test('the top line is the worst finding', () => {
  const c = calc(data);
  assert.deepEqual(v.headline(wrap(c)), { state: 'look', text: c.bridge.text });
});

const said = (x) => {
  const b = calc(x).bridge;
  return logic.say(x, b, { state: b.state, text: b.text }).replaceAll('\u00a0', ' ');
};

test('the headline words the bridge in two sentences whose every number comes from the raw data', () => {
  const text = said(data);
  assert.deepEqual(numbers(text), [Math.abs(residual), one(d.start - d.end), churn, d.end].sort((a, b) => a - b), text);
  assert.equal(text.split(/(?<=\.) /).length, 2, text);
  assert.match(text, /^In February, .*fell .*churn.*of the fall has no explanation/i);
  const x = copy();
  x.mrr_k.end = one(d.start + d.new + d.expansion + d.contraction - churn) + 20;
  assert.match(said(x), /rose .*The drivers leave|rose .*of the rise/i);
  x.mrr_k.end -= 20;
  assert.match(said(x), /account for all of it/);
});

test('the headline keeps a figure\u2019s own finding when it cannot tell, or when another figure leads', () => {
  const x = copy();
  x.churn_weekly.at(-1)[1] = null;
  const b = calc(x).bridge;
  assert.equal(b.state, 'cannot-tell');
  assert.equal(said(x), b.text.replaceAll('\u00a0', ' '));
  assert.equal(logic.say(data, calc(data).bridge, { state: 'look', text: 'another figure' }), 'another figure');
});

test('a missing or stale latest week blocks the all-clear', () => {
  for (const spoil of [(x) => { x.churn_weekly.at(-1)[1] = null; }, (x) => { x.churn_stale = true; }]) {
    const x = copy();
    x.churn_weekly = x.churn_weekly.map(([w, k]) => [w, Math.min(k, 9)]); // nothing beyond the limits
    spoil(x);
    const c = calc(x);
    const quiet = { state: 'quiet', text: 'closes' };
    assert.equal(v.headline(wrap({ bridge: quiet, churn: c.churn })).state, 'cannot-tell');
  }
});

test('page: printed figures match the raw data, and the top line follows a changed figure', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.route(/fonts\.g/, (r) => r.fulfill({ body: '' }));
    await page.goto(`${new URL('./demo.html', import.meta.url).href}?theme=paper&bare`);
    const read = () => page.evaluate(() => ({
      top: document.querySelector('#answer').textContent.replaceAll('\u00a0', ' '),
      link: document.querySelector('#answer a')?.getAttribute('href'),
      page: document.querySelector('main').textContent.replaceAll('\u00a0', ' '),
    }));
    const seen = await read();
    for (const part of [`${Math.abs(residual)} k€ of the fall`, `fell ${one(d.start - d.end)} k€ to ${d.end} k€`, `${churn} k€`, '▲', 'as of']) assert.ok(seen.top.includes(part), seen.top);
    assert.equal(seen.link, '#bridge');
    const pooled = data.cohorts.filter((c) => typeof c.retained[1] === 'number');
    const share = Math.round((100 * sum(pooled.map((c) => c.retained[1]))) / sum(pooled.map((c) => c.size)));
    for (const part of [`${d.start} k€`, `${d.end} k€`, `+${d.new} k€`, `+${d.expansion} k€`, `−${Math.abs(d.contraction)} k€`,
      `${one(centre)} k€`, `${upper.toFixed(1)} k€`, `${share}%`, `${data.new_accounts} new accounts`]) assert.ok(seen.page.includes(part), part);
    assert.match(seen.page, /sample data/i);
    // the sources close: the line must move to the next worst finding without a reload
    await page.evaluate(() => {
      const x = JSON.parse(document.querySelector('#month-close-data').textContent);
      x.mrr_k.end = 606.5;
      const fig = window.atelierViz.bridgeChart(...monthClose.figures(x).bridge);
      document.querySelector('#bridge').replaceChildren(fig);
    });
    await page.waitForFunction(() => document.querySelector('#answer a')?.getAttribute('href') === '#churn');
    const next = (await read()).top;
    for (const [week] of data.churn_weekly.filter(([, k]) => k > upper)) assert.ok(next.includes(`${Number(week.slice(8))} Feb`), next);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

const open = async (browser, theme) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route(/fonts\.g/, (r) => r.fulfill({ body: '' }));
  await page.goto(`${new URL('./demo.html', import.meta.url).href}?theme=${theme}&bare`);
  return page;
};

test('page: for another month the written answers give way to the figures, and every month on the page is the data\u2019s', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser, 'paper');
    const read = () => page.evaluate(() => {
      const text = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).map((e) => e.textContent).join(' | ').replaceAll('\u00a0', ' ');
      return { h1: text('h1'), head: text('.month-close__head p'), h2: text('.month-close__lead h2'), top: text('#answer'), answers: text('.month-close__follow dd'),
        churn: text('#churn .viz__finding'), cohort: text('#cohort .viz__finding'), bridge: text('#bridge') };
    });
    const march = copy();
    march.month = '2026-03';
    march.as_of = '4 Apr 2026';
    march.churn_weekly.push(['2026-03-01', 8], ['2026-03-08', 8.2], ['2026-03-15', 7.9], ['2026-03-22', 8.1], ['2026-03-29', 8]);
    march.mrr_k = { start: 603.2, new: 45, expansion: 14, contraction: -6, end: 610 };
    await page.evaluate((x) => monthClose.draw(x), march);
    const seen = await read();
    assert.equal(seen.h1, 'March 2026 revenue close');
    assert.match(seen.head, /to 31 Mar, read on 4 Apr 2026/);
    assert.equal(seen.h2, 'Recurring revenue, February to March');
    assert.match(seen.top, /In March, monthly recurring revenue rose/); // 610 leaves a gap, so the bridge leads
    assert.match(seen.bridge, /End of February[\s\S]*End of March/);
    assert.match(seen.answers, /commentary for March 2026 isn\u2019t written yet/i);
    for (const finding of [seen.churn, seen.cohort]) assert.ok(seen.answers.includes(finding.replace(/^\W*(Look|Act|Quiet|Cannot tell) /, '').replace(/ as of .*$/, '')), `${finding} in ${seen.answers}`);
    assert.doesNotMatch(seen.answers, /Yes, for churn|Not known yet|February week|new price/);
    await page.evaluate((x) => monthClose.draw(x), data);
    const back = await read();
    assert.match(back.answers, /Yes, for churn/);
    assert.doesNotMatch(back.answers, /written yet/);
    assert.deepEqual(page.errors, []);
  } finally { await browser.close(); }
});

test('page: on paper the whole sheet is light in every theme, not only the page\u2019s own box', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser, 'paper');
    await page.emulateMedia({ media: 'print' });
    const themes = await page.evaluate(() => ATELIER_THEMES);
    assert.equal(themes.length, 16);
    for (const theme of themes) {
      const sheet = await page.evaluate((t) => {
        document.documentElement.dataset.theme = t;
        return [document.documentElement, document.body].map((e) => { const s = getComputedStyle(e); return `${e.tagName} ${s.colorScheme} ${s.backgroundColor} ${s.backgroundImage}`; });
      }, theme);
      assert.deepEqual(sheet, ['HTML light rgb(255, 255, 255) none', 'BODY light rgb(255, 255, 255) none'], theme);
    }
  } finally { await browser.close(); }
});

test('a month with no weekly rows is missing churn, not zero', () => {
  const x = copy();
  x.month = '2026-03';
  const c = calc(x);
  assert.equal(c.bridge.rows.find((r) => r.label === 'Churn').value, null);
  assert.equal(c.bridge.state, 'cannot-tell');
  assert.equal(c.churn.state, 'cannot-tell');
});

test('page: missing weeks are said, written answers wait for figures that can tell, and the headline always has its month', async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser, 'paper');
    const draw = async (x) => {
      await page.evaluate((d) => monthClose.draw(d), x);
      return page.evaluate(() => {
        const text = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).map((e) => e.textContent).join(' | ').replaceAll('\u00a0', ' ');
        return { top: text('#answer'), answers: text('.month-close__follow dd'), bridge: text('#bridge') };
      });
    };
    const noRows = copy();
    noRows.month = '2026-03';
    const missing = await draw(noRows);
    assert.match(missing.bridge, /weekly figures missing for March/i);
    assert.doesNotMatch(missing.top, /Quiet|Nothing needs you/);

    const gap = copy();
    gap.churn_weekly.at(-1)[1] = null;
    for (const x of [gap, { ...copy(), churn_stale: true }]) {
      const seen = await draw(x);
      assert.doesNotMatch(seen.answers, /Yes, for churn|Not known yet/);
      assert.match(seen.answers, /held back/);
      assert.doesNotMatch(seen.answers, /written yet/);
    }

    // a correction the figures can still judge is the writer's to make
    const corrected = copy();
    corrected.mrr_k.end = 604;
    assert.match((await draw(corrected)).answers, /Yes, for churn/);

    const march = copy();
    march.month = '2026-03';
    march.churn_weekly.push(['2026-03-01', 8], ['2026-03-08', 8.2], ['2026-03-15', 7.9], ['2026-03-22', 8.1], ['2026-03-29', 8]);
    march.mrr_k = { start: 603.2, new: 45, expansion: 14, contraction: -6, end: 616 }; // closes
    assert.match((await draw(march)).top, /March/);
    assert.deepEqual(page.errors, []);
  } finally { await browser.close(); }
});
