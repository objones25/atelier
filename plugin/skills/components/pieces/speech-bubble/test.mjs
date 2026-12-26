// Behaviour check for speech-bubble. Run from the repo root: node plugin/skills/components/pieces/speech-bubble/test.mjs
import assert from 'node:assert/strict';
import { harness } from '../../../../scripts/piece-harness.mjs';

const h = await harness(import.meta.url, ['speech-bubble.css', 'speech-bubble.js']);
for (const fallback of [false, true]) {
  const page = await h.open(`<button type="button" popovertarget="low" style="position:absolute;left:300px;top:400px">Why</button>
    <button type="button" popovertarget="high" style="position:absolute;left:2px;top:2px">Who</button>
    <div id="low" popover>Held for review until Friday.</div><div id="high" popover>Ana Ruiz asked for the change.</div>`, { viewport: { width: 700, height: 600 } });
  await page.evaluate((f) => document.querySelectorAll('[popover]').forEach((p) => speechBubble(p, { fallback: f })), fallback);
  for (const [id, side] of [['low', 'top'], ['high', 'bottom']]) {
    await page.click(`[popovertarget=${id}]`);
    await page.waitForTimeout(400);
    const bubble = await page.locator(`#${id}`).boundingBox(), button = await page.locator(`[popovertarget=${id}]`).boundingBox();
    assert.equal(await page.getAttribute(`#${id}`, 'data-side'), side, `${id} opens on the ${side} (fallback ${fallback})`);
    assert.ok(side === 'top' ? bubble.y + bubble.height <= button.y : bubble.y >= button.y + button.height, 'clear of its button');
    assert.ok(bubble.x >= 0 && bubble.x + bubble.width <= 700, 'inside the window');
    const tail = await page.locator(`#${id} .speech-bubble__tail`).boundingBox();
    const aim = button.x + button.width / 2;
    assert.ok(Math.abs(tail.x + tail.width / 2 - aim) < 14, `tail points at the button: ${tail.x + tail.width / 2} vs ${aim}`);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(`#${id}`).isVisible(), false);
  }
  await page.close();
}
await h.done('speech-bubble');
