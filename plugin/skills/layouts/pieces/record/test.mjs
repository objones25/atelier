// Behaviour check for record. Run from the repo root: node plugin/skills/layouts/pieces/record/test.mjs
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

const markup = `<article class="record">
  <header class="record__header"><p class="record__id">DS-0042</p><h1 class="record__title">Stage readings</h1>
    <dl class="record__lead"><div><dt>Owner</dt><dd>Hydrology</dd></div><div><dt>Licence</dt><dd></dd></div></dl></header>
  <section class="record__group"><h2>Coverage</h2><dl class="record__fields"><div><dt>Stations</dt><dd>4</dd></div></dl></section>
  <footer class="record__foot"><p>Permalink <a href="https://example.org/records/DS-0042">https://example.org/records/DS-0042/with/a/very/long/path/that/will/not/fit/anywhere</a></p><p>Record updated <time datetime="2026-12-01">1 December 2026</time></p></footer>
</article>`;
await load(markup, ['record.css']);
const side = () => $(() => { const row = document.querySelector('.record__fields > div'); const [dt, dd] = row.children; return dd.getBoundingClientRect().left > dt.getBoundingClientRect().right - 1; });
assert.equal(await side(), true, 'label and value sit side by side when wide');
assert.match(await $(() => getComputedStyle(document.querySelector('.record__lead dd:empty'), '::before').content), /Not recorded/);
await page.setViewportSize({ width: 360, height: 700 });
assert.equal(await side(), false, 'label above value when narrow');
assert.equal(await $(() => document.documentElement.scrollWidth <= innerWidth), true, 'a long permalink wraps');
const tree = await page.locator('body').ariaSnapshot();
assert.match(tree, /term: Owner/);
assert.match(tree, /definition: Hydrology/);

await browser.close();
assert.deepEqual(errors, []);
console.log('record: all checks passed');
