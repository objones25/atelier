import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const SITE = { Visit: ['Opening hours', 'Access'], Collection: ['Charts', 'Tools', 'Models'], Library: ['Reading room', 'Lending'] };
const HTML = `<!doctype html><html lang="en"><style>${read('../../../foundations/assets/tokens.css')}${read('../../../foundations/assets/base.css')}${read('map-trail.css')}</style>
<body style="margin:40px"><header class="map-trail" id="site"><div class="map-trail__bar"><a class="map-trail__home" href="#">Harbour Museum</a></div>
<nav class="map-trail__map" aria-label="Site">${Object.entries(SITE).map(([s, l]) => `<div><h2 class="map-trail__section">${s}</h2><ul>${l.map((n) => `<li><a href="#${n}">${n}</a></li>`).join('')}</ul></div>`).join('')}</nav></header><main id="page"><h1>Home</h1><p>Text</p></main>
<script>${read('map-trail.js')}</script><script>
const trail = mapTrail(site), map = site.querySelector('nav'), link = (n) => [...map.querySelectorAll('a')].find((a) => a.textContent === n);
const here = () => site.querySelector('.map-trail__here'), section = () => site.querySelector('.map-trail__up'), toggle = () => site.querySelector('.map-trail__toggle');
const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top]; };
const wait = (ms) => new Promise((f) => setTimeout(f, ms)), near = (a, b, d = 3) => a.every((v, i) => Math.abs(v - b[i]) <= d);
</script></body></html>`;
let browser; before(async () => { browser = await chromium.launch(); }); after(() => browser.close());
async function run(fn, { reducedMotion = 'no-preference', style = '', width = 1280 } = {}) {
  const page = await browser.newPage({ reducedMotion, viewport: { width, height: 800 } }); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent(HTML); if (style) await page.addStyleTag({ content: style });
  const out = await page.evaluate(fn); assert.deepEqual(errors, []); await page.close(); return out;
}
describe('map-trail', { concurrency: 4 }, () => {
  test('at home the map is open and there is nothing to close', async () => {
    assert.deepEqual(await run(() => [map.checkVisibility(), !!toggle()?.checkVisibility(), !!here()?.checkVisibility()]), [true, false, false]);
  });
  test('choosing a page leaves its path as the breadcrumb and closes the map', async () => {
    const o = await run(async () => { trail.show(link('Lending')); await wait(900); return [section().textContent, here().textContent, here().getAttribute('aria-current'), map.checkVisibility(), toggle().getAttribute('aria-expanded'), link('Lending').getAttribute('aria-current')]; });
    assert.deepEqual(o, ['Library', 'Lending', 'page', false, 'false', 'page']);
  });
  test('the two words set off from their places in the map', async () => {
    const o = await run(() => { const h = map.querySelectorAll('h2')[2], was = [box(h), box(link('Lending'))]; trail.show(link('Lending')); return [was, [box(section()), box(here())], near(was[0], box(section())) && near(was[1], box(here()))]; });
    assert.ok(o[2], JSON.stringify(o));
  });
  test('opening the map midway turns round without a jump', async () => {
    const o = await run(async () => { trail.show(link('Lending')); await wait(240); const was = box(here()); trail.toggle(); return [was, box(link('Lending')), near(was, box(link('Lending')))]; });
    assert.ok(o[2], JSON.stringify(o));
  });
  test('while it closes, the map cannot be clicked or read', async () => {
    assert.deepEqual(await run(async () => { trail.show(link('Lending')); await wait(60); const mid = map.inert; await wait(900); trail.toggle(); return [mid, map.inert, map.checkVisibility()]; }), [true, false, true]);
  });
  test('the section word opens the map at its own column', async () => {
    assert.deepEqual(await run(async () => { trail.show(link('Lending')); await wait(900); section().click(); return [map.checkVisibility(), document.activeElement === link('Lending')]; }), [true, true]);
  });
  test('the page below slides with the header and never jumps', async () => {
    const o = await run(() => { const was = box(page); trail.show(link('Lending')); return [was, box(page), near(was, box(page))]; });
    assert.ok(o[2], JSON.stringify(o));
  });
  test('going home opens the map again and drops the path', async () => {
    assert.deepEqual(await run(async () => { trail.show(link('Charts')); await wait(900); trail.show(null); await wait(900); return [map.checkVisibility(), !!here()?.checkVisibility(), map.querySelectorAll('[aria-current]').length]; }), [true, false, 0]);
  });
  test('positions hold inside a scaled ancestor', async () => {
    assert.ok(await run(() => { const was = box(link('Lending')); trail.show(link('Lending')); return near(was, box(here())); }, { style: 'body{transform:scale(.5);transform-origin:0 0}' }));
  });
  test('closing the map from a link inside it keeps focus in the header', async () => {
    assert.ok(await run(async () => { trail.show(link('Charts')); trail.toggle(); link('Charts').focus(); trail.toggle(); await wait(100); return document.activeElement === toggle(); }));
  });
  test('a calc() duration works', async () => {
    const o = await run(() => { trail.show(link('Charts')); return here().getAnimations()[0].effect.getTiming().duration; }, { style: '.map-trail{--map-trail-dur:calc(100ms * 3)}' }); assert.ok(Math.abs(o - 300) < 1, String(o));
  });
  test('turning round leaves one animation on each part, not a pile', async () => {
    assert.deepEqual(await run(async () => { trail.show(link('Charts')); await wait(60); trail.toggle(); await wait(60); trail.toggle(); return [here(), page].map((e) => e.getAnimations().length); }), [1, 1]);
  });
  test('reduced motion lands at once', async () => {
    assert.deepEqual(await run(() => { trail.show(link('Lending')); return [document.getAnimations().length, map.checkVisibility(), here().textContent]; }, { reducedMotion: 'reduce' }), [0, false, 'Lending']);
  });
  test('destroy puts the plain map back', async () => {
    assert.deepEqual(await run(() => { trail.show(link('Lending')); trail.destroy(); return [map.checkVisibility(), map.inert, toggle(), here(), document.getAnimations().length]; }), [true, false, null, null, 0]);
  });
  test('a path that wraps takes its slash to the new line', async () => {
    const o = await run(async () => { trail.show(link('Reading room')); await wait(900); const mid = (e) => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; }; return [mid(section()), mid(here()), mid([...site.querySelectorAll('.map-trail__slash')][1])]; }, { width: 390 });
    assert.ok(o[1] - o[0] > 10, `the path wraps: ${o}`); assert.ok(Math.abs(o[2] - o[1]) < 6, o.join());
  });
  test('no sideways scroll at 390', async () => {
    assert.ok(await run(async () => { const a = document.documentElement.scrollWidth; trail.show(link('Opening hours')); await wait(900); return a <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }, { width: 390 }));
  });
});
