// Behaviour check for task-list. Run from the repo root: node plugin/skills/components/pieces/task-list/test.mjs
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

const item = (id, state, text, link = true) => `<li class="task-list__item" data-state="${state}">${link ? `<a class="task-list__link" href="#${id}" aria-describedby="${id}-s">${id}</a>` : `<span class="task-list__name">${id}</span>`}<span class="task-list__status" id="${id}-s">${state === 'done' ? text : `<span class="status-tag" data-state="${state}">${text}</span>`}</span></li>`;
const markup = `<div id="t"><p class="task-list__summary"></p>
  <h2>A</h2><ul class="task-list">${item('a', 'done', 'Completed')}${item('b', 'active', 'In progress')}</ul>
  <h2>B</h2><ul class="task-list">${item('c', 'idle', 'Not started')}${item('d', 'waiting', 'Cannot start yet', false)}</ul></div>`;
await load(markup, { css: ['../status-tag/status-tag.css', 'task-list.css'], js: ['task-list.js'] });
await $(() => { window.tasks = taskList(document.getElementById('t')); });
assert.equal(await page.textContent('.task-list__summary'), '1 of 4 tasks completed');
// the whole row is the link, including over the status
const box = await page.locator('#b-s').boundingBox();
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
assert.equal(await $(() => location.hash), '#b');
await $(() => { document.querySelector('[data-state="active"]').dataset.state = 'done'; tasks.refresh(); });
assert.equal(await page.textContent('.task-list__summary'), '2 of 4 tasks completed');
assert.match(await $(() => { try { taskList(document.body.appendChild(document.createElement('div'))); return ''; } catch (e) { return e.message; } }), /task-list__summary/);

await browser.close();
assert.deepEqual(errors, []);
console.log('task-list: all checks passed');
