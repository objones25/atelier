// Run: node --test plugin/skills/motion/pieces/draw-in/draw-in.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./draw-in.js');
const { schedule } = globalThis.drawIn;
const file = (n) => fileURLToPath(new URL(n, import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

test('time follows length, steps run in order, and the whole is capped', () => {
  const plan = schedule([{ length: 100, step: 0 }, { length: 300, step: 1 }, { length: 50, step: 1 }], { speed: 100, gap_ms: 50, total_ms_max: 1e6 });
  assert.deepEqual(plan, [{ delay_ms: 0, duration_ms: 1000 }, { delay_ms: 1050, duration_ms: 3000 }, { delay_ms: 1050, duration_ms: 500 }]);
  const capped = schedule([{ length: 100, step: 0 }, { length: 300, step: 1 }], { speed: 10, gap_ms: 0, total_ms_max: 4000 });
  assert.equal(capped[1].delay_ms + capped[1].duration_ms, 4000);
});

const line = (extra = '', attrs = '') => `<style>body{margin:0}svg{display:block;background:#fff}path{fill:none;stroke:#000;stroke-width:4}</style>
  <draw-in ${attrs}><svg width="800" height="100" viewBox="0 0 100 100" preserveAspectRatio="none" ${extra}><title>A rule</title><path d="M0 50H100" vector-effect="non-scaling-stroke"/></svg></draw-in>`;
const open = async (markup, opts = {}) => {
  const page = await browser.newPage(opts);
  // the sheet goes inline: addStyleTag never resolves with script off
  await page.setContent(`<style>${readFileSync(file('draw-in.css'), 'utf8')}</style>` + markup);
  if (opts.javaScriptEnabled !== false) await page.addScriptTag({ path: file('draw-in.js') });
  return page;
};
/* runs of ink along the middle row of the drawing */
const runs = async (page) => {
  const shot = (await page.screenshot({ clip: { x: 0, y: 50, width: 800, height: 1 } })).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = 800; c.height = 1;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, 800, 1).data;
    const out = []; let n = 0;
    for (let x = 0; x <= 800; x++) { if (x < 800 && px[x * 4] < 128) n++; else if (n) { out.push(n); n = 0; } }
    return out;
  }, shot);
};

test('a stretched non-scaling stroke draws as one run, not dashes', async () => {
  const page = await open(line('', 'speed="100"'));
  await page.waitForTimeout(100);
  await page.evaluate(() => { const a = document.querySelector('path').getAnimations()[0]; a.pause(); a.currentTime = a.effect.getTiming().duration / 2; });
  const half = await runs(page);
  assert.equal(half.length, 1, `dashes: ${half}`);
  assert.ok(half[0] > 200 && half[0] < 700, `half drawn: ${half}`);
  await page.evaluate(() => document.querySelector('draw-in').finish());
  assert.deepEqual(await runs(page), [800]);
  assert.equal(await page.evaluate(() => document.querySelector('path').getAttribute('style')), null, 'finished drawing is the base style');
  await page.close();
});

test('nothing is inked before its turn, then it plays once', async () => {
  const page = await open(`<div style="height:2000px"></div>${line()}`);
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => document.querySelector('path').getAnimations()[0].playState), 'paused');
  await page.locator('draw-in').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('path').getAnimations().length === 0, null, { timeout: 6000 });
  await page.close();
});

test('finished drawing under reduced motion, in print and without script', async () => {
  const still = await open(line('', 'replay-button'), { reducedMotion: 'reduce' });
  assert.deepEqual(await runs(still), [800]);
  assert.equal(await still.locator('button').count(), 0, 'nothing to replay');
  await still.close();
  const print = await open(`<div style="height:2000px"></div>${line()}`);
  await print.emulateMedia({ media: 'print' });
  await print.evaluate(() => scrollTo(0, 2000));
  await print.locator('svg').scrollIntoViewIfNeeded();
  assert.equal(await print.locator('path').evaluate((p) => getComputedStyle(p).strokeDasharray), 'none');
  await print.close();
  const bare = await open(line('', 'replay-button'), { javaScriptEnabled: false });
  assert.deepEqual(await runs(bare), [800]);
  await bare.close();
});

test('replay button runs it again from the keyboard', async () => {
  const page = await open(line('', 'replay-button speed="4000"'));
  const count = () => page.evaluate(() => document.querySelector('path').getAnimations().length);
  await page.waitForFunction(() => document.querySelector('path').getAnimations().length === 0);
  await page.locator('button').focus();
  await page.keyboard.press('Enter');
  assert.equal(await count(), 1);
  await page.close();
});
