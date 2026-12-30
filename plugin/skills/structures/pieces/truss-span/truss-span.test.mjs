// Run: node --test plugin/skills/structures/pieces/truss-span/truss-span.test.mjs
// The forces themselves are tested in ../../assets/truss.test.mjs; this is the gauge and the element.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { open } from '../../assets/page.mjs';
await import('../../assets/truss.js');
await import('../../assets/facade.js');
await import('./truss-span.js');
const { DESIGN, axles, rating, crossing, analyse, kind, drive, describe } = globalThis.trussSpan;
const { truss } = globalThis.structuresTruss;
const near = (a, b, what, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, expected ${b}`);

test('design values, listed in the README: a three-axle truck at 20 m/s (65.6 ft/s) whose axles carry the whole load', () => {
  near(DESIGN.TRUCK_FPS, 20 / 0.3048, 'speed', 0.05);
  const a = axles(100, 40);
  assert.equal(a.length, 3);
  near(a.reduce((s, x) => s + x.load, 0), 40, 'load');
  assert.equal(a[0].x, 100);
});

test('wheels roll without skating', () => {
  let truck = { front_ft: 0, wheel_rad: 0 };
  for (let i = 0; i < 30; i++) truck = drive(truck, 1 / 60, 170);
  near(truck.front_ft, truck.wheel_rad * (DESIGN.WHEEL_FT / 2), 'ground speed equals wheel speed', 1e-6);
});

test('at the capacity load the first member to give reaches its limit and no other passes it', () => {
  for (const type of ['pratt', 'parker', 'warren', 'k']) {
    const t = truss({ type }), r = rating(t);
    let worst = 0, who;
    for (let x = 0; x <= t.span + DESIGN.LENGTH_FT; x += 1) {
      const a = analyse(t, x, 100, 100);
      a.shares.forEach((s, k) => { if (s > worst) { worst = s; who = k; } });
    }
    near(worst, 1, `${type} worst share`, 0.005);
    near(a_share(t, r), 1, `${type} at its worst position`);
    assert.ok(who !== undefined && r.member >= 0);
  }
  function a_share(t, r) { return analyse(t, r.front_ft, 100, 100).shares[r.member]; }
});

test('shares scale with load over capacity, and the worst member is named', () => {
  const t = truss({ type: 'parker' });
  const half = analyse(t, 90, 50, 100), full = analyse(t, 90, 100, 100);
  near(half.shares[half.worst] * 2, full.shares[full.worst], 'linear', 1e-9);
  assert.equal(half.worst, full.worst);
  assert.throws(() => analyse(t, 90, -1, 100), RangeError);
  assert.throws(() => analyse(t, 90, 1, 0), RangeError);
});

test('force by sign and size: pulled, pushed, or near idle', () => {
  assert.equal(kind(5, 0.4), 'tension');
  assert.equal(kind(-5, 0.4), 'compression');
  assert.equal(kind(0.001, 0.001), 'idle');
});

/* every half foot of a crossing, solved afresh: the check on what the piece works out for itself */
const { solve, deckLoads } = globalThis.structuresTruss;
const sweep = (t, load) => {
  const lo = t.members.map(() => 0), hi = t.members.map(() => 0);
  for (let x = 0; x <= t.span + DESIGN.LENGTH_FT; x += 0.5) solve(t, deckLoads(t, axles(x, load))).forces.forEach((f, k) => { lo[k] = Math.min(lo[k], f); hi[k] = Math.max(hi[k], f); });
  return { lo, hi, peak: lo.map((c, k) => Math.max(-c, hi[k])) };
};
const TYPES = ['pratt', 'parker', 'warren', 'k'];

test('at every load the member that governs the crossing peaks at exactly the headline share', () => {
  for (const type of TYPES) {
    const t = truss({ type }), unit = sweep(t, 1), r = rating(t);
    for (const [load, capacity] of [[1, 100], [62, 100], [100, 100], [46, 40]]) {
      const shares = unit.peak.map((p) => (p * load) / (r.perUnit * capacity));
      near(shares[r.member], load / capacity, `${type} governing at ${load}`, 0.005 * (load / capacity));
      assert.ok(Math.max(...shares) <= (load / capacity) * 1.005, `${type}: nothing works harder`);
      const said = describe(t, load, capacity, 't');
      assert.ok(said.includes(`${Math.round((load / capacity) * 100)}% of the limit. Governs the crossing: `), said);
      assert.ok(said.endsWith(`${t.members[r.member].name}, ${unit.hi[r.member] > -unit.lo[r.member] ? 'pulled' : 'pushed'} with ${Math.round(unit.peak[r.member] * load * 10) / 10 < 10 ? +(unit.peak[r.member] * load).toFixed(1) : Math.round(unit.peak[r.member] * load)} t at its peak, ${Math.round((load / capacity) * 100)}% of its limit.`), said);
    }
  }
});

test('text twin: load against limit and the member that governs', () => {
  const t = truss({ type: 'parker' });
  assert.match(describe(t, 62, 100, 't'), /^Load 62 of 100 t, 62% of the limit\. Governs the crossing: top chord U\d+–U\d+, pushed with \d+ t at its peak, 62% of its limit\.$/);
  assert.match(describe(t, 120, 100, 't'), /^Over limit: load 120 of 100 t, 120% of the limit\./);
});

test('a member is drawn by the larger of its two peaks over the crossing: mostly pulled, mostly pushed, or idle throughout', () => {
  for (const type of TYPES) {
    const t = truss({ type }), { lo, hi } = sweep(t, 1), idle = DESIGN.IDLE_SHARE * rating(t).perUnit;
    const expected = lo.map((c, k) => (Math.max(-c, hi[k]) < idle ? 'idle' : -c > hi[k] + 1e-9 ? 'compression' : 'tension'));
    assert.deepEqual(crossing(t).roles, expected, type);
  }
});

const solver = fileURLToPath(new URL('../../assets/truss.js', import.meta.url));
async function show(html, context) {
  const o = await open('truss-span', '', context);
  await o.page.addScriptTag({ path: solver });
  await o.page.evaluate((h) => { document.body.innerHTML = h; }, html);
  return o;
}

test('in the page: members drawn by force, one marked as most stressed, arrows read them out, a meter and a table', async () => {
  const { browser, page, errors } = await show('<truss-span type="pratt" load="62" capacity="100" unit="t" label="Queue"></truss-span>', { reducedMotion: 'reduce' });
  try {
    const t = truss({ type: 'pratt' });
    const meter = page.locator('[role=meter]');
    assert.equal(await meter.getAttribute('aria-valuenow'), '62');
    assert.match(await meter.getAttribute('aria-valuetext'), /62% of the limit/);
    assert.equal(await page.locator('.truss-span__member').count(), t.members.length);
    assert.equal(await page.locator('.truss-span__member[data-worst]').count(), 1);
    const roles = crossing(t).roles;
    assert.equal(await page.locator('.truss-span__member--both, .truss-span__swatch--both').count(), 0, 'nothing is tripled');
    assert.deepEqual(await page.locator('.truss-span__key li').allTextContents(), ['doubled: mostly pulled', 'solid: mostly pushed', 'dashed: idle all the way over', 'marked: governs']);
    for (const k of ['tension', 'compression', 'idle']) assert.equal(await page.locator(`.truss-span__member--${k}`).count(), roles.filter((r) => r === k).length, k);
    assert.equal(await page.locator('table tbody tr').count(), t.members.length);
    const slider = page.locator('[role=slider]');
    const first = await slider.getAttribute('aria-valuetext');
    assert.match(first, /^Governs the crossing: /);
    await slider.press('Home');
    assert.match(await slider.getAttribute('aria-valuetext'), /^bottom chord L0–L1 now: pulled with \d+ t, \d+% of its limit/i);
    await slider.press('Escape');
    assert.equal(await slider.getAttribute('aria-valuetext'), first);
    assert.equal(await page.locator('truss-span').evaluate((el) => !!el.raf), false);
    // reduced motion: the truck stands at the third point
    near(await page.locator('truss-span').evaluate((el) => el.truck.front_ft), t.span / 3 + DESIGN.CENTROID_FT, 'third point', 1e-6);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the forces are solved again as the truck moves', async () => {
  const { browser, page, errors } = await show('<truss-span load="80" capacity="100"></truss-span>');
  try {
    const seen = await page.locator('truss-span').evaluate((el) => {
      el.pause();
      const at = () => [...el.querySelectorAll('.truss-span__member')].map((p) => p.getAttribute('d')).join();
      const a = at();
      el.step(8);
      el.step(0.5);
      return { moved: at() !== a, front: el.truck.front_ft };
    });
    assert.equal(seen.moved, true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: no member changes its line as the truck crosses', async () => {
  const { browser, page, errors } = await show('<truss-span type="warren" load="80" capacity="100"></truss-span>');
  try {
    const looks = await page.locator('truss-span').evaluate((el) => {
      el.pause();
      const seen = new Set();
      for (let i = 0; i < 80; i++) { el.rest_s = 0; el.step(0.1); seen.add([...el.querySelectorAll('.truss-span__member')].map((p) => p.getAttribute('class')).join('|')); }
      return seen.size;
    });
    assert.equal(looks, 1);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('at 64 px: a plain truss bridge of its own, with no truck', async () => {
  const { browser, page, errors } = await show('<div style="width:64px"><truss-span load="62" capacity="100"></truss-span></div>');
  try {
    assert.ok(await page.locator('.truss-span__tiny').count() >= 3);
    assert.equal(await page.locator('.truss-span__body, .truss-span__solid, .truss-span__member, .truss-span__mark').count(), 0);
    await page.locator('truss-span').evaluate((el) => { el.pause(); el.load = 90; el.step(5); el.step(0.5); });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a member carrying the other way at this moment is read as reversed', async () => {
  const { browser, page, errors } = await show('<truss-span type="warren" load="80" capacity="100"></truss-span>');
  try {
    const said = await page.locator('truss-span').evaluate((el) => {
      el.pause();
      const t = el.truss, roles = globalThis.trussSpan.crossing(t).roles, out = [];
      for (let x = 0; x <= t.span; x += 5) {
        el.truck.front_ft = x;
        const a = globalThis.trussSpan.analyse(t, x, 80, 100);
        t.members.forEach((m, k) => {
          el.selected = k; el.place();
          const now = globalThis.trussSpan.kind(a.forces[k], a.shares[k]);
          out.push({ reversed: now !== 'idle' && roles[k] !== 'idle' && now !== roles[k], text: el.readout.textContent });
        });
      }
      return out;
    });
    assert.ok(said.some((s) => s.reversed), 'a Warren web reverses as the load passes');
    for (const s of said) assert.equal(/ now: (pulled|pushed) with .*, reversed, /.test(s.text), s.reversed, s.text);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in forced colours the member that governs is the strongest line, in the same ink as the rest', async () => {
  for (const [type, width] of [['parker', 900], ['pratt', 900], ['warren', 900], ['k', 900], ['parker', 200]]) {
    const { browser, page, errors } = await show(`<div style="width:${width}px"><truss-span type="${type}" load="80" capacity="100"></truss-span></div>`, { forcedColors: 'active', reducedMotion: 'reduce' });
    try {
      const m = await page.locator('.truss-span__member').evaluateAll((els) => els.map((e) => ({ worst: e.hasAttribute('data-worst'), w: parseFloat(getComputedStyle(e).strokeWidth), ink: getComputedStyle(e).stroke })));
      const worst = m.find((x) => x.worst), rest = m.filter((x) => !x.worst);
      assert.ok(worst.w >= 1.5 * Math.max(...rest.map((x) => x.w)), `${type} at ${width}: ${worst.w} against ${Math.max(...rest.map((x) => x.w))}`);
      assert.equal(worst.ink, rest[0].ink);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});

test('at 390 px the readout keeps one height whatever it says, so nothing under it moves', async () => {
  const theme = fileURLToPath(new URL('../../../foundations/assets/themes/riso.css', import.meta.url));
  for (const type of TYPES) {
    const { browser, page, errors } = await show(`<div style="width:342px"><truss-span type="${type}" load="46" capacity="40" unit="seats"></truss-span></div>`);
    try {
      await page.addStyleTag({ path: theme });
      await page.evaluate(() => { document.documentElement.dataset.theme = 'riso'; });
      const heights = await page.locator('truss-span').evaluate((el) => {
        el.pause();
        const seen = new Set(), read = () => seen.add(el.querySelector('.truss-span__foot').getBoundingClientRect().height);
        el.selected = null; el.place(); read();
        for (let x = 0; x <= el.truss.span; x += 20) {
          el.truck.front_ft = x;
          el.truss.members.forEach((_, k) => { el.selected = k; el.place(); read(); });
        }
        return [...seen];
      });
      assert.equal(heights.length, 1, `${type}: ${heights}`);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});

test('in the page: a bad load raises an error, changes nothing shown, and a later good one works', async () => {
  const { browser, page, errors } = await show('<truss-span load="20" capacity="100"></truss-span>');
  try {
    const el = page.locator('truss-span');
    const shown = () => el.evaluate((e) => [e.meter.textContent, e.meter.getAttribute('aria-valuenow'), e.meter.getAttribute('aria-valuetext')]);
    await page.waitForTimeout(100);
    const before = await shown();
    await el.evaluate((e) => { e.rest_s = 0; e.load = -5; });
    await page.waitForTimeout(100);
    assert.match(errors.join(), /load -5 of 100/);
    assert.deepEqual(await shown(), before);
    const from = await el.evaluate((e) => { e.load = 62; e.rest_s = 0; return e.truck.front_ft; });
    await page.waitForFunction((x) => document.querySelector('truss-span').truck.front_ft !== x, from, { timeout: 3000 });
  } finally { await browser.close(); }
});

test('in the page: a member being read is let go when focus leaves, so the truck drives on', async () => {
  const { browser, page, errors } = await show('<truss-span load="62"></truss-span><button id="next">next</button>');
  try {
    const slider = page.locator('[role=slider]');
    await slider.press('ArrowRight');
    await page.locator('#next').focus();
    assert.equal(await page.locator('truss-span').evaluate((e) => e.selected), null);
    assert.match(await slider.getAttribute('aria-valuetext'), /^Governs the crossing: /);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
