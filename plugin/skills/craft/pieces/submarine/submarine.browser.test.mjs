// Run: node --test plugin/skills/craft/pieces/submarine/submarine.browser.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

test('on a narrow page the depth numbers stay inside the element', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 600 } });
    await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
    await page.goto(new URL('demo.html', import.meta.url).href);
    await page.waitForFunction(() => document.querySelector('fleet-submarine')?.ready);
    for (const width of [272, 342, 600]) {
      const over = await page.evaluate((w) => {
        const el = document.querySelector('fleet-submarine');
        el.style.width = `${w}px`;
        const left = el.getBoundingClientRect().left;
        return el.ticks.map((t) => Math.round(left - t.getBoundingClientRect().left)).filter((px) => px > 0);
      }, width);
      assert.deepEqual(over, [], `px past the left edge at ${width}`);
    }
  } finally { await browser.close(); }
});
