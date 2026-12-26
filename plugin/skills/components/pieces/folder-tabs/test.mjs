// Behaviour check for folder-tabs. Run from the repo root: node plugin/skills/components/pieces/folder-tabs/test.mjs
import assert from 'node:assert/strict';
import { harness } from '../../../../scripts/piece-harness.mjs';

const h = await harness(import.meta.url, ['folder-tabs.css', 'folder-tabs.js']);
const page = await h.open(`<div class="folder-tabs"><div role="tablist" aria-label="Order">
  <button type="button" role="tab">Items</button><button type="button" role="tab">Delivery</button><button type="button" role="tab">Invoice</button></div>
  <div role="tabpanel">Three coats</div><div role="tabpanel">Friday</div><div role="tabpanel">INV-204</div></div>`);
await page.evaluate(() => folderTabs(document.querySelector('.folder-tabs')));
const state = () => page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map((t) => {
  const p = document.getElementById(t.getAttribute('aria-controls'));
  return `${t.getAttribute('aria-selected')}/${t.tabIndex}/${p.hidden}/${p.getAttribute('aria-labelledby') === t.id}`;
}));
const on = 'true/0/false/true', off = 'false/-1/true/true';
assert.deepEqual(await state(), [on, off, off]);
await page.focus('[role=tab]');
await page.keyboard.press('ArrowRight'); assert.deepEqual(await state(), [off, on, off]);
await page.keyboard.press('End'); assert.deepEqual(await state(), [off, off, on]);
await page.keyboard.press('ArrowRight'); assert.deepEqual(await state(), [on, off, off], 'wraps');
await page.click('[role=tab] >> nth=1'); assert.deepEqual(await state(), [off, on, off]);
// the chosen tab covers the panel's top edge, so the two read as one sheet
const seam = await page.evaluate(() => document.querySelector('[aria-selected=true]').getBoundingClientRect().bottom - document.querySelector('[role=tabpanel]:not([hidden])').getBoundingClientRect().top);
assert.ok(seam >= 1, `tab overlaps the panel border: ${seam}`);
await h.done('folder-tabs');
