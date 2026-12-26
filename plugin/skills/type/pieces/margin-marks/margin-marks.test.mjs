// Run: node --test plugin/skills/type/pieces/margin-marks/margin-marks.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const file = (n) => fileURLToPath(new URL(n, import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

const markup = (attrs, text = '7.1%') => `<style>body{margin:0;font:16px/1.6 serif}p{width:400px;margin:20px}</style>
  <p>Loans rose by <margin-mark ${attrs}><mark>${text}</mark></margin-mark> over the year.</p>`;
const open = async (html, opts = {}) => {
  const page = await browser.newPage(opts);
  // the sheet goes inline: addStyleTag never resolves with script off
  await page.setContent(`<style>${readFileSync(file('margin-marks.css'), 'utf8')}</style>` + html);
  if (opts.javaScriptEnabled !== false) {
    await page.addScriptTag({ path: file('../../../materials/pieces/pen-stroke/pen-stroke.js') });
    await page.addScriptTag({ path: file('margin-marks.js') });
  }
  return page;
};
const ds = (page) => page.locator('.margin-mark__pen path').evaluateAll((all) => all.map((p) => p.getAttribute('d')));

test('each kind draws round its words, the same every time', async () => {
  for (const kind of ['circle', 'underline', 'bracket', 'arrow']) {
    const a = await open(markup(`kind="${kind}" seed="3"`)), b = await open(markup(`kind="${kind}" seed="3"`)), c = await open(markup(`kind="${kind}" seed="4"`));
    assert.ok((await ds(a)).length, kind);
    assert.deepEqual(await ds(a), await ds(b), `${kind}: same seed`);
    assert.notDeepEqual(await ds(a), await ds(c), `${kind}: other seed`);
    const ink = await a.locator('.margin-mark__pen path').first().evaluate((p) => p.getBoundingClientRect().toJSON());
    const words = await a.locator('mark').evaluate((m) => m.getBoundingClientRect().toJSON());
    assert.ok(Math.abs(ink.x - words.x) < 40 && Math.abs(ink.y - words.y) < 40, `${kind}: ${ink.x},${ink.y} vs ${words.x},${words.y}`);
    await a.close(); await b.close(); await c.close();
  }
});

test('a phrase that wraps is marked on both lines, and marks follow a resize', async () => {
  const page = await open(markup('kind="underline"', 'every branch including the two that only open on Saturdays'));
  assert.equal((await ds(page)).length, 2);
  await page.locator('p').evaluate((p) => { p.style.width = '900px'; });
  await page.waitForTimeout(100);
  assert.equal((await ds(page)).length, 1);
  await page.close();
});

test('note and words are real text; unknown kinds throw', async () => {
  const page = await open(markup('kind="circle" note="up from 4.0%"'));
  assert.equal(await page.locator('.margin-mark__note').textContent(), 'up from 4.0%');
  assert.match(await page.locator('p').ariaSnapshot(), /up from 4\.0%/);
  assert.equal(await page.locator('.margin-mark__pen').getAttribute('aria-hidden'), 'true');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<margin-mark kind="star">x</margin-mark>'));
  await page.waitForTimeout(50);
  assert.match(errors[0], /kind/);
  await page.close();
});

test('draw: finished under reduced motion, in print and without script', async () => {
  const html = markup('kind="circle" note="up from 4.0%" draw');
  const dash = (page) => page.locator('.margin-mark__pen path').evaluate((p) => [getComputedStyle(p).strokeDasharray, p.getAnimations().length]);
  const moving = await open(html);
  assert.equal((await dash(moving))[1], 1);
  await moving.emulateMedia({ media: 'print' });
  assert.deepEqual(await dash(moving), ['none', 0], 'print');
  await moving.close();
  const still = await open(html, { reducedMotion: 'reduce' });
  assert.deepEqual(await dash(still), ['none', 0]);
  await still.close();
  const bare = await open(html, { javaScriptEnabled: false });
  const look = await bare.locator('mark').evaluate((m) => getComputedStyle(m).outlineStyle);
  assert.equal(look, 'solid', 'no script: the circle is a CSS ring');
  assert.match(await bare.locator('margin-mark').evaluate((m) => getComputedStyle(m, '::after').content), /up from 4\.0%/);
  await bare.close();
});

test('inside a CSS-scaled ancestor the pen still goes round its words', async () => {
  const page = await open(`<div style="transform:scale(.5);transform-origin:0 0">${markup('kind="underline"')}</div>`);
  const ink = await page.locator('.margin-mark__pen path').first().evaluate((p) => p.getBoundingClientRect().toJSON());
  const words = await page.locator('mark').evaluate((m) => m.getBoundingClientRect().toJSON());
  assert.ok(Math.abs(ink.x - words.x) < 3 && Math.abs(ink.bottom - words.bottom) < 3, `${ink.x},${ink.bottom} vs ${words.x},${words.bottom}`);
  await page.close();
});
