// Run from the repo root: node plugin/skills/dataviz/pieces/date-span/test.mjs  (parser tests are in date-span.test.mjs)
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

await load('<div id="slot" style="max-width:700px"></div>', ['../../assets/viz-core.css', 'date-span.css'], ['../../assets/viz-core.js', 'date-span.js']);
await $(() => document.getElementById('slot').append(atelierViz.dateSpan([
  { label: 'Bell', date: '1862' }, { label: 'Chart', date: '1890~' }, { label: 'Seal', date: '[..1720]' },
  { label: 'Ferry', date: '2001/..' }, { label: 'Log', date: '1901/' }, { label: 'Coin', date: '' },
], { title: 'Objects' })));
const marks = page.locator('.viz__mark');
assert.equal(await marks.count(), 6);
assert.equal(await marks.nth(1).getAttribute('aria-label'), 'Chart: c. 1890');
assert.equal(await $(() => document.querySelectorAll('.viz__mark[tabindex="0"]').length), 1, 'one tab stop');
await marks.nth(0).focus();
await page.keyboard.press('ArrowDown');
assert.equal(await $(() => document.activeElement.getAttribute('aria-label')), 'Chart: c. 1890');
// each kind draws something the others do not
const drawn = await $(() => [...document.querySelectorAll('.viz__mark')].map((m) => [...m.querySelectorAll('[class]')].map((n) => n.getAttribute('class')).sort().join('|')));
assert.equal(new Set(drawn).size, 6, drawn.join('\n'));
assert.equal(await $(() => document.querySelectorAll('.viz__data tbody tr').length), 6);
assert.equal(await $(() => { try { atelierViz.dateSpan([]); return ''; } catch (e) { return e.message; } }).then((m) => /1 to 100/.test(m)), true);

// an end known only to the decade or century is not drawn as an exact one
const dated = (date) => $((date) => {
  const f = atelierViz.dateSpan([{ label: 'x', date }]);
  return { caps: f.querySelectorAll('.viz__mark .date-span__cap').length, boxes: f.querySelectorAll('.viz__mark .date-span__box').length, key: f.querySelector('.viz__key').textContent, ticks: f.querySelectorAll('.date-span__axis text').length };
}, date);
for (const [date, caps] of [['18XX/1920', 1], ['[..18XX]', 0], ['189X/..', 0], ['1850/189X', 1]]) {
  const got = await dated(date);
  assert.deepEqual([got.caps, got.boxes], [caps, 1], date);
  assert.match(got.key, /year not known/, date);
  assert.equal(/exact end/.test(got.key), caps > 0, date);
}
assert.equal((await dated('')).ticks, 0, 'no axis numbers when nothing is dated');

await browser.close();
assert.deepEqual(errors, []);
console.log('date-span: all checks passed');
