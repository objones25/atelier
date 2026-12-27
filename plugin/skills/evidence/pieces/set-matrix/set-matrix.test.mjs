// Run: node --test plugin/skills/evidence/pieces/set-matrix/set-matrix.test.mjs
// Oracle: an independent brute-force enumeration over random memberships. Exclusive counts
// follow the mapping in https://upset.app/ (each item sits in exactly one combination).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const FILES = ['../../../dataviz/assets/viz-core.js', './set-matrix.js'];
for (const f of FILES) await import(f);
const v = globalThis.atelierViz;

let seed = 5;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const key = (sets) => [...sets].sort().join('+');

test('exclusive counts, set totals and shares match a brute-force enumeration (https://upset.app/)', () => {
  for (let run = 0; run < 200; run++) {
    const names = ['a', 'b', 'c', 'd', 'e'].slice(0, 1 + Math.floor(rnd() * 5));
    const items = Array.from({ length: 1 + Math.floor(rnd() * 80) }, () => ({ sets: names.filter(() => rnd() < 0.4) }));
    const got = v.setCounts(items, { sets: names, top: 100 });
    // every one of the 2^n subsets, counted by testing each item against it
    for (let mask = 0; mask < 2 ** names.length; mask++) {
      const want = names.filter((_, i) => mask & (1 << i));
      const n = items.filter((it) => names.every((s) => it.sets.includes(s) === want.includes(s))).length;
      const found = want.length ? got.combos.find((c) => key(c.sets) === key(want))?.count : got.none;
      assert.equal(found ?? 0, n, `run ${run}, ${key(want) || 'no set'}`);
    }
    assert.equal(got.total, items.length);
    for (const s of got.sets) {
      const inS = items.filter((it) => it.sets.includes(s.name));
      assert.equal(s.total, inS.length);
      for (const [other, share] of Object.entries(v.setShares(got, s.name))) {
        const both = inS.filter((it) => it.sets.includes(other)).length;
        assert.equal(share.count, both);
        assert.equal(share.share, inS.length ? both / inS.length : null);
      }
    }
    // counts in give the same as items in
    const rows = got.all.map((c) => ({ sets: c.sets, count: c.count }));
    if (got.none) rows.push({ sets: [], count: got.none });
    assert.deepEqual(v.setCounts(rows, { sets: names, top: 100 }), got);
  }
});

const rows = [
  { sets: ['x'], count: 50 }, { sets: ['x', 'y', 'z'], count: 30 }, { sets: ['y'], count: 20 },
  { sets: ['x', 'y'], count: 10 }, { sets: ['z'], count: 2 }, { sets: ['y', 'z'], count: 1 }, { sets: [], count: 7 },
];

test('sort by size or by number of sets; top keeps the largest and states the rest', () => {
  const size = v.setCounts(rows, { top: 3 });
  assert.deepEqual(size.combos.map((c) => c.count), [50, 30, 20]);
  assert.deepEqual(size.more, { combos: 3, items: 13 });
  assert.equal(size.none, 7);
  const degree = v.setCounts(rows, { top: 3, sort: 'degree' });
  assert.deepEqual(degree.combos.map((c) => c.count), [50, 20, 30]);
  assert.match(size.text, /3 more combinations.*13 items/);
  assert.match(size.text, /7 items.*no set/);
  assert.match(size.text, /counted once/);
  assert.equal(size.state, 'info');
});

test('no items, or an unknown count or membership, is cannot-tell, never zero', () => {
  assert.equal(v.setCounts([]).state, 'cannot-tell');
  const gap = v.setCounts([{ sets: ['x'], count: 4 }, { sets: ['y'], count: null }]);
  assert.equal(gap.state, 'cannot-tell');
  assert.equal(gap.total, 4);
  assert.deepEqual(gap.gaps, ['y']);
  const unknown = v.setCounts([{ id: 1, sets: ['x'] }, { id: 2, sets: null }]);
  assert.equal(unknown.state, 'cannot-tell');
  assert.equal(unknown.none, 0);
  assert.equal(unknown.unknown, 1);
});

