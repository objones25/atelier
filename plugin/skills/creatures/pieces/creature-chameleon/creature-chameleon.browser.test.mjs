// Run: node --test plugin/skills/creatures/pieces/creature-chameleon/creature-chameleon.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
  await page.goto(new URL('demo.html', import.meta.url).href);
  await page.waitForFunction(() => document.querySelector('creature-chameleon')?.ready);
  return page;
}

/* the close view under 600 px once cut the top off the casque */
for (const width of [320, 390, 600]) {
  test(`at ${width} px the whole animal is in the picture, crest to branch`, async () => {
    const page = await open(width);
    try {
      const ink = await page.evaluate(() => {
        const el = document.querySelector('creature-chameleon');
        const { width: w, height: h } = el.canvas, px = new Uint8Array(w * h * 4);
        el.stop(); el.reset(); el.draw();
        el.gl.readPixels(0, 0, w, h, el.gl.RGBA, el.gl.UNSIGNED_BYTE, px);
        let top = 0;
        for (let i = (h - 3) * w * 4 + 3; i < px.length; i += 4) if (px[i]) top += 1; /* readPixels starts at the bottom */
        return top;
      });
      assert.equal(ink, 0, 'ink in the top three rows');
    } finally { await page.close(); }
  });
}

test('once the fly is swallowed the caption never says it is striking', async () => {
  const page = await open(1000);
  try {
    const said = await page.evaluate(() => {
      const el = document.querySelector('creature-chameleon'), T = window.atelierCreature.chameleon.TONGUE, out = [];
      el.stop();
      const swallowed = T.aim_s + T.extend_s + T.hold_s + T.retract_s;
      for (let s = 0; s < swallowed + T.chew_s; s += 0.01) { el.now = { ...el.now, strike_s: s }; const line = el.describe().match(/swinging|striking|swallowing/)[0]; if (out.at(-1) !== line) out.push(line); }
      return out;
    });
    assert.deepEqual(said, ['swinging', 'striking', 'swallowing']);
  } finally { await page.close(); }
});
