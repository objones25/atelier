// Run: node --test plugin/skills/creatures/assets/creature-base.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

async function open() {
  const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
  await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
  await page.goto(new URL('../pieces/creature-chameleon/demo.html', import.meta.url).href);
  await page.waitForFunction(() => document.querySelector('creature-chameleon')?.ready);
  return page;
}
/* pixels with ink in them, read in the same task as the drawing */
const inked = (page) => page.evaluate(() => {
  const el = document.querySelector('creature-chameleon'), { width: w, height: h } = el.canvas, px = new Uint8Array(w * h * 4);
  el.draw();
  el.gl.readPixels(0, 0, w, h, el.gl.RGBA, el.gl.UNSIGNED_BYTE, px);
  let n = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i]) n += 1;
  return n;
});
const drawsLike = async (page, before) => {
  assert.ok(before > 1000, `${before} inked pixels to begin with`);
  await page.waitForFunction(() => document.querySelector('creature-chameleon').raf, null, { timeout: 5000 });
  const now = await inked(page);
  assert.ok(now > before / 2, `${now} inked pixels, ${before} before`);
};

/* the old canvas hears that its context was lost only after the element is back in the page */
test('a creature moved to another place in the page goes on drawing', async () => {
  const page = await open();
  try {
    const before = await inked(page);
    const after = await page.evaluate(async () => {
      const el = document.querySelector('creature-chameleon'), old = el.canvas;
      const lost = new Promise((r) => old.addEventListener('webglcontextlost', r, { once: true }));
      document.body.prepend(el);
      await lost;
      await new Promise((r) => setTimeout(r));
      return { ready: el.ready, canvases: el.querySelectorAll('canvas').length };
    });
    assert.deepEqual(after, { ready: true, canvases: 1 });
    await drawsLike(page, before);
  } finally { await page.close(); }
});

test('a creature whose own context is lost stops, and draws again once it is restored', async () => {
  const page = await open();
  try {
    const before = await inked(page);
    const ready = await page.evaluate(async () => {
      const el = document.querySelector('creature-chameleon'), ext = el.gl.getExtension('WEBGL_lose_context');
      const heard = (type) => new Promise((r) => el.canvas.addEventListener(type, () => setTimeout(r), { once: true }));
      const lost = heard('webglcontextlost');
      ext.loseContext();
      await lost;
      const down = el.ready, back = heard('webglcontextrestored');
      ext.restoreContext();
      await back;
      return [down, el.ready];
    });
    assert.deepEqual(ready, [false, true]);
    await drawsLike(page, before);
  } finally { await page.close(); }
});

/* without a graphics card every branch of the shader costs time, taken or not */
test('an animal does not carry the landscape materials in its shader', async () => {
  const page = await open();
  try {
    const found = await page.evaluate(() => { const { gl, shade } = document.querySelector('creature-chameleon'); return ['light', 'rip', 'clock', 'tanp'].filter((u) => gl.getUniformLocation(shade, u)); });
    assert.deepEqual(found, ['light']);
  } finally { await page.close(); }
});
