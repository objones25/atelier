// Keyboard and address behaviour in a real browser.
// Run: node --test plugin/skills/networks/test/*.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

async function open(piece) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '' }));
  await page.goto(`file://${fileURLToPath(new URL(`../pieces/${piece}/demo.html`, import.meta.url))}?bare&theme=paper`);
  return page;
}
const focused = (page) => page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent);

test('neighbourhood: a name moves the view, focus follows, and Back returns', async () => {
  const page = await open('neighbourhood');
  const name = page.locator('#module .neighbourhood__name');
  await page.locator('#module ul a', { hasText: 'routes/events' }).press('Enter');
  await name.filter({ hasText: 'routes/events' }).waitFor();
  assert.equal(await focused(page), 'routes/events');
  assert.equal(await page.locator('#side .neighbourhood__name').textContent(), 'lib/logger');
  await page.goBack();
  await name.filter({ hasText: 'services/orders' }).waitFor();
  await page.close();
});

test('dependency-tree: arrows open and walk, Enter on a repeat jumps to the first row', async () => {
  const page = await open('dependency-tree');
  await page.locator('#down [role=treeitem]').first().focus();
  await page.keyboard.press('ArrowDown');
  assert.match(await focused(page), /^lib\/errors/);
  await page.keyboard.press('ArrowLeft');
  assert.match(await focused(page), /^routes\/checkout/);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#down [role=treeitem]').first().getAttribute('aria-expanded'), 'false');
  await page.keyboard.press('ArrowRight');
  const repeat = page.locator('#down li[data-kind=repeat] > [role=treeitem]:visible').first();
  const id = await repeat.evaluate((row) => row.parentElement.dataset.id);
  await repeat.press('Enter');
  assert.deepEqual(await page.evaluate(() => [document.activeElement.parentElement.dataset.id, document.activeElement.parentElement.dataset.kind]), [id, 'here']);
  await page.close();
});

test('layer-map: one tab stop, arrows move between boxes, Enter pins, Escape unpins', async () => {
  const page = await open('layer-map');
  const map = page.locator('#modules');
  assert.equal(await map.locator('.layer-map__box[tabindex="0"]').count(), 1);
  await map.locator('.layer-map__box').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')), 'true');
  assert.ok((await map.locator('.layer-map__link--on').count()) > 0);
  assert.match(await map.locator('.layer-map__detail').textContent(), / imports: /);
  await page.keyboard.press('Escape');
  assert.equal(await map.locator('.layer-map__box[aria-pressed="true"]').count(), 0);
  await page.close();
});

test('adjacency-matrix: the one grid cell moves, is announced, and stays in view', async () => {
  const page = await open('adjacency-matrix');
  const cell = page.locator('#modules [role=gridcell]');
  await cell.focus();
  await page.keyboard.press('Control+End');
  assert.equal(await cell.getAttribute('aria-colindex'), '85');
  assert.match(await page.locator('#modules [role=status]').textContent(), /diagonal/);
  const inside = await cell.evaluate((c) => {
    const a = c.getBoundingClientRect(), b = c.closest('.adjacency-matrix__scroll').getBoundingClientRect();
    return a.right <= b.right + 1 && a.bottom <= b.bottom + 1;
  });
  assert.ok(inside);
  await page.close();
});

test('path-finder: "Show that way" swaps the ends and lists the chains', async () => {
  const page = await open('path-finder');
  const back = page.locator('#back');
  assert.match(await back.locator('[role=status]').textContent(), /^No chain/);
  await back.getByRole('button', { name: 'Show that way' }).press('Enter');
  assert.equal(await back.getByRole('combobox', { name: 'From', exact: true }).inputValue(), 'routes/checkout');
  assert.ok((await back.locator('ol').count()) > 0);
  assert.equal(await page.locator('#why ol').count(), 5);
  await page.close();
});

test('ego-rings: arrows walk out and along, Enter centres', async () => {
  const page = await open('ego-rings');
  const piece = page.locator('#change'), cursor = piece.locator('.ego-rings__cursor');
  await cursor.focus();
  await page.keyboard.press('ArrowDown');
  assert.match(await focused(page), /, ring 1, from lib\/retry$/);
  const name = (await focused(page)).split(',')[0];
  await page.keyboard.press('Enter');
  assert.equal(await piece.getByRole('combobox', { name: 'Centre module' }).inputValue(), name);
  assert.match(await focused(page), /the centre$/);
  await page.keyboard.press('-');
  assert.equal(await piece.getByRole('combobox', { name: 'Rings' }).inputValue(), '1');
  await page.close();
});

test('arc-diagram: one tab stop, focus raises a name\'s arcs, Enter keeps them', async () => {
  const page = await open('arc-diagram');
  const piece = page.locator('#folders');
  assert.equal(await piece.locator('.arc-diagram__name[tabindex="0"]').count(), 1);
  await piece.locator('.arc-diagram__name').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')), 'true');
  assert.ok((await piece.locator('.arc-diagram__arc.is-on').count()) > 0);
  await page.close();
});

test('icicle: opening a block goes in and Escape comes back', async () => {
  const page = await open('icicle');
  const piece = page.locator('#lines'), here = piece.locator('[aria-current=location]');
  await piece.locator('button.icicle__cell').first().press('Enter');
  assert.notEqual(await here.textContent(), 'box-office');
  await page.keyboard.press('Escape');
  assert.equal(await here.textContent(), 'box-office');
  await page.close();
});

test('flow-bands: focusing a stage traces up and down from it', async () => {
  const page = await open('flow-bands');
  const piece = page.locator('#checkout');
  await piece.getByRole('button', { name: /^Basket/ }).focus();
  assert.match(await piece.locator('[role=status]').textContent(), /^Basket: in from Seat map/);
  assert.equal(await piece.locator('.flow-bands__band.is-on').count(), 9); // four upstream (three sources, the seat map) and five downstream; not the seat map's own loss
  await page.close();
});

for (const [piece, root] of [['reading-map', '#log'], ['bundled-ring', '#ring'], ['hive-plot', '#modules']]) {
  test(`${piece}: the slider walks the items and says each one`, async () => {
    const page = await open(piece);
    const slider = page.locator(`${root} [role=slider]`);
    await slider.press('Home');
    assert.equal(await slider.getAttribute('aria-valuenow'), '1');
    const first = await slider.getAttribute('aria-valuetext');
    await slider.press('ArrowRight');
    assert.equal(await slider.getAttribute('aria-valuenow'), '2');
    assert.notEqual(await slider.getAttribute('aria-valuetext'), first);
    await page.close();
  });
}
