// Run from the repo root: node plugin/skills/dataviz/pieces/scale-bar/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const tokens = file('../../../foundations/assets/tokens.css');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const load = async (markup, styles = [], scripts = []) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of [tokens, ...styles.map(file)]) await page.addStyleTag({ path: s });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

await load('', [], ['scale-bar.js']);
const pick = (perPx, maxPx) => $(([a, b]) => scaleBar.pick(a, b), [perPx, maxPx]);
assert.deepEqual(await pick(1, 160), { value: 100, px: 100 });
assert.deepEqual(await pick(0.25, 160), { value: 20, px: 80 });
assert.deepEqual(await pick(1, 200), { value: 200, px: 200 }, 'an exact fit is allowed');
// invariant over many scales: 1, 2 or 5 times a power of ten, never longer than the room, never under 2/5 of it
assert.equal(await $(() => {
  for (let i = -60; i <= 60; i++) for (const max of [40, 97, 160, 333]) {
    const perPx = 1.37 ** i, { value, px } = scaleBar.pick(perPx, max);
    const lead = value / 10 ** Math.floor(Math.log10(value) + 1e-9);
    if (![1, 2, 5].some((m) => Math.abs(lead - m) < 1e-6) || px > max * (1 + 1e-9) || px < max * 0.4 - 1e-6 || Math.abs(px * perPx - value) > value * 1e-9) return `${perPx} ${max} ${value} ${px}`;
  }
  return '';
}), '');
for (const bad of [[0, 100], [-1, 100], [NaN, 100], [1, 0], [Infinity, 100]]) await assert.rejects(pick(...bad), /positive/);

// follows the drawing as it resizes
await load('<div id="box" style="width:600px"><svg id="plan" viewBox="0 0 1200 600" style="width:100%;display:block"></svg><scale-bar for="plan" per-unit="10" unit="mm"></scale-bar></div>', ['scale-bar.css'], ['scale-bar.js']);
const state = async () => { await page.waitForTimeout(80); return $(() => { const s = document.querySelector('scale-bar'); return [s.getAttribute('aria-label'), Math.round(s.querySelector('.scale-bar__rule').getBoundingClientRect().width)]; }); };
assert.deepEqual(await state(), ['Scale: this bar is 2,000 mm', 100]); // 600px shows 12,000 mm: 20 mm per px
await $(() => { document.getElementById('box').style.width = '300px'; });
assert.deepEqual(await state(), ['Scale: this bar is 5,000 mm', 125]);
await $(() => { document.getElementById('box').style.width = '1200px'; });
assert.deepEqual(await state(), ['Scale: this bar is 1,000 mm', 100]);
await $(() => { document.querySelector('scale-bar').setAttribute('per-unit', '1'); });
assert.deepEqual(await state(), ['Scale: this bar is 100 mm', 100]);
// without for, per-px is used as given
await load('<scale-bar per-px="0.5" unit="µm"></scale-bar>', ['scale-bar.css'], ['scale-bar.js']);
assert.deepEqual(await state(), ['Scale: this bar is 50 µm', 100]);
for (const bad of ['<scale-bar unit="mm"></scale-bar>', '<scale-bar per-px="1"></scale-bar>', '<scale-bar for="nope" per-unit="1" unit="m"></scale-bar>']) {
  const before = errors.length;
  await $((m) => { document.body.innerHTML = m; }, bad);
  await page.waitForTimeout(80);
  assert.match(errors.splice(before).join(), /scale-bar:/, bad);
}

// an <img> is measured by its content box and its object-fit; each of these shows 1 CSS px per natural px
const square = (n) => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${n}' height='${n}'/>`;
for (const [style, natural, mm] of [
  ['padding:50px;width:200px;height:200px', 200, 100],
  ['padding:0 100px;width:200px;height:200px', 200, 100],
  ['padding:30px 0 0;width:200px;height:200px', 200, 100],
  ['width:800px;height:800px;object-fit:none', 200, 100],
  ['width:800px;height:400px;object-fit:scale-down', 200, 100],
]) {
  await load(`<img id="i" style="${style}" src="${square(natural)}"><br><scale-bar for="i" per-unit="1" unit="mm"></scale-bar>`, ['scale-bar.css'], ['scale-bar.js']);
  assert.deepEqual(await state(), [`Scale: this bar is ${mm} mm`, mm], style);
}
// scale-down still shrinks: a 400px picture in a 200px box is half size
await load(`<img id="i" style="width:200px;height:200px;object-fit:scale-down" src="${square(400)}"><br><scale-bar for="i" per-unit="1" unit="mm"></scale-bar>`, ['scale-bar.css'], ['scale-bar.js']);
assert.deepEqual(await state(), ['Scale: this bar is 200 mm', 100]);

await browser.close();
assert.deepEqual(errors, []);
console.log('scale-bar: all checks passed');
