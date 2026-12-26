// Behaviour check for action-bar. Run from the repo root: node plugin/skills/components/pieces/action-bar/test.mjs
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

await load('<div id="t"></div><div id="bar"></div>', '../data-table/data-table.js', 'action-bar.js');
await $(() => {
  window.ran = [];
  const rows = [{ id: 1, name: 'alpha' }, { id: 2, name: 'beta' }, { id: 3, name: 'gamma' }];
  window.table = dataTable(document.getElementById('t'), { label: 'Samples', columns: [{ key: 'name', label: 'Name' }], rows, onSelect: (keys) => window.bar.update(keys) });
  window.bar = actionBar(document.getElementById('bar'), {
    target: document.getElementById('t'), noun: ['sample', 'samples'],
    onClear: () => table.clear(),
    actions: [{ label: 'Export', run: (keys) => ran.push(['export', keys]) }, { label: 'Discard', danger: true, run: (keys) => ran.push(['discard', keys]) }],
  });
});
const visible = () => page.locator('#bar [role="toolbar"]').isVisible();
const count = () => page.textContent('#bar .action-bar__count');
const said = () => $(() => document.querySelector('.action-bar__live').textContent);
assert.equal(await visible(), false);
await page.focus('#t td[tabindex="0"]');
await page.keyboard.press('Space');
assert.equal(await visible(), true);
assert.equal(await count(), '1 sample selected');
assert.equal(await said(), '1 sample selected');
assert.equal(await $(() => document.activeElement.tagName), 'TD', 'focus is not stolen');
await page.keyboard.press('Shift+ArrowDown');
assert.equal(await count(), '2 samples selected');
await page.keyboard.press('Escape'); // the table's own Escape
assert.equal(await visible(), false);
assert.equal(await said(), 'Selection cleared');

await page.keyboard.press('Space');
await page.focus('#bar [role="toolbar"] button >> nth=0');
assert.equal(await $(() => document.querySelectorAll('#bar [role="toolbar"] [tabindex="0"]').length), 1, 'one tab stop');
await page.keyboard.press('Enter');
assert.deepEqual(await $(() => ran), [['export', [2]]]);
await page.keyboard.press('ArrowRight');
assert.match(await $(() => document.activeElement.textContent), /Discard/);
await page.keyboard.press('Escape');
assert.equal(await visible(), false);
assert.deepEqual(await $(() => table.selected()), [], 'escape in the bar clears the table');
assert.equal(await $(() => document.activeElement.tagName), 'TD', 'focus goes back to the table');

// data-table reports rows that left, so the bar follows setRows on its own
await page.keyboard.press('Space');
await $(() => table.setRows([]));
assert.equal(await visible(), false);

await browser.close();
assert.deepEqual(errors, []);
console.log('action-bar: all checks passed');
