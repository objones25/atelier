// Behaviour check for radial-menu. Run from the repo root: node plugin/skills/components/pieces/radial-menu/test.mjs
import assert from 'node:assert/strict';
import { harness } from '../../../../scripts/piece-harness.mjs';

const h = await harness(import.meta.url, ['radial-menu.css', 'radial-menu.js']);
const page = await h.open(`<button id="open" style="position:absolute;left:400px;top:300px">Actions</button>
  <div id="area" style="position:absolute;left:0;top:0;width:200px;height:200px">Map</div>`);
await page.evaluate(() => {
  window.picked = [];
  const items = ['Copy', 'Move', 'Pin', 'Share', 'Delete'].map((label) => ({ label, disabled: label === 'Pin', onSelect: () => window.picked.push(label) }));
  radialMenu(document.getElementById('open'), { label: 'File actions', items, area: document.getElementById('area') });
});
const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent);
const isOpen = () => page.evaluate(() => document.querySelector('.radial-menu').matches(':popover-open'));
// the popover's toggle event, which places and focuses, arrives a task later
const opened = () => page.waitForFunction(() => document.activeElement.getAttribute('role') === 'menuitem', null, { timeout: 2000 });
const centre = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);

assert.equal(await page.getAttribute('#open', 'aria-expanded'), 'false');
await page.focus('#open'); await page.keyboard.press('Enter'); await opened();
assert.equal(await isOpen(), true);
assert.equal(await focused(), 'Copy', 'the first item takes focus');
const [bx, by] = await centre('#open'), [mx, my] = await centre('.radial-menu');
assert.ok(Math.abs(bx - mx) < 2 && Math.abs(by - my) < 2, 'centred on its button');
await page.keyboard.press('ArrowRight'); assert.equal(await focused(), 'Move');
await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.equal(await focused(), 'Delete', 'wraps');
await page.keyboard.press('Home'); await page.keyboard.press('s'); assert.equal(await focused(), 'Share', 'first letter');
await page.keyboard.press('Enter');
assert.equal(await isOpen(), false);
assert.deepEqual(await page.evaluate(() => window.picked), ['Share']);
assert.equal(await page.evaluate(() => document.activeElement.id), 'open', 'focus returns');
await page.keyboard.press('Enter'); await opened(); await page.keyboard.press('p'); await page.keyboard.press('Enter');
assert.equal(await isOpen(), true, 'a disabled item does nothing');
await page.keyboard.press('Escape');
assert.equal(await isOpen(), false);
// around the pointer, and pulled back inside the window at its corner
await page.mouse.click(5, 5, { button: 'right' }); await opened();
assert.equal(await isOpen(), true);
const box = await page.locator('.radial-menu').boundingBox();
assert.ok(box.x >= 0 && box.y >= 0, 'stays in the window');
assert.equal(await page.locator('.radial-menu [role=menuitem]').count(), 5);
await assert.rejects(page.evaluate(() => radialMenu(document.getElementById('open'), { label: 'x', items: [] })), /2 to 8 items/);
await h.done('radial-menu');
