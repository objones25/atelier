// Behaviour check for toast-stack. Run from the repo root: node plugin/skills/components/pieces/toast-stack/test.mjs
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
const push = () => load('', 'toast-stack.css', 'toast-stack.js').then(() => $(() => {
  window.stack = toastStack({ max: 8 });
  window.made = ['a', 'b', 'c'].map((title) => stack.push({ title }));
}));
// tops of the survivors just before and just after the dismissed toast leaves the DOM
const leave = () => $(() => new Promise((done) => {
  const [a, b, c] = made.map((t) => t.node);
  const top = (n) => n.getBoundingClientRect().top;
  const before = [top(a), top(b)];
  new MutationObserver((_, o) => {
    if (c.isConnected) return;
    o.disconnect();
    done({ before, after: [top(a), top(b)], moving: a.getAnimations().length });
  }).observe(c.parentElement, { childList: true });
  made[2].dismiss();
}));

await push();
await wait(400);
let r = await leave();
assert.deepEqual(r.after.map(Math.round), r.before.map(Math.round), 'survivors start where they were');
assert.equal(r.moving, 1, 'and slide');
await wait(400);
const moved = await $(() => made[0].node.getBoundingClientRect().top);
assert.ok(moved - r.before[0] > 30, 'ending in their new place');

await page.emulateMedia({ reducedMotion: 'reduce' });
await push();
r = await leave();
assert.equal(r.moving, 0, 'reduced motion: no slide');
assert.ok(r.after[0] - r.before[0] > 30);

await browser.close();
assert.deepEqual(errors, []);
console.log('toast-stack: all checks passed');
