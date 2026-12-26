// Behaviour check for timeout-warning. Run from the repo root: node plugin/skills/components/pieces/timeout-warning/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>Apply</title><body></body></html>' }));
const load = async (markup, { css = [], js = [], query = '' } = {}) => {
  await page.goto('about:blank');
  await page.goto('http://piece.test/' + query);
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const c of css) await page.addStyleTag({ path: file(c) });
  for (const s of js) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

const markup = '<button id="before">Before</button><timeout-warning warn-s="120" left-s="600"></timeout-warning>';
const start = async () => {
  await load(markup, { css: ['timeout-warning.css'], js: ['timeout-warning.js'] });
  await $(() => {
    window.now_ms = 0;
    window.w = document.querySelector('timeout-warning');
    w.clock = () => window.now_ms;
    w.restart();
    window.log = [];
    for (const type of ['extend', 'expire']) w.addEventListener(type, () => log.push(type));
  });
};
// move the injected clock to "left seconds before sign-out" and let the element look
const at = (left_s) => $((left_s) => { window.now_ms = window.base_ms + (600 - left_s) * 1000; w.tick(); }, left_s);
const open = () => $(() => w.querySelector('dialog').open);
const live = () => $(() => w.querySelector('[aria-live="polite"]').textContent);

await start();
await $(() => { window.base_ms = 0; });
await at(121);
assert.equal(await open(), false);
await page.focus('#before');

// announced on each minute, then each 20 seconds, never every second
const said = await $(() => {
  const region = w.querySelector('[aria-live="polite"]');
  const out = [];
  for (let left = 120; left > 0; left--) { window.now_ms = (600 - left) * 1000; w.tick(); if (region.textContent && out.at(-1)?.[1] !== region.textContent) out.push([left, region.textContent]); }
  return out;
});
assert.deepEqual(said.map(([left]) => left), [60, 40, 20], 'the dialog itself is read on opening, at 120');
assert.match(said[0][1], /1 minute/);
assert.match(said[1][1], /40 seconds/);
assert.equal(await open(), true);
assert.equal(await $(() => w.querySelector('dialog').getAttribute('aria-labelledby') && w.querySelector('h2').textContent.length > 0), true);

// Escape means stay: session restarts, focus goes back, extend fires once
await page.keyboard.press('Escape');
assert.equal(await open(), false);
assert.deepEqual(await $(() => log), ['extend']);
assert.equal(await $(() => document.activeElement.id), 'before');

// there is no limit on extensions, and the button extends too
for (let i = 0; i < 11; i++) {
  await $(() => { window.now_ms += 500000; w.tick(); });
  assert.equal(await open(), true, `warning ${i}`);
  await page.click('.timeout-warning__stay');
}
assert.equal(await $(() => log.filter((x) => x === 'extend').length), 12);

// a sleeping tab: the deadline is a timestamp, so one late tick is enough
await $(() => { window.now_ms += 3600000; w.tick(); w.tick(); });
assert.deepEqual(await $(() => log.filter((x) => x === 'expire')), ['expire']);
assert.match(await $(() => w.querySelector('h2').textContent), /signed out/i);
await page.keyboard.press('Escape');
assert.equal(await $(() => log.filter((x) => x === 'extend').length), 12, 'closing after sign-out does not extend');

// the server may grant a different length
await $(() => { w.restart(60); });
assert.equal(await open(), true);
assert.match(await $(() => w.querySelector('.timeout-warning__left').textContent), /1 minute/);

assert.match(await $(() => { try { const e = document.createElement('timeout-warning'); e.setAttribute('warn-s', '10'); e.setAttribute('left-s', '60'); document.body.append(e); e.restart(); return ''; } catch (x) { return x.message; } }), /20/, 'WCAG 2.2.1 wants at least 20 seconds to answer');
errors.length = 0; // the refusal above is also reported by the custom element reaction

// a reading between two marks is said exactly, never rounded up
await load('<timeout-warning warn-s="61" left-s="600"></timeout-warning>', { js: ['timeout-warning.js'] });
const reading = (left_s) => $((left_s) => { const w = document.querySelector('timeout-warning'); window.now_ms = (window.base_ms ??= 0) + (600 - left_s) * 1000; w.tick(); return w.querySelector('.timeout-warning__time').textContent; }, left_s);
await $(() => { window.now_ms = 0; const w = document.querySelector('timeout-warning'); w.clock = () => window.now_ms; w.restart(); });
assert.equal(await reading(61), 'You will be signed out in 1 minute 1 second.');
assert.equal(await reading(60), 'You will be signed out in 1 minute.');
// a tab reopened part way through a step reads the time afresh
await $(() => { window.now_ms = (600 - 45) * 1000; document.dispatchEvent(new Event('visibilitychange')); });
assert.equal(await $(() => document.querySelector('.timeout-warning__time').textContent), 'You will be signed out in 45 seconds.');

await browser.close();
assert.deepEqual(errors, []);
console.log('timeout-warning: all checks passed');
