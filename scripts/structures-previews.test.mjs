// A hover preview shows each structures drawing whole, as the gallery frames it (gallery/previews.js, focusOf).
// Run: node --test scripts/structures-previews.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from '../plugin/scripts/serve.mjs';

const DRAWINGS = {
  'city-skyline': '__stage', 'crane-progress': '__drawing', 'cutaway-house': '__drawing', 'elevation-plate': '__figure', interchange: '__stage',
  'lift-span': '__drawing', 'skyline-years': '__drawing', 'slab-block': '__drawing', 'street-lots': '__view', 'truss-span': '__drawing',
};
const FIRST_ROW_PX = 250; // a street wraps into rows and is far taller than a card: one row is enough

test('every structures preview frames its drawing', async (t) => {
  const server = createServer(fileURLToPath(new URL('../plugin', import.meta.url)));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, reducedMotion: 'reduce' });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const base = `http://127.0.0.1:${server.address().port}`;
  const cut = [];
  for (const [piece, part] of Object.entries(DRAWINGS)) {
    await page.goto(`${base}/skills/structures/pieces/${piece}/demo.html`);
    const selector = `.${piece}${part}`;
    await page.waitForFunction((s) => document.querySelector(s)?.getBoundingClientRect().height > 100, selector);
    const { focus, drawing } = await page.evaluate(async (s) => {
      const { focusOf } = await import('/gallery/previews.js');
      const box = (b) => ({ top: Math.round(b.top), bottom: Math.round(b.bottom) });
      return { focus: box(focusOf(document)), drawing: box(document.querySelector(s).getBoundingClientRect()) };
    }, selector);
    const bottom = piece === 'street-lots' ? drawing.top + FIRST_ROW_PX : drawing.bottom;
    if (focus.top > drawing.top || focus.bottom < bottom) cut.push(`${piece}: drawing ${drawing.top} to ${bottom}, preview ${focus.top} to ${focus.bottom}`);
  }
  assert.deepEqual(cut, []);
});
