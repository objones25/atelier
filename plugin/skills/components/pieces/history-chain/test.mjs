// Behaviour check for history-chain. Run from the repo root: node plugin/skills/components/pieces/history-chain/test.mjs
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

const markup = `<ol class="history-chain">
  <li><span class="history-chain__when"><time datetime="1862">1862</time>–<time datetime="1901">1901</time></span><span class="history-chain__who">Ardle Ferry Company</span><span class="history-chain__how">Commissioned from the founder</span></li>
  <li class="history-chain__gap">No record 1901–1919</li>
  <li><span class="history-chain__when">by 1919</span><span class="history-chain__who"><s>was J. Orr</s> M. Orr</span><span class="history-chain__how">Inherited</span></li>
</ol>`;
await load(markup, ['history-chain.css']);
const rule = () => $(() => [...document.querySelectorAll('li')].map((li) => getComputedStyle(li).borderTopStyle));
assert.deepEqual((await rule()).slice(1), ['dashed', 'dashed'], 'a gap is ruled off with dashes above and below');
assert.equal(await $(() => getComputedStyle(document.querySelector('li')).borderTopStyle), 'solid');
await page.emulateMedia({ forcedColors: 'active' });
assert.equal((await rule())[1], 'dashed');
await page.emulateMedia({ forcedColors: 'none' });
const stacked = () => $(() => { const li = document.querySelector('li'); return li.children[1].getBoundingClientRect().top >= li.children[0].getBoundingClientRect().bottom - 1; });
assert.equal(await stacked(), false, 'columns when wide');
await page.setViewportSize({ width: 340, height: 700 });
assert.equal(await stacked(), true, 'stacked when narrow');
assert.match(await page.locator('body').ariaSnapshot(), /listitem: No record 1901–1919/);

await page.setViewportSize({ width: 1000, height: 700 });
await load(`<div style="display:flex;width:600px">${markup}</div>`, ['history-chain.css']);
assert.equal(await $(() => document.querySelector('ol').getBoundingClientRect().width), 600, 'as a flex child it keeps its width');

await browser.close();
assert.deepEqual(errors, []);
console.log('history-chain: all checks passed');
