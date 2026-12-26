// Behaviour check for installation-view. Run from the repo root: node plugin/skills/components/pieces/installation-view/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const tokens = readFileSync(file('../../../foundations/assets/tokens.css'), 'utf8');
const browser = await chromium.launch();
const errors = [];
const open = async (markup, { width = 1200, scripts = [], styles = ['installation-view.css'], ...context } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 800 }, ...context });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setContent('<!doctype html><html lang="en-GB"><style>' + tokens + ' body { margin: 0; font: 16px/1.5 serif; }</style><body>' + markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
  return page;
};
const PIX = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="3" height="2"/%3E';
const slide = (i) => `<li><figure><img src='${PIX}' alt="View ${i}" width="1200" height="800"><figcaption>Room ${i}. Photo: sample</figcaption></figure></li>`;
const view = (n, attrs = '') => `<section class="installation-view" aria-label="Views" ${attrs}><ol class="installation-view__track">${Array.from({ length: n }, (_, i) => slide(i + 1)).join('')}</ol></section>`;
const count = (page) => page.textContent('.installation-view__count [aria-hidden]');
const shown = (page) => page.evaluate(() => {
  const t = document.querySelector('.installation-view__track').getBoundingClientRect();
  return [...document.querySelectorAll('.installation-view__track > li')].findIndex((li) => Math.abs(li.getBoundingClientRect().left - t.left) < 2) + 1;
});
// the count moves at once; a long smooth scroll takes its own time, so wait for the slide itself
const settled = async (page, n) => {
  await page.waitForFunction((n) => Math.abs(document.querySelectorAll('.installation-view__track > li')[n - 1].getBoundingClientRect().left - document.querySelector('.installation-view__track').getBoundingClientRect().left) < 2, n, { timeout: 5000 });
  await page.waitForTimeout(250);
  assert.equal(await shown(page), n);
  assert.equal(await count(page), `${n} / ${await page.locator('.installation-view__track > li').count()}`);
};
const start = async (markup, options = {}) => {
  const page = await open(markup, { scripts: ['installation-view.js'], ...options });
  await page.evaluate(() => { window.views = [...document.querySelectorAll('.installation-view')].map((el) => installationView(el)); });
  return page;
};

// without script it is a scroll-snap strip with every caption
const plain = await open(view(3));
assert.equal(await plain.$eval('.installation-view__track', (e) => getComputedStyle(e).scrollSnapType), 'x mandatory');
assert.equal(await plain.$eval('.installation-view__track', (e) => e.scrollWidth >= e.clientWidth * 3 - 1), true);

const page = await start(view(5, 'data-thumbs'));
assert.equal(await count(page), '1 / 5');
assert.equal(await page.textContent('[role="status"] .installation-view__sr'), 'View 1 of 5');
const [prev, next] = [page.getByRole('button', { name: 'Previous view' }), page.getByRole('button', { name: 'Next view' })];
assert.equal(await prev.getAttribute('aria-disabled'), 'true');
await next.click();
assert.equal(await count(page), '2 / 5');
await settled(page, 2);
await prev.click();
await settled(page, 1);
await prev.click({ force: true });
assert.equal(await count(page), '1 / 5', 'stops at the start');
await page.focus('.installation-view__track');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
await settled(page, 3);
await page.keyboard.press('End');
await settled(page, 5);
assert.equal(await next.getAttribute('aria-disabled'), 'true');
await page.keyboard.press('Home');
await settled(page, 1);
// scrolling by hand or swipe updates the count
await page.$eval('.installation-view__track', (t) => t.scrollTo({ left: t.clientWidth * 3, behavior: 'instant' }));
await page.waitForFunction(() => document.querySelector('.installation-view__count [aria-hidden]').textContent === '4 / 5');
// thumbnails
const thumbs = page.locator('.installation-view__thumbs button');
assert.equal(await thumbs.count(), 5);
assert.equal(await thumbs.nth(3).getAttribute('aria-current'), 'true');
await thumbs.nth(1).click();
await settled(page, 2);
assert.equal(await page.locator('.installation-view__thumbs [aria-current]').count(), 1);
// a resize keeps the same slide; nothing advances by itself
await page.setViewportSize({ width: 500, height: 800 });
await page.waitForTimeout(300);
assert.equal(await shown(page), 2);
await page.waitForTimeout(1500);
assert.equal(await count(page), '2 / 5');
await page.evaluate(() => views.forEach((v) => v.destroy()));
assert.equal(await page.locator('button, [role="status"]').count(), 0);

// reduced motion jumps
const still = await start(view(3), { reducedMotion: 'reduce' });
await still.getByRole('button', { name: 'Next view' }).click();
assert.equal(await shown(still), 2, 'no smooth scroll to wait for');
// bounds
const one = await start(view(1));
assert.equal(await one.locator('button').count(), 0, 'one view needs no controls');
await assert.rejects(start(view(41)), /40/);
await assert.rejects(start(view(0)), /installation-view/);
await browser.close();
assert.deepEqual(errors, []);
console.log('installation-view: all checks passed');
