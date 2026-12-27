import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const HTML = `<!doctype html><html lang="en"><style>${read('../../../foundations/assets/tokens.css')}${read('../../../foundations/assets/base.css')}${read('index-ruler.css')}</style>
<body style="margin:40px"><div class="index-ruler" id="r"><ol class="index-ruler__list">${['Skerry Point', 'Gull Rock', 'North Mole', 'Cold Haven', 'Tarn Head', 'Whin Sound'].map((n, i) => `<li><a href="#${i}"><span class="index-ruler__name">${n}</span><span>finding ${i}</span></a></li>`).join('')}</ol>
<article class="index-ruler__page"><h2 class="index-ruler__title" tabindex="-1"></h2><p>Body</p></article></div>
<script>${read('index-ruler.js')}</script><script>
const links = [...r.querySelectorAll('a')], title = r.querySelector('h2');
const go = (i) => indexRuler(r, i === null ? null : links[i], () => { if (i !== null) title.textContent = links[i].firstChild.textContent; });
const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width].map(Math.round); };
const frame = () => new Promise(requestAnimationFrame), wait = (ms) => new Promise((f) => setTimeout(f, ms));
const near = (a, b, d = 3) => a.every((v, i) => Math.abs(v - b[i]) <= d);
</script></body></html>`;
let browser; before(async () => { browser = await chromium.launch(); }); after(() => browser.close());
async function run(fn, { reducedMotion = 'no-preference', forcedColors = 'none', style = '', width = 1280 } = {}) {
  const page = await browser.newPage({ reducedMotion, forcedColors, viewport: { width, height: 720 } }); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent(HTML); if (style) await page.addStyleTag({ content: style });
  const out = await page.evaluate(fn); assert.deepEqual(errors, []); await page.close(); return out;
}
describe('index-ruler', { concurrency: 4 }, () => {
  test('opening keeps every link, in order, as a 24px tick beside the page', async () => {
    const o = await run(async () => { go(5); await wait(900); return { open: r.dataset.open, n: links.filter((a) => a.checkVisibility()).length, h: links.map((a) => a.offsetHeight), left: links[0].getBoundingClientRect().right <= title.getBoundingClientRect().left, now: links.map((a) => a.getAttribute('aria-current')) }; });
    assert.equal(o.open, ''); assert.equal(o.n, 6); assert.ok(o.h.every((h) => h >= 24)); assert.ok(o.left); assert.deepEqual(o.now, [null, null, null, null, null, 'page']);
  });
  test('the title starts where the name was, at the size it was', async () => {
    const o = await run(async () => { const was = box(links[5].firstChild); go(5); return [was, box(title), near([was[0], was[1]], box(title))]; });
    assert.ok(o[2], JSON.stringify(o));
  });
  test('each tick starts as the full rule of its row', async () => {
    const o = await run(async () => { indexRuler(r, null); const t = links[2].querySelector('.index-ruler__tick'), was = box(t); go(5); return [was, box(t), near(was, box(t))]; });
    assert.ok(o[2], JSON.stringify(o)); assert.ok(o[0][2] > 500);
  });
  test('closing midway turns round without a jump', async () => {
    const o = await run(async () => { go(5); await wait(240); const was = box(title); go(null); return [was, box(links[5].firstChild), near([was[0], was[1]], box(links[5].firstChild))]; });
    assert.ok(o[2], JSON.stringify(o));
  });
  test('focus follows: the title on opening, the row on closing', async () => {
    assert.deepEqual(await run(async () => { go(5); const a = document.activeElement === title; go(null); return [a, document.activeElement === links[5]]; }), [true, true]);
  });
  test('positions hold inside a scaled ancestor', async () => {
    const o = await run(async () => { const n = links[5].firstChild, was = box(n); go(5); return [was, box(title), near([was[0], was[1]], box(title))]; }, { style: 'body{transform:scale(.5);transform-origin:0 0}' });
    assert.ok(o[2], JSON.stringify(o));
  });
  test('what follows the list slides up with it and never jumps', async () => {
    const o = await run(async () => { const after = document.createElement('p'); after.textContent = 'after'; r.after(after); const top = () => after.getBoundingClientRect().top, a = top(); go(5); const b = top(); await wait(240); const c = top(); go(null); const d = top(); await wait(900); return [a, b, c, d, top()]; });
    assert.ok(Math.abs(o[0] - o[1]) < 3 && o[2] < o[0] - 5 && Math.abs(o[2] - o[3]) < 3 && Math.abs(o[4] - o[0]) < 1, o.join());
  });
  test('closing leaves focus and scroll alone when another part of the page has them', async () => {
    assert.ok(await run(() => { const b = document.createElement('button'); document.body.append(b); document.body.style.height = '3000px'; go(5); b.focus({ preventScroll: true }); scrollTo(0, 300); go(null); return document.activeElement === b && scrollY === 300; }));
  });
  test('opening from far down the list brings the page into view', async () => {
    assert.ok(await run(() => { document.body.style.height = '3000px'; scrollTo(0, 200); go(5); return r.getBoundingClientRect().top >= -1; }));
  });
  test('a calc() duration works', async () => {
    const o = await run(() => { go(5); return title.getAnimations()[0].effect.getTiming().duration; }, { style: '.index-ruler{--index-ruler-dur:calc(100ms * 3)}' }); assert.ok(Math.abs(o - 300) < 1, String(o));
  });
  test('turning round leaves one animation on each part, not a pile', async () => {
    assert.deepEqual(await run(async () => { go(5); await wait(100); go(null); await wait(50); go(3); return [links[0].querySelector('.index-ruler__tick'), title, r].map((e) => e.getAnimations().length); }), [1, 1, 1]);
  });
  test('a long hidden cell does not widen a phone page', async () => {
    assert.ok(await run(async () => { links[0].lastChild.textContent = 'a very long note '.repeat(6); go(5); await wait(900); return document.documentElement.scrollWidth <= innerWidth; }, { width: 390 }));
  });
  test('on a right-to-left page a tick\'s name opens toward the page', async () => {
    assert.ok(await run(async () => { go(5); await wait(900); links[1].focus({ focusVisible: true }); const n = links[1].firstChild.getBoundingClientRect(), t = links[1].querySelector('.index-ruler__tick').getBoundingClientRect(); return n.right <= t.left; }, { style: 'html{direction:rtl}' }));
  });
  test('reduced motion lands at once and still leaves the ruler', async () => {
    const o = await run(async () => { go(5); return [document.getAnimations().length, links[0].checkVisibility(), r.hasAttribute('data-open')]; }, { reducedMotion: 'reduce' });
    assert.deepEqual(o, [0, true, true]);
  });
  test('ticks are drawn with borders, so forced colours keep them', async () => {
    const o = await run(async () => { go(5); await wait(900); return links.map((a) => parseFloat(getComputedStyle(a.querySelector('.index-ruler__tick')).borderTopWidth)); }, { forcedColors: 'active' });
    assert.ok(o.every((w) => w >= 1)); assert.ok(o[5] > o[0]);
  });
  test('a tick shows its name on keyboard focus', async () => {
    const o = await run(async () => { go(5); await wait(900); links[1].focus({ focusVisible: true }); return getComputedStyle(links[1].firstChild).opacity; });
    assert.equal(o, '1');
  });
  test('a link from outside the list is refused', async () => {
    assert.match(await run(() => { try { indexRuler(r, document.createElement('a')); return ''; } catch (e) { return e.message; } }), /index-ruler/);
  });
});
