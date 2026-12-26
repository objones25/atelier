// Behaviour check for split-plates. Run from the repo root: node plugin/skills/layouts/pieces/split-plates/test.mjs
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
  for (const f of ['split-plates.css']) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
  return page;
};
// a real <img> with no intrinsic size, so the box has to be reserved by the piece
const img = (alt) => `<img src="http://piece.test/blank.svg" alt="${alt}">`;

const plate = (n, attr = '') => `<figure class="split-plates__plate" ${attr}>${img('Plate ' + n)}<figcaption class="split-plates__caption">Plate ${n}</figcaption></figure>`;
const page = await open(`<div class="split-plates">${plate(1)}${plate(2)}${plate(3, 'data-chip="none"')}</div>`, { viewport: { width: 1200, height: 800 } });
const boxes = () => page.evaluate(() => [...document.querySelectorAll('figure')].map((f) => { const r = f.getBoundingClientRect(), c = f.querySelector('figcaption').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, inside: c.left > r.left && c.bottom < r.bottom && c.right < r.right }; }));
let b = await boxes();
assert.equal(new Set(b.map((p) => p.y)).size, 1, 'side by side');
assert.ok(Math.abs(b[1].x - b[0].x - b[0].w) < 0.5, 'no gap by default');
assert.ok(Math.abs(b[0].h / b[0].w - 1.25) < 0.01, 'ratio reserved');
assert.ok(b.every((p) => p.inside), 'captions sit inside their plate');
const bgs = await page.evaluate(() => [...document.querySelectorAll('figcaption')].map((c) => getComputedStyle(c).backgroundColor));
assert.notEqual(bgs[0], 'rgba(0, 0, 0, 0)', 'solid chip by default');
assert.equal(bgs[2], 'rgba(0, 0, 0, 0)', 'author can opt out');
await page.setViewportSize({ width: 600, height: 800 });
b = await boxes();
assert.equal(new Set(b.map((p) => p.x)).size, 1, 'all stack together, never two and one');
assert.equal(new Set(b.map((p) => p.y)).size, 3);

await browser.close();
assert.deepEqual(errors, []);
console.log('split-plates: all checks passed');
