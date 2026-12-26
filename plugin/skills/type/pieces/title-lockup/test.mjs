// Behaviour check for title-lockup. Run from the repo root: node plugin/skills/type/pieces/title-lockup/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const tokens = readFileSync(file('../../../foundations/assets/tokens.css'), 'utf8');
const browser = await chromium.launch();
const errors = [];
const open = async (markup, { width = 1200, scripts = [], styles = ['title-lockup.css'], ...context } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 800 }, ...context });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setContent('<!doctype html><html lang="en-GB"><style>' + tokens + ' body { margin: 0; font: 16px/1.5 serif; }</style><body>' + markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
  return page;
};
const lockup = (mod) => `<header class="title-lockup ${mod}"><h1><span class="title-lockup__name">Ines Marrowby</span> <span class="title-lockup__title">Low water</span></h1><p class="title-lockup__meta">Through 24 January</p></header>`;
const read = (page) => page.evaluate(() => Object.fromEntries(['name', 'title', 'meta'].map((k) => {
  const el = document.querySelector(`.title-lockup__${k}`), s = getComputedStyle(el), r = el.getBoundingClientRect();
  return [k, { size: parseFloat(s.fontSize), color: s.color, top: r.top, right: r.right, display: s.display }];
})));
for (const width of [1440, 390]) {
  const equal = await read(await open(lockup('title-lockup--stacked-equal'), { width }));
  assert.equal(equal.name.size, equal.title.size);
  assert.equal(equal.name.size, equal.meta.size);
  assert.notEqual(equal.meta.color, equal.name.color, 'only the third line is grey');
  assert.equal(equal.name.color, equal.title.color);
  assert.ok(equal.title.top > equal.name.top && equal.meta.top > equal.title.top, 'three lines');
  const stepped = await read(await open(lockup('title-lockup--stepped'), { width }));
  assert.ok(stepped.name.size > stepped.title.size && stepped.title.size > stepped.meta.size, `${width}: name > title > meta`);
  assert.ok(stepped.name.right <= width && equal.name.right <= width);
}
// sized by its container, not the window
const narrow = await read(await open(`<div style="width:260px">${lockup('title-lockup--stepped')}</div>`));
const wide = await read(await open(lockup('title-lockup--stepped')));
assert.ok(narrow.name.size < wide.name.size && narrow.name.right <= 260);
const page = await open(lockup(''));
assert.equal((await page.textContent('h1')).replace(/\s+/g, ' '), 'Ines Marrowby Low water', 'the heading holds name and title');
await browser.close();
assert.deepEqual(errors, []);
console.log('title-lockup: all checks passed');
