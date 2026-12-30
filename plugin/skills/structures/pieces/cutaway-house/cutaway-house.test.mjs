// Run: node --test plugin/skills/structures/pieces/cutaway-house/cutaway-house.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../../assets/facade.js';
import './cutaway-house.js';
import { open } from '../../assets/page.mjs';

const H = globalThis.cutawayHouse;
const PATTERN = 'https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Foursquare.pdf';
const ISO = 'https://en.wikipedia.org/wiki/Isometric_projection';
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test(`true isometric: the three axes draw at one length, 120 degrees apart (${ISO})`, () => {
  const ends = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((p) => H.project(p));
  for (const [u, v] of ends) close(Math.hypot(u, v), 1);
  const angles = ends.map(([u, v]) => Math.atan2(v, u)).sort((a, b) => a - b);
  close(angles[1] - angles[0], (2 * Math.PI) / 3);
  close(angles[2] - angles[1], (2 * Math.PI) / 3);
});

test(`square plan of 29 ft, inside 28 to 30 ft (${PATTERN})`, () => {
  close(H.DIMS.side_m, 29 * 0.3048, 0.01);
});

test(`hip roof at 8:12, inside 6:12 to 8:12 (${PATTERN})`, () => {
  assert.equal(H.DIMS.pitch, 8 / 12);
});

test(`windows 0.91 by 1.78 m; chimney outside an end wall, through the eave (${PATTERN})`, () => {
  assert.equal(H.DIMS.window_w_m, 0.91);
  assert.equal(H.DIMS.window_h_m, 1.78);
  const c = H.CHIMNEY;
  assert.ok(c.x1 <= 0 && c.z1 > H.DIMS.eave_m);
});

test(`dormer 2.4 m wide, estimated from the drawing on p. 35 (${PATTERN})`, () => {
  assert.equal(H.DIMS.dormer_w_m, 2.4);
});

test('eave 6.3 m (design): 0.7 m floor, then 2.9 and 2.7 m storeys', () => {
  close(H.DIMS.floor_m + H.DIMS.storeys_m[0] + H.DIMS.storeys_m[1], 6.3);
  assert.equal(H.DIMS.eave_m, 6.3);
});

test('eight places, cellar to attic, on four levels', () => {
  assert.equal(H.PLACES.length, 8);
  assert.deepEqual([...new Set(H.PLACES.map((p) => p.level))].sort(), [0, 1, 2, 3]);
  for (const key of ['cellar', 'attic']) assert.ok(H.PLACES.some((p) => p.key === key));
  for (const p of H.PLACES) assert.ok(H.FURNITURE[p.key].length >= 3 && H.FURNITURE[p.key].length <= 4, p.key);
});

test('records go to the place they name, the rest fill free places from the top, and gaps are "none"', () => {
  const rooms = H.assign([{ name: 'DB', place: 'cellar', state: 'bad' }, { name: 'Web' }, { name: 'API' }]);
  const by = Object.fromEntries(rooms.map((r) => [r.key, r]));
  assert.equal(by.cellar.name, 'DB');
  assert.equal(by.attic.name, 'Web');
  assert.equal(by[H.PLACES[1].key].name, 'API');
  assert.equal(by.attic.state, 'ok');
  assert.equal(rooms.filter((r) => r.state === 'none').length, 5);
});

test('too many, blank and unknown input all throw with a message', () => {
  assert.throws(() => H.assign(Array.from({ length: 9 }, (_, i) => ({ name: `s${i}` }))), /9 records.*8 rooms/);
  assert.throws(() => H.assign([{ name: '' }]), /record 1 has no name/);
  assert.throws(() => H.assign([{ name: 'A', state: 'broken' }]), /data-state="broken"/);
  assert.throws(() => H.assign([{ name: 'A', state: 'none' }]), /data-state="none"/);
  assert.throws(() => H.assign([{ name: 'A', place: 'garage' }]), /data-room="garage"/);
  assert.throws(() => H.assign([{ name: 'A', place: 'attic' }, { name: 'B', place: 'attic' }]), /two records.*attic/);
});

test('the text twin counts what needs attention and says which rooms have no record', () => {
  const text = H.describe(H.assign([{ name: 'DB', place: 'cellar', state: 'bad', note: 'disk full' }, { name: 'Web', state: 'ok' }]), 'Shop');
  assert.match(text, /^Shop: a house cut open/);
  assert.match(text, /1 of 2 needs attention: DB \(cellar\), urgent, disk full/);
  assert.match(text, /No record: bathroom, study, bedroom, kitchen, dining room, living room\./);
});

