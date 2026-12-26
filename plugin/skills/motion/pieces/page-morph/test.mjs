// Behaviour check for page-morph. Run from the repo root: node plugin/skills/motion/pieces/page-morph/test.mjs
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
const { readFileSync } = await import('node:fs');
const head = `<!doctype html><meta charset="utf-8"><title>t</title><style>${readFileSync(path('page-morph.css'), 'utf8')}</style>
<script>${readFileSync(path('page-morph.js'), 'utf8')}</script>
<script>addEventListener('pageswap', (e) => sessionStorage.swap = e.viewTransition ? named() : 'none');
addEventListener('pagereveal', (e) => { window.reveal = e.viewTransition ? named() : 'none'; });
function named() { return [...document.querySelectorAll('[data-page-morph]')].filter((n) => n.style.viewTransitionName === 'page-morph').map((n) => n.textContent).join(); }</script>`;
const site = {
  '/list.html': `${head}<a href="one.html"><span data-page-morph>Frost damage</span></a> <a href="two.html"><span data-page-morph>Seed order</span></a> <a href="one.html">read</a>`,
  '/one.html': `${head}<h1 data-page-morph>Frost damage</h1><a href="list.html">All notes</a>`,
  '/two.html': `${head}<h1 data-page-morph>Seed order</h1><a href="list.html">All notes</a>`,
};
await page.unroute('http://piece.test/**');
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: site[new URL(r.request().url()).pathname] || '' }));
const go = async (act) => {
  await Promise.all([page.waitForEvent('load'), act()]);
  await wait(100);
  return $(() => ({ from: sessionStorage.swap, to: window.reveal }));
};
await page.goto('http://piece.test/list.html');
await wait(200);
assert.deepEqual(await go(() => page.click('text=Seed order')), { from: 'Seed order', to: 'Seed order' }, 'the clicked row becomes the heading');
await wait(700);
assert.equal(await $(() => document.querySelector('h1').style.viewTransitionName), '', 'name removed afterwards');
assert.deepEqual(await go(() => page.click('text=All notes')), { from: 'Seed order', to: 'Seed order' }, 'and goes back to its row');
await wait(700);
assert.deepEqual(await go(() => page.click('text=read')), { from: 'Frost damage', to: 'Frost damage' }, 'a second link to the same page without a title is fine');

await page.emulateMedia({ reducedMotion: 'reduce' });
await page.goto('http://piece.test/list.html');
await wait(200);
assert.deepEqual(await go(() => page.click('text=Seed order')), { from: 'none', to: 'none' }, 'reduced motion: a plain load');
assert.equal(await page.textContent('h1'), 'Seed order');

// a navigation that is called off skips the transition: the title loses its name and nothing is thrown
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.goto('http://piece.test/one.html');
assert.equal(await $(async () => {
  const skipped = Promise.reject(new DOMException('Transition was skipped. Navigation aborted', 'AbortError'));
  dispatchEvent(Object.assign(new Event('pageswap'), { viewTransition: { finished: skipped }, activation: { entry: { url: location.href } } }));
  await new Promise((done) => setTimeout(done, 100));
  return document.querySelector('h1').style.viewTransitionName;
}), '');

await browser.close();
assert.deepEqual(errors, []);
console.log('page-morph: all checks passed');
