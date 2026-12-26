// Behaviour check for press-feel. Run from the repo root: node plugin/skills/motion/pieces/press-feel/test.mjs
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
const markup = '<button id="a" class="press-feel">Water on</button><button id="b" class="press-feel press-feel--card">Plot 14</button><button id="c" class="press-feel" style="--press-feel-scale:0.9">Knob</button><button id="d" class="press-feel" disabled>Closed</button>';
const held = async (id) => {
  const box = await page.locator(id).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await wait(300);
  const scale = await $((id) => getComputedStyle(document.querySelector(id)).scale, id);
  await page.mouse.up();
  return scale;
};
await load(markup, 'press-feel.css');
assert.equal(await held('#a'), '0.97');
assert.equal(await held('#b'), '0.99', 'a wide card shrinks less');
assert.equal(await held('#c'), '0.9', 'knob');
assert.equal(await held('#d'), 'none', 'disabled does not react');
await page.emulateMedia({ reducedMotion: 'reduce' });
await load(markup, 'press-feel.css');
assert.equal(await held('#a'), 'none', 'reduced motion: no scale');

await browser.close();
assert.deepEqual(errors, []);
console.log('press-feel: all checks passed');
