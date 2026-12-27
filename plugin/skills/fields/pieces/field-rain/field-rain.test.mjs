// Run: node --test plugin/skills/fields/pieces/field-rain/field-rain.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

test('no streak runs through the text in a service row', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const texts = page.locator('.services field-rain > :is(h2, p)');
    assert.equal(await texts.count(), 4);
    for (let i = 0; i < 4; i++) {
      const text = texts.nth(i);
      const clip = await text.evaluate((el) => {
        el.scrollIntoView({ block: 'center' });
        const range = document.createRange();
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      });
      const withRain = await page.screenshot({ clip });
      // opacity, not visibility: on Linux a hidden canvas switches the text to subpixel antialiasing, which differs on every glyph edge
      await text.evaluate((el) => { el.parentElement.canvas.style.opacity = '0'; });
      assert.ok(withRain.equals(await page.screenshot({ clip })), `rain shows through "${await text.textContent()}"`);
      await text.evaluate((el) => { el.parentElement.canvas.style.opacity = ''; });
    }
  } finally { await browser.close(); }
});
