// Behaviour check for bar-list. Run from the repo root: node plugin/skills/layouts/pieces/bar-list/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const tokens = readFileSync(file('../../../foundations/assets/tokens.css'), 'utf8');
const browser = await chromium.launch();
const errors = [];
const open = async (markup, { width = 1200, scripts = [], styles = ['bar-list.css'], ...context } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 800 }, ...context });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setContent('<!doctype html><html lang="en-GB"><style>' + tokens + ' body { margin: 0; font: 16px/1.5 serif; } img { max-width: 100%; }</style><body>' + markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
  return page;
};
const PIX = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="3" height="2"/%3E';
const row = (id, title) => `<li><a class="bar-list__row" id="${id}" href="#x"><span class="bar-list__title"><span class="bar-list__strip">${title} <img class="bar-list__thumb" src='${PIX}' alt="" width="150" height="100"></span></span><span class="bar-list__meta">Through 24 Jan</span></a></li>`;
const LONG = 'Every weather the estuary had between the autumn equinox and the first hard frost, painted from one window';
const markup = `<ol class="bar-list">${row('short', 'Low water')}${row('long', LONG)}</ol>`;
const state = (page, id) => page.evaluate((id) => {
  const a = document.getElementById(id), title = a.querySelector('.bar-list__title'), strip = a.querySelector('.bar-list__strip');
  const s = getComputedStyle(strip);
  return { overflow: a.hasAttribute('data-overflow'), shift: parseFloat(a.style.getPropertyValue('--bar-list-shift')) || 0,
    time: a.style.getPropertyValue('--bar-list-time'), transform: s.transform, wrap: s.whiteSpace !== 'nowrap',
    fits: strip.getBoundingClientRect().right <= title.getBoundingClientRect().right + 1, hidden: title.scrollWidth - title.clientWidth };
}, id);
const start = async (options) => {
  const page = await open(markup, { scripts: ['bar-list.js'], ...options });
  // fast, so the test does not sit through a slide at reading speed
  await page.evaluate(() => { window.list = barList(document.querySelector('.bar-list'), { speed: 4000 }); });
  return page;
};

// without script every title wraps
const plain = await open(markup);
assert.equal((await state(plain, 'long')).wrap, true);
assert.equal((await state(plain, 'long')).fits, true);

const page = await start();
let long = await state(page, 'long');
const short = await state(page, 'short');
assert.equal(short.overflow, false);
assert.equal(long.overflow, true);
assert.equal(long.wrap, false);
assert.ok(long.shift > 0);
assert.match(long.time, /^[\d.]+s$/);
assert.ok(parseFloat(long.time) >= 0.6 && parseFloat(long.time) <= 8, 'duration is bounded');
assert.equal(long.transform, 'none', 'nothing moves until asked');
assert.ok(await page.$eval('#long .bar-list__strip', (s) => s.scrollWidth <= s.offsetWidth + 1), 'the measured width includes the thumbnail');
await page.hover('#long');
await page.waitForTimeout(parseFloat(long.time) * 1000 + 200);
assert.equal((await state(page, 'long')).fits, true, 'hover slides the end into view');
await page.hover('#short');
assert.equal((await state(page, 'short')).transform, 'none', 'a title that fits never moves');
await page.mouse.move(0, 700);
await page.waitForTimeout(parseFloat(long.time) * 1000 + 200);
assert.match((await state(page, 'long')).transform, /none|matrix\(1, 0, 0, 1, 0, 0\)/, 'slides back');
// keyboard focus shows the whole title at once
await page.focus('#short');
await page.keyboard.press('Tab');
long = await state(page, 'long');
assert.equal(long.wrap, true);
assert.equal(long.fits, true);
assert.equal(long.transform, 'none');
assert.equal((await page.textContent('#long .bar-list__title')).split('estuary').length, 2, 'the title is in the page once');
assert.match(await page.locator('#long').ariaSnapshot(), /first hard frost, painted from one window/);
// a title that starts to fit loses the slide
await page.evaluate(() => { document.querySelector('#long .bar-list__strip').firstChild.textContent = 'Short '; });
await page.waitForTimeout(100);
assert.equal((await state(page, 'long')).overflow, false);
await page.evaluate(() => list.destroy());
assert.equal(await page.locator('[data-bar-list-slide], [data-overflow]').count(), 0);

// reduced motion, touch, and a theme with no motion: wrap instead
for (const options of [{ reducedMotion: 'reduce' }, { hasTouch: true, isMobile: true, width: 390 }]) {
  const still = await start(options);
  const s = await state(still, 'long');
  assert.equal(s.wrap, true, JSON.stringify(options));
  assert.equal(s.fits, true);
}
const frozen = await start();
await frozen.addStyleTag({ content: ':root { --dur-2: 0ms }' });
await frozen.evaluate(() => { list.destroy(); window.list = barList(document.querySelector('.bar-list')); });
assert.equal((await state(frozen, 'long')).wrap, true, 'no motion tokens, no slide');
await assert.rejects(frozen.evaluate(() => barList(null)), /bar-list/);
await browser.close();
assert.deepEqual(errors, []);
console.log('bar-list: all checks passed');
