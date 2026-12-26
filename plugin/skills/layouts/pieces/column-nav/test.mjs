// Behaviour check for column-nav. Run from the repo root: node plugin/skills/layouts/pieces/column-nav/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const errors = [];
const tokens = path('../../../foundations/assets/tokens.css');
const open = async (markup, options = {}) => {
  const page = await browser.newPage(options);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('http://piece.test/**', (r) => r.request().resourceType() === 'document'
    ? r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>t</title><body style="margin:0"></body>' })
    : r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  await page.addStyleTag({ path: tokens });
  for (const f of ['column-nav.css', 'column-nav.js']) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
  return page;
};
// a real <img> with no intrinsic size, so the box has to be reserved by the piece
const img = (alt) => `<img src="http://piece.test/blank.svg" alt="${alt}">`;

const page = await open(`<nav class="column-nav" aria-label="Site"><a class="column-nav__mark" href="#home">Sedge</a>
  <details class="column-nav__fold" open><summary>Menu</summary><div class="column-nav__groups">
  <ul aria-label="Shop"><li><a href="#coats" aria-current="page">Coats</a></li><li><a href="#knit">Knitwear</a></li></ul>
  <ul aria-label="Studio"><li><a href="#repairs">Repairs</a></li></ul></div></details></nav>`, { viewport: { width: 1200, height: 800 } });
const shown = () => page.evaluate(() => ({ open: document.querySelector('details').open, summary: document.querySelector('summary').checkVisibility(), links: document.querySelector('a[href="#knit"]').checkVisibility() }));
const settled = () => page.waitForTimeout(100);
await settled();
assert.deepEqual(await shown(), { open: true, summary: false, links: true });
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('[aria-current]')).textDecorationLine), 'underline');
await page.setViewportSize({ width: 390, height: 800 }); await settled();
assert.deepEqual(await shown(), { open: false, summary: true, links: false }, 'folds into one disclosure');
await page.focus('summary'); await page.keyboard.press('Enter'); await settled();
assert.deepEqual(await shown(), { open: true, summary: true, links: true });
await page.setViewportSize({ width: 380, height: 800 }); await settled();
assert.equal((await shown()).open, true, 'a resize within the narrow layout leaves the choice alone');
await page.keyboard.press('Enter');
await page.setViewportSize({ width: 1200, height: 800 }); await settled();
assert.deepEqual(await shown(), { open: true, summary: false, links: true }, 'wide again shows everything');

await browser.close();
assert.deepEqual(errors, []);
console.log('column-nav: all checks passed');
