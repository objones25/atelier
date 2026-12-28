// Run: node --test plugin/skills/dataviz/pieces/kpi-tile/kpi-tile.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

let browser, page;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  for (const f of ['../../assets/viz-core.js', './kpi-tile.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
});
after(() => browser.close());

/* a falling build time: better, inside its normal range */
const base = { label: 'Build time', values: [9, 8, 7], good: 'down', range: [5, 10], unit: 'min' };
const read = (extra, wait_ms = 0) => page.evaluate(async ([opts, wait]) => {
  try {
    const fig = atelierViz.kpiTile({ ...opts, asOf: opts.age_s === undefined ? opts.asOf : new Date(Date.now() - opts.age_s * 1000).toISOString() });
    document.body.replaceChildren(fig);
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const q = (s) => fig.querySelector(s);
    return {
      label: fig.getAttribute('aria-label'), stale: fig.classList.contains('kpi--stale'),
      value: q('.kpi__value').textContent, delta: q('.kpi__delta').textContent, verdict: q('.kpi__delta').className,
      flag: q('.kpi__flag')?.textContent ?? '', read: q('.kpi__asof')?.textContent ?? '',
    };
  } catch (e) { return { error: e.message }; }
}, [{ ...base, ...extra }, wait_ms]);

test('asOf is printed with the value', async () => {
  const t = await read({ asOf: '27 Dec 06:00' });
  assert.equal(t.read, 'as of 27 Dec 06:00');
  assert.match(t.label, /as of 27 Dec 06:00/);
  assert.equal(t.stale, false);
  assert.match(t.delta, /better/);
});

test('past expires the value is kept and marked, and nothing reads as good or on target', async () => {
  const t = await read({ age_s: 600, expires: 60 });
  assert.equal(t.value, '7 min');
  assert.equal(t.stale, true);
  assert.match(t.flag, /stale/);
  assert.match(t.read, /^stale, as of /);
  assert.doesNotMatch(`${t.label} ${t.delta} ${t.flag} ${t.verdict}`, /better|worse|normal|on target/);
});

test('inside expires it reads as usual', async () => {
  const t = await read({ age_s: 10, expires: 60 });
  assert.equal(t.stale, false);
  assert.match(t.verdict, /kpi__delta--better/);
  assert.match(t.label, /normal/);
});

test('a tile left open turns stale by itself', async () => {
  const t = await read({ age_s: 0, expires: 0.3 }, 700);
  assert.equal(t.stale, true);
  assert.doesNotMatch(t.label, /better|normal/);
});

test('expires without a readable asOf is refused', async () => {
  assert.match((await read({ expires: 60 })).error, /asOf/);
  assert.match((await read({ asOf: 'Tuesday', expires: 60 })).error, /asOf/);
  assert.match((await read({ asOf: '2026-12-27', expires: -1 })).error, /expires/);
});

/* what a dashboard's top line says about this one tile */
const top = (extra, wait_ms = 0) => page.evaluate(async ([opts, wait]) => {
  const fig = atelierViz.kpiTile({ ...opts, asOf: opts.age_s === undefined ? opts.asOf : new Date(Date.now() - opts.age_s * 1000).toISOString() });
  document.body.replaceChildren(fig);
  const before = fig.finding && atelierViz.headline([fig]);
  if (wait) await new Promise((r) => setTimeout(r, wait));
  return { before, after: fig.finding && atelierViz.headline([fig]), printed: fig.querySelectorAll('.viz__finding').length };
}, [{ ...base, ...extra }, wait_ms]);

test('a stale tile blocks the all-clear', async () => {
  const { after, printed } = await top({ age_s: 600, expires: 60 });
  assert.equal(after.state, 'cannot-tell');
  assert.match(after.text, /Build time.*7 min.*stale/);
  assert.ok(after.asOf);
  assert.equal(printed, 0, 'no extra line on the tile');
});

test('outside its range a tile is one to look at, inside it quiet, and without a range only information', async () => {
  const high = (await top({ values: [9, 12] })).after;
  assert.equal(high.state, 'look');
  assert.match(high.text, /Build time.*12 min.*above normal/);
  assert.equal((await top({ values: [9, 3] })).after.state, 'look');
  assert.equal((await top({})).after.state, 'quiet');
  assert.equal((await top({ range: undefined })).before.state, 'info', 'a tile with no range has judged nothing, so it gives no all-clear');
  assert.equal(await page.evaluate((opts) => atelierViz.headline([atelierViz.kpiTile({ ...opts, range: undefined }), atelierViz.kpiTile(opts)]).state, base), 'quiet', 'info never outranks quiet');
  assert.equal(await page.evaluate((opts) => atelierViz.kpiTile(opts).finding.state, { ...base, range: undefined }), 'info');
});

test('a tile that expires while open changes its finding', async () => {
  const { before, after } = await top({ age_s: 0, expires: 0.3 }, 700);
  assert.equal(before.state, 'quiet');
  assert.equal(after.state, 'cannot-tell');
});
