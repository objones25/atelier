// Behaviour check for link-peek. Run from the repo root: node plugin/skills/components/pieces/link-peek/test.mjs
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

const markup = '<p><a id="l1" data-peek href="#cause">cause</a> <a id="l2" data-peek="runbook" href="/runbook">runbook</a> <a id="l3" data-peek href="#gone">gone</a></p><p style="height:200px"></p><section id="cause"><h2>Root cause</h2><p>A certificate expired at 02:14.</p></section>';
await load(markup.replace('<a id="l3" data-peek href="#gone">gone</a>', ''), 'link-peek.js');
await $(() => { window.peek = linkPeek(document.body, { registry: { runbook: { title: 'Rotate certificates', text: '<b>Not markup</b>', meta: 'Updated 3 May' } } }); });
const card = page.locator('.link-peek');
await page.hover('#l1');
assert.equal(await card.isVisible(), false, 'hover waits');
await page.waitForTimeout(550);
assert.equal(await card.isVisible(), true);
assert.match(await card.textContent(), /Root cause.*certificate expired/s);
assert.equal(await page.getAttribute('#l1', 'aria-describedby'), await card.getAttribute('id'));
await card.hover();
await page.waitForTimeout(500);
assert.equal(await card.isVisible(), true, 'the pointer can move onto the card');
await page.keyboard.press('Escape');
assert.equal(await card.isVisible(), false);
assert.equal(await page.getAttribute('#l1', 'aria-describedby'), null);
await page.mouse.move(0, 500);
await page.hover('#l1');
await page.mouse.move(0, 500);
await page.waitForTimeout(550);
assert.equal(await card.isVisible(), false, 'a passing pointer opens nothing');

await page.focus('#l1');
await page.keyboard.press('Tab');
assert.equal(await card.isVisible(), true, 'keyboard focus opens at once');
assert.match(await card.textContent(), /Rotate certificates.*Updated 3 May.*<b>Not markup<\/b>/s, 'text only');
await page.keyboard.press('Shift+Tab');
assert.match(await card.textContent(), /Root cause/);
await page.keyboard.press('Escape');
assert.equal(await card.isVisible(), false);
await $(() => peek.destroy());
assert.equal(await card.count(), 0);

await load(markup, 'link-peek.js');
assert.match(await $(() => { try { linkPeek(document.body); } catch (e) { return e.message; } }), /nothing to show/);

// inside a modal dialog everything outside is inert, so the card has to be in the dialog
await load('<dialog id="g"><a data-peek="k" href="#">link</a></dialog>', 'link-peek.js');
await $(() => { g.showModal(); document.activeElement.blur(); linkPeek(g, { registry: { k: { title: 'T', text: 'body' } }, delay_ms: 0 }); });
await page.hover('a');
await card.waitFor();
await card.hover({ timeout: 2000 });
await page.waitForTimeout(500);
assert.equal(await card.isVisible(), true, 'the pointer can reach the card in a modal dialog');

await browser.close();
assert.deepEqual(errors, []);
console.log('link-peek: all checks passed');
