// Run: node --test plugin/skills/dataviz/pieces/train-formation/train-formation.test.mjs
// Occupancy meanings and carriage order: https://gtfs.org/documentation/realtime/reference/ (OccupancyStatus, CarriageDetails).
// Layouts and sentences are hand cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './train-formation.js']) await import(f);
const v = globalThis.atelierViz;

const ABCD = ['A', 'B', 'C', 'D'];
/* coaches 1, 2, 3... in travel order, one per sector entry */
const at = (...sectors) => sectors.map((sector, i) => ({ label: `${i + 1}`, sector }));
const plan = (coaches, o) => v.formationPlan({ label: 'IC 1', sectors: ABCD, coaches, ...o });
const spans = (p) => p.ruler.map((r) => [r.name, r.from, r.to]);
const load = (...occupancy) => occupancy.map((x, i) => ({ label: `${i + 1}`, sector: ABCD[i], ...(typeof x === 'number' ? { percentage: x } : { occupancy: x }) }));
const says = (coaches, o) => plan(coaches, o).finding;

test('hand case: each sector spans its coaches, and the first coach given is the front', () => {
  const p = plan(at('A', 'A', 'B', 'C', 'D'));
  assert.equal(p.front, 'left');
  assert.deepEqual(spans(p), [['A', 0, 4], ['B', 4, 6], ['C', 6, 8], ['D', 8, 10]], 'two units a coach');
});

test('hand case: a train that leaves toward the last sector is drawn with its front on the right', () => {
  const p = plan(at('D', 'C', 'B', 'A'));
  assert.equal(p.front, 'right');
  assert.deepEqual(p.coaches.map((c) => c.label), ['4', '3', '2', '1'], 'platform order on screen');
});

test('hand case: a coach across a boundary puts the boundary at its middle', () => {
  assert.deepEqual(spans(plan(at('A', ['A', 'B'], 'B'), { sectors: ['A', 'B'] })), [['A', 0, 3], ['B', 3, 6]]);
});

test('hand case: sectors the train does not reach keep a place and are named', () => {
  const p = plan(at('B', 'C'));
  assert.deepEqual(p.empty, ['A', 'D']);
  assert.deepEqual(spans(p), [['A', 0, 2], ['B', 2, 4], ['C', 4, 6], ['D', 6, 8]]);
});

test('hand case: a missing sector is taken from its neighbours only when they leave one answer', () => {
  const sure = plan(at('A', undefined, 'A', 'B'));
  assert.deepEqual(sure.coaches[1].sectors, ['A']);
  const unsure = plan(at('A', undefined, 'B'), { sectors: ['A', 'B'] });
  assert.deepEqual(unsure.coaches[1].sectors, []);
  assert.deepEqual(spans(unsure), [['A', 0, 2], [null, 2, 4], ['B', 4, 6]]);
  assert.deepEqual(plan(at(undefined, 'B', 'C')).empty, ['D'], 'the unplaced front coach may stand in A');
});

test('a train in one sector does not say which way it leaves, so front is asked for', () => {
  assert.throws(() => plan(at('B', 'B')), /train-formation: .*front/);
  assert.equal(plan(at('B', 'B'), { front: 'right' }).coaches[0].label, '2');
  assert.throws(() => plan(at('A', 'B'), { front: 'right' }), /train-formation: .*front/, 'contradicts the sectors');
});

test('without sectors the order stands alone', () => {
  const p = plan(at(undefined, undefined), { sectors: undefined });
  assert.deepEqual([p.front, p.ruler, p.empty], ['left', [], []]);
});

test('impossible formations are refused', () => {
  for (const [why, coaches, o] of [
    ['order turns back', at('A', 'B', 'A')], ['skips a sector', at('A', 'C')], ['unknown sector', at('A', 'Z')],
    ['two coaches over one boundary', at(['A', 'B'], ['A', 'B'])], ['sectors apart', at(['A', 'C'])],
    ['no coaches', []], ['no label', [{ sector: 'A' }]], ['sector twice', at('A', 'B'), { sectors: ['A', 'B', 'A'] }],
    ['sector on no platform', at('A', 'B'), { sectors: undefined }], ['no name', at('A', 'B'), { label: '' }],
    ['too long', Array.from({ length: 41 }, () => ({ label: 'x' })), { sectors: undefined }],
  ]) assert.throws(() => plan(coaches, o), /train-formation/, why);
});

