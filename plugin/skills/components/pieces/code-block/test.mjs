// Behaviour check for code-block. Run from the repo root: node plugin/skills/components/pieces/code-block/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const js = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const load = async (markup, ...scripts) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of scripts) await page.addScriptTag({ path: js(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

// copy text: prompts stripped, output dropped, everything else byte for byte
await load('', 'code-block.js');
const strip = (html, prompt) => $(([html, prompt]) => { const p = document.createElement('pre'); p.innerHTML = html; return codeBlock.copyText(p, prompt); }, [html, prompt]);
assert.equal(await strip('$ fly deploy\n$ fly status\n', '$'), 'fly deploy\nfly status');
assert.equal(await strip('$ fly status\n<samp>app  web\nstate  ok\n</samp>$ fly logs', '$'), 'fly status\nfly logs', 'output is not copied');
assert.equal(await strip('$ curl -s \\\n    -d x=1', '$'), 'curl -s \\\n    -d x=1', 'continuation lines keep their indent');
assert.equal(await strip('$ echo "$ 5" $HOME', '$'), 'echo "$ 5" $HOME', 'only a leading prompt goes');
assert.equal(await strip('PS> dir', 'PS>'), 'dir');
assert.equal(await strip('$ not a prompt here\n', null), '$ not a prompt here', 'no prompt declared, nothing stripped');

// tabs: same key stays in sync and is remembered
const block = (id, key, langs) => `<code-block id="${id}" ${key ? `tabs-key="${key}"` : ''} filename="${id}.sh">${langs.map((l) => `<pre data-lang="${l}" data-prompt="$"><code>$ ${id} ${l}</code></pre>`).join('')}</code-block>`;
const markup = block('a', 'os', ['macOS', 'Linux']) + block('b', 'os', ['macOS', 'Linux']) + block('c', 'other', ['macOS', 'Linux']) + block('d', 'os', ['macOS', 'Windows']) + block('e', '', ['macOS', 'Linux']);
const shown = () => $(() => [...document.querySelectorAll('code-block')].map((b) => b.querySelector('pre:not([hidden])').dataset.lang));
await load('');
await $(() => localStorage.clear());
await load(markup, 'code-block.js');
assert.deepEqual(await shown(), ['macOS', 'macOS', 'macOS', 'macOS', 'macOS']);
await page.click('#a [role="tab"]:text("Linux")');
assert.deepEqual(await shown(), ['Linux', 'Linux', 'macOS', 'macOS', 'macOS'], 'same key follows; a block without that language stays');
await load(markup, 'code-block.js');
assert.deepEqual(await shown(), ['Linux', 'Linux', 'macOS', 'macOS', 'macOS'], 'remembered');
await page.focus('#a [role="tab"][aria-selected="true"]');
await page.keyboard.press('ArrowRight');
assert.equal(await $(() => document.activeElement.textContent), 'macOS', 'arrows wrap and select');
assert.deepEqual(await shown(), ['macOS', 'macOS', 'macOS', 'macOS', 'macOS']);
assert.equal(await $(() => document.querySelectorAll('#a [role="tab"][tabindex="0"]').length), 1);

// copy button confirms in place and announces; a refused clipboard selects the code
await page.addStyleTag({ path: js('code-block.css') }); // user-select on prompts lives there
await $(() => { window.written = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => written.push(t) } }); });
await page.click('#a .code-block__copy');
assert.deepEqual(await $(() => written), ['a macOS']);
assert.equal(await page.textContent('#a .code-block__copy'), 'Copied');
assert.match(await page.textContent('#a [role="status"]'), /Copied/);
await $(() => { navigator.clipboard.writeText = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
await page.click('#b .code-block__copy');
assert.match(await page.textContent('#b [role="status"]'), /selected/i);
assert.equal(await $(() => getSelection().toString().trim()), 'b macOS', 'selection leaves the prompt out');

await browser.close();
assert.deepEqual(errors, []);
console.log('code-block: all checks passed');
