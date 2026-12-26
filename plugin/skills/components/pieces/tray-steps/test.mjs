// Behaviour check for tray-steps. Run from the repo root: node plugin/skills/components/pieces/tray-steps/test.mjs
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
const markup = `<button id="open">Delete</button><tray-steps><dialog aria-label="Delete dataset">
  <section><h2>Delete dataset</h2><p>One line.</p><button data-next>Continue</button></section>
  <section><h2>Type the name</h2><p>a<br>b<br>c<br>d<br>e</p><input aria-label="Name" required pattern="plots"><button data-next>Continue</button></section>
  <section><h2>Last check</h2><button data-close>Cancel</button></section></dialog></tray-steps>`;
const open = () => $(() => { document.getElementById('open').focus(); document.querySelector('tray-steps').show(); });
const shown = () => $(() => [...document.querySelectorAll('section')].map((s) => !s.hidden));
const focused = () => $(() => document.activeElement.textContent);
const said = () => $(() => document.querySelector('[role="status"]').textContent);
const anims = () => $(() => ({ tray: document.querySelector('dialog').getAnimations().map((a) => a.effect.getKeyframes()[0].transform), step: document.querySelector('section:not([hidden])').getAnimations().map((a) => a.effect.getKeyframes()[0].transform) }));
const top = () => $(() => document.querySelector('dialog').getBoundingClientRect().top);

await load(markup, 'tray-steps.css', 'tray-steps.js');
await open(); await wait(700);
assert.deepEqual(await shown(), [true, false, false]);
assert.equal(await focused(), 'Delete dataset');
assert.equal(await page.isVisible('.tray-steps__back'), false, 'no back on step 1');
assert.equal(await page.textContent('.tray-steps__count'), 'Step 1 of 3');
assert.equal(await $(() => Math.round(document.querySelector('dialog').getBoundingClientRect().bottom - innerHeight)), 0, 'sits on the bottom edge');
const t1 = await top();
await page.click('section:not([hidden]) [data-next]');
let a = await anims();
assert.match(a.tray[0], /^translateY\([\d.]+px\)$/, 'taller step: starts low and rises');
assert.equal(a.step[0], 'translateX(24px)', 'forward enters from the right');
assert.ok(Math.abs((await top()) - t1) < 2, 'the top edge does not jump');
assert.equal(await focused(), 'Type the name');
assert.equal(await said(), 'Step 2 of 3');
await wait(400);
// an invalid field holds the step
await page.click('section:not([hidden]) [data-next]');
assert.deepEqual(await shown(), [false, true, false]);
await page.click('.tray-steps__back');
a = await anims();
assert.match(a.tray[0], /^translateY\(-[\d.]+px\)$/, 'shorter step: starts high and drops');
assert.equal(a.step[0], 'translateX(-24px)', 'back enters from the left');
assert.equal(await said(), 'Step 1 of 3');
await page.keyboard.press('Escape'); await wait(50);
assert.equal(await $(() => document.querySelector('dialog').open), true, 'Esc slides out');
await wait(700);
assert.equal(await $(() => document.querySelector('dialog').open), false);
assert.equal(await $(() => document.activeElement.id), 'open');
// reopening starts over with an empty form
await open(); await wait(700);
await page.click('section:not([hidden]) [data-next]');
await page.fill('input', 'plots');
await page.press('input', 'Enter');
assert.deepEqual(await shown(), [false, false, true], 'Enter in a field goes on');
await page.click('[data-close]'); await wait(700);
await open();
assert.deepEqual(await shown(), [true, false, false]);
assert.equal(await page.inputValue('input'), '');

await page.emulateMedia({ reducedMotion: 'reduce' });
await load(markup, 'tray-steps.css', 'tray-steps.js');
await open();
await page.click('section:not([hidden]) [data-next]');
a = await anims();
assert.deepEqual(a, { tray: [], step: [] }, 'reduced motion: instant swap');
assert.equal(await said(), 'Step 2 of 3');

await browser.close();
assert.deepEqual(errors, []);
console.log('tray-steps: all checks passed');