test('bad input is refused with the row and the reason', () => {
  assert.throws(() => v.setCounts([{ sets: ['x', 'x'] }]), /row 1.*twice/);
  assert.throws(() => v.setCounts([{ sets: ['x'] }, { sets: 'x' }]), /row 2.*array/);
  assert.throws(() => v.setCounts([{ sets: ['x'], count: -1 }]), /row 1.*count/);
  assert.throws(() => v.setCounts([{ sets: ['x'], count: 1 }, { sets: ['x'], count: 2 }]), /row 2.*repeats/);
  assert.throws(() => v.setCounts([{ sets: ['x'], count: 1 }, { sets: ['y'] }]), /row 2.*count/);
  assert.throws(() => v.setCounts([{ id: 'u', sets: [] }, { id: 'u', sets: [] }]), /row 2.*id/);
  assert.throws(() => v.setCounts([{ sets: ['w'] }], { sets: ['x'] }), /row 1.*w/);
  assert.throws(() => v.setCounts(rows, { sort: 'name' }), /sort/);
  assert.throws(() => v.setCounts(rows, { top: 0 }), /top/);
});

test('drawn: picking a set lights every combination that holds it and states shares; narrow turns vertical', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../../dataviz/assets/viz-core.css', './set-matrix.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.setMatrix(d)), rows);
    const lit = () => page.locator('.sets__combo.is-lit').count();
    const z = page.locator('button[data-set=z]');
    await z.hover();
    assert.equal(await lit(), 3);
    await page.mouse.move(0, 0);
    assert.equal(await lit(), 0);
    await z.focus();
    assert.equal(await lit(), 3);
    await z.press('Enter');
    await z.blur();
    await page.mouse.move(0, 0);
    assert.equal(await lit(), 3);
    assert.equal(await z.getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('.sets__shares').textContent(), /Of the 33 items in z: 30 \(91%\) are also in x, 31 \(94%\) are also in y/);
    const tops = () => page.locator('.sets__combo').evaluateAll((n) => new Set(n.map((e) => Math.round(e.getBoundingClientRect().top))).size);
    assert.equal(await tops(), 1);
    await page.setViewportSize({ width: 390, height: 800 });
    assert.equal(await tops(), 7);
  } finally { await browser.close(); }
});

test('drawn: a combination with no count is shown as a gap, and its sets have only a floor', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => document.getElementById('slot').append(atelierViz.setMatrix([{ sets: ['x'], count: 4 }, { sets: ['x', 'y'], count: null }])));
    assert.match(await page.locator('.sets__combo--gap').textContent(), /no data/);
    assert.equal(await page.locator('.sets__combo--gap .sets__dot.is-in').count(), 2);
    assert.equal(await page.locator('button[data-set=x] .sets__total').textContent(), '≥4');
  } finally { await browser.close(); }
});

test('the noun names the items, and an empty "no set" is not reported', () => {
  const t = v.setCounts([{ sets: ['x'], count: 1390 }], { noun: 'accounts' }).text;
  assert.match(t, /1,390 accounts/);
  assert.doesNotMatch(t, /items|no set/);
  assert.match(v.setCounts([{ sets: ['x'], count: 1 }], { noun: 'accounts' }).text, /1 account in/);
});

test('drawn: `picked` shows a set at rest, and clearing it returns to the plain view', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.setMatrix(d, { picked: 'z' })), rows);
    const lit = () => page.locator('.sets__combo.is-lit').count();
    const share = (s) => page.locator(`button[data-set=${s}] .sets__share`).textContent();
    assert.equal(await lit(), 3);
    assert.deepEqual([await share('x'), await share('y'), await share('z')], ['91%', '94%', '']);
    await page.locator('button[data-set=z]').click();
    assert.equal(await lit(), 0);
    await page.locator('button[data-set=z]').click();
    await page.getByRole('button', { name: 'Clear pick' }).click();
    assert.equal(await lit(), 0);
    assert.equal(await share('x'), '');
    await assert.rejects(page.evaluate(() => atelierViz.setMatrix([{ sets: ['x'] }], { picked: 'q' })), /q/);
  } finally { await browser.close(); }
});

test('drawn: in the paper theme no button corner reaches into its text, and both arrow pairs walk the combinations', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
    await page.setContent('<!doctype html><div id="slot"></div>');
    for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './set-matrix.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((d) => document.getElementById('slot').append(atelierViz.setMatrix(d, { picked: 'x' })), rows);
    // the default shape cuts a 13px corner off the top right
    for (const sel of ['.sets__name', '.sets__sort button']) {
      const pads = await page.locator(sel).evaluateAll((n) => n.map((e) => parseFloat(getComputedStyle(e).paddingRight)));
      assert.ok(pads.every((p) => p >= 13), `${sel}: ${pads}`);
    }
    await page.locator('.sets__combo').first().focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^Only y:/);
  } finally { await browser.close(); }
});

