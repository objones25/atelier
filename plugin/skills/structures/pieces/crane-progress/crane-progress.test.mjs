// Run: node --test plugin/skills/structures/pieces/crane-progress/crane-progress.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../../assets/page.mjs';
await import('../../assets/facade.js');
await import('./crane-progress.js');
const { floorsDone, catchUp, lift, pose, describe } = globalThis.craneProgress;

test('progress maps to finished floors, never rounding a floor up', () => {
  assert.equal(floorsDone(14, 22, 22), 14);
  assert.equal(floorsDone(63, 100, 20), 12);
  assert.equal(floorsDone(99.9, 100, 20), 19);
  assert.equal(floorsDone(100, 100, 20), 20);
  assert.equal(floorsDone(0.7, 1, 10), 7, 'float noise does not lose a floor');
  assert.equal(floorsDone(-3, 10, 10), 0);
  assert.equal(floorsDone(30, 10, 10), 10);
  assert.throws(() => floorsDone(NaN, 10, 10), RangeError);
  assert.throws(() => floorsDone(1, 0, 10), RangeError);
});

test('text twin states the progress', () => {
  assert.equal(describe(14, 22, 22), 'Floor 14 of 22 finished');
  assert.equal(describe(63, 100, 20), '63% done: floor 12 of 20 finished');
});

test('more than 3 lifts behind: the extra floors appear without one', () => {
  assert.equal(catchUp(2, 4), 2);
  assert.equal(catchUp(2, 5), 2);
  assert.equal(catchUp(2, 6), 3);
  assert.equal(catchUp(0, 20), 17);
  assert.equal(catchUp(9, 4), 4, 'going back takes floors away at once');
});

const site = { pickupX_m: 28, pickupY_m: 0.8, setX_m: 15, setY_m: 32 };

test('Potain MCT 78 sheet: hoist 0.57 loaded and 1.37 m/s empty, trolley 1.05 m/s, shown 10 times faster', () => {
  const l = lift(site);
  const by = Object.fromEntries(l.phases.map((p) => [p.name, p]));
  const speed = (p) => Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y) / p.duration_s / 10;
  for (const n of ['raise', 'lower']) assert.ok(Math.abs(speed(by[n]) - 0.57) < 1e-9, n);
  for (const n of ['return-up', 'return-down']) assert.ok(Math.abs(speed(by[n]) - 1.37) < 1e-9, n);
  for (const n of ['carry', 'return']) assert.ok(Math.abs(speed(by[n]) - 1.05) < 1e-9, n);
});

test('one lift: up from the pile, across clear of the building, down onto the floor, then back', () => {
  const l = lift(site);
  assert.deepEqual(pose(l, 0), { x: 28, y: 0.8, loaded: true });
  const over = l.phases.find((p) => p.name === 'carry');
  assert.ok(over.from.y > site.setY_m + 1 && over.from.y === over.to.y);
  const set = l.phases.findIndex((p) => p.name === 'set');
  assert.deepEqual(l.phases[set].to, { x: 15, y: 32 });
  assert.equal(l.phases[set + 1].loaded, false);
  assert.deepEqual(pose(l, l.duration_s), { x: 28, y: 0.8, loaded: false });
});

const CRANE = '<crane-progress value="2" max="10" label="Build"><ol><li data-done="14:02">Install</li><li>Test</li></ol></crane-progress>';
const state = (page) => page.locator('crane-progress').evaluate((el) => ({
  bar: el.querySelector('[role=progressbar]').getAttribute('aria-valuetext'), shown: el.shown, running: !!el.raf,
  floor: el.querySelector('[role=slider]').getAttribute('aria-valuetext'),
}));

test('in the page: progress is stated at once, the crane then lifts, far behind it catches up, keys move floors', async () => {
  const { browser, page, errors } = await open('crane-progress', CRANE);
  try {
    assert.deepEqual(await state(page), { bar: 'Floor 2 of 10 finished', shown: 2, running: false, floor: 'Floor 2, Test: finished' });
    await page.locator('[role=slider]').press('ArrowDown');
    assert.equal((await state(page)).floor, 'Floor 1, Install: finished 14:02');
    await page.locator('crane-progress').evaluate((el) => { el.value = 3; });
    await page.waitForFunction(() => document.querySelector('crane-progress').raf);
    assert.equal((await state(page)).shown, 2);
    // the hook goes all the way down to the pile: its lowest point is near the ground line
    const reach = await page.locator('crane-progress').evaluate((el) => {
      el.stop(); el.next();
      let lowest = 0;
      for (let i = 0; i < 2000 && el.cycle; i++) { el.step(0.1); lowest = Math.max(lowest, Number(/ ([\d.]+)\)/.exec(el.hook.getAttribute('transform'))[1])); }
      el.shown = 2; el.render();
      return (el.Y(0) - lowest) / el.scale;
    });
    assert.ok(reach < 6, `hook stays ${reach} m up`);
    // drive the lift by hand to its end: the floor lands
    await page.locator('crane-progress').evaluate((el) => { el.stop(); el.next(); for (let i = 0; i < 2000 && el.cycle; i++) el.step(0.1); });
    assert.equal((await state(page)).shown, 3);
    await page.locator('crane-progress').evaluate((el) => { el.value = 10; });
    assert.equal((await state(page)).shown, 7);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('under reduced motion the building stands at its height and nothing runs', async () => {
  const { browser, page, errors } = await open('crane-progress', CRANE, { reducedMotion: 'reduce' });
  try {
    await page.locator('crane-progress').evaluate((el) => { el.value = 9; });
    const s = await state(page);
    assert.equal(s.shown, 9);
    assert.equal(s.running, false);
    assert.equal(await page.locator('button').isVisible(), false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('the slab pile holds one slab per floor still to build, one fewer while it is on the hook', async () => {
  const { browser, page, errors } = await open('crane-progress', CRANE);
  try {
    const pile = () => page.locator('.crane-progress__slab:visible').count();
    assert.equal(await pile(), 8);
    await page.locator('crane-progress').evaluate((el) => { el.paused = true; el.value = 3; el.next(); for (let i = 0; i < 2000 && !el.hook.querySelector('.crane-progress__load:not([style*=none])'); i++) el.step(0.1); });
    assert.equal(await pile(), 7, 'the lifted slab has left the pile');
    await page.locator('crane-progress').evaluate((el) => { for (let i = 0; i < 2000 && el.cycle; i++) el.step(0.1); });
    assert.equal(await pile(), 7);
    await page.locator('crane-progress').evaluate((el) => { el.value = 10; el.shown = 10; el.cycle = null; el.render(); });
    assert.equal(await pile(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