test('GTFS: statuses are steps in order, and a percentage is a share that may pass 100', () => {
  const steps = ['EMPTY', 'MANY_SEATS_AVAILABLE', 'FEW_SEATS_AVAILABLE', 'STANDING_ROOM_ONLY', 'CRUSHED_STANDING_ROOM_ONLY', 'FULL'];
  const p = v.formationPlan({ label: 't', coaches: steps.map((occupancy) => ({ label: 'x', occupancy })) });
  assert.deepEqual(p.coaches.map((c) => c.step), [0, 1, 2, 3, 4, 5]);
  assert.ok(p.coaches.every((c) => c.share === null), 'no share is made up from a status');
  const [over] = plan(load(118, 20)).coaches;
  assert.deepEqual([over.share, over.word], [118, '118% full']);
});

test('GTFS: -1, NO_DATA_AVAILABLE and nothing at all are no data; anything unreadable says so', () => {
  const word = (c) => v.formationPlan({ label: 't', coaches: [{ label: '1', ...c }] }).coaches[0].word;
  for (const c of [{}, { percentage: -1 }, { occupancy: 'NO_DATA_AVAILABLE' }, { occupancy: null, percentage: null }]) assert.equal(word(c), 'No data');
  for (const c of [{ percentage: '40' }, { percentage: NaN }, { percentage: -7 }, { occupancy: 'LOTS' }, { occupancy: 'constructor' }]) assert.equal(word(c), 'Unreadable');
  assert.equal(word({ percentage: -1, occupancy: 'FULL' }), 'Full', 'the status still counts');
});

test('hand case: the sentence names the coach with most room and where it stops', () => {
  assert.equal(says(load('FULL', 'FEW_SEATS_AVAILABLE', 'MANY_SEATS_AVAILABLE', 'FULL')), 'Most room in coach 3, sector C (many seats).');
  assert.equal(says(load(90, 35, 60, 80)), 'Most room in coach 2, sector B (35% full).');
  assert.deepEqual(plan(load(90, 35, 60, 80)).coaches.map((c) => c.best), [false, true, false, false]);
});

test('hand case: ties are all named, and no coach is singled out when all are alike', () => {
  assert.equal(says(load('FULL', 'EMPTY', 'EMPTY')), 'Most room in coaches 2 and 3, sectors B and C (nearly empty).');
  const same = plan(load('FULL', 'FULL', 'FULL'));
  assert.equal(same.finding, 'The same in every coach (full).');
  assert.ok(same.coaches.every((c) => !c.best));
});

test('hand case: each class gets its own answer, and a mixed coach counts in both', () => {
  const coaches = load('EMPTY', 'FULL', 'FEW_SEATS_AVAILABLE', 'FULL').map((c, i) => ({ ...c, class: ['1', '1/2', '2', '2'][i] }));
  assert.equal(says(coaches), '1st class: most room in coach 1, sector A (nearly empty). 2nd class: most room in coach 3, sector C (few seats).');
});

test('a coach without data is never the answer, and is named', () => {
  assert.equal(says(load('FULL', undefined, 'FEW_SEATS_AVAILABLE')), 'Most room in coach 3, sector C (few seats). No data for coach 2.');
  assert.equal(says(load('FULL', 'LOTS', 'FEW_SEATS_AVAILABLE')), 'Most room in coach 3, sector C (few seats). No data for coach 2.');
  assert.equal(says(load(undefined, undefined)), 'No occupancy data for this train.');
  assert.equal(says(load('EMPTY', undefined)), 'Coach 1, sector A (nearly empty). No data for coach 2.', 'one reading is not a comparison');
});

test('engines and closed coaches are left out of the answer', () => {
  assert.equal(says(load('NOT_BOARDABLE', 'NOT_ACCEPTING_PASSENGERS', 'FEW_SEATS_AVAILABLE', 'FULL')), 'Most room in coach 3, sector C (few seats).');
  assert.equal(says(load('NOT_BOARDABLE', 'NOT_ACCEPTING_PASSENGERS')), 'No coach is taking passengers.');
});

test('a status and a percentage are not compared with each other', () => {
  assert.equal(says(load('FEW_SEATS_AVAILABLE', 40)), 'Occupancy is given in two ways that cannot be compared.');
});

test('review: "the same in every coach" is not claimed over a coach without data', () => {
  assert.equal(says(load('FULL', 'FULL', undefined)), 'The same in every coach with data (full). No data for coach 3.');
});

