// Behaviour check for quota-meter. Run from the repo root: node plugin/skills/dataviz/pieces/quota-meter/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>t</title><body></body>' }));
const load = async (markup, scripts = [], styles = []) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

await load('', ['../../assets/viz-core.js', 'quota-meter.js']);
const project = (o) => $((o) => atelierViz.quotaProjection(o), { periodStart: '2026-12-01', periodEnd: '2027-01-01', asOf: '2026-12-21', limit: 1000, ...o });
let p = await project({ used: 800 });
assert.equal(p.rate_per_day, 40, '800 over 20 days');
assert.equal(p.runout, '2026-12-26', '200 left at 40 a day');
assert.equal(p.state, 'warning');
p = await project({ used: 200 });
assert.equal(p.runout, null, 'lasts past the reset');
assert.equal(p.atReset, 310);
assert.equal(p.state, 'ok');
assert.equal((await project({ used: 700 })).state, 'warning', 'below 80% but runs out before the reset');
assert.equal((await project({ used: 1000 })).state, 'limit');
p = await project({ used: 1200 });
assert.equal(p.state, 'limit');
assert.equal(p.runout, null);
p = await project({ used: 50, asOf: '2026-12-01T06:00:00Z' });
assert.equal(p.rate_per_day, null, 'under a day of data gives no projection');
assert.equal(p.runout, null);
assert.equal((await project({ used: 0 })).runout, null);
for (const bad of [{ used: -1 }, { used: 1, limit: 0 }, { used: NaN }, { used: 1, asOf: '2026-11-01' }, { used: 1, periodEnd: '2026-11-01' }, { used: 1, asOf: 'soon' }])
  await assert.rejects(project(bad), /quota-meter/);

// no zone would be read as the viewer's local time; an impossible date would roll over
for (const bad of ['2026-12-21T00:00:00', '2026-12-21 00:00', '2026-12-32', '2026-12-21junk']) await assert.rejects(project({ used: 1, asOf: bad }), /quota-meter: asOf/, bad);
await assert.rejects(project({ used: 1, periodStart: '2026-02-01', asOf: '2026-02-30' }), /quota-meter: asOf/);
await assert.rejects(project({ used: 1, periodStart: '2026-02-01', asOf: '2026-02-30T12:00Z' }), /quota-meter: asOf/);
for (const good of ['2026-12-21T12:00Z', '2026-12-21T12:00:00.000Z', '2026-12-21T01:00:00+05:00']) assert.ok((await project({ used: 1, asOf: good })).state, good);

const show = (o) => $((o) => { document.body.replaceChildren(atelierViz.quotaMeter({ label: 'Build minutes', unit: 'min', periodStart: '2026-12-01', periodEnd: '2027-01-01', asOf: '2026-12-21', limit: 1000, ...o })); return document.body.textContent; }, o);
let text = await show({ used: 800 });
assert.match(text, /800 of 1,000 min/);
assert.match(text, /Warning/);
assert.match(text, /26 Dec/);
assert.match(text, /straight line.*40 min a day.*1 Dec.*21 Dec/i, 'says how the date was projected');
const meter = page.getByRole('meter', { name: 'Build minutes' });
assert.equal(await meter.getAttribute('aria-valuenow'), '800');
assert.match(await meter.getAttribute('aria-valuetext'), /800 of 1,000 min.*Warning/);
text = await show({ used: 1200 });
assert.match(text, /Over the limit by 200 min/);
assert.equal(await meter.getAttribute('aria-valuenow'), '1000', 'valuenow stays in range; the text has the truth');
assert.match(await show({ used: 1000 }), /Limit reached/);
assert.match(await show({ used: 200 }), /Within the limit/);

await browser.close();
assert.deepEqual(errors, []);
console.log('quota-meter: all checks passed');
