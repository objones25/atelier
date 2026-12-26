// Behaviour check for cite-box. Run from the repo root: node plugin/skills/components/pieces/cite-box/test.mjs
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

const markup = `<cite-box label="Cite this dataset">
  <p data-format="APA">Ardle Trust. (2026).
      <i>Stage  readings</i> (Version 3).</p>
  <pre data-format="BibTeX">@misc{ardle2026,
  title = {Stage readings}
}
</pre>
</cite-box>`;
await load(markup, ['cite-box.css']);
assert.equal(await $(() => getComputedStyle(document.querySelector('p'), '::before').content), '"APA"', 'without script each entry names its format');
await load(markup, ['cite-box.css'], ['cite-box.js']);
await $(() => { window.written = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => written.push(t) } }); });
await page.getByRole('button', { name: 'Copy APA citation' }).click();
await page.getByRole('button', { name: 'Copy BibTeX citation' }).click();
assert.deepEqual(await $(() => written), ['Ardle Trust. (2026). Stage readings (Version 3).', '@misc{ardle2026,\n  title = {Stage readings}\n}'], 'prose is collapsed as rendered; pre is byte for byte');
assert.match(await page.textContent('[role="status"]'), /BibTeX citation copied/);
await $(() => { navigator.clipboard.writeText = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
await page.getByRole('button', { name: 'Copy APA citation' }).click();
assert.match(await page.textContent('[role="status"]'), /selected/);
assert.match(await $(() => getSelection().toString()), /^Ardle Trust/);
for (const bad of ['<cite-box></cite-box>', '<cite-box><p>no format</p></cite-box>', '<cite-box><p data-format="APA"> </p></cite-box>']) {
  const before = errors.length;
  await $((m) => { document.body.innerHTML = m; }, bad);
  await page.waitForTimeout(50);
  assert.match(errors.splice(before).join(), /cite-box:/, bad);
}

await load('<cite-box><p data-format="APA">Line one<br>\n  Line two</p><pre data-format="RIS">A<br>B</pre></cite-box>', ['cite-box.css'], ['cite-box.js']);
assert.deepEqual(await $(() => [...document.querySelectorAll('[data-format]')].map((e) => citeBox.text(e))), ['Line one\nLine two', 'A\nB'], '<br> breaks the line in the copy too');
const before = errors.length;
await $(() => document.body.append(document.querySelector('cite-box').cloneNode(true)));
await page.waitForTimeout(50);
assert.deepEqual(errors.slice(before), [], 'a clone of a built element builds again');
assert.deepEqual(await $(() => [...document.querySelectorAll('cite-box')].map((c) => [c.querySelectorAll('.cite-box__bar').length, c.querySelectorAll('[role="status"]').length])), [[2, 1], [2, 1]]);

await browser.close();
assert.deepEqual(errors, []);
console.log('cite-box: all checks passed');
