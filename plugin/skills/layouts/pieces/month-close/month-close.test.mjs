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

test('answers name the weeks, the sizes and the date, and claim no cause', () => {
  const c = calc(data);
  const a = logic.answers(data, c.churn);
  const wobble = a.wobble.text.replaceAll('\u00a0', ' ');
  for (const part of ['8 Feb', '15 Feb', `${upper.toFixed(1)} k€`, `${churn} k€`, `${(centre * 4).toFixed(1)} k€`, 'timing']) assert.ok(wobble.includes(part), `${part} in ${wobble}`);
  assert.equal(a.wobble.word, 'Yes, for churn.');
  assert.equal(a.lasting.word, 'Not known yet.');
  const lasting = a.lasting.text.replaceAll('\u00a0', ' ');
  for (const part of ['22 Feb', `${feb.at(-1)[1]} k€`, '1 to 7 Mar', 'first month', `${data.new_accounts} new accounts`]) assert.ok(lasting.includes(part), `${part} in ${lasting}`);
  for (const text of [wobble, lasting]) assert.ok(text.split(/\s+/).length <= 45, `${text.split(/\s+/).length} words: ${text}`);
  assert.doesNotMatch(`${wobble} ${lasting}`, /caused by|because|due to/i);
});

test('the top line is the worst finding', () => {
  const c = calc(data);
  assert.deepEqual(v.headline(wrap(c)), { state: 'look', text: c.bridge.text });
});

const numbers = (text) => text.match(/\d+(\.\d+)?/g).map(Number).sort((a, b) => a - b);
const said = (x) => {
  const b = calc(x).bridge;
  return logic.say(b, { state: b.state, text: b.text }).replaceAll('\u00a0', ' ');
};

test('the headline words the bridge in two sentences whose every number comes from the raw data', () => {
  const text = said(data);
  assert.deepEqual(numbers(text), [Math.abs(residual), one(d.start - d.end), churn, d.end].sort((a, b) => a - b), text);
  assert.equal(text.split(/(?<=\.) /).length, 2, text);
  assert.match(text, /fell .*churn.*of the fall has no explanation/i);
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
  assert.equal(logic.say(calc(data).bridge, { state: 'look', text: 'another figure' }), 'another figure');
});

test('a missing or stale latest week blocks the all-clear', () => {
  for (const spoil of [(x) => { x.churn_weekly.at(-1)[1] = null; }, (x) => { x.churn_stale = true; }]) {
    const x = copy();
    x.churn_weekly = x.churn_weekly.map(([w, k]) => [w, Math.min(k, 9)]); // nothing beyond the limits
    spoil(x);
    const c = calc(x);
    const quiet = { state: 'quiet', text: 'closes' };
    assert.equal(v.headline(wrap({ bridge: quiet, churn: c.churn })).state, 'cannot-tell');
    assert.equal(logic.answers(x, c.churn).wobble.word, 'Cannot tell.');
    assert.equal(logic.answers(x, c.churn).lasting.word, 'Cannot tell.');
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
