// Behaviour check for viewing-room. Run from the repo root: node plugin/skills/layouts/pieces/viewing-room/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const tokens = readFileSync(file('../../../foundations/assets/tokens.css'), 'utf8');
const browser = await chromium.launch();
const errors = [];
const open = async (markup, { width = 1200, scripts = [], styles = ['viewing-room.css'], ...context } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 800 }, ...context });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setContent('<!doctype html><html lang="en-GB"><style>' + tokens + ' body { margin: 0; font: 16px/1.5 serif; }</style><body>' + markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
  return page;
};
const PIX = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="4" height="5"/%3E';
const markup = `<section class="viewing-room" aria-label="Room"><article class="viewing-room__item"><p class="viewing-room__passage">A short passage about the work, long enough to run to a second line on a narrow screen.</p>
  <figure class="viewing-room__work"><img src='${PIX}' alt="A work" width="800" height="1000"></figure>
  <dl class="viewing-room__facts"><dt>Artist</dt><dd>Ines Marrowby</dd><dt>Year</dt><dd>2026</dd></dl></article></section>`;
const boxes = (page) => page.evaluate(() => Object.fromEntries(['passage', 'work', 'facts'].map((k) => [k, document.querySelector(`.viewing-room__${k}`).getBoundingClientRect().toJSON()])));
const wide = await boxes(await open(markup));
assert.ok(wide.passage.bottom < wide.work.top, 'passage first');
assert.ok(wide.facts.left >= wide.work.right, 'facts beside the work');
assert.ok(Math.abs(wide.passage.left + wide.passage.width / 2 - 600) < 2, 'passage is centred');
assert.ok(wide.work.height <= 800, 'one work fits one screen');
for (const options of [{ width: 390 }, {}]) {
  const page = await open(options.width ? markup : `<div style="width:30rem">${markup}</div>`, options);
  const b = await boxes(page);
  assert.ok(b.facts.top >= b.work.bottom, 'stacks under 42rem of container width');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}
const page = await open(markup);
assert.equal(await page.$eval('img', (i) => getComputedStyle(i).objectFit), 'contain', 'never cropped');
assert.equal(await page.locator('dt').first().isVisible() && (await page.locator('dt').first().boundingBox()).width <= 1, true, 'labels are for screen readers');
await browser.close();
assert.deepEqual(errors, []);
console.log('viewing-room: all checks passed');
