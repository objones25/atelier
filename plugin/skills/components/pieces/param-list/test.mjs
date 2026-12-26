// Behaviour check for param-list. Run from the repo root: node plugin/skills/components/pieces/param-list/test.mjs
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

await load('<div id="p"></div>', 'param-list.js');
await $(() => {
  window.list = paramList(document.getElementById('p'), { label: 'Refund', id: 'refund', params: [
    { name: 'amount', type: 'integer', required: true, description: 'In cents. See `currency`.' },
    { name: 'reason', type: 'string', default: '"requested"', description: 'Why.' },
    { name: 'metadata', type: 'object', description: 'Extra.', children: [{ name: 'ticket', type: 'object', description: 't', children: [{ name: 'id', type: 'string', description: 'i' }] }] },
  ] });
});
assert.match(await page.textContent('#refund-amount'), /required/);
assert.match(await page.textContent('#refund-reason'), /optional.*Default "requested"/s);
assert.equal(await page.textContent('#refund-amount code.param-list__code'), 'currency');
assert.equal(await page.getAttribute('#refund-amount > .param-list__head a', 'href'), '#refund-amount');
assert.equal(await page.isVisible('#refund-metadata\\.ticket\\.id'), false);
await $(() => { location.hash = '#refund-metadata.ticket.id'; });
await page.waitForTimeout(50);
assert.equal(await page.isVisible('#refund-metadata\\.ticket\\.id'), true, 'a linked child opens its parents');
assert.equal(await $(() => document.activeElement.id), 'refund-metadata.ticket.id');
// present in the URL at build time
await page.goto('http://piece.test/#cfg-a.b');
await page.reload();
await page.addScriptTag({ path: js('param-list.js') });
await $(() => { document.body.innerHTML = '<div id="cfg"></div>'; paramList(document.getElementById('cfg'), { label: 'C', params: [{ name: 'a', type: 'object', description: 'x', children: [{ name: 'b', type: 'string', description: 'y' }] }] }); });
assert.equal(await page.isVisible('#cfg-a\\.b'), true);
assert.match(await $(() => { const d = document.createElement('div'); try { paramList(d, { label: 'x', id: 'z', params: [{ name: 'a', type: 's' }, { name: 'a', type: 's' }] }); } catch (e) { return e.message; } }), /twice/);

// a hash that is not valid percent-encoding
await page.goto('http://piece.test/#100%');
await page.reload();
await page.addScriptTag({ path: js('param-list.js') });
assert.equal(await $(() => { document.body.innerHTML = '<div id="h"></div>'; paramList(document.getElementById('h'), { label: 'H', params: [{ name: 'a b', type: 's' }] }); return 'returned'; }), 'returned');
await $(() => { location.hash = '#h-a%20b'; });
await page.waitForTimeout(50);
assert.equal(await $(() => document.activeElement.id), 'h-a b', 'an encoded hash still finds its entry');

await browser.close();
assert.deepEqual(errors, []);
console.log('param-list: all checks passed');
