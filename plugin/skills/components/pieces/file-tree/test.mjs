// Behaviour check for file-tree. Run from the repo root: node plugin/skills/components/pieces/file-tree/test.mjs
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

const markup = `<ul class="file-tree" id="t" aria-label="Repository">
  <li data-dir data-open>src<ul>
    <li data-status="modified">parser.py</li>
    <li data-status="added">plan.py</li></ul></li>
  <li data-dir>docs<ul><li>index.md</li><li data-dir>api<ul><li data-status="added">cli.md</li></ul></li></ul></li>
  <li>pyproject.toml</li>
  <li>README.md</li></ul>`;
await load(markup, ['file-tree.js'], ['file-tree.css']);
await $(() => { window.opened = []; t.addEventListener('file-tree:open', (e) => opened.push(e.detail.path)); fileTree(t); });
const at = () => $(() => document.activeElement.querySelector('.file-tree__name')?.textContent);
const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k); return at(); };
assert.equal(await $(() => t.getAttribute('role')), 'tree');
assert.equal(await page.locator('[role="treeitem"][tabindex="0"]').count(), 1, 'one tab stop');
assert.equal(await press('Tab'), 'src');
assert.equal(await press('ArrowDown'), 'parser.py');
assert.equal(await press('ArrowLeft'), 'src', 'left on a file goes to its folder');
assert.equal(await press('ArrowLeft', 'ArrowDown'), 'docs', 'left closes, and down skips the closed children');
assert.equal(await press('ArrowRight'), 'docs', 'right opens first');
assert.equal(await press('ArrowRight'), 'index.md', 'then enters');
assert.equal(await press('End'), 'README.md');
assert.equal(await press('Home'), 'src');
assert.equal(await press('p'), 'pyproject.toml', 'type-ahead skips hidden parser.py and plan.py');
await page.waitForTimeout(600);
assert.equal(await press('r'), 'README.md', 'type-ahead ignores case');
await page.waitForTimeout(600);
assert.equal(await press('Home', 'ArrowRight', 'p'), 'parser.py');
assert.equal(await press('l'), 'plan.py', 'a second letter refines');
await press('Enter');
assert.deepEqual(await $(() => opened), ['src/plan.py']);
assert.equal(await page.locator('[aria-selected="true"]').count(), 1);
assert.match(await $(() => document.activeElement.textContent), /added/, 'the mark is a word, not only a color');
const names = await $(() => [...t.querySelectorAll('[role="treeitem"]')].map((li) => li.textContent));
assert.match(names.find((n) => n.startsWith('docs')), /1 change/, 'a closed folder says it holds changes');
assert.match(names.find((n) => n.startsWith('parser.py')), /changed/);
await page.click('text=docs'); // clicking a folder toggles it
assert.equal(await $(() => t.children[1].firstElementChild.getAttribute('aria-expanded')), 'false');
await press('*');
assert.equal(await $(() => t.children[1].firstElementChild.getAttribute('aria-expanded')), 'true', '* opens every sibling folder');

// a tree that itself sits in a list item
await load('<ul><li><ul id="t" aria-label="T"><li data-dir data-open>src<ul><li>a.py</li></ul></li><li>b.md</li></ul></li></ul>', ['file-tree.js']);
await $(() => fileTree(t));
assert.equal(await page.getAttribute('[role="treeitem"] >> nth=0', 'aria-level'), '1');
await page.focus('[role="treeitem"] >> nth=0');
assert.equal(await press('ArrowDown'), 'a.py');

// reveal(path) opens the folders above a file, scrolls it into view and focuses it
await load(`<div style="height:60px;overflow:auto">${markup}</div>`, ['file-tree.js'], ['file-tree.css']);
await $(() => { window.tree = fileTree(t); tree.reveal('docs/api/cli.md'); });
assert.equal(await at(), 'cli.md');
assert.deepEqual(await $(() => [...t.querySelectorAll('[aria-expanded]')].map((r) => r.getAttribute('aria-expanded'))), ['true', 'true', 'true']);
assert.equal(await $(() => { const r = document.activeElement.getBoundingClientRect(), box = t.parentElement.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= box.bottom + 1; }), true, 'scrolled to');
assert.equal(await $(() => t.querySelectorAll('[tabindex="0"]').length), 1);
await assert.rejects($(() => tree.reveal('docs/missing.md')), /no "docs\/missing\.md"/);

await browser.close();
assert.deepEqual(errors, []);
console.log('file-tree: all checks passed');
