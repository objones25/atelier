// Behaviour check for status-tag. Run from the repo root: node plugin/skills/components/pieces/status-tag/test.mjs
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

const STATES = ['done', 'active', 'waiting', 'attention', 'failed', 'idle'];
const markup = STATES.map((s) => `<span class="status-tag" data-state="${s}">${s}</span>`).join('');
await load(markup, { css: ['../../../foundations/assets/tokens.css', 'status-tag.css'] });
const marks = () => $(() => [...document.querySelectorAll('.status-tag')].map((t) => {
  const s = getComputedStyle(t, '::before');
  return { shape: s.clipPath + '|' + s.borderTopStyle + '|' + s.borderRadius, fill: s.backgroundColor, edge: s.borderTopColor, width: parseFloat(s.width) };
}));
const plain = await marks();
assert.equal(new Set(plain.map((m) => m.shape)).size, STATES.length, 'every state has its own shape, so colour is never the only signal');
assert.ok(plain.every((m) => m.width > 0));
await page.emulateMedia({ forcedColors: 'active' });
for (const m of await marks()) assert.ok(m.fill !== 'rgba(0, 0, 0, 0)' || m.edge !== 'rgba(0, 0, 0, 0)', 'mark survives forced colours');
const canvas = await $(() => getComputedStyle(document.body).backgroundColor);
assert.ok((await marks()).every((m) => m.fill !== canvas || canvas === 'rgba(0, 0, 0, 0)'));
// Canvas as the browser resolves it under forced colours; each mark must paint in something else
const system = await $(() => { const probe = document.body.appendChild(document.createElement('span')); probe.style.cssText = 'forced-color-adjust:none;background:Canvas'; const c = getComputedStyle(probe).backgroundColor; probe.remove(); return c; });
for (const [i, m] of (await marks()).entries()) {
  const ink = m.fill === 'rgba(0, 0, 0, 0)' ? m.edge : m.fill;
  assert.ok(ink !== system && ink !== 'rgba(0, 0, 0, 0)', `${STATES[i]} mark is visible in forced colours: ${ink} on ${system}`);
}
// a theme can remap a state to another token value
await page.emulateMedia({ forcedColors: 'none' });
await load(`<div style="--status-tag-done: rgb(1, 2, 3)">${markup}</div>`, { css: ['../../../foundations/assets/tokens.css', 'status-tag.css'] });
assert.equal((await marks())[0].fill, 'rgb(1, 2, 3)');

await browser.close();
assert.deepEqual(errors, []);
console.log('status-tag: all checks passed');