/* a page with the piece, its tokens and its styles, as a user would have it */
async function drawn(browser, width, data, opts, css = '') {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><div id="slot" style="${css}"></div>`);
  for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './set-matrix.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
  for (const f of FILES) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
  await page.evaluate(([d, o]) => document.getElementById('slot').append(atelierViz.setMatrix(d, o)), [data, opts]);
  return page;
}
const box = (locator) => locator.evaluate((n) => { const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; });

test('the tooltip sits beside its mark, also in a scaled page, and redraws never add a second one', async () => {
  const browser = await chromium.launch();
  try {
    for (const css of ['padding-top:300px', 'padding-top:300px;transform:scale(0.5);transform-origin:top left;width:900px']) {
      const page = await drawn(browser, 900, rows, {}, css);
      for (let i = 0; i < 3; i++) await page.getByRole('button', { name: i % 2 ? 'size' : 'number of sets', exact: true }).click();
      assert.equal(await page.locator('.viz__tip').count(), 1);
      assert.equal(await page.locator('[aria-live]').count(), 1);
      assert.equal(await page.locator('.viz__sr').count(), 1);
      const combo = page.locator('.sets__combo').nth(2);
      await combo.hover();
      const [mark, tip] = [await box(combo), await box(page.locator('.viz__tip'))];
      assert.ok(tip.x <= mark.x + mark.w && tip.r >= mark.x, `tip ${tip.x}..${tip.r}, mark ${mark.x}..${mark.r}`);
      assert.ok(Math.min(Math.abs(mark.y - tip.b), Math.abs(tip.y - mark.b)) < 12, `tip ${tip.y}..${tip.b}, mark ${mark.y}..${mark.b}`);
      await page.close();
    }
  } finally { await browser.close(); }
});

test('bar lengths follow the counts and the largest fills the room it has, as columns and as rows', async () => {
  const browser = await chromium.launch();
  try {
    const counts = [50, 30, 20, 10, 2, 1, 7];
    for (const [width, side] of [[900, 'h'], [390, 'w']]) {
      const page = await drawn(browser, width, rows, {});
      const bars = await Promise.all((await page.locator('.sets__bar').all()).map(box));
      const top = bars[0][side];
      bars.forEach((b, i) => assert.ok(Math.abs(b[side] - (top * counts[i]) / 50) <= 1, `${side} of bar ${i}: ${b[side]}, want ${(top * counts[i]) / 50}`));
      // the room: the column, less its number and, when upright, the line kept for "no set"
      const [col, label] = [await box(page.locator('.sets__col').first()), await box(page.locator('.sets__count').first())];
      const room = side === 'h' ? col.h - label.h : col.w - label.w;
      assert.ok(top >= room * 0.7, `largest bar ${top} of ${room}`);
      await page.close();
    }
  } finally { await browser.close(); }
});

test('set size bars and their lit part are drawn to the set totals and the overlap', async () => {
  const browser = await chromium.launch();
  try {
    const page = await drawn(browser, 900, rows, { picked: 'z' });
    // totals x 90, y 61, z 33; also in z: x 30, y 31
    for (const [name, total, lit] of [['x', 90, 30], ['y', 61, 31], ['z', 33, 33]]) {
      const track = await box(page.locator(`button[data-set=${name}] .sets__size`));
      const hit = await box(page.locator(`button[data-set=${name}] .sets__size i`));
      const whole = await page.locator(`button[data-set=${name}] .sets__size`).evaluate((n) => parseFloat(getComputedStyle(n, '::before').width));
      assert.ok(Math.abs(whole - (track.w * total) / 90) <= 1, `${name} bar ${whole} of ${track.w}`);
      assert.ok(Math.abs(hit.w - (track.w * lit) / 90) <= 1 && Math.abs(hit.x - track.x) <= 1, `${name} lit ${hit.w} of ${track.w}`);
    }
  } finally { await browser.close(); }
});

test('with nothing picked the share line is empty and the hint is ordinary text by the controls', async () => {
  const browser = await chromium.launch();
  try {
    const page = await drawn(browser, 900, rows, { picked: 'z' });
    const hint = page.locator('.sets__sort .sets__hint');
    assert.match(await hint.textContent(), /press a set name/);
    await page.getByRole('button', { name: 'Clear pick' }).click();
    assert.equal(await page.locator('.sets__shares').textContent(), '');
  } finally { await browser.close(); }
});
