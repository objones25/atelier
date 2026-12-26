// Behaviour check for index-menu. Run from the repo root: node plugin/skills/layouts/pieces/index-menu/test.mjs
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
  for (const f of ['index-menu.css']) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
  return page;
};
// a real <img> with no intrinsic size, so the box has to be reserved by the piece
const img = (alt) => `<img src="http://piece.test/blank.svg" alt="${alt}">`;

const item = (n) => `<li class="index-menu__item"><a class="index-menu__link" href="#p${n}">Project ${n}</a><div class="index-menu__figure">${img('Figure ' + n)}</div></li>`;
const page = await open(`<nav class="index-menu" aria-label="Projects"><ul class="index-menu__list">${[1, 2, 3].map(item).join('')}</ul></nav>`, { viewport: { width: 1200, height: 800 } });
const visible = () => page.evaluate(() => [...document.querySelectorAll('.index-menu__figure')].map((f) => +getComputedStyle(f).opacity));
const wait = () => page.waitForTimeout(700);
await wait(); // the stylesheet arrives after the markup, so the first fade has to finish
assert.deepEqual(await visible(), [1, 0, 0], 'first figure at rest');
await page.hover('a[href="#p2"]'); await wait();
assert.deepEqual(await visible(), [0, 1, 0]);
await page.mouse.move(1199, 799);
await page.focus('a[href="#p1"]'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await wait();
assert.deepEqual(await visible(), [0, 0, 1], 'follows keyboard focus');
const [a, f] = await page.evaluate(() => [document.querySelector('a[href="#p3"]'), document.querySelectorAll('.index-menu__figure')[2]].map((e) => e.getBoundingClientRect().toJSON()));
assert.ok(f.left > a.right, 'figure sits beside the list');
await page.emulateMedia({ reducedMotion: 'reduce' });
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.index-menu__figure')).transitionDuration), '0s');
await page.setViewportSize({ width: 390, height: 800 });
assert.equal(await page.evaluate(() => document.querySelector('.index-menu__figure').checkVisibility()), false, 'no figures when narrow');
assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390);

await browser.close();
assert.deepEqual(errors, []);
console.log('index-menu: all checks passed');
