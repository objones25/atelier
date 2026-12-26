// Run: node --test plugin/skills/components/pieces/scrub-number/scrub-number.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./scrub-number.js');
const s = globalThis.scrubNumber;
const r = { min: 0, max: 10, step: 0.1 };

test('values snap to the step from min and clamp, without float dust', () => {
  assert.equal(s.snap(0.1 + 0.2, r), 0.3);
  assert.equal(s.snap(0.26, r), 0.3);
  assert.equal(s.snap(-4, r), 0);
  assert.equal(s.snap(99, r), 10);
  assert.equal(s.snap(8, { min: 1, max: 9, step: 3 }), 7);
  assert.equal(s.snap(9, { min: 1, max: 9, step: 3 }), 7, 'max off the step grid is not invented');
});

test('keys: arrows move one step, pages ten, Home and End go to the limits', () => {
  assert.equal(s.key(5, 'ArrowUp', r), 5.1);
  assert.equal(s.key(5, 'ArrowRight', r), 5.1);
  assert.equal(s.key(5, 'ArrowDown', r), 4.9);
  assert.equal(s.key(5, 'ArrowLeft', r), 4.9);
  assert.equal(s.key(5, 'PageUp', r), 6);
  assert.equal(s.key(5, 'PageDown', r), 4);
  assert.equal(s.key(5, 'Home', r), 0);
  assert.equal(s.key(5, 'End', r), 10);
  assert.equal(s.key(10, 'ArrowUp', r), 10);
  assert.equal(s.key(5, 'Tab', r), null);
});

test('a drag moves one step per 4px, measured from where it began', () => {
  assert.equal(s.drag(5, 0, 4, r), 5);
  assert.equal(s.drag(5, 3, 4, r), 5);
  assert.equal(s.drag(5, 8, 4, r), 5.2);
  assert.equal(s.drag(5, -4000, 4, r), 0);
});

test('a bad range is refused', () => {
  for (const bad of [{ min: 0, max: 0, step: 1 }, { min: 0, max: 1, step: 0 }, { min: NaN, max: 1, step: 1 }]) assert.throws(() => s.snap(1, bad), RangeError);
});

test('a percent sign sits against its number; other units take a space', () => {
  assert.equal(s.text(74, { unit: '%', step: 1 }), '74%');
  assert.equal(s.text(1200.5, { prefix: '$', unit: 'per day', step: 0.5 }), '$1,200.5 per day');
});

test('Shift drags ten steps at a time, Alt takes four times the distance', () => {
  assert.equal(s.drag(5, 8, 4, r, { shiftKey: true }), 7);
  assert.equal(s.drag(5, 8, 4, r, { altKey: true }), 5);
  assert.equal(s.drag(5, 32, 4, r, { altKey: true }), 5.2);
});

test('in the page: Escape cancels a drag, and Backspace returns to the written value', async (t) => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent('<scrub-number value="12" min="0" max="99" step="1" label="Replicas">12</scrub-number>');
  await page.addScriptTag({ path: new URL('./scrub-number.js', import.meta.url).pathname });
  const el = page.locator('scrub-number');
  const value = () => el.evaluate((e) => e.value);
  const { x, y, width, height } = await el.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 40, y + height / 2);
  assert.equal(await value(), 22);
  await page.keyboard.down('Shift'); // a modifier pressed mid-drag changes the speed, without a jump
  await page.mouse.move(x + width / 2 + 44, y + height / 2);
  await page.keyboard.up('Shift');
  assert.equal(await value(), 32);
  await page.keyboard.press('Escape');
  assert.equal(await value(), 12, 'back to where the drag began');
  await page.mouse.move(x + width / 2 + 80, y + height / 2);
  assert.equal(await value(), 12, 'the drag is over');
  await page.mouse.up();
  await el.press('ArrowUp');
  await el.press('Backspace');
  assert.equal(await value(), 12);
});

const mount = async (t, html, { head = false } = {}) => {
  const { chromium } = await import('playwright');
  const { readFileSync } = await import('node:fs');
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const js = `<script>${readFileSync(new URL('./scrub-number.js', import.meta.url), 'utf8')}</script>`;
  await page.setContent(head ? `<head>${js}</head><body>${html}</body>` : `${html}${js}`);
  return page;
};
const tag = (attrs) => `<scrub-number id="s" label="L" ${attrs}>12</scrub-number>`;

test('a typed comma is a thousands separator or the entry is invalid', async (t) => {
  const page = await mount(t, tag('value="12" min="0" max="5000" step="0.5"'));
  const type = async (text) => { await page.focus('#s'); await page.keyboard.press('Enter'); await page.keyboard.type(text); await page.keyboard.press('Enter'); };
  await type('1,250.5');
  assert.equal(await page.evaluate(() => s.value), 1250.5);
  await type('2,5');
  assert.equal(await page.evaluate(() => document.querySelector('.scrub-number__input')?.getAttribute('aria-invalid')), 'true');
  assert.equal(await page.evaluate(() => s.value), 1250.5);
});

test('the number shows the decimals of min as well as step', async (t) => {
  const page = await mount(t, tag('value="2.5" min="0.5" max="10" step="1"'));
  assert.equal(await page.textContent('#s'), '2.5');
  assert.equal(await page.getAttribute('#s', 'aria-valuetext'), '2.5');
});

test('loaded from <head>, the authored text is not doubled and the value is there for scripts in the body', async (t) => {
  const page = await mount(t, `${tag('value="12" min="1" max="64" step="1"')}<script>window.early = document.getElementById('s').value</script>`, { head: true });
  assert.equal(await page.textContent('#s'), '12');
  assert.equal(await page.getAttribute('#s', 'aria-valuetext'), '12');
  assert.equal(await page.evaluate(() => window.early), 12);
});

test('Alt, Ctrl and Meta shortcuts are left to the browser', async (t) => {
  const page = await mount(t, tag('value="12" min="1" max="64" step="1"'));
  const taken = await page.evaluate(() => ['altKey', 'ctrlKey', 'metaKey'].filter((mod) => !s.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', [mod]: true, cancelable: true }))));
  assert.deepEqual(taken, []);
  assert.equal(await page.evaluate(() => s.value), 12);
});