test('labels are numbered top to bottom, and every floor is wholly above the floor below', () => {
  const at = H.PLACES.map((p) => ({ level: p.level, v: H.project(p.anchor)[1] }));
  at.slice(1).forEach((a, i) => assert.ok(a.v < at[i].v - 0.5, `${H.PLACES[i + 1].key} is not below ${H.PLACES[i].key}`));
  at.slice(1).forEach((a, i) => assert.ok(a.level <= at[i].level));
});

test('selecting a room lifts only what is above its floor, by one storey', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((layer) => H.liftOf(layer, 1)), [0, 0, H.DIMS.lift_m, H.DIMS.lift_m, H.DIMS.lift_m]);
  assert.deepEqual([0, 4].map((layer) => H.liftOf(layer, null)), [0, 0]);
});

test('every room has its tag in the open at rest: no floor or roof above covers it', () => {
  for (const p of H.PLACES.filter((q) => q.level < 3)) {
    const [x, y, z] = p.anchor, ceiling = H.levelTop(p.level) - 0.25;
    // the line of sight runs (1,1,1) and must leave the plan before it reaches the slab above
    assert.ok(z + Math.min(H.DIMS.side_m - x, H.DIMS.side_m - y) < ceiling, p.key);
  }
});

const cross = (a, b, c, d) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};
const crossings = (lines) => lines.flatMap((a, i) => lines.slice(i + 1).flatMap((b) => a.slice(1).flatMap((q, k) => b.slice(1).filter((r, m) => cross(a[k], q, b[m], r)))));

test('leader lines never cross, at rest, with any floor lifted, and part way up', () => {
  for (const s of [14, 24, 40]) for (const level of [null, 0, 1, 2, 3]) for (const t of [0, 0.3, 1]) {
    const anchors = H.PLACES.map((p) => { const [u, v] = H.project(p.anchor); return [(u + 10) * s, (15 - v - t * H.liftOf(p.level, level)) * s]; });
    const rest = H.PLACES.map((p) => (15 - H.project(p.anchor)[1]) * s);
    const ys = H.spread(rest, 46, 0, 28 * s);
    const lines = H.leaders(anchors, ys, 19 * s, 19 * s + 24);
    assert.equal(crossings(lines).length, 0, `scale ${s}, level ${level}, t ${t}`);
  }
});

test('labels keep their order and their distance, inside the column', () => {
  const ys = H.spread([0, 2, 4, 200, 201, 500, 500, 500], 40, 20, 480);
  ys.slice(1).forEach((y, i) => assert.ok(y - ys[i] >= 40 - 1e-9));
  assert.ok(ys[0] >= 20 && ys.at(-1) <= 480);
});

test('painter order: what is farther or lower is drawn first', () => {
  const b = (id, x0, y0, z0) => ({ id, x0, x1: x0 + 1, y0, y1: y0 + 1, z0, z1: z0 + 1 });
  assert.deepEqual(H.paintOrder([b('front', 2, 2, 0), b('top', 0, 0, 1), b('back', 0, 0, 0)]).map((q) => q.id), ['back', 'top', 'front']);
});

test('a room with no record is not drawn as healthy: no furniture, a dashed floor', () => {
  const marks = H.scene(H.assign([{ name: 'DB', place: 'cellar' }]), 1);
  const of = (room) => marks.filter((m) => m.room === room);
  assert.ok(of('cellar').some((m) => m.cls === 'thing'));
  assert.equal(of('kitchen').filter((m) => m.cls === 'thing').length, 0);
  assert.ok(of('kitchen').some((m) => m.cls === 'blank'));
});

test('each state draws its own floor mark, the same words as slab-block', () => {
  const sig = (state) => H.scene(H.assign([{ name: 'A', place: 'living', state }]), 1).filter((m) => m.room === 'living' && m.cls !== 'thing').map((m) => m.cls).join();
  assert.equal(new Set(['ok', 'off', 'warn', 'bad'].map(sig)).size, 4);
  assert.deepEqual(H.WORDS, { ok: 'no issues', off: 'empty', warn: 'needs attention', bad: 'urgent', none: 'no record' });
});

