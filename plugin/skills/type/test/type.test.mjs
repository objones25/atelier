// node plugin/skills/type/test/type.test.mjs   (needs network: the demos load Google Fonts)
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { chromium } from 'playwright';

const SMOOTH_WIDTHS = process.platform === 'darwin';
const THEMES = readdirSync(new URL('../../foundations/assets/themes', import.meta.url)).map((f) => f.replace('.css', ''));
const demo = (p, q = '') => new URL(`../pieces/${p}/demo.html${q}`, import.meta.url).href;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
page.on('pageerror', (e) => { throw e; });
const open = async (p, theme) => {
  await page.goto(demo(p, `?theme=${theme}&bare`), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
};

for (const theme of THEMES) {
  // fit-headline: every fitted line fills its box and never overflows it
  await open('fit-headline', theme);
  for (const width of [1280, 520]) {
    await page.setViewportSize({ width, height: 860 });
    await page.waitForTimeout(150);
    const lines = await page.$$eval('fit-headline:not([data-wrapped])', (els) => els.map((el) => ({
      box: el.clientWidth, text: el.firstElementChild.getBoundingClientRect().width, max: el.hasAttribute('data-capped'), words: el.textContent,
      // the width a font 0.5% larger would take: on Linux text width grows in steps of about 3px, so "under 2px short" can be out of reach
      grown: (() => { const size = el.style.fontSize; el.style.fontSize = `${parseFloat(size) * 1.005}px`;
        const w = el.firstElementChild.getBoundingClientRect().width; el.style.fontSize = size; return w; })() })));
    assert.ok(lines.length, 'no fitted lines');
    for (const l of lines) {
      assert.ok(l.text <= l.box + 0.5, `${theme} ${width}: "${l.words}" overflows ${l.text} > ${l.box}`);
      // macOS widths are smooth, so a line fills its box to within 2px; elsewhere the next size up must overflow
      if (!l.max) assert.ok(l.box - l.text < 2 || (!SMOOTH_WIDTHS && l.grown > l.box),
        `${theme} ${width}: "${l.words}" short by ${l.box - l.text}px, and 0.5% larger is ${l.grown}px in ${l.box}px`);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme} ${width}: fit page scrolls sideways`);
  }
  await page.setViewportSize({ width: 1280, height: 860 });

  // data-numerals: decimal separators of one column share an x position
  await open('data-numerals', theme);
  const spread = await page.$$eval('table[data-align-decimals]', (tables) => tables.flatMap((t) =>
    [...t.tHead.rows[0].cells].map((_, i) => {
      const xs = [...t.tBodies[0].rows].map((r) => r.cells[i].querySelector('.data-numerals__frac'))
        .filter(Boolean).map((s) => s.getBoundingClientRect().left);
      return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    })));
  assert.ok(Math.max(...spread) < 0.6, `${theme}: decimals off by ${Math.max(...spread)}px`);

  // type-specimen: mono digits are tabular in every theme, and it reports a measure
  await open('type-specimen', theme);
  const spec = await page.$eval('type-specimen', (el) => ({ mono: el.querySelector('[data-role="mono"]').dataset.tabular, cpl: +el.querySelector('[data-cpl]').dataset.cpl }));
  assert.equal(spec.mono, 'true', `${theme}: mono digits not tabular`);
  assert.ok(spec.cpl >= 40 && spec.cpl <= 95, `${theme}: ${spec.cpl} characters per line`);

  // live-weight: heavier for bigger values, same box width at either end
  await open('live-weight', theme);
  const lw = await page.$eval('live-weight', async (el) => {
    const at = async (v) => { el.querySelector('.live-weight__value').style.transition = 'none'; el.value = v; const n = el.querySelector('.live-weight__value'); return { wght: +getComputedStyle(n).fontWeight, w: el.getBoundingClientRect().width }; };
    return [await at(0), await at(100), await at(500), await at(11), await at(44), await at(88)];
  });
  assert.ok(lw[1].wght > lw[0].wght, `${theme}: weight does not follow value`);
  assert.equal(lw[2].wght, lw[1].wght, `${theme}: weight not clamped`);
  const widths = [0, 3, 4, 5].map((i) => lw[i].w);
  assert.ok(Math.max(...widths, lw[1].w) - Math.min(...widths, lw[1].w) < 0.6, `${theme}: width shifts ${widths} ${lw[1].w}`);
  console.log(`ok ${theme}`);
}

// kinetic-line: splitting keeps the text intact
await open('kinetic-line', 'paper');
assert.equal(await page.$eval('[data-kinetic]', (el) => el.textContent.trim().replace(/\s+/g, ' ') === el.dataset.text), true);

// reduced motion: nothing transitions or animates
await page.emulateMedia({ reducedMotion: 'reduce' });
await open('kinetic-line', 'paper');
assert.equal(await page.$eval('.kinetic-line__word', (el) => getComputedStyle(el).animationName), 'none');
await open('live-weight', 'paper');
assert.equal(await page.$eval('.live-weight__value', (el) => getComputedStyle(el).transitionDuration), '0s');

// type-specimen: a variable font's weight range reads with an en dash, not as two numbers
await page.setContent(`<style>@font-face { font-family: Vary; font-weight: 400 700; src: local(Arial); }
  type-specimen { --font-display: Vary; --font-body: Vary; --font-mono: monospace; }</style><type-specimen></type-specimen>`);
await page.addScriptTag({ path: new URL('../pieces/type-specimen/type-specimen.js', import.meta.url).pathname });
assert.match(await page.textContent('type-specimen'), /weights 400–700/);

await browser.close();
console.log('all type tests passed');
