// Behaviour check for label-morph. Run from the repo root: node plugin/skills/motion/pieces/label-morph/test.mjs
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
await load('', 'label-morph.js');
const split = (a, b) => $(([a, b]) => labelMorph.split(a, b), [a, b]);
assert.deepEqual(await split('Continue', 'Confirm'), { prefix: 'Con', from: 'tinue', to: 'firm', suffix: '' });
assert.deepEqual(await split('Save draft', 'Send draft'), { prefix: 'S', from: 'ave', to: 'end', suffix: ' draft' });
assert.deepEqual(await split('aa', 'aaa'), { prefix: 'aa', from: '', to: 'a', suffix: '' }, 'prefix and suffix never overlap');
assert.deepEqual(await split('same', 'same'), { prefix: 'same', from: '', to: '', suffix: '' });
assert.deepEqual(await split('ok 👍🏽', 'ok 👍'), { prefix: 'ok ', from: '👍🏽', to: '👍', suffix: '' }, 'whole graphemes');

await load('<button id="b" style="font:16px monospace"><label-morph reserve="Confirm|Publishing now">Continue</label-morph></button>', 'label-morph.css', 'label-morph.js');
await $(() => {
  window.heard = [];
  new MutationObserver(() => heard.push(document.querySelector('.label-morph__live').textContent)).observe(document.querySelector('.label-morph__live'), { childList: true, characterData: true, subtree: true });
});
const el = () => page.locator('label-morph');
const width = () => $(() => document.querySelector('button').offsetWidth);
const name = () => page.getByRole('button').evaluate((b) => b.querySelector('.label-morph__text').textContent);
const art = () => $(() => document.querySelector('.label-morph__art').textContent);
const w = await width();
await $(() => { document.querySelector('label-morph').label = 'Confirm'; });
assert.equal(await name(), 'Confirm');
assert.equal(await page.getByRole('button', { name: 'Confirm', exact: true }).count(), 1, 'the name is the new label, once');
assert.equal(await width(), w, 'the button does not change size');
const moving = await $(() => document.querySelector('label-morph').getAnimations({ subtree: true }).flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))));
assert.ok(moving.length);
assert.deepEqual([...new Set(moving)].filter((k) => !['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(k)), []);
await wait(500);
assert.equal(await art(), 'Confirm', 'one run of text again afterwards');
assert.deepEqual(await $(() => heard), ['Confirm'], 'announced once, whole');
// a second change before the first ends
await $(() => { const m = document.querySelector('label-morph'); m.label = 'Publishing now'; m.label = 'Continue'; });
await wait(500);
assert.equal(await art(), 'Continue');
assert.equal(await el().evaluate((m) => m.label), 'Continue');
// (two changes in one task reach the observer, and a screen reader, as one)
assert.deepEqual(await $(() => heard), ['Confirm', 'Continue']);
await $(() => { document.querySelector('label-morph').label = 'Continue'; });
await wait(50);
assert.equal((await $(() => heard)).length, 2, 'no change, nothing said');
// removing and re-adding does not rebuild on top of itself
await $(() => { const b = document.querySelector('button'), m = b.firstElementChild; m.remove(); b.append(m); });
assert.equal(await art(), 'Continue');

await page.emulateMedia({ reducedMotion: 'reduce' });
await load('<button><label-morph>Continue</label-morph></button>', 'label-morph.css', 'label-morph.js');
await $(() => { document.querySelector('label-morph').label = 'Confirm'; });
assert.equal(await $(() => document.getAnimations().length), 0);
assert.equal(await art(), 'Confirm');

await browser.close();
assert.deepEqual(errors, []);
console.log('label-morph: all checks passed');
