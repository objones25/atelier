// Behaviour check for the kit in a real browser. Run from the repo root: node plugin/skills/motion/test.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(new URL('./pieces/digit-roll/demo.html?bare', import.meta.url).href);
/* room for the number in a box the reader sets, after a value and after a resize */
const fit = async (width, value) => {
  await page.evaluate(([width, value]) => { const k = document.querySelectorAll('.kpi')[4]; k.parentElement.style.width = `${width}px`; k.value = value; }, [width, value]);
  await page.waitForTimeout(200);
  return page.evaluate(() => {
    const k = document.querySelectorAll('.kpi')[4], box = k.parentElement, face = k.querySelector('.digit-roll__face');
    const room = box.getBoundingClientRect().right - parseFloat(getComputedStyle(box).paddingRight);
    return { over: face.getBoundingClientRect().right - room, size: parseFloat(getComputedStyle(face).fontSize), full: parseFloat(getComputedStyle(k).fontSize), numerals: getComputedStyle(face).fontVariantNumeric };
  });
};
let r = await fit(160, 123456789);
assert.ok(r.over <= 0.5 && r.size < r.full, `long value shrinks into its box: ${JSON.stringify(r)}`);
assert.equal(r.numerals, 'tabular-nums', "the page's font shorthand does not reset the figures");
r = await fit(600, 123456789);
assert.equal(r.size, r.full, 'and grows back when there is room');
r = await fit(160, 38);
assert.equal(r.size, r.full, `a short value is never shrunk: ${JSON.stringify(r)}`);

/* view-morph: a call that interrupts another must not leave two elements with one transition name */
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(new URL('./pieces/view-morph/demo.html?bare', import.meta.url).href);
await page.evaluate(async () => {
  const [a, b] = [...document.querySelectorAll('#queue li')], as = (el) => () => [[el, 'box']];
  await viewMorph(() => {}, as(a)); // updated, still animating
  await viewMorph(() => {}, as(b)); // interrupts it
});
await page.waitForTimeout(800);
assert.equal(await page.evaluate(() => [...document.querySelectorAll('*')].filter((el) => el.style.viewTransitionName).length), 0, 'names are cleared afterwards');
assert.deepEqual(errors, []);

await browser.close();
assert.deepEqual(errors, []);
console.log('motion: all behaviour checks passed');