const list = '<ul><li data-room="kitchen" data-state="warn" data-note="slow">API</li><li data-room="cellar" data-state="bad">DB</li><li data-room="bedroom">Web</li></ul>';
const house = (attrs = '') => `<cutaway-house label="Shop" ${attrs}>${list}</cutaway-house>`;
const wide = (html, context) => open('cutaway-house', `<div style="width:900px">${html}</div>`, context);
const lifts = (page) => page.$$eval('.cutaway-house__layer', (els) => els.map((g) => Math.round(-(g.transform.baseVal.consolidate()?.matrix.f ?? 0)) || 0));

test('in the page: a label and a room each select; upper floors lift; Escape puts them back', async () => {
  const { browser, page, errors } = await wide(house());
  try {
    assert.equal(await page.locator('.cutaway-house__labels button').count(), 8);
    assert.equal(await page.locator('.cutaway-house__count').textContent(), '2 of 3 need attention');
    assert.equal(await page.locator('[data-selected]').count(), 0);
    await page.getByRole('button', { name: /API/ }).press('Enter');
    assert.equal(await page.getByRole('button', { name: /API/ }).getAttribute('aria-pressed'), 'true');
    assert.ok(await page.locator('.cutaway-house__room[data-room="kitchen"][data-selected]').count() > 0);
    await page.waitForTimeout(900);
    const [a, b, c] = await lifts(page);
    assert.ok(a === 0 && b === 0 && c > 20, `${a} ${b} ${c}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    assert.deepEqual(await lifts(page), [0, 0, 0, 0, 0]);
    await page.locator('.cutaway-house__floor[data-room="living"]').click({ position: { x: 20, y: 20 }, force: true });
    await page.locator('.cutaway-house__tag[data-room="study"]').click();
    assert.equal(await page.getByRole('button', { name: /study/ }).getAttribute('aria-pressed'), 'true');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: under reduced motion the floors above are removed, and nothing travels', async () => {
  const { browser, page, errors } = await wide(house(), { reducedMotion: 'reduce' });
  try {
    await page.getByRole('button', { name: /API/ }).click();
    assert.deepEqual(await lifts(page), [0, 0, 0, 0, 0]);
    assert.deepEqual(await page.$$eval('.cutaway-house__layer', (els) => els.map((g) => g.style.display)), ['', '', 'none', 'none', 'none']);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the column sits beside the drawing when wide and below it on a phone; a thumbnail is a simpler picture', async () => {
  const { browser, page, errors } = await wide(house());
  try {
    const box = (sel) => page.locator(sel).first().boundingBox();
    assert.ok((await box('.cutaway-house__labels')).x > 500);
    assert.ok(await page.locator('.cutaway-house__leader').count() === 8);
    await page.locator('div').first().evaluate((d) => { d.style.width = '350px'; });
    await page.waitForFunction(() => !document.querySelector('.cutaway-house__leader'));
    const svg = await box('.cutaway-house__drawing > svg'), labels = await box('.cutaway-house__labels');
    assert.ok(labels.y >= svg.y + svg.height - 1);
    await page.locator('div').first().evaluate((d) => { d.style.width = '120px'; });
    await page.waitForSelector('.cutaway-house__thumb');
    assert.equal(await page.locator('.cutaway-house__layer').count(), 0);
    assert.match(await page.locator('.cutaway-house__drawing > svg').getAttribute('aria-label'), /2 of 3 need attention/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: bad input is said on the page and thrown', async () => {
  const { browser, page, errors } = await wide('<cutaway-house><ul><li data-room="garage">Car</li></ul></cutaway-house>');
  try {
    assert.match(errors[0] ?? '', /data-room="garage"/);
    assert.match(await page.locator('.cutaway-house__count').textContent(), /garage/);
    assert.equal(await page.locator('.cutaway-house__layer').count(), 0);
  } finally { await browser.close(); }
});

const floorMarks = (state, cls) => H.scene(H.assign([{ name: 'A', place: 'living', state }]), 1)
  .filter((m) => m.room === 'living' && m.cls === cls && m.pts.every((p) => p[2] === H.DIMS.floor_m));

test('an urgent floor is cross-hatched, never a solid slab; needs attention has no hatch', () => {
  assert.equal(floorMarks('bad', 'solid').length, 0);
  const slopes = floorMarks('bad', 'hatch').map((m) => Math.sign((m.pts[1][0] - m.pts[0][0]) * (m.pts[1][1] - m.pts[0][1])));
  assert.ok(slopes.filter((s) => s > 0).length > 10 && slopes.filter((s) => s < 0).length > 10, `${slopes.length} strokes`);
  assert.equal(floorMarks('warn', 'hatch').length, 0);
});

test('an empty room is bare boards: several widths, staggered end joints, nothing standing on them', () => {
  const marks = H.scene(H.assign([{ name: 'A', place: 'attic', state: 'off' }]), 1).filter((m) => m.room === 'attic');
  assert.equal(marks.filter((m) => m.cls === 'thing').length, 0);
  const seams = marks.filter((m) => m.cls === 'seam');
  const long = seams.filter((m) => m.pts[0][1] === m.pts[1][1]).map((m) => m.pts[0][1]).sort((a, b) => a - b);
  assert.ok(new Set(long.slice(1).map((y, i) => (y - long[i]).toFixed(2))).size >= 3, 'board widths');
  const joints = seams.filter((m) => m.pts[0][0] === m.pts[1][0]).sort((a, b) => a.pts[0][1] - b.pts[0][1]);
  assert.ok(joints.length >= long.length, `${joints.length} joints`);
  for (const a of joints) for (const c of joints) if (Math.abs(a.pts[1][1] - c.pts[0][1]) < 1e-9) assert.ok(Math.abs(a.pts[0][0] - c.pts[0][0]) > 0.5, 'joints in neighbouring boards line up');
});

const shown = (page) => page.$$eval('.cutaway-house__leader', (els) => els.filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.dataset.room));

test('in the page: no label line at rest; one for the room hovered, focused or selected', async () => {
  const { browser, page, errors } = await wide(house());
  try {
    assert.deepEqual(await shown(page), []);
    await page.getByRole('button', { name: /API/ }).hover();
    assert.deepEqual(await shown(page), ['kitchen']);
    await page.mouse.move(0, 0);
    assert.deepEqual(await shown(page), []);
    await page.getByRole('button', { name: /study/ }).focus();
    assert.deepEqual(await shown(page), ['study']);
    await page.locator('.cutaway-house__tag[data-room="cellar"]').hover();
    assert.deepEqual((await shown(page)).sort(), ['cellar', 'study']);
    await page.getByRole('button', { name: /DB/ }).click();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement.blur());
    assert.deepEqual(await shown(page), ['cellar']);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: an affected room carries its mark on one plate with its number', async () => {
  const { browser, page, errors } = await wide(house());
  try {
    assert.equal(await page.locator('.cutaway-house__plate').count(), 2);
    const inside = await page.$eval('.cutaway-house__tag[data-room="kitchen"]', (tag) => {
      const plate = tag.querySelector('.cutaway-house__plate').getBoundingClientRect();
      return [...tag.querySelectorAll('text, svg')].map((e) => e.getBoundingClientRect()).map((r) => r.left >= plate.left && r.right <= plate.right && r.top >= plate.top - 1 && r.bottom <= plate.bottom + 1);
    });
    assert.deepEqual(inside, [true, true]);
    assert.equal(await page.locator('.cutaway-house__tag[data-room="bedroom"] svg').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the band above the house is one lift deep, and no lift is cropped or reaches the title', async () => {
  for (const width of [1000, 342]) {
    const { browser, page, errors } = await open('cutaway-house', `<div style="width:${width}px">${house()}</div>`);
    try {
      await page.locator('cutaway-house').evaluate((el) => el.style.setProperty('--dur-4', '0ms'));
      const measure = () => page.evaluate(() => {
        const top = Math.min(...[...document.querySelectorAll('.cutaway-house__layer, .cutaway-house__tag')].map((e) => e.getBoundingClientRect().top));
        const head = document.querySelector('.cutaway-house__head').getBoundingClientRect(), svg = document.querySelector('.cutaway-house__drawing > svg').getBoundingClientRect();
        return { top, head: head.bottom, svg: svg.top, scale: document.querySelector('cutaway-house').scale_px };
      });
      const rest = await measure();
      assert.ok(rest.top - rest.head <= H.DIMS.lift_m * rest.scale + 8, `at ${width}: ${rest.top - rest.head} px of blank over a ${H.DIMS.lift_m * rest.scale} px lift`);
      for (const { key } of H.PLACES) {
        await page.evaluate((k) => document.querySelector('cutaway-house').select(k), key);
        const m = await measure();
        assert.ok(m.top >= m.svg && m.top >= m.head, `${key} at ${width}: top ${m.top}, drawing ${m.svg}, title ${m.head}`);
      }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});
