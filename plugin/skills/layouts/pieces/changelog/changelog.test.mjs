// Run: node --test plugin/skills/layouts/pieces/changelog/changelog.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./changelog.js');
const c = globalThis.changelog;
const entries = [['feature', 'fix'], ['fix'], []];

test('a tag keeps the matching changes and drops entries with none', () => {
  assert.deepEqual(c.visible(entries, null), [true, true, true]);
  assert.deepEqual(c.visible(entries, 'feature'), [true, false, false]);
  assert.deepEqual(c.visible(entries, 'fix'), [true, true, false]);
  assert.equal(c.summary(entries, 'fix'), '2 changes tagged fix in 2 of 3 releases');
  assert.equal(c.summary(entries, 'feature'), '1 change tagged feature in 1 of 3 releases');
});

test('in a browser: a link to the current hash reveals a filtered-out release', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const release = (id, tag) => `<li class="changelog__entry" id="${id}"><ul><li data-tag="${tag}">x</li></ul></li>`;
    await page.setContent(`<div class="changelog"><ol class="changelog__list">${release('r1', 'fix')}${release('r2', 'feature')}</ol></div><a href="#r1">see r1</a>`);
    await page.addScriptTag({ path: fileURLToPath(new URL('changelog.js', import.meta.url)) });
    await page.evaluate(() => { window.log = changelog(document.querySelector('.changelog')); });
    await page.click('a');
    await page.click('button[data-filter="feature"]');
    assert.equal(await page.locator('#r1').isHidden(), true);
    await page.click('a');
    assert.equal(await page.locator('#r1').isHidden(), false);
    await page.evaluate(() => window.log.destroy());
  } finally { await browser.close(); }
});
