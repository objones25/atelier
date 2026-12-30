// Run: node --test plugin/skills/structures/pieces/slab-block/slab-block.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../../assets/facade.js';
import './slab-block.js';
import { open } from '../../assets/page.mjs';

const { DIMS, MODULE, plan, slot, move, describe } = globalThis.slabBlock;
const ARCHEYES = 'https://archeyes.com/?p=37700';

test(`cross walls 3.66 m apart, 24 m deep, 56 m high, 18 levels (${ARCHEYES})`, () => {
  assert.equal(DIMS.bay_m, 3.66);
  assert.equal(DIMS.depth_m, 24);
  assert.equal(DIMS.height_m, 56);
  assert.equal(DIMS.levels, 18);
});

test(`the full block is about 137 m long and holds at least 337 flats (${ARCHEYES})`, () => {
  const p = plan(337);
  assert.equal(p.bays, 37);
  assert.equal(p.stacks, 5);
  assert.ok(Math.abs(p.length_m - 137) < 2, `length ${p.length_m}`);
});

test('shops fill floors 7 and 8 of the full block (https://www.fondationlecorbusier.fr/en/?p=15892)', () => {
  assert.deepEqual(plan(337).shopFloors, [7, 8]);
});

test('ceilings are the Modulor raised-arm height, 2.26 m (https://en.wikipedia.org/wiki/Modulor)', () => {
  assert.equal(DIMS.ceiling_m, 2.26);
});

test(`two L-shaped duplexes and one corridor tile three floors with no gap or overlap: a street every third floor (${ARCHEYES})`, () => {
  const { corridor, A, B } = MODULE;
  const rooms = [...A, ...B, corridor];
  for (let floor = 0; floor < 3; floor++) {
    const spans = rooms.filter((r) => r.floor === floor).sort((a, b) => a.x0 - b.x0);
    assert.equal(spans[0].x0, 0);
    assert.equal(spans.at(-1).x1, 24);
    spans.slice(1).forEach((r, i) => assert.equal(r.x0, spans[i].x1));
  }
  assert.equal(corridor.floor, 1);
  // A enters at the corridor and goes down, B enters and goes up; each is one half floor and one full-depth floor
  assert.deepEqual(A.map((r) => r.floor).sort(), [0, 1]);
  assert.deepEqual(B.map((r) => r.floor).sort(), [1, 2]);
  for (const flat of [A, B]) {
    assert.equal(flat.find((r) => r.floor !== 1).x1 - flat.find((r) => r.floor !== 1).x0, 24);
    assert.ok(flat.find((r) => r.floor === 1).x1 - flat.find((r) => r.floor === 1).x0 < 12);
  }
});

test('plan sizes the slab to the records, and refuses what will not fit', () => {
  assert.equal(plan(120).capacity, 120);
  assert.equal(plan(118).capacity, 120);
  assert.equal(plan(8).bays, 12);
  assert.throws(() => plan(371), /371 records.*370/);
  assert.throws(() => plan(120, { bays: 10, stacks: 3 }), /120 records.*60/);
  assert.throws(() => plan(1, { bays: 0 }), RangeError);
  assert.throws(() => plan(1, { bays: 2.5 }), RangeError);
});

test('slots read from the top left; on this side each three floors show one short flat over one tall one', () => {
  const p = plan(120);
  const first = slot(0, p), below = slot(p.bays, p);
  assert.deepEqual([first.bay, first.flat, first.storeys], [0, 'B', 1]);
  assert.deepEqual([below.bay, below.flat, below.storeys, below.stack], [0, 'A', 2, first.stack]);
  assert.equal(below.y_m + below.h_m, first.y_m);
  const all = Array.from({ length: p.capacity }, (_, i) => slot(i, p));
  assert.equal(new Set(all.map((s) => `${s.bay}:${s.y_m}`)).size, p.capacity);
  assert.ok(all.every((s) => s.y_m >= DIMS.pilotis_m));
});

