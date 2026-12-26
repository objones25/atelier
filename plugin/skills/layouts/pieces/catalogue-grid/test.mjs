// Behaviour check for catalogue-grid. Run from the repo root: node plugin/skills/layouts/pieces/catalogue-grid/test.mjs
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
  for (const f of ['catalogue-grid.css']) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
  return page;
};
// a real <img> with no intrinsic size, so the box has to be reserved by the piece
const img = (alt) => `<img src="http://piece.test/blank.svg" alt="${alt}">`;

const tile = (n) => `<li class="catalogue-grid__tile"><div class="catalogue-grid__plate">${img('Coat ' + n)}</div>
  <div class="catalogue-grid__caption"><a class="catalogue-grid__name" href="#c${n}">Coat ${n}</a><span class="catalogue-grid__value">€ 4${n}0</span><span class="catalogue-grid__note">Wool</span></div></li>`;
const page = await open(`<ul class="catalogue-grid">${[1, 2, 3, 4, 5].map(tile).join('')}</ul>`, { viewport: { width: 1200, height: 800 } });
const box = (sel) => page.locator(sel).first().boundingBox();
const plate = await box('.catalogue-grid__plate');
assert.ok(Math.abs(plate.height / plate.width - 1.25) < 0.01, `4/5 plate is reserved: ${plate.width}x${plate.height}`);
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('ul')).gridTemplateColumns.split(' ').length), 5);
const [name, value] = [await box('.catalogue-grid__name'), await box('.catalogue-grid__value')];
assert.ok(Math.abs(name.y + name.height - value.y - value.height) < 2, 'name and value share a line');
assert.ok(value.x > name.x + name.width, 'value sits at the right');
assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.getAttribute('href'), [plate.x + 50, plate.y + 50]), '#c1', 'the picture is part of the link');
await page.keyboard.press('Tab');
await page.keyboard.press('Tab');
assert.equal(await page.evaluate(() => document.activeElement.hash), '#c2', 'one tab stop per tile');
assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement, '::after').outlineStyle), 'solid', 'focus rings the whole tile');
await page.setViewportSize({ width: 390, height: 800 });
assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390);

await browser.close();
assert.deepEqual(errors, []);
console.log('catalogue-grid: all checks passed');
