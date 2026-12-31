// Run: node --test plugin/skills/dataviz/pieces/rank-scale/rank-scale.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
let browser, page;
before(async () => { browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1000, height: 700 } }); });
after(() => browser.close());

const STEPS = ['Low', 'Medium', 'High', 'Critical'];
const load = async (current, width_px = 900) => {
  const li = (name) => `<li${name === current ? ' aria-current="true"' : ''}>${name}</li>`;
  await page.setContent(`<!doctype html><body style="margin:20px"><div class="rank-scale" style="width:${width_px}px">
    <ol class="rank-scale__steps" role="list">${STEPS.map(li).join('')}</ol>
    <div class="rank-scale__off"><span>Outside the scale</span><ul role="list">${li('Unknown')}</ul></div></div>`);
  await page.addStyleTag({ path: file('../../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: file('rank-scale.css') });
};
// how each item is drawn: its box, its weight, and whether it carries the pointer
const items = () => page.evaluate(() => [...document.querySelectorAll('.rank-scale li')].map((li) => {
  const r = li.getBoundingClientRect(), s = getComputedStyle(li);
  return { name: li.textContent, x: r.x, y: r.y, w: r.width, weight: Number(s.fontWeight), pointer: getComputedStyle(li, '::after').content !== 'none' };
}));

test('steps are equal segments in one row, in order', async () => {
  await load('High');
  const steps = (await items()).slice(0, 4);
  assert.equal(new Set(steps.map((s) => s.y)).size, 1);
  assert.equal(new Set(steps.map((s) => Math.round(s.w))).size, 1);
  assert.deepEqual([...steps].sort((a, b) => a.x - b.x).map((s) => s.name), STEPS);
});

test('only the current step is marked, by a pointer and a heavier label as well as colour', async () => {
  await load('High');
  const all = await items();
  assert.deepEqual(all.filter((s) => s.pointer).map((s) => s.name), ['High']);
  assert.deepEqual(all.filter((s) => s.weight >= 600).map((s) => s.name), ['High']);
});

test('a state outside the scale marks itself and no step', async () => {
  await load('Unknown');
  assert.deepEqual((await items()).filter((s) => s.pointer).map((s) => s.name), ['Unknown']);
});

test('nothing is marked when nothing is current, and aria-current="false" is not current', async () => {
  await load(null);
  await page.evaluate(() => document.querySelector('li').setAttribute('aria-current', 'false'));
  assert.deepEqual((await items()).filter((s) => s.pointer), []);
});

test('in a narrow container the steps run down the page', async () => {
  await load('High', 340);
  const steps = (await items()).slice(0, 4);
  assert.equal(new Set(steps.map((s) => s.x)).size, 1);
  assert.deepEqual([...steps].sort((a, b) => a.y - b.y).map((s) => s.name), STEPS);
});

// clip-path also clips hit testing, so a point the wedge cuts away belongs to no step
const hit = (index, dx, dy) => page.evaluate(([i, dx, dy]) => {
  const li = document.querySelectorAll('.rank-scale__steps li')[i], r = li.getBoundingClientRect();
  return document.elementFromPoint(r.x + (dx ?? r.width / 2), r.y + (dy ?? r.height / 2)) === li;
}, [index, dx, dy]);
test('the line is thin at the first step and thick at the last, across and down', async () => {
  await load('High');
  assert.deepEqual([await hit(0, null, 4), await hit(3, null, 4)], [false, true]);
  await load('High', 340);
  assert.deepEqual([await hit(0, 4, null), await hit(3, 4, null)], [false, true]);
});

const bars = () => page.evaluate(() => [...document.querySelectorAll('.rank-scale__steps li')].map((li) => getComputedStyle(li, '::before').backgroundColor));
test('the current segment has its own colour, and the line is still drawn in forced colours', async () => {
  await load('High');
  const [low, medium, high, critical] = await bars();
  assert.equal(low, medium); assert.equal(low, critical); assert.notEqual(high, low);
  await page.emulateMedia({ forcedColors: 'active' });
  const text = await page.evaluate(() => { document.body.style.color = 'CanvasText'; return getComputedStyle(document.body).color; });
  assert.deepEqual(await bars(), [text, text, text, text]);
  await page.emulateMedia({ forcedColors: 'none' });
});

test('it takes the width it is given in centring flex and grid parents', async () => {
  for (const parent of ['display:flex', 'display:flex;flex-direction:column;align-items:center', 'display:grid;justify-items:center']) {
    await load('High');
    const w = await page.evaluate((css) => {
      const el = document.querySelector('.rank-scale'), box = document.createElement('div');
      box.style.cssText = `width:900px;${css}`; el.replaceWith(box); box.append(el); el.style.width = '';
      return el.getBoundingClientRect().width;
    }, parent);
    assert.equal(w, 900, parent);
  }
});

test('a long unbroken label stays in its own column', async () => {
  await load('High');
  const over = await page.evaluate(() => {
    const li = document.querySelectorAll('.rank-scale__steps li')[1];
    li.textContent = 'Unacknowledged'.repeat(4);
    const range = document.createRange(); range.selectNodeContents(li);
    return range.getBoundingClientRect().right - li.getBoundingClientRect().right;
  });
  assert.ok(over <= 0, `${over}px over`);
});
