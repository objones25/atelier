// Behaviour check for peek-swap. Run from the repo root: node plugin/skills/components/pieces/peek-swap/test.mjs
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
  for (const f of ['peek-swap.css', 'peek-swap.js']) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
  return page;
};
// a real <img> with no intrinsic size, so the box has to be reserved by the piece
const img = (alt) => `<img src="http://piece.test/blank.svg" alt="${alt}">`;

const markup = `<figure class="peek-swap" style="width:300px;margin:0"><div class="peek-swap__stage">${img('Coat, front')}${img('Coat, back')}
  <button type="button" class="peek-swap__button" aria-pressed="false">Second view</button></div><figcaption><a href="#coat">Coat</a></figcaption></figure><p id="away" style="margin-top:200px">away</p>`;
const state = (page) => page.evaluate(() => [...document.querySelectorAll('.peek-swap__stage img')].map((i) => +getComputedStyle(i).opacity).join(''));
const button = (page) => page.evaluate(() => +getComputedStyle(document.querySelector('button')).opacity);
const wait = (page) => page.waitForTimeout(700);

const page = await open(markup);
await wait(page); // the stylesheet arrives after the markup, so the first fade has to finish
const stage = await page.locator('.peek-swap__stage').boundingBox();
assert.ok(Math.abs(stage.height / stage.width - 1.25) < 0.01, `ratio reserved: ${stage.width}x${stage.height}`);
assert.equal(await state(page), '10');
assert.equal(await button(page), 0, 'with a pointer the button stays out of the way');
await page.hover('.peek-swap__stage'); await wait(page);
assert.equal(await state(page), '01', 'hover');
await page.hover('#away'); await wait(page);
assert.equal(await state(page), '10');
await page.keyboard.press('Tab'); await wait(page);
assert.equal(await button(page), 1, 'keyboard reaches and shows the button');
assert.equal(await state(page), '10', 'focusing the button does not swap on its own');
await page.keyboard.press('Space'); await wait(page);
assert.equal(await page.getAttribute('button', 'aria-pressed'), 'true');
assert.equal(await state(page), '01');
await page.keyboard.press('Space'); await wait(page);
assert.equal(await state(page), '10', 'pressing again returns, though focus stays');
await page.keyboard.press('Tab'); await wait(page);
assert.equal(await state(page), '01', 'focus on the link swaps');
await page.emulateMedia({ reducedMotion: 'reduce' });
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('img')).transitionDuration), '0s');

const touch = await open(markup, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });
assert.equal(await button(touch), 1, 'on touch the button is visible');
await touch.tap('button'); await wait(touch);
assert.equal(await state(touch), '01');
await touch.tap('button'); await wait(touch);
assert.equal(await state(touch), '10');

await browser.close();
assert.deepEqual(errors, []);
console.log('peek-swap: all checks passed');
