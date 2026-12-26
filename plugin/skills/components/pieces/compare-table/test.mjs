// Behaviour check for compare-table. Run from the repo root: node plugin/skills/components/pieces/compare-table/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>t</title><body></body>' }));
const load = async (markup, scripts = [], styles = []) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

const cell = (s, text) => `<td data-state="${s}">${text}</td>`;
const markup = `<div style="width:900px"><div class="compare-table" id="c"><table><caption>Plans</caption>
<thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col" data-highlight>Team</th><th scope="col">Lab</th></tr></thead>
<tbody><tr><th scope="colgroup" colspan="4">Usage</th></tr>
<tr><th scope="row">Projects</th>${cell('limited','3')}${cell('yes','Unlimited')}${cell('yes','Unlimited')}</tr></tbody>
<tbody><tr><th scope="colgroup" colspan="4">Support</th></tr>
<tr><th scope="row">Email support</th>${cell('yes','Included')}${cell('yes','Included')}${cell('yes','Included')}</tr></tbody></table></div></div>`;
await load(markup, ['compare-table.js'], ['compare-table.css']);
await $(() => compareTable(c));
const heads = () => $(() => [...c.querySelectorAll('thead th')].filter((t) => t.offsetParent).map((t) => t.childNodes[0].textContent.trim()));
assert.deepEqual(await heads(), ['Feature', 'Free', 'Team', 'Lab']);
assert.equal(await page.locator('thead th[aria-current="true"]').textContent(), 'Team');
assert.equal(await page.locator('[data-highlight]').count(), 3, 'header and both cells');
assert.equal(await page.locator('.compare-table__pick').isVisible(), false);
assert.equal(await $(() => getComputedStyle(c.querySelector('thead th')).position), 'sticky');
assert.match(await $(() => getComputedStyle(c.querySelector('[data-state="yes"]'), '::before').content), /✓/);

await page.check('text=Only differences');
assert.equal(await page.locator('tr:has-text("Email support")').isVisible(), false);
assert.equal(await page.locator('text=Support').first().isVisible(), false, 'an emptied group hides its title');
assert.equal(await page.locator('tr:has-text("Projects")').isVisible(), true);
await page.uncheck('text=Only differences');

await $(() => { c.parentElement.style.width = '360px'; });
await page.waitForFunction(() => !document.querySelector('.compare-table__pick').hidden);
assert.deepEqual(await heads(), ['Feature', 'Free', 'Team'], 'two plans, the highlighted one among them');
assert.equal(await $(() => c.querySelector('th[colspan]').colSpan), 3);
const [a, b] = [page.getByLabel('First plan'), page.getByLabel('Second plan')];
await b.selectOption({ label: 'Lab' });
assert.deepEqual(await heads(), ['Feature', 'Free', 'Lab']);
await a.selectOption({ label: 'Lab' });
assert.deepEqual(await heads(), ['Feature', 'Free', 'Lab'], 'picking the other side swaps, columns keep table order');
assert.equal(await b.inputValue(), '0');
await $(() => { c.parentElement.style.width = '900px'; });
await page.waitForFunction(() => document.querySelector('.compare-table__pick').hidden);
assert.equal((await heads()).length, 4);
assert.equal(await $(() => c.querySelector('th[colspan]').colSpan), 4);

await load(`<div style="width:360px"><div class="compare-table" id="c"><table><thead><tr><th>Feature</th><th>A</th><th>B</th></tr></thead><tbody><tr><th>CSV</th>${cell('yes','Yes')}${cell('no','No')}</tr></tbody></table></div></div>`, ['compare-table.js'], ['compare-table.css']);
await $(() => compareTable(c));
assert.equal(await page.locator('.compare-table__pick').isVisible(), false, 'two plans need no picker');

// indented header markup still names the plans, and destroy() puts the authored table back
await load(`<div style="width:360px"><div class="compare-table" id="c"><table><thead><tr><th>Feature</th><th>\n  <span>Free</span></th><th data-highlight>\n  <span>Team</span></th><th data-name="Lab plan">\n  <span>Lab</span></th></tr></thead><tbody><tr><th colspan="4">Usage</th></tr><tr><th>CSV</th>${cell('yes','Yes')}${cell('yes','Yes')}${cell('yes','Yes')}</tr></tbody></table></div></div>`, ['compare-table.js'], ['compare-table.css']);
const authored = await $(() => c.innerHTML);
await $(() => { window.table = compareTable(c); });
assert.deepEqual(await page.locator('select').first().locator('option').allTextContents(), ['Free', 'Team', 'Lab plan']);
await page.check('text=Only differences');
await $(() => table.destroy());
const left = await $(() => ({ controls: c.querySelectorAll('.compare-table__bar, .compare-table__status').length, hidden: c.querySelectorAll('[hidden]').length, span: c.querySelector('th[colspan]').colSpan, marks: c.querySelectorAll('[aria-current], [data-same], td[data-highlight]').length }));
assert.deepEqual(left, { controls: 0, hidden: 0, span: 4, marks: 0 });

await browser.close();
assert.deepEqual(errors, []);
console.log('compare-table: all checks passed');
