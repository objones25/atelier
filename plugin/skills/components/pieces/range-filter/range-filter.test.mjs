// Run: node --test plugin/skills/components/pieces/range-filter/range-filter.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./range-filter.js');
const f = globalThis.rangeFilter;
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const r = { min: 0, max: 1000, step: 10 };

test('bins count every value once, the top edge included', () => {
  assert.deepEqual(f.bins([0, 1, 5, 9, 10], 0, 10, 2).map((b) => b.count), [2, 3]);
  assert.deepEqual(f.bins([], 0, 10, 2).map((b) => [b.from, b.to, b.count]), [[0, 5, 0], [5, 10, 0]]);
});

test('count is inclusive at both thumbs', () => {
  assert.equal(f.count([1, 2, 3, 4], 2, 3), 2);
  assert.equal(f.count([1, 2, 3, 4], 0, 9), 4);
});

test('keys move one thumb; thumbs meet but never cross', () => {
  assert.deepEqual(f.key([200, 500], 0, 'ArrowRight', r), [210, 500]);
  assert.deepEqual(f.key([200, 500], 1, 'ArrowDown', r), [200, 490]);
  assert.deepEqual(f.key([200, 500], 0, 'PageUp', r), [300, 500]);
  assert.deepEqual(f.key([200, 500], 1, 'PageDown', r), [200, 400]);
  assert.deepEqual(f.key([200, 500], 0, 'End', r), [500, 500]);
  assert.deepEqual(f.key([200, 500], 1, 'Home', r), [200, 200]);
  assert.deepEqual(f.key([200, 500], 0, 'Home', r), [0, 500]);
  assert.deepEqual(f.key([200, 500], 1, 'End', r), [200, 1000]);
  assert.equal(f.key([200, 500], 0, 'Tab', r), null);
});

test('snapping keeps max reachable when it is off the step grid', () => {
  assert.equal(f.snap(999, { min: 0, max: 995, step: 10 }), 995);
  assert.equal(f.snap(994, { min: 0, max: 995, step: 10 }), 995);
  assert.equal(f.snap(0.1 + 0.2, { min: 0, max: 1, step: 0.1 }), 0.3);
});

let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
});
after(() => browser.close());

const load = async () => {
  await page.goto('about:blank'); // a fresh registry
  await page.setContent('<div style="width:500px"><range-filter label="Latency" unit="ms" noun="requests" min="0" max="1000" step="10"></range-filter></div>');
  await page.addStyleTag({ path: here('range-filter.css') });
  await page.addScriptTag({ path: here('range-filter.js') });
  await page.evaluate(() => {
    const el = document.querySelector('range-filter');
    window.events = [];
    el.addEventListener('change', (e) => events.push(e.detail));
    el.data = Array.from({ length: 4810 }, (_, i) => i % 1000);
  });
};
const text = () => page.textContent('.range-filter__count');
const aria = (i, name) => page.locator('[role="slider"]').nth(i).getAttribute(name);

test('two slider thumbs with dependent limits, and a live count', async () => {
  await load();
  assert.equal(await text(), '4,810 of 4,810 requests');
  await page.locator('[role="slider"]').nth(0).focus();
  await page.keyboard.press('PageUp');
  assert.equal(await aria(0, 'aria-valuenow'), '100');
  assert.equal(await aria(0, 'aria-valuetext'), '100 ms');
  assert.equal(await aria(1, 'aria-valuemin'), '100');
  assert.equal(await text(), '4,310 of 4,810 requests');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Home');
  assert.equal(await aria(1, 'aria-valuenow'), '100');
  assert.equal(await aria(0, 'aria-valuemax'), '100');
  assert.deepEqual((await page.evaluate(() => events)).at(-1), { from: 100, to: 100, count: 5 });
});

test('pointer drags the nearest thumb and cannot push it past the other', async () => {
  await load();
  const track = await page.locator('.range-filter__track').boundingBox();
  const y = track.y + track.height / 2;
  await page.mouse.move(track.x + track.width * 0.8, y);
  await page.mouse.down();
  assert.equal(Number(await aria(1, 'aria-valuenow')), 800);
  await page.mouse.move(track.x - 50, y, { steps: 4 });
  await page.mouse.up();
  assert.deepEqual(await page.evaluate(() => document.querySelector('range-filter').value), [0, 0]);
});

test('the histogram has a table twin, and values outside the limits are refused', async () => {
  await load();
  assert.equal(await page.locator('table tbody tr').count(), 24);
  await assert.rejects(page.evaluate(() => { document.querySelector('range-filter').data = [5000]; }), /outside/);
  await assert.rejects(page.evaluate(() => { document.querySelector('range-filter').data = [NaN]; }), /finite/);
  assert.deepEqual(errors, []);
});

const bare = async (html, { css = false, js = true } = {}) => {
  await page.goto('about:blank');
  await page.setContent(html);
  if (css) await page.addStyleTag({ path: here('range-filter.css') });
  if (js) await page.addScriptTag({ path: here('range-filter.js') });
};
const ends = () => page.locator('.range-filter__ends span').allTextContents();

test('limits derived from the data survive no rows, one value and float steps', async () => {
  for (const [data, step, from, to] of [[[], 1, '0', '1'], [[5], 1, '5', '6'], [[5, 5], 2, '4', '6'], [[5, 5], 1, '5', '6'], [[0.35, 1], 0.01, '0.35', '1'], [[0.1, 0.7], 0.1, '0.1', '0.7']]) {
    await bare(`<range-filter label="L" step="${step}"></range-filter>`);
    await page.evaluate((d) => { document.querySelector('range-filter').data = d; }, data);
    const [lo, , hi] = await ends();
    assert.deepEqual([lo, hi], [from, to], `${JSON.stringify(data)} step ${step}`);
  }
});

test('float dust in the data does not put it outside its own limits', async () => {
  await bare('<range-filter label="L" step="0.1"></range-filter>');
  await page.evaluate(() => { document.querySelector('range-filter').data = [-1999.8000000000002, 1999.8000000000002]; });
  const [lo, , hi] = await ends();
  assert.deepEqual([lo, hi], ['-1,999.9', '1,999.9']);
});

test('right to left, the bars stay on the same scale as the thumbs', async () => {
  await bare('<div dir="rtl" style="width:400px"><range-filter label="L" min="0" max="100" bins="10"></range-filter></div>', { css: true });
  const inside = await page.evaluate(() => {
    const el = document.querySelector('range-filter');
    el.data = [1, 2, 3, 4];
    el.value = [0, 30];
    const box = (s) => el.querySelector(s).getBoundingClientRect();
    const bar = box('.range-filter__bars--in .range-filter__bar:not([data-empty])'), fill = box('.range-filter__fill');
    return bar.left >= fill.left - 1 && bar.right <= fill.right + 1;
  });
  assert.equal(inside, true);
});

test('data and value set before the element is defined are kept', async () => {
  await bare('<range-filter label="L"></range-filter>', { js: false });
  await page.evaluate(() => { const el = document.querySelector('range-filter'); el.data = [1, 9]; el.value = [2, 8]; });
  await page.addScriptTag({ path: here('range-filter.js') });
  assert.deepEqual(await page.evaluate(() => { const el = document.querySelector('range-filter'); return [el.data, el.value, el.querySelector('.range-filter__count').textContent]; }), [[1, 9], [2, 8], '0 of 2 rows']);
});