test('arrow keys move by bay and by row and stop at the edges', () => {
  const p = plan(120);
  assert.equal(move(0, 'ArrowRight', p, 120), 1);
  assert.equal(move(0, 'ArrowLeft', p, 120), 0);
  assert.equal(move(0, 'ArrowDown', p, 120), 20);
  assert.equal(move(0, 'ArrowUp', p, 120), 0);
  assert.equal(move(5, 'End', p, 120), 19);
  assert.equal(move(25, 'Home', p, 120), 20);
  assert.equal(move(100, 'ArrowDown', p, 120), 100);
  assert.equal(move(117, 'ArrowRight', p, 118), 117, 'no record, no stop');
  assert.equal(move(99, 'ArrowDown', p, 118), 117, 'down onto a short row lands on its last record');
  assert.equal(move(0, 'a', p, 120), undefined);
});

test('the text twin counts what needs attention and says what has no record', () => {
  const records = Array.from({ length: 118 }, (_, i) => ({ name: `Flat ${i}`, state: 'ok' }));
  Object.assign(records[3], { state: 'warn', note: 'filter due' });
  Object.assign(records[9], { state: 'bad' });
  records[10].state = 'off';
  const text = describe(records, plan(118), 'Block A');
  assert.match(text, /^Block A: .*2 of 118 need attention/);
  assert.match(text, /Flat 3, needs attention, filter due/);
  assert.match(text, /Flat 9, urgent/);
  assert.match(text, /2 flats have no record/);
});

const list = (n, extra = {}) => `<ul>${Array.from({ length: n }, (_, i) => `<li ${extra[i] ?? ''}>Flat ${i + 1}</li>`).join('')}</ul>`;

test('in the page: one tab stop, selection fills the flat and opens the section; states are drawn differently', async () => {
  const marked = { 2: 'data-state="warn"', 5: 'data-state="bad" data-note="burst pipe"', 7: 'data-state="off"' };
  const { browser, page, errors } = await open('slab-block', `<button>before</button><slab-block label="Block A">${list(58, marked)}</slab-block><button id="after">after</button>`);
  try {
    const el = page.locator('slab-block');
    assert.equal(await el.locator('[role="gridcell"]').count(), 58);
    assert.equal(await el.locator('.slab-block__cell--none').count(), 2);
    for (const state of ['warn', 'bad', 'off']) assert.equal(await el.locator(`.slab-block__cell--${state}`).count(), 1);
    assert.equal(await el.locator('.slab-block__count').textContent(), '2 of 58 need attention');
    assert.equal(await el.locator('.slab-block__attention button').count(), 2);
    assert.match(await el.locator('[aria-selected="true"]').getAttribute('aria-label'), /^Flat 6, urgent/, 'the section is cut open from the start');
    assert.ok(await el.locator('.slab-block__room[data-selected]').count() > 0);

    await page.locator('button', { hasText: 'before' }).focus();
    await page.keyboard.press('Tab');
    const grid = el.locator('[role="grid"]');
    assert.ok(await grid.evaluate((g) => g === document.activeElement));
    const chosen = () => el.locator('[aria-selected="true"]').getAttribute('aria-label');
    assert.match(await chosen(), /^Flat 6, urgent/, 'focus starts on the most serious flat');
    await page.keyboard.press('ArrowRight');
    assert.match(await chosen(), /^Flat 7\b/);
    assert.equal(await el.locator('.slab-block__section .slab-block__room[data-selected]').count() > 0, true);
    await page.keyboard.press('Enter');
    assert.match(await chosen(), /^Flat 7\b/);
    assert.match(await el.locator('.slab-block__readout').textContent(), /Flat 7/);
    await el.locator('[role="gridcell"]').nth(5).click();
    assert.match(await chosen(), /^Flat 6, urgent, burst pipe/);
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => !document.activeElement.closest('[role="grid"]')), 'the grid is a single tab stop');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the list is live, and too many records are said out loud', async () => {
  const { browser, page, errors } = await open('slab-block', `<slab-block bays="4" stacks="1">${list(8)}</slab-block>`);
  try {
    const el = page.locator('slab-block');
    await el.locator('li').first().evaluate((li) => { li.dataset.state = 'bad'; });
    await page.waitForFunction(() => document.querySelector('.slab-block__count').textContent === '1 of 8 needs attention');
    await el.locator('ul').first().evaluate((ul) => ul.insertAdjacentHTML('beforeend', '<li>Flat 9</li>'));
    await page.waitForFunction(() => /9 records.*8 flats/.test(document.querySelector('.slab-block__count').textContent));
    assert.equal(await el.locator('[role="gridcell"]').count(), 0);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /9 records/);
  } finally { await browser.close(); }
});

