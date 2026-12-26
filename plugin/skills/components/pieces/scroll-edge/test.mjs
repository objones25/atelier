// Behaviour check for scroll-edge. Run from the repo root: node plugin/skills/components/pieces/scroll-edge/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const tokens = path('../../../foundations/assets/tokens.css');
const load = async (markup, ...files) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  await page.addStyleTag({ path: tokens });
  for (const f of files) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
};
const $ = (fn, arg) => page.evaluate(fn, arg);
const wait = (ms) => page.waitForTimeout(ms);
const rows = (n) => Array.from({ length: n }, (_, i) => `<div style="height:20px">row ${i}</div>`).join('');
const markup = `<div class="scroll-edge" id="long"><div class="scroll-edge__box" tabindex="0" aria-label="Log" style="height:200px">${rows(60)}</div></div>
  <div class="scroll-edge" id="short"><div class="scroll-edge__box" style="height:200px">${rows(3)}</div></div>`;
const fades = (id) => $((id) => { const s = getComputedStyle(document.querySelector(`#${id} .scroll-edge__box`)); return [s.getPropertyValue('--scroll-edge-top'), s.getPropertyValue('--scroll-edge-bottom')].map(parseFloat); }, id);
const at = async (px) => { await $((px) => { document.querySelector('#long .scroll-edge__box').scrollTop = px; }, px); await wait(100); return fades('long'); };
await load(markup, 'scroll-edge.css');
await wait(100);
assert.deepEqual(await at(0), [0, 32], 'at the top only the bottom fades');
assert.deepEqual(await at(400), [32, 32]);
assert.deepEqual(await at(16), [16, 32], 'grows with the scroll');
assert.deepEqual(await at(5000), [32, 0], 'at the end only the top');
assert.deepEqual(await fades('short'), [0, 0], 'nothing to scroll, nothing faded');
assert.match(await $(() => getComputedStyle(document.querySelector('#long .scroll-edge__box')).maskImage), /linear-gradient/);
await page.focus('#long .scroll-edge__box');
await page.keyboard.press('Home');
assert.equal(await $(() => getComputedStyle(document.querySelector('#long')).outlineStyle), 'solid', 'the ring sits on the unmasked frame');
await page.emulateMedia({ reducedMotion: 'reduce' });
await load(markup, 'scroll-edge.css');
await wait(100);
assert.deepEqual(await at(16), [0, 32], 'reduced motion: on or off, never part way');
assert.deepEqual(await at(400), [32, 32]);
await page.emulateMedia({ forcedColors: 'active' });
assert.equal(await $(() => getComputedStyle(document.querySelector('#long .scroll-edge__box')).maskImage), 'none');

await browser.close();
assert.deepEqual(errors, []);
console.log('scroll-edge: all checks passed');
