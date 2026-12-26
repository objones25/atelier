// Run: node --test plugin/skills/components/pieces/paint-grid/paint-grid.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./paint-grid.js');
const g = globalThis.paintGrid;
const here = (f) => fileURLToPath(new URL(f, import.meta.url));

test('runs of selected cells', () => {
  assert.deepEqual(g.runs([false, true, true, false, true]), [[1, 2], [4, 4]]);
  assert.deepEqual(g.runs([false]), []);
});

test('the summary reads as times when the grid has an end, and as items when it has none', () => {
  const cols = ['09:00', '10:00', '11:00'];
  assert.deepEqual(g.summary(['Mon', 'Tue'], cols, [[true, true, false], [false, false, true]], '12:00'), ['Mon 09:00 to 11:00', 'Tue 11:00 to 12:00']);
  assert.deepEqual(g.summary(['Kick'], ['1', '2', '3'], [[true, false, true]], null), ['Kick 1, 3']);
  assert.deepEqual(g.summary(['Kick'], ['1', '2', '3'], [[true, true, true]], null), ['Kick 1 to 3']);
});

test('a drag that jumps still crosses every cell on the way', () => {
  assert.deepEqual(g.line([0, 0], [0, 3]), [[0, 0], [0, 1], [0, 2], [0, 3]]);
  assert.deepEqual(g.line([1, 1], [1, 1]), [[1, 1]]);
  assert.deepEqual(g.line([2, 2], [0, 0]), [[2, 2], [1, 1], [0, 0]]);
});

let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
});
after(() => browser.close());

const load = async () => {
  await page.goto('about:blank'); // a fresh registry
  await page.setContent('<paint-grid label="Quiet hours" rows="Mon,Tue,Wed" columns="09:00,10:00,11:00,12:00,13:00" end="14:00"></paint-grid><button>after</button>');
  await page.addStyleTag({ path: here('paint-grid.css') });
  await page.addScriptTag({ path: here('paint-grid.js') });
  await page.evaluate(() => { window.changes = 0; document.querySelector('paint-grid').addEventListener('change', () => changes++); });
};
const value = () => page.evaluate(() => document.querySelector('paint-grid').value);
const cell = (r, c) => page.locator('[role="gridcell"]').nth(r * 5 + c);

test('one tab stop; arrows move, Space toggles, Shift-arrows paint', async () => {
  await load();
  assert.equal(await page.locator('paint-grid [tabindex="0"]').count(), 1);
  await page.keyboard.press('Tab');
  await page.keyboard.press(' ');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  assert.deepEqual(await value(), { Mon: ['09:00', '10:00'], Tue: ['10:00'], Wed: [] });
  assert.equal(await cell(1, 1).getAttribute('aria-selected'), 'true');
  assert.match(await page.textContent('.paint-grid__summary'), /Mon 09:00 to 11:00/);
  await page.keyboard.press(' ');
  await page.keyboard.press('Shift+ArrowUp');
  assert.deepEqual((await value()).Mon, ['09:00'], 'starting on an empty cell paints empty');
  await page.keyboard.press('End');
  await page.keyboard.press('Control+End');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Wed, 13:00');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'after');
});

test('a drag gives every crossed cell the first cell\'s new state, and reports once', async () => {
  await load();
  const at = async (r, c) => { const b = await cell(r, c).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await page.mouse.move(...await at(0, 0));
  await page.mouse.down();
  await page.mouse.move(...await at(0, 4));
  await page.mouse.up();
  assert.equal((await value()).Mon.length, 5);
  assert.equal(await page.evaluate(() => changes), 1);
  await page.mouse.move(...await at(0, 2));
  await page.mouse.down();
  await page.mouse.move(...await at(0, 3));
  await page.mouse.up();
  assert.deepEqual((await value()).Mon, ['09:00', '10:00', '13:00']);
  await page.mouse.move(...await at(1, 1));
  assert.deepEqual((await value()).Tue, [], 'no painting after release');
});

test('value can be set; unknown names throw', async () => {
  await load();
  await page.evaluate(() => { document.querySelector('paint-grid').value = { Wed: ['12:00', '13:00'] }; });
  assert.equal(await page.textContent('.paint-grid__summary'), 'Wed 12:00 to 14:00');
  await assert.rejects(page.evaluate(() => { document.querySelector('paint-grid').value = { Sun: [] }; }), /no row "Sun"/);
  await assert.rejects(page.evaluate(() => { document.querySelector('paint-grid').value = { Mon: ['23:00'] }; }), /no column "23:00"/);
  assert.equal(await page.evaluate(() => changes), 0);
  assert.deepEqual(errors, []);
});

test('without tick, column headings take the room they need instead of running together', async () => {
  await load();
  const boxes = await page.evaluate(() => [...document.querySelectorAll('paint-grid thead th span')].map((s) => s.getBoundingClientRect().toJSON()));
  boxes.slice(1).forEach((b, i) => assert.ok(b.left >= boxes[i].right, `heading ${i + 1} overlaps the one before`));
});

test('right to left, the horizontal arrows follow the screen', async () => {
  await load();
  await page.evaluate(() => { document.body.dir = 'rtl'; });
  await cell(0, 0).focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Mon, 10:00');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Mon, 09:00');
});

test('a cancelled press does not swallow the next assistive-tech click', async () => {
  await load();
  await page.evaluate(() => { window.id = null; document.querySelector('table').addEventListener('pointerdown', (e) => { id = e.pointerId; }, true); });
  const b = await cell(0, 0).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.evaluate(() => document.querySelector('table').dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, bubbles: true })));
  await page.evaluate(() => document.querySelectorAll('[role="gridcell"]')[1].click());
  assert.deepEqual((await value()).Mon, ['09:00', '10:00']);
});
