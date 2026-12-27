// Run: node --test plugin/skills/dataviz/pieces/lane-timeline/lane-timeline.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (path) => fileURLToPath(new URL(path, import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

async function mount(html, { time } = {}) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  if (time) await page.clock.install({ time });
  await page.setContent(`<!doctype html><meta charset="utf-8"><body>`);
  for (const css of ['../../../foundations/assets/tokens.css', './lane-timeline.css']) await page.addStyleTag({ path: file(css) });
  await page.addScriptTag({ path: file('./lane-timeline.js') });
  await page.evaluate((h) => { document.body.innerHTML = h; }, html);
  return page;
}
const lane = (attrs, blocks = '<li data-start="07:00" data-end="08:00"><a href="#x">Rye</a></li>') =>
  `<lane-timeline ${attrs}><ol><li>Oven<ol>${blocks}</ol></li></ol></lane-timeline>`;
const set = (page, attrs) => page.evaluate(async (a) => {
  const e = document.querySelector('lane-timeline');
  for (const [k, v] of Object.entries(a)) e.setAttribute(k, v);
  await 0;
  return { sheets: e.querySelectorAll('.lane-timeline__sheet').length, titles: [...e.querySelectorAll('.lane-timeline__block')].map((n) => n.title), status: e.querySelector('.lane-timeline__status')?.textContent };
}, attrs);

test('from and to can move past each other in two calls', async () => {
  const page = await mount(lane('from="06:00" to="12:00" now="07:30"'));
  const got = await set(page, { from: '13:00', to: '18:00', now: '14:00' });
  assert.equal(got.sheets, 1);
  assert.match(got.status, /At 14:00/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a bad value keeps the last drawing and fails loudly; a later fix redraws', async () => {
  const page = await mount(lane('from="06:00" to="12:00" now="07:30"'));
  assert.equal((await set(page, { to: 'noon' })).sheets, 1);
  assert.match(page.errors.join(), /noon/);
  assert.match((await set(page, { to: '13:00', now: '12:30' })).status, /At 12:30/);
  await page.close();
});

test('an element whose first draw failed draws once fixed', async () => {
  const page = await mount(lane('from="13:00" to="12:00"'));
  assert.equal((await set(page, { to: '18:00' })).sheets, 1);
  await page.close();
});

test('a now change keeps focus and the List view', async () => {
  const page = await mount(lane('from="06:00" to="12:00" now="07:30"'));
  await page.click('.lane-timeline__button[aria-pressed]');
  await page.focus('a.lane-timeline__block');
  await set(page, { now: '07:31' });
  assert.deepEqual(await page.evaluate(() => [document.activeElement.className, document.querySelector('lane-timeline').dataset.view, document.querySelector('.lane-timeline__flag').textContent]),
    ['lane-timeline__block', 'list', 'now 07:31']);
  await page.close();
});

test('the minute timer bringing now onto a scrolling axis shows "Scroll to now"', async () => {
  const page = await mount(lane('from="06:00" to="12:00" style="--lane-timeline-px-per-hour: 400px"'), { time: new Date(2026, 4, 20, 5, 59, 30) });
  await page.clock.runFor(200);
  const hidden = () => page.evaluate(() => [...document.querySelectorAll('.lane-timeline__button')].find((b) => b.textContent === 'Scroll to now').hidden);
  assert.equal(await hidden(), true);
  await page.clock.runFor(61000);
  assert.equal(await hidden(), false);
  await page.close();
});

test('a block wholly off the axis is left out of the status and totals, and stays in the list', async () => {
  const page = await mount(lane('from="06:00" to="10:00" now="09:00" totals', '<li data-start="07:00" data-end="08:00">Rye</li><li data-start="11:00" data-end="12:00">Buns</li>'));
  assert.deepEqual(await page.evaluate(() => [document.querySelector('.lane-timeline__status').textContent, document.querySelector('.lane-timeline__total').textContent, document.querySelector('.lane-timeline__list').textContent.includes('Buns')]),
    ['At 09:00. On now: nothing. Next: nothing.', '1\u00a0h', true]);
  await page.close();
});

test('the now line passes behind a block label', async () => {
  const page = await mount(lane('from="06:00" to="08:00" now="07:00"', '<li data-start="06:00" data-end="08:00">Seeded rye</li>'));
  const got = await page.evaluate(() => {
    const line = document.querySelector('.lane-timeline__now'), text = document.querySelector('.lane-timeline__text');
    line.style.pointerEvents = 'auto';
    const t = text.getBoundingClientRect(), x = line.getBoundingClientRect().left + 1;
    return { top: document.elementFromPoint(x, t.top + t.height / 2).className, backed: getComputedStyle(text).backgroundColor, above: document.elementFromPoint(x, t.top - 4).className };
  });
  assert.equal(got.top, 'lane-timeline__text');
  assert.notEqual(got.backed, 'rgba(0, 0, 0, 0)');
  assert.equal(got.above, 'lane-timeline__now', 'the line still crosses the block itself');
  await page.close();
});
