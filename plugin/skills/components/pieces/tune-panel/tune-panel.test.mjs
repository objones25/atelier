// Run: node --test plugin/skills/components/pieces/tune-panel/tune-panel.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));

let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
});
after(() => browser.close());

const load = async () => {
  await page.goto('about:blank'); // a fresh registry
  await page.setContent(`<tune-panel label="Chart"><details open><summary>Lines</summary>
    <div class="tune-panel__row"><span class="tune-panel__label">Stroke</span><scrub-number name="stroke" value="2" min="0" max="12" step="0.5" unit="px" label="Stroke">2.0 px</scrub-number></div>
    <div class="tune-panel__row"><label for="c">Colour</label><input id="c" type="color" name="colour" value="#336699"></div>
    <div class="tune-panel__row"><label for="g">Grid</label><input id="g" type="checkbox" name="grid" checked></div>
    <div class="tune-panel__row"><label for="s">Curve</label><select id="s" name="curve"><option>linear</option><option selected>monotone</option></select></div>
  </details></tune-panel>`);
  await page.addStyleTag({ path: here('tune-panel.css') });
  await page.addScriptTag({ path: here('../scrub-number/scrub-number.js') });
  await page.addScriptTag({ path: here('tune-panel.js') });
};
const values = () => page.evaluate(() => document.querySelector('tune-panel').values);
const START = { stroke: 2, colour: '#336699', grid: true, curve: 'monotone' };

test('values are typed; each row resets on its own and the reset shows only when needed', async () => {
  await load();
  assert.deepEqual(await values(), START);
  assert.equal(await page.locator('.tune-panel__reset:visible').count(), 0);
  await page.focus('scrub-number');
  await page.keyboard.press('ArrowUp');
  await page.uncheck('#g');
  await page.selectOption('#s', 'linear');
  assert.equal(await page.locator('.tune-panel__reset:visible').count(), 3);
  await page.getByRole('button', { name: 'Reset Stroke to 2.0 px' }).click();
  assert.deepEqual(await values(), { ...START, grid: false, curve: 'linear' });
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SCRUB-NUMBER', 'focus goes back to the control');
  assert.equal(await page.locator('.tune-panel__reset:visible').count(), 2);
});

test('dragging the label scrubs the number through scrub-number itself', async () => {
  await load();
  const box = await page.locator('.tune-panel__label').boundingBox();
  await page.mouse.move(box.x + 5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 45, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.equal((await values()).stroke, 7);
  await page.mouse.move(box.x + 100, box.y + box.height / 2);
  assert.equal((await values()).stroke, 7, 'the drag ended on release');
});

test('copy values writes JSON; a refused clipboard shows it instead', async () => {
  await load();
  await page.evaluate(() => { window.written = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => written.push(t) } }); });
  await page.getByRole('button', { name: 'Copy values' }).click();
  assert.deepEqual(JSON.parse(await page.evaluate(() => written[0])), START);
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
  await page.getByRole('button', { name: 'Copy values' }).click();
  assert.deepEqual(JSON.parse(await page.inputValue('.tune-panel__json')), START);
});

test('setting values is partial, updates the reset buttons and refuses unknown names', async () => {
  await load();
  await page.evaluate(() => { document.querySelector('tune-panel').values = { stroke: 4, grid: false }; });
  assert.deepEqual(await values(), { ...START, stroke: 4, grid: false });
  assert.equal(await page.locator('.tune-panel__reset:visible').count(), 2);
  await assert.rejects(page.evaluate(() => { document.querySelector('tune-panel').values = { nope: 1 }; }), /no row "nope"/);
  assert.deepEqual(errors, []);
});

test('an empty number field reads as null, not zero', async () => {
  await page.goto('about:blank');
  await page.setContent('<tune-panel><div class="tune-panel__row"><label for="n">N</label><input id="n" type="number" name="n" value="5"></div></tune-panel>');
  await page.addScriptTag({ path: here('tune-panel.js') });
  await page.fill('#n', '');
  assert.deepEqual(await values(), { n: null });
});
