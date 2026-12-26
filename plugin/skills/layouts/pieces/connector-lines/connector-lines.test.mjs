// Run: node --test plugin/skills/layouts/pieces/connector-lines/connector-lines.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./connector-lines.js');
const { route, parse } = globalThis.connectorLines;
const file = (n) => fileURLToPath(new URL(n, import.meta.url));

/* does the axis-aligned segment pass through the inside of the box */
const crosses = ([x1, y1], [x2, y2], b) => Math.max(x1, x2) > b.x + 0.5 && Math.min(x1, x2) < b.x + b.w - 0.5 && Math.max(y1, y2) > b.y + 0.5 && Math.min(y1, y2) < b.y + b.h - 0.5;
const clean = (points, boxes, label) => {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    assert.ok(a[0] === b[0] || a[1] === b[1], `${label}: not right-angled`);
    for (const box of boxes) assert.ok(!crosses(a, b, box), `${label}: ${a} to ${b} runs through box at ${box.x},${box.y}`);
  }
};

test('no route runs through any box, including the two it joins', () => {
  let seed = 11;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let run = 0; run < 200; run++) {
    const boxes = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (rnd() < 0.25) continue;
      boxes.push({ x: c * 160 + 30 + rnd() * 30, y: r * 110 + 30 + rnd() * 20, w: 60 + rnd() * 40, h: 30 + rnd() * 30 });
    }
    if (boxes.length < 2) continue;
    const i = Math.floor(rnd() * boxes.length), j = (i + 1 + Math.floor(rnd() * (boxes.length - 1))) % boxes.length;
    const points = route(boxes[i], boxes[j], boxes, { w: 520, h: 370 });
    assert.ok(points, `run ${run}: no route`);
    clean(points, boxes, `run ${run}`);
  }
});

test('neighbours in a row get one straight line; a skipped box is gone round', () => {
  const b = [0, 1, 2].map((i) => ({ x: 24 + i * 140, y: 40, w: 100, h: 50 }));
  const bounds = { w: 500, h: 140 };
  assert.deepEqual(route(b[0], b[1], b, bounds), [[124, 65], [164, 65]]);
  const round = route(b[0], b[2], b, bounds);
  assert.ok(round.length > 2);
  clean(round, b, 'skip');
});

test('boxes on top of each other have no route', () => {
  const a = { x: 10, y: 10, w: 100, h: 100 }, b = { x: 40, y: 40, w: 100, h: 100 };
  assert.equal(route(a, b, [a, b], { w: 300, h: 300 }), null);
});

test('links are parsed strictly', () => {
  assert.deepEqual(parse(' a>b  b>c '), [['a', 'b'], ['b', 'c']]);
  for (const bad of ['a-b', 'a>b>c', '>b', 'a>a']) assert.throws(() => parse(bad), TypeError, bad);
});

test('in the page: re-routes on resize and reorder, and says what connects to what', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent(`<style>body{margin:0}connector-lines{display:flex;gap:60px;width:600px;padding:24px}connector-lines>div{width:100px;height:40px;flex:none}</style>
      <connector-lines links="a>b b>c"><div id="a">Intake</div><div id="b"><h3>Plan</h3><p>long text</p></div><div id="c" data-label="Build">x</div></connector-lines>`);
    await page.addScriptTag({ path: file('connector-lines.js') });
    const host = page.locator('connector-lines');
    const paths = () => host.evaluate((el) => [...el.querySelectorAll('.connector-lines__line')].map((p) => p.getAttribute('d')));
    const before = await paths();
    assert.equal(before.length, 2);
    assert.deepEqual(await host.locator('.connector-lines__list li').allTextContents(), ['Intake connects to Plan', 'Plan connects to Build']);
    const settle = () => page.waitForTimeout(100);
    await host.evaluate((el) => { el.style.flexDirection = 'column'; });
    await settle();
    const stacked = await paths();
    assert.notDeepEqual(stacked, before, 'layout change');
    await host.evaluate((el) => el.append(el.querySelector('#a')));
    await settle();
    assert.notDeepEqual(await paths(), stacked, 'reorder with no size change');
    await host.evaluate((el) => { el.querySelector('#c').style.display = 'none'; el.setAttribute('links', 'a>b b>c'); });
    await settle();
    assert.equal((await paths()).length, 1, 'a hidden end draws no line');
    assert.equal(await page.locator('[tabindex]').count(), 0, 'no focus stops');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('draw: finished under reduced motion and in print; without script an authored list shows', async () => {
  const browser = await chromium.launch();
  try {
    const markup = `<style>connector-lines{display:flex;gap:60px;padding:24px}</style><connector-lines links="a>b" draw><div id="a">A</div><div id="b">B</div><ul class="connector-lines__list"><li>A connects to B</li></ul></connector-lines>`;
    const dash = async (opts, media) => {
      const page = await browser.newPage(opts);
      await page.setContent(markup);
      await page.addStyleTag({ path: file('connector-lines.css') });
      await page.addScriptTag({ path: file('connector-lines.js') });
      if (media) await page.emulateMedia({ media });
      const out = await page.locator('.connector-lines__line').evaluate((p) => [getComputedStyle(p).strokeDasharray, p.getAnimations().length]);
      await page.close();
      return out;
    };
    assert.equal((await dash({}))[1], 1, 'draws when motion is allowed');
    assert.deepEqual(await dash({ reducedMotion: 'reduce' }), ['none', 0]);
    assert.deepEqual(await dash({}, 'print'), ['none', 0]);
    const page = await browser.newPage({ javaScriptEnabled: false });
    // inline: addStyleTag never resolves with script off
    await page.setContent(`<style>${readFileSync(file('connector-lines.css'), 'utf8')}</style>${markup}`);
    assert.ok(await page.locator('li').isVisible(), 'no script: the connections are still written out');
    assert.ok((await page.locator('ul').boundingBox()).width > 50);
  } finally { await browser.close(); }
});