test('in the page: under reduced motion the still is the section, open on the first flat that needs attention', async () => {
  const { browser, page, errors } = await open('slab-block', `<slab-block>${list(20, { 6: 'data-state="warn"' })}</slab-block>`, { reducedMotion: 'reduce' });
  try {
    assert.ok(await page.locator('.slab-block__room[data-selected]').count() > 0);
    assert.match(await page.locator('[aria-selected="true"]').getAttribute('aria-label'), /^Flat 7,/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: an unknown state is refused', async () => {
  const { browser, page, errors } = await open('slab-block', '<slab-block><ul><li data-state="broken">Flat 1</li></ul></slab-block>');
  try {
    assert.match(errors[0] ?? '', /data-state="broken"/);
    assert.ok(await page.locator('slab-block').textContent());
  } finally { await browser.close(); }
});

test('in the page: the full block on a phone keeps its grid; at thumbnail width it is a picture with no grid', async () => {
  const { browser, page, errors } = await open('slab-block', `<div style="width:350px"><slab-block>${list(362)}</slab-block></div>`);
  try {
    const grid = page.locator('.slab-block__elevation');
    assert.equal(await grid.locator('[role="gridcell"]').count(), 362);
    assert.ok(await grid.getAttribute('aria-activedescendant'));
    await page.locator('div').first().evaluate((div) => { div.style.width = '120px'; });
    await page.waitForFunction(() => document.querySelector('.slab-block__elevation').getAttribute('role') === 'img');
    assert.equal(await grid.locator('[role]').count(), 0);
    assert.equal(await grid.getAttribute('aria-activedescendant'), null);
    assert.equal(await grid.getAttribute('tabindex'), null);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the default follows the data until a flat is chosen', async () => {
  const { browser, page, errors } = await open('slab-block', `<slab-block>${list(20)}</slab-block>`);
  try {
    const chosen = page.locator('[aria-selected="true"]');
    assert.match(await chosen.getAttribute('aria-label'), /^Flat 1,/);
    await page.locator('li').nth(8).evaluate((li) => { li.dataset.state = 'warn'; });
    await page.waitForFunction(() => document.querySelector('[aria-selected="true"]').getAttribute('aria-label').startsWith('Flat 9,'));
    await page.getByRole('button', { name: 'Next flat' }).click();
    await page.locator('li').nth(2).evaluate((li) => { li.dataset.state = 'bad'; });
    await page.waitForFunction(() => document.querySelector('.slab-block__count').textContent.startsWith('2 of'));
    assert.match(await chosen.getAttribute('aria-label'), /^Flat 10,/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: on a phone every flat is reachable with large buttons, the attention list coming first', async () => {
  const { browser, page, errors } = await open('slab-block', `<div style="width:350px"><slab-block>${list(362)}</slab-block></div>`);
  try {
    const prev = page.getByRole('button', { name: 'Previous flat' }), next = page.getByRole('button', { name: 'Next flat' });
    for (const b of [prev, next]) {
      const box = await b.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, `${box.width} x ${box.height}`);
    }
    assert.ok(await prev.isDisabled());
    await next.click();
    assert.match(await page.locator('.slab-block__readout').textContent(), /^Flat 2,/);
    await prev.click();
    assert.match(await page.locator('.slab-block__readout').textContent(), /^Flat 1,/);
    await page.locator('summary').click();
    await page.getByRole('button', { name: 'Flat 362, no issues' }).click();
    assert.ok(await next.isDisabled());
    assert.ok(await page.evaluate(() => !!(document.querySelector('.slab-block__attention').compareDocumentPosition(document.querySelector('.slab-block__legend')) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: a chosen boarded or blinded flat changes its solid, not only its outline', async () => {
  const { browser, page, errors } = await open('slab-block', `<slab-block>${list(20, { 2: 'data-state="bad"', 4: 'data-state="warn"' })}</slab-block>`);
  try {
    const fill = (n) => page.locator('[role="gridcell"]').nth(n).locator('.slab-block__solid').evaluate((el) => getComputedStyle(el).fill);
    const [boarded, blind] = [await fill(2), await fill(4)];
    await page.locator('slab-block').evaluate((el) => el.select(4));
    assert.notEqual(await fill(4), blind);
    assert.notEqual(await fill(2), boarded, 'unchosen again, it goes back');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: at thumbnail width it is a simpler drawing, a few large windows on heavy piers', async () => {
  const { browser, page, errors } = await open('slab-block', `<div style="width:64px"><slab-block>${list(120)}</slab-block></div>`);
  try {
    const n = (cls) => page.locator(`.slab-block__elevation .slab-block__${cls}`).count();
    const shape = await page.locator('.slab-block__elevation').evaluate((svg) => {
      const boxes = (c) => [...svg.querySelectorAll(`.slab-block__${c}`)].map((e) => e.getBBox());
      const [body] = boxes('mass'), [roof] = boxes('roof');
      return {
        rows: new Set(boxes('window').map((b) => b.y)).size,
        legs: body.height / Math.max(...boxes('pier').map((b) => b.height)),
        offCentre: Math.abs(roof.x + roof.width / 2 - (body.x + body.width / 2)) / body.width,
      };
    });
    assert.ok(shape.rows >= 5, `${shape.rows} rows of windows`);
    assert.ok(shape.legs >= 4, `body ${shape.legs} times the piers`);
    assert.ok(shape.offCentre > 0.15, `roof object ${shape.offCentre} off centre`);
    assert.equal(await n('roof'), 1);
    assert.ok(await n('pier') >= 3 && await n('pier') <= 6);
    assert.equal(await n('cell'), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the piers are heavy, together at least half the slab where they meet it, and tapered', async () => {
  const { browser, page, errors } = await open('slab-block', `<slab-block>${list(120)}</slab-block>`);
  try {
    const share = await page.locator('.slab-block__elevation').evaluate((svg) => {
      const piers = [...svg.querySelectorAll('.slab-block__pier')];
      const top = piers.reduce((s, p) => s + p.getBBox().width, 0);
      const foot = piers.reduce((s, p) => { const [a, b] = p.getAttribute('d').match(/-?[\d.]+/g).map(Number).filter((_, i) => i < 4 && i % 2 === 0); return s + Math.abs(b - a); }, 0);
      const slab = svg.querySelector('.slab-block__mass').getBBox().width;
      return { top: top / slab, foot: foot / top };
    });
    assert.ok(share.top >= 0.5, `top ${share.top}`);
    assert.ok(share.foot > 0.45 && share.foot < 0.8, `taper ${share.foot}`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('urgent comes before needs attention, then list order: in the start, the attention list and the words', async () => {
  const records = Array.from({ length: 8 }, (_, i) => ({ name: `Flat ${i + 1}`, state: { 1: 'warn', 4: 'bad', 6: 'bad' }[i] ?? 'ok' }));
  assert.match(describe(records, plan(8), 'A'), /Flat 5, urgent; Flat 7, urgent; Flat 2, needs attention/);
  const { browser, page, errors } = await open('slab-block', `<slab-block>${list(8, { 1: 'data-state="warn"', 4: 'data-state="bad"', 6: 'data-state="bad"' })}</slab-block>`);
  try {
    assert.match(await page.locator('[aria-selected="true"]').getAttribute('aria-label'), /^Flat 5,/);
    assert.deepEqual(await page.locator('.slab-block__attention button').allTextContents(), ['Flat 5, urgent', 'Flat 7, urgent', 'Flat 2, needs attention']);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
