// Run: node --test plugin/skills/fields/pieces/field-tide/field-tide.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

test('a threshold the demo talks about is visible on screen', async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
      await page.waitForTimeout(300);
      const tile = page.locator('field-tide[threshold]').first();
      const box = await tile.boundingBox();
      // the line sits where draw() puts it: 92% of the height spans min to max
      const y = box.y + box.height * (1 - 0.8 * 0.92);
      const clip = { x: box.x + 1, y: y - 2, width: box.width - 2, height: 4 };
      const shot = () => page.screenshot({ clip, fullPage: true });
      const withLine = await shot();
      await tile.evaluate((el) => el.removeAttribute('threshold'));
      assert.ok(!withLine.equals(await shot()), `${width}px: the threshold line is hidden`);
      await page.close();
    }
  } finally { await browser.close(); }
});
