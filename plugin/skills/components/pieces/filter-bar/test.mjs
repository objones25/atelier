// Behaviour check for filter-bar. Run from the repo root: node plugin/skills/components/pieces/filter-bar/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const js = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const load = async (markup, ...scripts) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of scripts) await page.addScriptTag({ path: js(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

await load('<div id="f"></div><input id="elsewhere" aria-label="x">', 'filter-bar.js');
const rows = [{ name: 'api-gateway', status: 'Failed', env: 'prod' }, { name: 'web', status: 'Live', env: 'prod' }, { name: 'mailer', status: 'Failed', env: 'staging' }];
const names = (state) => $(([rows, state]) => rows.filter((r) => filterBar.match(r, state)).map((r) => r.name), [rows, state]);
assert.deepEqual(await names({ query: '', facets: {} }), ['api-gateway', 'web', 'mailer']);
assert.deepEqual(await names({ query: ' FAIL gate ', facets: {} }), ['api-gateway'], 'every word, any field, any case');
assert.deepEqual(await names({ query: '', facets: { status: ['Failed'], env: ['prod'] } }), ['api-gateway']);
assert.deepEqual(await names({ query: '', facets: { status: ['Failed', 'Live'] } }), ['api-gateway', 'web', 'mailer'], 'OR within a facet');

await $(() => {
  window.seen = [];
  window.bar = filterBar(document.getElementById('f'), { label: 'Deploys', facets: [{ key: 'status', label: 'Status', options: ['Failed', 'Live'] }, { key: 'env', label: 'Environment', options: ['prod', 'staging'] }], onChange: (s) => seen.push(s) });
});
const last = () => $(() => seen.at(-1));
const chip = (key) => page.textContent(`#f [data-facet="${key}"] .filter-bar__chip`);
assert.match(await chip('status'), /Status: any/);
await page.keyboard.press('/');
assert.equal(await $(() => document.activeElement.type), 'search');
await page.keyboard.type('web');
assert.deepEqual(await last(), { query: 'web', facets: {} });
await page.keyboard.press('Escape');
assert.deepEqual(await last(), { query: '', facets: {} });

await page.focus('#f [data-facet="status"] .filter-bar__chip');
await page.keyboard.press('ArrowDown');
assert.equal(await $(() => document.activeElement.value), 'Failed', 'opens on the first option');
await page.keyboard.press('Space');
assert.deepEqual(await last(), { query: '', facets: { status: ['Failed'] } });
assert.match(await chip('status'), /Status: Failed/);
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Space');
assert.match(await chip('status'), /Status: Failed, Live/);
await page.keyboard.press('Escape');
assert.equal(await $(() => document.activeElement.className), 'filter-bar__chip', 'focus returns to the chip');
assert.equal(await $(() => document.querySelector('#f :popover-open')), null);

await $(() => bar.set({ query: '', facets: { status: ['Live'], env: ['prod'] } }));
assert.deepEqual(await $(() => bar.state()), { query: '', facets: { status: ['Live'], env: ['prod'] } });
await page.focus('#f input[type="search"]');
await page.keyboard.press('Backspace');
assert.deepEqual(await last(), { query: '', facets: { status: ['Live'] } }, 'backspace drops the last filter');
await page.click('#f [data-facet="status"] .filter-bar__remove');
assert.deepEqual(await last(), { query: '', facets: {} });
assert.equal(await $(() => document.activeElement.className), 'filter-bar__chip');
await $(() => bar.setCount(1, 3));
assert.equal(await page.textContent('#f [role="status"]'), '1 of 3 shown');

await page.type('#elsewhere', 'a/b');
assert.equal(await page.inputValue('#elsewhere'), 'a/b', 'slash is left alone while typing');
assert.match(await $(() => { try { bar.set({ facets: { nope: ['x'] } }); } catch (e) { return e.message; } }), /unknown facet/);

await browser.close();
assert.deepEqual(errors, []);
console.log('filter-bar: all checks passed');
