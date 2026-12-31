import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from '../plugin/scripts/serve.mjs';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

// WCAG 2.5.8: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
test('in the hand of themes, the enlarged card leaves every other card enough room to click', async (t) => {
  const server = createServer(fileURLToPath(new URL('../plugin/', import.meta.url)));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await page.route('**/demo.html*', (route) => route.abort()); // the cards' size doesn't depend on their demos
  await page.goto(`http://127.0.0.1:${server.address().port}/gallery/atlas.html#fleet/step-form`);
  page.setDefaultTimeout(10_000);
  await page.getByRole('button', { name: 'Every theme' }).press('Enter'); // a card enlarges only for keyboard focus
  await page.evaluate(AXE);
  const small = [];
  for (const [width, height] of [[1024, 720], [1180, 720], [1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const cards = await page.locator('.fleet__card').count();
    assert.equal(cards, 16);
    for (let i = 0; i < cards; i++) {
      await page.locator('.fleet__card').nth(i).focus();
      small.push(...await page.evaluate(async (at) => {
        const big = document.activeElement;
        if (!big.matches('.fleet__card:focus-visible')) return [`${at}: ${big.dataset.swatch} is not shown as focused`];
        const { violations } = await window.axe.run('.fleet__hand', { runOnly: ['target-size'] });
        return violations.flatMap((v) => v.nodes.map((n) => `${at}: ${big.dataset.swatch} covers ${n.target.join(' ')}`));
      }, width));
    }
  }
  assert.deepEqual(small, []);

  // the pointer on the card beside the focused one: both are enlarged, and the one pointed at is in front
  await page.locator('.fleet__card').nth(0).focus();
  const next = await page.locator('.fleet__card').nth(1).boundingBox();
  await page.mouse.move(next.x + next.width * .8, next.y + next.height / 2);
  const order = await page.evaluate(() => [...document.querySelectorAll('.fleet__card')].slice(0, 2).map((c) => [c.matches(':hover, :focus-visible'), getComputedStyle(c).zIndex]));
  assert.deepEqual(order, [[true, '2'], [true, '2']]);
});
