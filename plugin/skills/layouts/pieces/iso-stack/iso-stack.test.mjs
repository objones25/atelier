// Run: node --test plugin/skills/layouts/pieces/iso-stack/iso-stack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./iso-stack.js');
const { faces } = globalThis.isoStack;
const file = (n) => fileURLToPath(new URL(n, import.meta.url));
const points = (d) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);

test('top faces are true isometric: height to width 0.577', () => {
  for (const shape of ['plate', 'box', 'disc']) {
    const { top } = faces(shape, 100, 10);
    if (shape === 'disc') { assert.match(top, /A100 57\.7 /); continue; }
    const xs = points(top).map((p) => p[0]), ys = points(top).map((p) => p[1]);
    assert.ok(Math.abs((Math.max(...ys) - Math.min(...ys)) / (Math.max(...xs) - Math.min(...xs)) - 0.577) < 1e-3, shape);
  }
  assert.throws(() => faces('sphere', 100, 10), RangeError);
});

test('in the page: one layer per item, labels level with their layer, list kept', async () => {
  const browser = await chromium.launch();
  try {
    const html = `<iso-stack><ol><li>Sensors <span>6 pillows</span></li><li data-highlight>Logger</li><li><a href="#x">Archive</a></li></ol></iso-stack>`;
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent(html);
    await page.addStyleTag({ path: file('iso-stack.css') });
    await page.addScriptTag({ path: file('iso-stack.js') });
    assert.equal(await page.locator('.iso-stack__layer').count(), 3);
    assert.equal(await page.locator('.iso-stack__layer[data-highlight]').count(), 1);
    assert.equal(await page.locator('svg').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('ol li').count(), 3);
    const level = () => page.evaluate(() => [...document.querySelectorAll('.iso-stack__leader')].map((l, i) => {
      const li = document.querySelectorAll('li')[i].getBoundingClientRect(), r = l.getBoundingClientRect();
      return Math.abs(r.y - (li.y + li.height / 2));
    }));
    for (const off of await level()) assert.ok(off < 2, `label ${off}px off its leader`);
    await page.locator('a').focus();
    assert.equal(await page.locator('.iso-stack__layer[data-active]').count(), 1, 'focus marks its layer');
    await page.evaluate(() => document.querySelector('li').insertAdjacentText('beforeend', ' and a very long description of every sensor on the mast that wraps over several lines'));
    await page.waitForTimeout(100);
    for (const off of await level()) assert.ok(off < 2, `after growth ${off}px off`);
    assert.deepEqual(errors, []);
    const bare = await browser.newPage({ javaScriptEnabled: false });
    await bare.setContent(`<style>${readFileSync(file('iso-stack.css'), 'utf8')}</style>${html}`);
    assert.ok(await bare.locator('li').first().isVisible());
  } finally { await browser.close(); }
});
