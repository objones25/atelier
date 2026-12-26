// Behaviour check for tick-ruler. Run from the repo root: node plugin/skills/instruments/pieces/tick-ruler/test.mjs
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
const markup = '<div style="width:600px"><tick-ruler label="Replay hour" min="0" max="48" value="12" major="6"></tick-ruler></div>';
const setup = async () => {
  await load(markup, 'tick-ruler.css', 'tick-ruler.js');
  await $(() => {
    const r = document.querySelector('tick-ruler');
    r.format = (v) => `${v} h`;
    r.marks = [{ value: 14, label: 'pump restart' }];
    window.log = [];
    r.addEventListener('input', () => log.push(['input', r.value]));
    r.addEventListener('change', () => log.push(['change', r.value]));
  });
  await wait(100);
};
const slider = () => page.getByRole('slider', { name: 'Replay hour' });
const value = () => $(() => document.querySelector('tick-ruler').value);
// which tick is under the needle
const under = () => $(() => {
  const needle = document.querySelector('.tick-ruler__needle').getBoundingClientRect();
  const x = needle.left + needle.width / 2;
  return [...document.querySelectorAll('.tick-ruler__tick')].findIndex((t) => { const b = t.getBoundingClientRect(); return b.left <= x && x < b.right; });
});
await setup();
assert.equal(await value(), 12);
assert.equal(await under(), 12, 'starts with the value under the needle');
assert.equal(await slider().getAttribute('aria-valuetext'), '12 h');
assert.deepEqual(await $(() => log), [], 'setting up says nothing');
await slider().focus();
for (const [key, want] of [['ArrowRight', 13], ['ArrowUp', 14], ['PageUp', 20], ['PageDown', 14], ['ArrowLeft', 13], ['ArrowDown', 12], ['End', 48], ['ArrowRight', 48], ['Home', 0], ['ArrowLeft', 0]]) {
  await page.keyboard.press(key);
  assert.equal(await value(), want, key);
  assert.equal(await under(), want, `${key}: keyboard jumps are instant`);
}
await $(() => { log.length = 0; });
await page.keyboard.press('ArrowRight');
await wait(100);
assert.deepEqual(await $(() => log), [['input', 1], ['change', 1]], 'once each');
await $(() => { document.querySelector('tick-ruler').value = 14; });
assert.equal(await slider().getAttribute('aria-valuetext'), '14 h, pump restart');
// native scrolling moves the value
await $(() => { log.length = 0; const s = document.querySelector('[role="slider"]'); const gap = document.querySelector('.tick-ruler__tick').offsetWidth; s.scrollLeft = gap * 30; });
await wait(400);
assert.equal(await value(), 30);
assert.deepEqual(await $(() => log), [['input', 30], ['change', 30]]);
// mouse drag scrubs, pulling the ruler the way the hand moves
const box = await slider().boundingBox();
const gap = await $(() => document.querySelector('.tick-ruler__tick').offsetWidth);
await page.mouse.move(box.x + 300, box.y + 20);
await page.mouse.down();
await page.mouse.move(box.x + 300 - gap * 5, box.y + 20, { steps: 5 });
await page.mouse.up();
await wait(700);
assert.equal(await value(), 35);
// click a tick to go to it
await page.mouse.click(box.x + 300 - gap * 4, box.y + 20);
await wait(900);
assert.equal(await value(), 31);
assert.equal(await under(), 31);
await $(() => { document.querySelector('tick-ruler').value = 999; });
assert.equal(await value(), 48, 'clamped');
const bad = await $(() => { const r = document.createElement('tick-ruler'); r.setAttribute('max', '100000'); try { r.connectedCallback(); return ''; } catch (e) { return e.message; } });
assert.match(bad, /500/);
await page.emulateMedia({ reducedMotion: 'reduce' });
await setup();
const b2 = await slider().boundingBox();
await page.mouse.click(b2.x + 300 + gap * 6, b2.y + 20);
await wait(30);
assert.equal(await under(), 18, 'reduced motion: a click jumps');

await browser.close();
assert.deepEqual(errors, []);
console.log('tick-ruler: all checks passed');
