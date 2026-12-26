// Behaviour check for the kit in a real browser. Run from the repo root: node plugin/skills/instruments/test.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(new URL('./pieces/punch-card/demo.html?bare', import.meta.url).href);
const stops = () => page.evaluate(() => document.querySelectorAll('#flags input[tabindex="0"]').length);
const at = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
assert.equal(await stops(), 1, 'one tab stop per card');
assert.equal(await page.getAttribute('#flags table', 'role'), 'grid');
await page.keyboard.press('Tab');
assert.equal(await at(), 'new-checkout in dev');
for (const [key, name] of [['ArrowRight', 'new-checkout in staging'], ['ArrowDown', 'address-autofill in staging'], ['End', 'address-autofill in prod'],
  ['ArrowRight', 'address-autofill in prod'], ['Home', 'address-autofill in dev'], ['Control+End', 'search-v3 in prod'], ['Control+Home', 'new-checkout in dev'], ['ArrowUp', 'new-checkout in dev']]) {
  await page.keyboard.press(key);
  assert.equal(await at(), name, key);
}
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Space');
assert.equal(await page.isChecked('#flags [aria-label="address-autofill in dev"]'), false, 'Space toggles');
assert.equal(await stops(), 1);
await page.click('#flags [aria-label="gift-wrap in canary"]');
await page.keyboard.press('Tab');
await page.keyboard.press('Shift+Tab');
assert.equal(await at(), 'gift-wrap in canary', 'Tab comes back to the last cell used');

await browser.close();
assert.deepEqual(errors, []);
console.log('instruments: all behaviour checks passed');
