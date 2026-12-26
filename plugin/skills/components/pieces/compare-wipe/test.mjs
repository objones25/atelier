// Behaviour check for compare-wipe. Run from the repo root: node plugin/skills/components/pieces/compare-wipe/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>t</title><body></body>' }));
const load = async (markup, scripts = [], styles = []) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

const markup = `<figure class="compare-wipe" id="c" style="width:400px;margin:0"><div class="compare-wipe__stage">
<div data-compare="before"><span>Before</span><div style="height:200px"></div></div>
<div data-compare="after"><span>After</span><div style="height:200px"></div></div></div></figure>`;
await load(markup, ['compare-wipe.js'], ['compare-wipe.css']);
const boxes = () => $(() => [...c.querySelectorAll('[data-compare]')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; }));
await $(() => compareWipe(c, { label: 'Station sign' }));
const slider = page.getByRole('slider', { name: 'Station sign: divider' });
assert.equal(await slider.inputValue(), '50');
const stacked = await boxes();
assert.deepEqual(stacked[0], stacked[1], 'layers sit on each other');
await page.keyboard.press('Tab');
await page.keyboard.press('Tab'); // the Side by side button comes first
assert.equal(await $(() => document.activeElement.type), 'range');
await page.keyboard.press('ArrowRight');
assert.equal(await slider.inputValue(), '51');
assert.equal(await slider.getAttribute('aria-valuetext'), '51% before, 49% after');
assert.equal(await $(() => c.style.getPropertyValue('--compare-wipe-at')), '51%');
await page.keyboard.press('Home');
assert.equal(await slider.inputValue(), '0');
await page.keyboard.press('PageUp');
assert.equal(await slider.inputValue(), '10');
const stage = await page.locator('.compare-wipe__stage').boundingBox();
await page.mouse.move(stage.x + 200, stage.y + 100);
await page.mouse.down();
await page.mouse.move(stage.x + 300, stage.y + 100);
await page.mouse.up();
assert.ok(Math.abs(Number(await slider.inputValue()) - 75) <= 1, 'dragging moves the divider to the pointer');
const toggle = page.getByRole('button', { name: 'Side by side' });
await toggle.click();
assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
assert.equal(await slider.isVisible(), false);
const side = await boxes();
assert.ok(side[1][0] > side[0][0] || side[1][1] > side[0][1], 'both visible in full');
assert.equal(await $(() => getComputedStyle(c.querySelector('[data-compare="after"]')).clipPath), 'none');
await assert.rejects($(() => { const f = document.createElement('figure'); compareWipe(f, { label: 'x' }); }), /before/);

// right to left: the divider still lands under the pointer
await load(markup.replace('<figure', '<figure dir="rtl"'), ['compare-wipe.js'], ['compare-wipe.css']);
await $(() => compareWipe(c, { label: 'S' }));
const rtl = await page.locator('.compare-wipe__stage').boundingBox();
await page.mouse.click(rtl.x + 80, rtl.y + 100);
assert.ok(Math.abs(Number(await page.locator('input[type="range"]').inputValue()) - 20) <= 1, 'value follows the pointer in RTL');

await browser.close();
assert.deepEqual(errors, []);
console.log('compare-wipe: all checks passed');
