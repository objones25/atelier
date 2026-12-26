// Behaviour check for fan-menu. Run from the repo root: node plugin/skills/components/pieces/fan-menu/test.mjs
import assert from 'node:assert/strict';
import { harness } from '../../../../scripts/piece-harness.mjs';

const h = await harness(import.meta.url, ['fan-menu.css', 'fan-menu.js']);
const page = await h.open(`<div class="fan-menu" style="position:absolute;left:300px;top:400px" data-from="180" data-to="270">
  <button type="button" class="fan-menu__toggle">Add</button>
  <ul class="fan-menu__items" aria-label="Add to the board"><li><button type="button">Note</button></li><li><button type="button">Photo</button></li><li><button type="button">Link</button></li></ul></div>
  <button id="after">After</button>`, { reducedMotion: 'reduce' });
await page.evaluate(() => fanMenu(document.querySelector('.fan-menu')));
const expanded = () => page.getAttribute('.fan-menu__toggle', 'aria-expanded');
const visible = () => page.locator('.fan-menu__items button').first().isVisible();
const focused = () => page.evaluate(() => document.activeElement.textContent);
const at = async (i) => { const r = await page.locator('.fan-menu__items button').nth(i).boundingBox(), t = await page.locator('.fan-menu__toggle').boundingBox(); return [r.x + r.width / 2 - t.x - t.width / 2, r.y + r.height / 2 - t.y - t.height / 2]; };

assert.equal(await expanded(), 'false');
assert.equal(await visible(), false, 'closed items are out of the tab order');
await page.focus('.fan-menu__toggle'); await page.keyboard.press('Enter');
assert.equal(await expanded(), 'true');
const [first, last] = [await at(0), await at(2)];
assert.ok(first[0] < -80 && Math.abs(first[1]) < 2, `first item is due left: ${first}`);
assert.ok(last[1] < -80 && Math.abs(last[0]) < 2, `last item is straight up: ${last}`);
assert.ok(Math.abs(Math.hypot(...await at(1)) - Math.hypot(...first)) < 2, 'all on one arc');
await page.keyboard.press('ArrowDown'); assert.equal(await focused(), 'Note');
await page.keyboard.press('ArrowDown'); assert.equal(await focused(), 'Photo');
await page.keyboard.press('Escape');
assert.equal(await expanded(), 'false');
assert.equal(await focused(), 'Add');
await page.keyboard.press('Enter'); await page.click('.fan-menu__items li:nth-child(2) button');
assert.equal(await expanded(), 'false', 'choosing closes');
await page.click('.fan-menu__toggle'); await page.click('#after');
assert.equal(await expanded(), 'false', 'clicking away closes');
await h.done('fan-menu');
