// Behaviour check for line-diagram. Run from the repo root: node plugin/skills/layouts/pieces/line-diagram/test.mjs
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

const stop = (state, name, extra = '') => `<li data-state="${state}" ${extra}><span class="line-diagram__name">${name}</span> <span class="line-diagram__state">${state}</span></li>`;
const markup = `<div class="line-diagram-box"><ol class="line-diagram line-diagram--across">${stop('done', 'Build')}${stop('skipped', 'Soak')}${stop('current', 'Canary', 'aria-current="step"')}${stop('next', 'Fleet')}${stop('closed', 'Legacy')}</ol></div>`;
await load(markup, ['line-diagram.css']);
const tops = () => $(() => [...document.querySelectorAll('li')].map((li) => Math.round(li.getBoundingClientRect().top)));
assert.equal(new Set(await tops()).size, 1, 'across when there is room');
assert.deepEqual(await $(() => [...document.querySelectorAll('li')].map((li) => getComputedStyle(li, '::before').borderTopWidth)).then((w) => w.slice(0, 3)), ['6px', '6px', '2px'], 'the travelled line runs through a skipped stop');
const shapes = () => $(() => [...document.querySelectorAll('li')].map((li) => {
  const s = getComputedStyle(li, '::after');
  return [s.width, s.height, s.borderTopWidth, s.borderTopStyle, s.borderTopLeftRadius].join(' ');
}));
assert.equal(new Set(await shapes()).size, 5, 'five states, five shapes');
await page.emulateMedia({ forcedColors: 'active' });
assert.equal(new Set(await shapes()).size, 5, 'the shapes are borders, so forced colours keep them');
await page.emulateMedia({ forcedColors: 'none' });
await page.setViewportSize({ width: 360, height: 700 });
const y = await tops();
assert.deepEqual(y, [...y].sort((a, b) => a - b));
assert.equal(new Set(y).size, 5, 'vertical on a phone');
assert.match(await page.locator('body').ariaSnapshot(), /list:[\s\S]*listitem: Build done/);

// across, right to left: each stop's line starts at its dot and runs toward the next stop, on the left
await page.setViewportSize({ width: 1000, height: 700 });
await load(markup.replace('class="line-diagram-box"', 'class="line-diagram-box" dir="rtl"'), ['line-diagram.css']);
const rtl = await $(() => [...document.querySelectorAll('li')].map((li) => {
  const dot = getComputedStyle(li, '::after'), line = getComputedStyle(li, '::before'), w = li.getBoundingClientRect().width;
  return { dot_right: parseFloat(dot.right), line_right: parseFloat(line.right), line_left: parseFloat(line.left), pad_left: getComputedStyle(li).paddingLeft, w };
}));
assert.ok(rtl[0].dot_right === 0, `the dot sits at the start edge: ${JSON.stringify(rtl[0])}`);
assert.ok(rtl[0].line_right > 0 && rtl[0].line_left < 0, 'the line runs from the dot past the far edge');
assert.notEqual(rtl[0].pad_left, '0px', 'the gap between stops is at the end side');
await page.setViewportSize({ width: 360, height: 700 });
const vertical = await $(() => { const li = document.querySelector('li'); return [getComputedStyle(li, '::after').right, getComputedStyle(li).paddingLeft, getComputedStyle(li, '::before').borderRightStyle]; });
assert.deepEqual(vertical, ['0px', '0px', 'solid'], 'vertical right to left: line and dot on the right');

// a link anywhere in a stop, such as in a note, takes the page's ink instead of the browser's blue
await load('<p id="ink" style="color:var(--ink)">x</p><ol class="line-diagram"><li data-state="next"><span class="line-diagram__note">see <a class="line-diagram__link" href="#x">the map</a></span></li></ol>', ['line-diagram.css']);
assert.equal(await page.$eval('.line-diagram__link', (a) => getComputedStyle(a).color), await page.$eval('.line-diagram__note', (n) => getComputedStyle(n).color));

await browser.close();
assert.deepEqual(errors, []);
console.log('line-diagram: all checks passed');
