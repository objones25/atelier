// Run: node --test plugin/skills/creatures/assets/creature-base.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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
/* the demo's scripts and tokens without its two animals: drawing them costs seconds where there is no graphics card */
async function openBare() {
  const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
  await page.route(/^https?:/, (route) => route.abort());
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.body.replaceChildren()));
  await page.goto(new URL('../pieces/creature-chameleon/demo.html', import.meta.url).href);
  await page.waitForFunction(() => customElements.get('creature-chameleon'));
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

/* ---- stills, and more creatures than the browser has contexts for (16 in Chrome) ---- */
const crowd = (page, n, attrs) => page.evaluate(async ([n, attrs]) => {
  for (let i = 0; i < n; i++) {
    const el = document.createElement('creature-chameleon');
    el.style.cssText = 'width: 120px; float: left';
    for (const a of attrs) el.setAttribute(a, '');
    document.body.append(el);
  }
}, [n, attrs]);
/* for each creature: ink in the picture it shows, and what else is on offer */
const shown = (page) => page.evaluate(() => [...document.querySelectorAll('creature-chameleon')].map((el) => {
  const live = el.ready;
  if (live) el.draw();
  const pic = [...el.stage.querySelectorAll('canvas')].find((c) => getComputedStyle(c).display !== 'none');
  let ink = 0;
  if (pic?.width) {
    const c = document.createElement('canvas');
    c.width = pic.width; c.height = pic.height;
    const g = c.getContext('2d');
    if (live || pic !== el.canvas) g.drawImage(pic, 0, 0);
    const { data } = g.getImageData(0, 0, c.width, c.height);
    for (let i = 3; i < data.length; i += 4) if (data[i]) ink += 1;
  }
  return { live, ink, buttons: [...el.querySelectorAll('button')].filter((b) => b.offsetHeight).length, label: el.stage.getAttribute('aria-label') };
}));

test('forty stills on one page are all drawn, with no buttons and no caption, on one context between them', async () => {
  const page = await openBare();
  try {
    await crowd(page, 40, ['still']);
    await page.waitForTimeout(500);
    const all = await shown(page);
    assert.equal(all.length, 40);
    for (const s of all) { assert.equal(s.live, false); assert.equal(s.buttons, 0); assert.ok(s.ink > 300, `${s.ink} inked`); assert.match(s.label, /^Veiled chameleon/); }
    assert.equal(await page.evaluate(() => new Set([...document.querySelectorAll('creature-chameleon')].map((el) => el.gl)).size), 1);
    assert.equal(await page.evaluate(() => document.querySelector('.creature__caption').offsetHeight), 0);
  } finally { await page.close(); }
});

test('a still follows the theme, and comes alive when the attribute goes', async () => {
  const page = await openBare();
  try {
    await crowd(page, 1, ['still']);
    const looks = await page.evaluate(async () => {
      const el = document.querySelector('creature-chameleon');
      const px = () => { const s = el.stage.querySelector('canvas:not([hidden])'); return [...el.stage.querySelectorAll('canvas')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.toDataURL()).join(); };
      const before = px();
      el.style.setProperty('--creature-ink', 'rgb(200, 0, 0)');
      el.refresh();
      const after = px();
      el.removeAttribute('still');
      return { changed: before !== after, ready: el.ready };
    });
    assert.deepEqual(looks, { changed: true, ready: true });
  } finally { await page.close(); }
});

test('past the browser\'s limit of contexts, no creature goes blank: those that lose theirs become stills', async () => {
  const page = await openBare();
  try {
    await crowd(page, 18, ['paused']);
    await page.waitForFunction(() => [...document.querySelectorAll('creature-chameleon')].some((el) => el.gl.isContextLost()));
    await page.waitForTimeout(1000);
    /* it settles: printing for one creature must not take the context of the next */
    const prints = await page.evaluate(async () => {
      const all = [...document.querySelectorAll('creature-chameleon')];
      let n = 0;
      for (const el of all) { const print = el.print; el.print = function () { n += 1; return print.call(this); }; }
      await new Promise((r) => setTimeout(r, 1500));
      return n;
    });
    assert.equal(prints, 0, 'prints after settling');
    const all = await shown(page);
    for (const [i, s] of all.entries()) assert.ok(s.ink > 300, `creature ${i}: ${s.ink} inked, live ${s.live}`);
    for (const s of all) assert.equal(s.buttons, s.live ? 2 : 0);
    assert.ok(all.filter((s) => s.live).length >= 12, 'most stay live');
  } finally { await page.close(); }
});

/* ---- play() and creature-actionend ---- */
test('play() runs the action and creature-actionend comes once it is over', async () => {
  const page = await openBare();
  try {
    const got = await page.evaluate(async () => {
      /* nothing is drawn: a hundred frames would keep a machine without a graphics card busy long after this test */
      window.atelierCreature.AtelierCreature.prototype.draw = () => {};
      const el = document.body.appendChild(document.createElement('creature-chameleon'));
      let ends = 0;
      el.addEventListener('creature-actionend', () => { ends += 1; });
      el.stop(); el.visible = false; /* the clock is driven by hand */
      el.play();
      const during = [];
      for (let t = 0; t < 5; t += 0.05) { el.advance(0.05); if (el.now.strike_s !== null) during.push(t); await null; if (el.now.strike_s !== null && ends) return 'ended early'; }
      return { ends, struck: during.length > 20 };
    });
    assert.deepEqual(got, { ends: 1, struck: true });
  } finally { await page.close(); }
});

test('with no motion to play, creature-actionend comes at once', async () => {
  const page = await openBare();
  try {
    await crowd(page, 1, ['still']);
    const ends = await page.evaluate(async () => {
      const el = document.querySelector('creature-chameleon');
      const end = new Promise((r) => { el.addEventListener('creature-actionend', () => r('ended')); setTimeout(() => r('nothing'), 1000); });
      el.play();
      return end;
    });
    assert.equal(ends, 'ended');
  } finally { await page.close(); }
});

/* the clock is driven by hand and nothing is drawn, so all of them share one page */
test('every creature tells the end of its action, after the button lets go and not while it still plays', async () => {
  const pieces = new URL('../pieces/', import.meta.url), names = readdirSync(pieces).filter((n) => n.startsWith('creature-'));
  assert.ok(names.length >= 16);
  const page = await openBare();
  try {
    await page.evaluate(() => { window.atelierCreature.AtelierCreature.prototype.draw = () => {}; });
    for (const name of names) if (name !== 'creature-chameleon') await page.addScriptTag({ path: fileURLToPath(new URL(`${name}/${name}.js`, pieces)) });
    for (const name of names) {
      const got = await page.evaluate(async (n) => {
        const el = document.body.appendChild(document.createElement(n));
        let end = null, t = 0, acted = false;
        el.stop(); el.sync = () => {}; el.reset();
        el.addEventListener('creature-actionend', () => { end = t; });
        el.play();
        const idle = el.describe();
        for (; t < 15 && end === null; t += 1 / 30) { el.advance(1 / 30); acted ||= el.describe() !== idle; await null; }
        const { busy } = el;
        el.remove();
        return { end, busy, acted };
      }, name);
      assert.ok(got.end >= 2.9 && got.end < 8, `${name} ended at ${got.end} s`);
      assert.equal(got.busy, false, name);
      assert.ok(got.acted, `${name} said nothing of its action`);
    }
  } finally { await page.close(); }
});
