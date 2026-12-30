// Run: node --test plugin/skills/scifi/pieces/job-orrery/job-orrery.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (path) => fileURLToPath(new URL(path, import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

const T = Date.parse('2026-12-27T00:00:00Z');
const job = (id, at_s, o = {}) => ({ id, label: id, period_s: 86400, next_at: new Date(T + at_s * 1000).toISOString(), duration_s: 600, last: 'ok', ...o });
const PAIR = [job('backup', 3600, { duration_s: 2400 }), job('reindex', 4500)];

/* a paused element on a stopped clock: time passes only when a test runs it, so a slow machine changes nothing */
async function mount(t, { jobs = PAIR, attrs = 'paused', width = 360, nogl = false, early = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.clock.install({ time: T - 1000 });
  await page.clock.pauseAt(T);
  await page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0">');
  await page.addStyleTag({ path: file('../../../foundations/assets/tokens.css') });
  const reading = [attrs, jobs, new Date(T).toISOString()];
  const give = ([attrs, jobs, as_of]) => {
    if (!document.querySelector('job-orrery')) document.body.innerHTML = `<job-orrery time-zone="UTC" ${attrs}></job-orrery>`;
    if (jobs) document.querySelector('job-orrery').data = { as_of, jobs };
  };
  if (nogl) await page.evaluate(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl2' ? null : get.call(this, type, ...rest); };
  });
  if (early) await page.evaluate(give, reading);
  for (const js of ['../../../foundations/assets/atelier.js', '../../../creatures/assets/creature-geom.js', '../../../creatures/assets/machine-geom.js', '../../../creatures/assets/creature-base.js', './job-orrery.js']) await page.addScriptTag({ path: file(js) });
  if (!early) await page.evaluate(give, reading);
  if (!nogl) await page.waitForFunction(() => document.querySelector('job-orrery').visible);
  t.after(() => nogl ? errors.forEach((e) => assert.match(e, /needs WebGL2/)) : assert.deepEqual(errors, []));
  return page;
}
const el = (page, fn, arg) => page.evaluate(`(${fn})(document.querySelector('job-orrery'), ${JSON.stringify(arg ?? null)})`);
const caption = (page) => page.locator('.creature__caption').textContent();

test('the wind rests at a collision, under the striker, and then ends', async (t) => {
  const page = await mount(t);
  const got = await el(page, (e) => {
    e.startWind();
    const rests = [];
    for (let i = 0; i < 120 && e.wind; i++) {
      e.step(0.1, false); e.draw();
      if (e.lens.classList.contains('is-struck')) rests.push(e.wind.plan.at(e.wind.t_s).offset_s);
    }
    return { rests: [...new Set(rests)], count: rests.length, done: !e.wind };
  });
  assert.equal(got.rests.length, 1);
  assert.ok(Math.abs(got.rests[0] - 4500) < 5, `rested at ${got.rests[0]} s`); /* the clock has moved a little since the reading */
  assert.ok(got.count >= 9, `rested for ${got.count} tenths of a second`);
  assert.ok(got.done);
});

test('a reading goes stale on a still plate: the tag, the caption and no buttons', async (t) => {
  const page = await mount(t);
  assert.equal(await page.locator('.job-orrery__stale').isVisible(), false);
  await page.clock.runFor(200_000);
  assert.ok(await page.locator('.job-orrery__stale').isVisible());
  assert.match(await caption(page), /^Stale: last reading 00:00\./);
  assert.equal(await page.locator('.creature__act').isVisible(), false);
});

test('a reading that goes stale mid-wind stops the mechanism', async (t) => {
  /* stale in 1 s, before the 5 s timer can notice: only step() is there to stop it */
  const page = await mount(t, { attrs: 'paused stale-after="1"' });
  await el(page, (e) => e.startWind());
  await page.clock.runFor(2000);
  const got = await el(page, (e) => { e.step(0.1, false); return { wind: e.wind, offset: e.offset_s, stale: !e.hung.hidden }; });
  assert.deepEqual(got, { wind: null, offset: 0, stale: true });
});

test('the same jobs read again mid-wind let it finish; changed jobs end it', async (t) => {
  const page = await mount(t);
  const t_s = (jobs) => el(page, (e, a) => {
    e.data = { as_of: '2026-12-27T00:00:01Z', jobs: a };
    return e.wind?.t_s ?? null;
  }, jobs);
  await el(page, (e) => { e.startWind(); e.step(2, false); });
  assert.equal(await t_s(structuredClone(PAIR)), 2);
  assert.equal(await t_s([PAIR[0], job('reindex', 9000)]), null);
});