test('review: a tie with an unplaced coach does not put that coach in a sector', () => {
  const coaches = [{ label: '1', sector: 'A', occupancy: 'EMPTY' }, { label: '2', occupancy: 'EMPTY' }, { label: '3', sector: 'B', occupancy: 'FULL' }];
  assert.equal(says(coaches), 'Most room in coaches 1 and 2 (nearly empty).');
});

test('review: unplaced coaches cannot bridge more sectors than they can stand in', () => {
  const sectors = ['A', 'B', 'C', 'D', 'E'];
  assert.throws(() => plan(at('A', undefined, 'E'), { sectors }), /train-formation: .*sectors A and E/);
  assert.equal(plan(at('A', undefined, 'D'), { sectors }).coaches.length, 3, 'one coach can stand across B and C');
});

test('review: coaches that print the same percentage are a tie', () => {
  assert.equal(says(load(40.4, 39.6, 80)), 'Most room in coaches 1 and 2, sectors A and B (40% full).');
});

test('in the page: text twin, one tab stop, arrows follow the screen, narrow pages scroll inside', async (t) => {
  const file = (name) => fileURLToPath(new URL(name, import.meta.url));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
  await page.setContent('<!doctype html><html lang="en"><title>t</title><body></body>');
  for (const s of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', 'train-formation.css']) await page.addStyleTag({ path: file(s) });
  for (const s of ['../../assets/viz-core.js', 'train-formation.js']) await page.addScriptTag({ path: file(s) });
  await page.evaluate(() => document.body.append(atelierViz.trainFormation({
    label: 'IC 712', sectors: ['A', 'B', 'C', 'D', 'E'],
    coaches: [
      { label: '14', sector: 'E', occupancy: 'NOT_BOARDABLE' },
      { label: '13', sector: 'D', class: '1', occupancy: 'EMPTY', facilities: ['Quiet'] },
      { label: '12', sector: ['C', 'D'], class: '2', percentage: 118, facilities: ['Bikes', '<b>Bar</b>'] },
      { label: '11', sector: 'C', class: '2' },
    ],
  })));
  assert.deepEqual(await page.locator('tbody tr').evaluateAll((rows) => rows.map((r) => [...r.cells].map((c) => c.textContent))), [
    ['11', 'C', '2nd', 'none listed', 'No data'],
    ['12', 'C and D', '2nd', 'Bikes, <b>Bar</b>', '118% full'],
    ['13', 'D', '1st', 'Quiet', 'Nearly empty'],
    ['14', 'E', 'none given', 'none listed', 'Not for passengers'],
  ]);
  const marks = page.locator('.viz__mark');
  assert.equal(await page.locator('.viz__mark[tabindex="0"]').count(), 1);
  assert.equal(await marks.nth(1).getAttribute('aria-label'), 'Coach 12, sectors C and D, 2nd class, 118% full. Bikes, <b>Bar</b>');
  await marks.first().focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^Coach 12/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page itself never scrolls sideways');
  await page.keyboard.press('End');
  const last = await marks.last().boundingBox();
  assert.ok(last.x >= 0 && last.x + last.width <= 390, 'focus brings the coach into view');
});

test('review: a right-to-left page keeps the platform as given, and long words stay in their coach', async (t) => {
  const file = (name) => fileURLToPath(new URL(name, import.meta.url));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
  await page.setContent('<!doctype html><html lang="ar" dir="rtl"><title>t</title><body></body>');
  for (const s of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', 'train-formation.css']) await page.addStyleTag({ path: file(s) });
  for (const s of ['../../assets/viz-core.js', 'train-formation.js']) await page.addScriptTag({ path: file(s) });
  await page.evaluate(() => document.body.append(atelierViz.trainFormation({
    label: 'IC 712', sectors: ['A', 'B'],
    coaches: [
      { label: '1', sector: 'A', class: 'Sleeper couchette', facilities: ['Rollstuhlgängigeinstiegsmöglichkeitsbereich'] },
      { label: '2', sector: 'B', class: '2', occupancy: 'FULL' },
    ],
  })));
  const x = async (selector, i) => (await page.locator(selector).nth(i).boundingBox()).x;
  assert.ok(await x('.train-formation__sector', 0) < await x('.train-formation__sector', 1), 'A is left of B');
  assert.ok(await x('.viz__mark', 0) < await x('.viz__mark', 1), 'coach 1 is left of coach 2');
  assert.deepEqual(await page.locator('.viz__mark').evaluateAll((all) => all.map((n) => n.scrollWidth - n.clientWidth)), [0, 0]);
});
