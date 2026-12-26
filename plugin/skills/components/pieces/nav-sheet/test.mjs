// Behaviour check for nav-sheet. Run from the repo root: node plugin/skills/components/pieces/nav-sheet/test.mjs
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
  for (const f of ['nav-sheet.css', 'nav-sheet.js']) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
  return page;
};
// a real <img> with no intrinsic size, so the box has to be reserved by the piece
const img = (alt) => `<img src="http://piece.test/blank.svg" alt="${alt}">`;

const page = await open(`<header><nav-sheet class="nav-sheet"><button type="button" class="nav-sheet__trigger">Collection</button>
  <dialog class="nav-sheet__panel" aria-label="Collection"><div class="nav-sheet__body">
  <button type="button" class="nav-sheet__close">Close</button><ul class="nav-sheet__links"><li><a href="#coats">Coats</a></li><li><a href="#knit">Knitwear</a></li></ul></div></dialog></nav-sheet></header>
  <main style="padding-top:500px"><button id="behind">Behind</button></main>`, { viewport: { width: 1000, height: 800 } });
const $ = (fn) => page.evaluate(fn);
const isOpen = () => $(() => document.querySelector('dialog').open);
const expanded = () => page.getAttribute('.nav-sheet__trigger', 'aria-expanded');
const inside = () => $(() => !!document.activeElement.closest('dialog'));
const show = async () => { await page.focus('.nav-sheet__trigger'); await page.keyboard.press('Enter'); await page.waitForTimeout(600); };
const returned = () => $(() => document.activeElement.className);

assert.equal(await expanded(), 'false');
assert.equal(await isOpen(), false);
await show();
assert.equal(await isOpen(), true);
assert.equal(await expanded(), 'true');
assert.equal(await inside(), true);
assert.equal(await $(() => document.querySelector('dialog').getBoundingClientRect().width), 1000, 'full width');
for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); assert.equal(await inside(), true, `Tab ${i} stays in the sheet`); }
for (let i = 0; i < 8; i++) { await page.keyboard.press('Shift+Tab'); assert.equal(await inside(), true, `Shift+Tab ${i} stays in the sheet`); }
await $(() => document.getElementById('behind').focus());
assert.equal(await inside(), true, 'the page behind is inert');
await page.keyboard.press('Escape'); await page.waitForTimeout(600);
assert.equal(await isOpen(), false);
assert.equal(await expanded(), 'false');
assert.equal(await returned(), 'nav-sheet__trigger', 'focus returns');
await show();
await page.click('.nav-sheet__close'); await page.waitForTimeout(600);
assert.equal(await isOpen(), false);
assert.equal(await returned(), 'nav-sheet__trigger');
await show();
await page.mouse.click(500, 780); await page.waitForTimeout(600);
assert.equal(await isOpen(), false, 'a click on the veil closes');
await show();
await page.click('a[href="#knit"]'); await page.waitForTimeout(600);
assert.equal(await isOpen(), false, 'choosing a link closes');
assert.equal(await $(() => location.hash), '#knit');
await page.emulateMedia({ reducedMotion: 'reduce' });
assert.equal(await $(() => getComputedStyle(document.querySelector('dialog')).transitionDuration), '0s');

await browser.close();
assert.deepEqual(errors, []);
console.log('nav-sheet: all checks passed');