test('each row gives that job its own overlaps, not the length of the whole chain', async (t) => {
  const page = await mount(t, { jobs: [job('a', 3600, { duration_s: 3600 }), job('b', 6600, { duration_s: 3600 }), job('c', 6900, { duration_s: 3600 })] });
  const rows = await page.locator('tbody tr td:last-child').allTextContents();
  assert.deepEqual(rows.map((r) => r.replace(/\u00a0/g, ' ')), [
    'B at 01:50, 10 min; C at 01:55, 5 min',
    'A at 01:50, 10 min; C at 01:55, 55 min',
    'A at 01:55, 5 min; B at 01:55, 55 min',
  ]);
});

test('a late job with its next firing ahead is told the same by the plate, the strip and the table', async (t) => {
  const page = await mount(t, { jobs: [PAIR[0], { ...PAIR[1], last: 'late' }], attrs: 'paused stale-after="180"' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('job-orrery').offset_s > 0);
  assert.match(await page.locator('.job-orrery__lens p').textContent(), /both running for/);
  assert.match(await page.locator('tbody tr').nth(1).textContent(), /A at 01:15/);
});

test('the keyboard lifts a job from its table button, which stays the same node; the drawing takes no focus', async (t) => {
  const page = await mount(t);
  assert.equal(await page.locator('.creature__stage[tabindex]').count(), 0);
  const button = await page.locator('tbody button').nth(1).elementHandle();
  await button.focus();
  assert.equal(await el(page, (e) => e.selected), 'reindex');
  assert.ok(await button.evaluate((b) => b.isConnected && b === document.activeElement && b.closest('tr').classList.contains('is-picked')));
  await page.keyboard.press('Escape');
  assert.equal(await el(page, (e) => e.selected ?? null), null);
  assert.ok(await button.evaluate((b) => b.isConnected && !b.closest('tr').classList.contains('is-picked')));
});

test('a focused button that hides when the reading goes stale hands focus to the caption', async (t) => {
  const page = await mount(t);
  await page.locator('.creature__act').focus();
  await page.clock.runFor(200_000);
  assert.equal(await page.evaluate(() => document.activeElement.className), 'creature__caption');
});

test('pause stops the motion, not the words', async (t) => {
  const page = await mount(t, { jobs: [job('ping', 100, { duration_s: 1 })] });
  assert.match(await caption(page), /in 2\smin/);
  const tag = await page.locator('.job-orrery__tag').first().getAttribute('style');
  await page.clock.runFor(120_000);
  assert.match(await caption(page), /in (23\sh|1\sd)/);
  assert.equal(await page.locator('.job-orrery__tag').first().getAttribute('style'), tag);
});

test('turning reduced motion off while paused drops the still drawn ahead of time', async (t) => {
  const page = await mount(t);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('job-orrery').offset_s > 0);
  assert.match(await caption(page), /Drawn as it will stand/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => !document.querySelector('job-orrery').offset_s);
  assert.doesNotMatch(await caption(page), /Drawn as it will stand/);
});

test('a long label with no spaces stays inside a 320 px page', async (t) => {
  const page = await mount(t, { width: 320, jobs: [job('a', 3600, { label: 'nightly_warehouse_reconciliation_and_export_job_eu_west_1' }), job('b', 3700)] });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
});

for (const early of [false, true]) {
  test(`without WebGL2 the words still tell everything, with no dead button${early ? ', data set before upgrade included' : ''}`, async (t) => {
    const page = await mount(t, { nogl: true, early, attrs: '' });
    assert.match(await caption(page), /2 scheduled jobs\. Next: backup/);
    assert.match(await caption(page), /overlap at 01:15.*needs WebGL2/);
    assert.equal(await page.locator('tbody tr').count(), 2);
    assert.match(await page.locator('.job-orrery__lens p').textContent(), /both running for/);
    assert.deepEqual(await el(page, (e) => [e.act.hidden, e.pauser.hidden]), [true, true]);
    await page.locator('tbody button').nth(1).focus();
    assert.ok(await page.locator('tbody tr').nth(1).evaluate((tr) => tr.classList.contains('is-picked')));
    await el(page, (e) => { e.data = { as_of: '2026-12-27T00:00:01Z', jobs: [{ ...e.data.jobs[0], label: 'renamed' }] }; });
    assert.match(await page.locator('tbody').textContent(), /renamed/);
    await page.clock.runFor(200_000);
    assert.match(await caption(page), /^Stale/);
  });
}

test('a selection cleared with Escape stays cleared when the table is rebuilt', async (t) => {
  const page = await mount(t);
  await page.locator('tbody button').nth(1).focus();
  await page.keyboard.press('Escape');
  await el(page, (e) => { e.data = { as_of: '2026-12-27T00:00:01Z', jobs: e.data.jobs.map((j) => ({ ...j, last: 'failed' })) }; });
  assert.match(await page.locator('tbody').textContent(), /failed/);
  assert.equal(await el(page, (e) => e.selected ?? null), null);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.id), 'reindex');
});
