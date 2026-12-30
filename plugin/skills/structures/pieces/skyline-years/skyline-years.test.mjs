// Run: node --test plugin/skills/structures/pieces/skyline-years/skyline-years.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { open } from '../../assets/page.mjs';
await import('../../assets/facade.js');
await import('./skyline-years.js');
const { parse, formOf, formYear, widthM, building, layout, yearScale, fit, stateAt, describe } = globalThis.skylineYears;

const FORMS = ['block', 'setback', 'slab', 'crown', 'taper'];
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} is not ${b}`);
const row = (more) => ({ name: 'A', date: '1974', size: '442', ...more });

test('bad input throws', () => {
  for (const bad of [{ name: ' ' }, { date: 'soon' }, { date: '' }, { date: '1974-13' }, { date: '2023-02-30' }, { size: '-1' }, { size: '' }, { size: 'tall' }, { size: 'Infinity' }, { removed: '1973' }, { removed: 'later' }, { start: '1975' }]) {
    assert.throws(() => parse([row(bad)]), RangeError, JSON.stringify(bad));
  }
  const [a] = parse([row({ date: '1974-07-02', size: '1,450', removed: '—', start: '1970' })]);
  assert.equal(a.year, 1974);
  near(a.t, 1974 + 6 / 12 + 1 / 365);
  assert.equal(a.size, 1450);
  assert.equal(a.removed, null);
});

const points = (marks) => marks.flatMap((m) => m.pts);
test('the highest point drawn is the value, for every form, size and seed, and nothing is wider than the form', () => {
  for (const form of FORMS) for (const h of [0.001, 1, 9, 44, 45, 46, 61, 130, 442, 828]) for (let seed = 0; seed < 24; seed++) for (const px_per_m of [0.1, 0.95]) {
    const w = widthM(form, h), pts = points(building({ form, h, w, seed, px_per_m }));
    const at = `${form} ${h} m seed ${seed}`;
    near(Math.max(...pts.map((p) => p[1])), h, at);
    near(Math.min(...pts.map((p) => p[1])), 0, at);
    assert.ok(Math.max(...pts.map((p) => Math.abs(p[0]))) <= w / 2 + 1e-9, `${at}: wider than ${w}`);
  }
});

test('forms follow the year: block to 1915, setback to 1949, slab to 1979, crown to 1999, taper after', () => {
  assert.deepEqual([1885, 1915, 1916, 1949, 1950, 1979, 1980, 1999, 2000, 2040].map(formOf),
    ['block', 'block', 'setback', 'setback', 'slab', 'slab', 'crown', 'crown', 'taper', 'taper']);
});

test('era span maps the data from its first date to its last onto 1885 to 2025; era calendar keeps the year', () => {
  assert.equal(formYear(2019, [2019, 2026], 'span'), 1885);
  assert.equal(formYear(2026, [2019, 2026], 'span'), 2025);
  assert.equal(formYear(2019, [2019, 2026], 'calendar'), 2019);
  assert.equal(formYear(2019, [2019, 2019], 'span'), 1955);
  assert.throws(() => formYear(2019, [2019, 2026], 'victorian'), RangeError);
});

const mass = (form, h, seed = 0) => building({ form, h, w: widthM(form, h), seed, px_per_m: 0.95 }).filter((m) => m.kind === 'mass');
/* width of the silhouette at height y */
function widthAt(marks, y) {
  let lo = Infinity, hi = -Infinity;
  for (const { pts } of marks) pts.forEach(([x0, y0], i) => {
    const [x1, y1] = pts[(i + 1) % pts.length];
    if ((y0 - y) * (y1 - y) < 0) { const x = x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); lo = Math.min(lo, x); hi = Math.max(hi, x); }
  });
  return hi - lo;
}

test('1916 New York resolution, street wall 1.5 times a 30 m street, https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf', () => {
  const h = 200, w = widthM('setback', h), m = mass('setback', h);
  near(widthAt(m, 45), w, 'full width up to 46 m');
  assert.ok(widthAt(m, 47) < w - 1, 'steps back above it');
});

test('1916 New York resolution, 3 m up for each 1 m back (steps 12 m high, 4 m in), https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf', () => {
  const h = 300, w = widthM('setback', h), m = mass('setback', h);
  near(widthAt(m, 46 + 6), w - 8);
  near(widthAt(m, 46 + 18), w - 16);
});

test('1916 New York resolution, a tower on a quarter of the lot (half the width) rises freely, https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf', () => {
  for (const h of [130, 184, 442]) {
    const w = widthM('setback', h), m = mass('setback', h);
    for (let y = 0.5; y < h * 0.85; y += 1) assert.ok(widthAt(m, y) >= w / 2 - 1e-6, `${h} m: narrower than half at ${y}`);
    near(widthAt(m, h * 0.87), widthAt(m, h * 0.8), 'a straight shaft under the crown');
  }
});

test('875 North Michigan floor areas, sides 0.67 of the base at the top, https://www.pbs.org/wgbh/buildingbig/wonder/structure/john_hancock.html (search snippet)', () => {
  const h = 344, w = widthM('taper', h);
  const straight = [...Array(24).keys()].map((seed) => mass('taper', h, seed)).find((m) => m.length === 1);
  near(widthAt(straight, 0.001) / w, 1);
  assert.ok(Math.abs(widthAt(straight, h * 0.945) / w - 0.69) < 0.01);
});

test('below 45 m a form is only its base and roof: no setback, no taper', () => {
  for (const form of FORMS) for (let seed = 0; seed < 12; seed++) {
    const m = mass(form, 44, seed);
    near(widthAt(m, 2 * 4), widthAt(m, 30), `${form} ${seed}`);
  }
});

/* share of a building's width under the ones drawn in front of it (shorter) */
function covered(items, x, i) {
  const half = items[i].w / 2;
  return items.reduce((s, o, j) => (j === i || o.h >= items[i].h ? s : s + Math.max(0, Math.min(x[i] + half, x[j] + o.w / 2) - Math.max(x[i] - half, x[j] - o.w / 2))), 0) / items[i].w;
}

const COVER = [198, 197, 179, 344, 265, 346, 442, 40, 300, 40];

test('layout: a crowd keeps date order, and every roof shows with at least half its width', () => {
  const items = COVER.map((h, i) => ({ t: 1965 + i, year: 1965 + i, w: 30, h }));
  const x = layout(items, 500, 1);
  assert.equal(x.length, items.length);
  for (let i = 1; i < x.length; i++) assert.ok(x[i] > x[i - 1]);
  for (let i = 0; i < items.length; i++) assert.ok(covered(items, x, i) <= 0.5 + 1e-9, `${i}: ${covered(items, x, i)}`);
  for (let i = 1; i < x.length; i++) if (Math.min(COVER[i], COVER[i - 1]) / Math.max(COVER[i], COVER[i - 1]) >= 0.75) assert.ok(x[i] - x[i - 1] >= 31 - 1e-9);
  assert.ok(x[0] >= 15 && x.at(-1) <= 485);
  assert.equal(layout(items, 100, 1), null, 'does not fit');
});

const YEARS = [1885, 1888, 1895, 1921, 1925, 1930, 1930, 1934, 1958, 1968, 1968, 1969, 1973, 1974, 2009.5, 2023];
const dated = YEARS.map((t, i) => ({ t, year: Math.floor(t), w: 20 + (i % 3) * 8, h: 40 + ((i * 97) % 300) }));

test('layout: every year mark falls between the buildings it separates, so each stands within its own years', () => {
  for (const W of [1200, 420]) {
    const items = dated.map((d) => ({ ...d, w: (d.w * W) / 1200 })), x = layout(items, W, 1), at = yearScale(items, x);
    for (let year = 1885; year <= 2024; year++) {
      assert.ok(at(year + 1) >= at(year) - 1e-9, `scale runs backwards at ${year}`);
      items.forEach((it, i) => assert.ok(it.year < year ? x[i] < at(year) : x[i] > at(year), `${W}: ${it.year} at ${x[i]}, mark ${year} at ${at(year)}`));
    }
  }
});

test('layout: quiet stretches are wider gaps', () => {
  const x = layout(dated, 1200, 1), space = (i) => x[i + 1] - x[i] - (dated[i].w + dated[i + 1].w) / 2;
  assert.ok(space(2) > 4 * Math.max(space(3), 1), `1895 to 1921 ${space(2)}, 1921 to 1925 ${space(3)}`);
  assert.ok(space(7) > space(6), '1934 to 1958');
});

test('slabs: widths vary from one to the next and stay narrow', () => {
  const widths = [...Array(24).keys()].map((seed) => widthM('slab', 442, seed));
  assert.ok(new Set(widths.map((w) => w.toFixed(0))).size >= 4, `${new Set(widths)}`);
  assert.ok(Math.max(...widths) <= 44, `${Math.max(...widths)}`);
});

test('every form after 2000 visibly tapers, tubes included, and carries no floor grid', () => {
  for (let seed = 0; seed < 40; seed++) {
    const h = 363, w = widthM('taper', h, seed), marks = building({ form: 'taper', h, w, seed, px_per_m: 0.95 });
    const tower = marks.filter((m) => m.kind === 'mass');
    assert.ok(widthAt(tower, h * 0.6) <= w * 0.82, `seed ${seed}: ${widthAt(tower, h * 0.6)} of ${w} at 0.6 of the height`);
    const level = marks.filter((m) => m.kind !== 'mass' && !m.closed && Math.abs(m.pts[0][1] - m.pts[1][1]) < 1e-9 && m.pts[0][1] > 1 && m.pts[0][1] < h * 0.7);
    if (tower.length > 1) assert.equal(level.length, 0, `seed ${seed}: floor lines across tubes`);
  }
});

test('fit: narrows widths to fit, never under 3 px, then keeps the tallest; too many in one year throws', () => {
  const items = Array.from({ length: 29 }, (_, i) => ({ x: i * 2, w: 30, h: 50 + i * 3, year: 1900 + i }));
  const wide = fit(items, 340);
  assert.equal(wide.shown.length, 29);
  assert.ok(wide.w.every((w) => w >= 3));
  const tiny = fit(items, 64);
  assert.ok(tiny.shown.length < 29 && tiny.shown.length >= 10, `${tiny.shown.length}`);
  assert.deepEqual(tiny.shown, Array.from({ length: tiny.shown.length }, (_, i) => 29 - tiny.shown.length + i), 'the tallest, in date order');
  assert.throws(() => fit(items.map((i) => ({ ...i, year: 1900 })), 64), RangeError);
});

const set = parse([
  { name: 'Home', date: '1885', size: '55', removed: '1931' },
  { name: 'Board', date: '1930', size: '184' },
  { name: 'Willis', date: '1974', size: '442', start: '1970' },
]);

test('state at a year: absent, building, standing, removed', () => {
  assert.deepEqual([1884, 1885, 1930, 1931].map((y) => stateAt(set[0], y)), ['absent', 'standing', 'standing', 'removed']);
  assert.deepEqual([1969, 1970, 1973, 1974].map((y) => stateAt(set[2], y)), ['absent', 'building', 'building', 'standing']);
});

test('text twin states the year, the count, removals and the tallest', () => {
  const opts = { unit: 'm', noun: 'buildings' };
  assert.equal(describe(set, 1974, opts), 'By 1974: 2 buildings standing, 1\u00a0removed; tallest Willis, 442\u00a0m');
  assert.equal(describe(set, 1885, opts), 'By 1885: 1 building standing; tallest Home, 55\u00a0m');
  assert.equal(describe(set, 1880, opts), 'By 1880: no buildings yet');
  assert.equal(describe(set, 1974, { unit: 'MB', noun: 'releases', shown: 2 }), 'By 1974: 2 releases standing, 1\u00a0removed; largest Willis, 442\u00a0MB. 2 of 3 drawn, the largest.');
});

const tr = (name, date, size, removed = '') => `<tr><th scope="row">${name}</th><td>${date}</td><td>${size}</td><td>${removed}</td></tr>`;
const CITY = `<skyline-years unit="m" noun="buildings" era="calendar" label="City"><table><thead><tr><th>Name</th><th>Year</th><th>Height (m)</th><th>Removed</th></tr></thead><tbody>
${tr('Home', 1885, 55, 1931)}${tr('Board', 1930, 184)}${tr('Kiosk', 1960, 0.5)}${tr('Willis', 1974, 442)}${tr('Aqua', 2009, 262)}</tbody></table></skyline-years>`;

const state = (page) => page.locator('skyline-years').evaluate((el) => {
  const ink = (i) => el.querySelector(`.skyline-years__building[data-i="${i}"]`);
  return {
    year: el.year, summary: el.querySelector('.skyline-years__summary').textContent, m_px: el.scale,
    states: [0, 1, 2, 3, 4].map((i) => ink(i).dataset.state),
    heights: [0, 1, 2, 3, 4].map((i) => ink(i).querySelector('.skyline-years__solid').getBBox().height),
    half: parseFloat(getComputedStyle(ink(3).querySelector('.skyline-years__mass')).strokeWidth) / 2,
    accent: [...el.querySelectorAll('.skyline-years__building[data-accent]')].map((g) => g.dataset.i),
  };
});

test('in the page: one scale, height is size, scrubbing does not rescale, removed leaves a footprint and its row', async () => {
  const { browser, page, errors } = await open('skyline-years', CITY);
  try {
    const all = await state(page);
    assert.equal(all.year, 2009);
    assert.deepEqual(all.states, ['removed', 'standing', 'standing', 'standing', 'standing']);
    assert.deepEqual(all.accent, ['4'], 'the latest');
    for (const [i, size] of [[1, 184], [2, 0.5], [3, 442], [4, 262]]) {
      const inked = all.heights[i] + all.half;
      assert.ok(Math.abs(inked - size * all.m_px) < 0.05 || (size === 0.5 && all.heights[i] <= 1), `${i}: ${inked} px for ${size * all.m_px}`);
    }
    await page.locator('input[type=range]').fill('1930');
    const then = await state(page);
    assert.equal(then.m_px, all.m_px);
    assert.equal(then.heights[1], all.heights[1]);
    assert.deepEqual(then.states, ['standing', 'standing', 'absent', 'absent', 'absent']);
    assert.equal(then.summary, 'By 1930: 2 buildings standing; tallest Board, 184\u00a0m');
    assert.equal(await page.locator('tbody tr').count(), 5);
    const hit = await page.locator('.skyline-years__hit[data-i="2"] rect').evaluate((r) => { const b = r.getBBox(); return { width: b.width, height: b.height }; });
    assert.ok(hit.width >= 12 && hit.height >= 12, `tiny item target ${hit.width} x ${hit.height}`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: buildings are one tab stop, arrows move by date, play stops at the last year', async () => {
  const { browser, page, errors } = await open('skyline-years', CITY);
  try {
    const active = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    assert.equal(await page.locator('.skyline-years__hit[tabindex="0"]').count(), 1);
    await page.locator('.skyline-years__hit[tabindex="0"]').focus();
    await page.keyboard.press('Home');
    assert.equal(await active(), 'Home, 1885, 55\u00a0m, removed 1931');
    await page.keyboard.press('ArrowRight');
    assert.equal(await active(), 'Board, 1930, 184\u00a0m, rank 3 of 4');
    await page.keyboard.press('End');
    assert.equal(await active(), 'Aqua, 2009, 262\u00a0m, rank 2 of 4');
    assert.deepEqual((await state(page)).accent, ['4']);
    await page.locator('input[type=range]').fill('2006');
    await page.locator('.skyline-years__play').click();
    await page.waitForFunction(() => !document.querySelector('skyline-years').timer, null, { timeout: 8000 });
    assert.equal((await state(page)).year, 2009);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('under reduced motion there is no play button and nothing rises', async () => {
  const { browser, page, errors } = await open('skyline-years', CITY, { reducedMotion: 'reduce' });
  try {
    assert.equal((await state(page)).year, 2009);
    assert.equal(await page.locator('.skyline-years__play').isVisible(), false);
    await page.locator('input[type=range]').fill('1900');
    await page.locator('input[type=range]').fill('1980');
    assert.equal(await page.locator('[data-rising]').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

const DEMO = new URL('demo.html', import.meta.url).href;
/* both demo data sets at one width, at rest and after scrubbing and focusing */
async function demo(width, check) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(DEMO);
    await page.waitForFunction(() => document.querySelectorAll('.skyline-years__building').length > 40);
    await page.evaluate(() => document.fonts.ready);
    await check(page);
  } finally { await browser.close(); }
}

test('in the demo at 1440 and 390: every building agrees with every drawn year mark, and no leaders are needed', async () => {
  for (const width of [1440, 390]) await demo(width, async (page) => {
    for (const set of await page.locator('skyline-years').evaluateAll((els) => els.map((e) => ({
      marks: [...e.querySelectorAll('.skyline-years__axis text')].map((t) => ({ year: Number(t.textContent), x: Number(t.getAttribute('x')) })),
      buildings: [...e.querySelectorAll('.skyline-years__building')].map((g) => { const b = g.querySelector('.skyline-years__mass').getBBox(); return { year: e.items[g.dataset.i].year, x: b.x + b.width / 2 }; }),
      leaders: e.querySelectorAll('.skyline-years__leader').length, note: e.querySelector('.skyline-years__note').textContent,
    })))) {
      assert.ok(set.marks.length >= 3, `${width}: ${set.marks.length} year marks`);
      for (const m of set.marks) for (const b of set.buildings) assert.ok(b.year < m.year ? b.x < m.x : b.x > m.x, `${width}: ${b.year} at ${b.x}, mark ${m.year} at ${m.x}`);
      assert.equal(set.leaders, 0);
      assert.match(set.note, /year scale is not even/);
    }
  });
});

const trespass = (page) => page.locator('skyline-years').evaluateAll((els) => els.flatMap((e) => {
  const out = [];
  const bodies = [...e.querySelectorAll('.skyline-years__building')].filter((g) => g.dataset.state !== 'absent')
    .map((g) => ({ i: g.dataset.i, b: g.querySelector(g.dataset.state === 'removed' ? '.skyline-years__foot' : '.skyline-years__mass').getBBox() }));
  const labels = [...e.querySelectorAll('.skyline-years__labels text')];
  for (const t of labels) {
    const a = t.getBBox();
    for (const { i, b } of bodies) if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) out.push(`${e.year}: "${t.textContent}" on ${e.items[i].name}`);
    if (a.y < 0 || a.x < 0 || a.x + a.width > e.drawing.clientWidth + 0.5) out.push(`${t.textContent} leaves the drawing`);
  }
  return labels.length ? out : ['no label'];
}));

test('in the demo at 1440 and 390: a label never sits on a building, scrubbing or focused', async () => {
  for (const width of [1440, 390]) await demo(width, async (page) => {
    const found = await trespass(page);
    for (const back of [1, 3, 6, 12, 30, 60]) {
      await page.locator('skyline-years').evaluateAll((els, back) => els.forEach((e) => { e.year = e.last - back; }), back);
      found.push(...(await trespass(page)));
    }
    await page.locator('skyline-years').evaluateAll((els) => els.forEach((e) => { e.year = e.last; }));
    for (const el of await page.locator('skyline-years').all()) {
      await el.locator('.skyline-years__hit[tabindex="0"]').focus();
      await page.keyboard.press('Home');
      for (let k = 0; k < 30; k++) { found.push(...(await trespass(page))); await page.keyboard.press('ArrowRight'); }
    }
    assert.deepEqual([...new Set(found)].slice(0, 5), [], `${width}`);
  });
});

test('in the demo at 390 windows and lines are thinned', async () => {
  await demo(390, async (page) => {
    const per = await page.locator('skyline-years').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('.skyline-years__detail, .skyline-years__opening')].reduce((n, p) => n + p.getAttribute('d').split('M').length - 1, 0) / e.shown.length));
    for (const n of per) assert.ok(n <= 6, `${n} strokes a building`);
  });
});

test('at 64 px a simpler skyline: few buildings, setbacks and a taper, gaps, no grid, height still the value', async () => {
  const { browser, page, errors } = await open('skyline-years', CITY.replace('<skyline-years', '<skyline-years style="width:64px"'));
  try {
    const got = await page.locator('skyline-years').evaluate((e) => ({
      lines: e.querySelectorAll('.skyline-years__detail, .skyline-years__opening, .skyline-years__profile, .skyline-years__water').length,
      scale: e.scale,
      drawn: [...e.querySelectorAll('.skyline-years__building:not([data-state="removed"])')].map((g) => {
        const path = g.querySelector('.skyline-years__mass'), b = path.getBBox();
        return { size: e.items[g.dataset.i].size, form: g.dataset.form, x: b.x, w: b.width, h: b.height, corners: path.getAttribute('d').split(/[ML]/).length - 1 };
      }).sort((a, b) => a.x - b.x),
    }));
    assert.equal(got.lines, 0);
    assert.ok(got.drawn.length >= 3 && got.drawn.length <= 7, `${got.drawn.length}`);
    for (const [i, b] of got.drawn.entries()) {
      assert.ok(b.w >= 4, `${b.form} is ${b.w} px wide`);
      assert.ok(Math.abs(b.h - b.size * got.scale) < 0.05, `${b.form}: ${b.h} px for ${b.size * got.scale}`);
      if (i) assert.ok(b.x - got.drawn[i - 1].x - got.drawn[i - 1].w >= 1 - 0.02, 'a gap before each');
    }
    assert.ok(got.drawn.find((b) => b.form === 'setback').corners >= 10, 'steps');
    assert.ok(got.drawn.some((b) => b.form === 'taper'));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

/* a page holding these rows as [name, date, size, removed, start] */
const cityOf = (rows, attrs = 'unit="m" noun="buildings" era="calendar" label="City"') => `<skyline-years ${attrs}><table><tbody>${rows
  .map(([name, date, size, removed = '', start]) => `<tr${start ? ` data-start="${start}"` : ''}><th scope="row">${name}</th><td>${date}</td><td>${size}</td><td>${removed}</td></tr>`).join('')}</tbody></table></skyline-years>`;
async function within(html, check, context) {
  const { browser, page, errors } = await open('skyline-years', html, context);
  try { await check(page, errors, page.locator('skyline-years')); } finally { await browser.close(); }
}
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))));

test('long names and large values stay inside the element; the readout and table keep the full name', async () => {
  const spaced = 'Regional Water Infrastructure Resilience and Modernisation Programme for Smaller Rural Utilities 2024', solid = 'x'.repeat(100);
  for (const name of [spaced, solid]) await within(cityOf([['Seed', '2019', '40,000'], [name, '2023', '2,500,000']], 'unit="USD" noun="grants" label="Grants" style="width:374px"'), async (page, errors, host) => {
    await host.evaluate((el) => el.querySelector('.skyline-years__hit[data-i="1"]').focus());
    const got = await host.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return {
        out: [...el.querySelectorAll('svg text')].map((t) => [t.textContent, t.getBoundingClientRect()]).filter(([, b]) => b.left < box.left - 0.5 || b.right > box.right + 0.5).map(([t]) => t),
        label: [...el.querySelectorAll('.skyline-years__labels tspan.skyline-years__name')].map((t) => t.textContent),
        readout: el.querySelector('.skyline-years__readout').textContent, table: el.querySelector('tbody').textContent,
        over: el.scrollWidth - el.clientWidth,
      };
    });
    assert.deepEqual(got.out, []);
    assert.ok(got.label.some((t) => t.endsWith('…') && name.startsWith(t.slice(0, -1).trimEnd()) && t.length > 10), `${got.label}`);
    assert.ok(got.readout.startsWith(name) && got.table.includes(name));
    assert.ok(got.over <= 0, `overflows by ${got.over}`);
    assert.deepEqual(errors, []);
  });
});

test('the axis covers the slider range: a removal or data-start outside the build years moves the playhead', async () => {
  const cases = [[[['Old', '1900', '50', '2030'], ['New', '1910', '80']], [1910, 1950, 2000, 2029, 2030]], [[['Late', '1974', '442', '', '1900'], ['Later', '1980', '100']], [1900, 1930, 1960, 1973, 1980]]];
  for (const [rows, years] of cases) await within(cityOf(rows), async (page, errors, host) => {
    const got = await host.evaluate((el, years) => ({
      heads: years.map((y) => { el.year = y; return el.querySelector('.skyline-years__playhead').transform.baseVal[0].matrix.e; }),
      marks: [...el.querySelectorAll('.skyline-years__axis text')].map((t) => Number(t.textContent)),
      W: el.width_px,
    }), years);
    for (let i = 1; i < years.length; i++) assert.ok(got.heads[i] > got.heads[i - 1] + 1, `${years}: ${got.heads}`);
    assert.ok(got.heads[0] >= 0 && got.heads.at(-1) <= got.W, `${got.heads} in ${got.W}`);
    assert.ok(got.marks.some((v) => v > years[1] - 30 && v < years.at(-1) - 20), `marks ${got.marks}`);
    assert.deepEqual(errors, []);
  });
});

const shownYear = (host) => host.evaluate((el) => [el.year, Number(el.querySelector('input[type=range]').value), el.querySelector('output').textContent, el.querySelector('.skyline-years__summary').textContent.slice(0, 7)]);

test('the year attribute follows the setter: rounded and checked from the start, and removed means the last year', async () => {
  await within(CITY.replace('<skyline-years', '<skyline-years year="1995.5"'), async (page, errors, host) => {
    assert.deepEqual(await shownYear(host), [1996, 1996, '1996', 'By 1996']);
    await host.evaluate((el) => el.removeAttribute('year'));
    assert.deepEqual(await shownYear(host), [2009, 2009, '2009', 'By 2009']);
    assert.deepEqual(errors, []);
  });
  await within(CITY.replace('<skyline-years', '<skyline-years year="abc"'), async (page, errors, host) => {
    await frames(page);
    assert.deepEqual(await shownYear(host), [2009, 2009, '2009', 'By 2009']);
    assert.match(errors.join(), /year "abc" is not a number/);
  });
});

test('live regions: the summary is polite from the start and quiet only while playing; the year output never announces', async () => {
  await within(CITY, async (page, errors, host) => {
    const live = () => host.evaluate((el) => [el.querySelector('.skyline-years__summary').getAttribute('aria-live'), el.querySelector('output').getAttribute('aria-live')]);
    assert.deepEqual(await live(), ['polite', 'off']);
    // the jump back to the first year on pressing Play is already quiet
    const atReset = await host.evaluate((el) => new Promise((done) => {
      const summary = el.querySelector('.skyline-years__summary');
      const show = el.show.bind(el);
      el.show = (rising) => { done(summary.getAttribute('aria-live')); show(rising); };
      el.play();
    }));
    assert.equal(atReset, null);
    await host.evaluate((el) => el.stop());
    assert.deepEqual(await live(), ['polite', 'off']);
    assert.deepEqual(errors, []);
  });
});

test('a re-render keeps keyboard focus on the same building: theme, width, label and unit', async () => {
  await within(CITY, async (page, errors, host) => {
    await page.locator('.skyline-years__hit[tabindex="0"]').focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    const active = () => page.evaluate(() => { const a = document.activeElement; return a.classList.contains('skyline-years__hit') ? a.dataset.i : a.tagName; });
    assert.equal(await active(), '1');
    for (const [what, change] of [['theme', () => { document.documentElement.dataset.theme = 'nocturne'; }], ['width', () => { document.body.style.width = '500px'; }],
      ['label', (el) => el.setAttribute('label', 'Town')], ['unit', (el) => el.setAttribute('unit', 'ft')]]) {
      await host.evaluate((el) => { el.old = el.querySelector('svg').firstElementChild; });
      await host.evaluate(change);
      await page.waitForFunction(() => { const el = document.querySelector('skyline-years'); return !el.old.isConnected; });
      assert.equal(await active(), '1', what);
    }
    assert.deepEqual(errors, []);
  });
});

test('too many items in one year is said in the element, and a wider element recovers', async () => {
  const rows = Array.from({ length: 90 }, (_, i) => [`r${i}`, '2024', String(10 + i)]);
  await within(cityOf(rows, 'noun="releases" label="Releases" style="width:300px"'), async (page, errors, host) => {
    const summary = page.locator('.skyline-years__summary');
    assert.equal(await summary.isVisible(), true);
    assert.equal(await summary.textContent(), '90 items in 2024 need a wider element');
    assert.match(await host.evaluate((el) => el.describe()), /need a wider element/);
    assert.equal(await page.locator('input[type=range]').isVisible(), false);
    await host.evaluate((el) => { el.year = 2024; el.style.width = '600px'; });
    await page.waitForFunction(() => document.querySelectorAll('.skyline-years__building').length === 90);
    assert.match(await summary.textContent(), /^By 2024: 90 releases standing/);
    assert.equal(await page.locator('input[type=range]').isVisible(), true);
    await host.evaluate((el) => { el.style.width = '300px'; });
    await page.waitForFunction(() => document.querySelector('skyline-years').hasAttribute('data-error'));
    assert.equal(await page.locator('.skyline-years__building').count(), 0);
    assert.ok(errors.length >= 1 && errors.every((m) => /need a wider element/.test(m)), `${errors}`);
  });
});

const local = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('the functions the header and README list all exist', () => {
  for (const text of [local('skyline-years.js').split('(function')[0], local('README.md')]) {
    const list = /`?skylineYears\.parse[^\n]*? (?:are pure|work without)/.exec(text)[0];
    const names = [...list.matchAll(/\.(\w+)/g)].map((m) => m[1]);
    assert.ok(names.length >= 8);
    for (const name of names) assert.equal(typeof globalThis.skylineYears[name], 'function', name);
  }
});

test('Chase Tower 265 m is the list page standard height, not its roof, https://en.wikipedia.org/wiki/Chase_Tower_(Chicago)', () => {
  assert.match(local('demo.html'), /Chase Tower<\/th><td>1969<\/td><td>265<\/td><td><\/td><td>stated<\/td>/);
});

test('labels are measured again when web fonts finish loading', async () => {
  await within(CITY, async (page, errors) => {
    const xs = await page.evaluate(() => {
      const at = () => [...document.querySelectorAll('.skyline-years__labels tspan.skyline-years__name')].find((t) => t.textContent === 'Aqua').getAttribute('x');
      const before = at(), real = SVGTextContentElement.prototype.getComputedTextLength;
      // the font that arrives is wider than the fallback that was measured
      SVGTextContentElement.prototype.getComputedTextLength = function () { return real.call(this) * 3; };
      document.fonts.dispatchEvent(new Event('loadingdone'));
      return [before, at()];
    });
    assert.notEqual(xs[1], xs[0]);
    assert.deepEqual(errors, []);
  });
});

/* how many times a change of theme redraws the element */
const redraws = (page) => page.evaluate(async () => {
  const el = window.kept ?? document.querySelector('skyline-years'), real = el.render;
  let n = 0;
  el.render = () => { n += 1; real.call(el); };
  document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'riso' ? 'paper' : 'riso';
  await new Promise((done) => setTimeout(done, 50));
  delete el.render;
  return n;
});

test('moved while the document is still loading, it subscribes once', async () => {
  const scripts = ['../../../foundations/assets/atelier.js', '../../assets/facade.js', 'skyline-years.js'].map((f) => `<script>${local(f)}</script>`).join('');
  const { browser, page, errors } = await open('skyline-years', '');
  try {
    const fresh = await (await browser.newContext()).newPage();
    fresh.on('pageerror', (e) => errors.push(e.message));
    await fresh.setContent(`${scripts}<body style="width:640px">${CITY}<script>document.body.append(document.querySelector('skyline-years'));</script>`);
    await fresh.waitForFunction(() => document.querySelectorAll('.skyline-years__building').length === 5);
    assert.equal(await redraws(fresh), 1);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a year set before the element is defined is kept', async () => {
  const { browser, page, errors } = await open('skyline-years', '');
  try {
    const fresh = await (await browser.newContext()).newPage();
    fresh.on('pageerror', (e) => errors.push(e.message));
    await fresh.setContent(`<body style="width:640px">${CITY}`);
    await fresh.evaluate(() => { document.querySelector('skyline-years').year = 1930; });
    for (const f of ['../../assets/facade.js', 'skyline-years.js']) await fresh.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    assert.deepEqual(await shownYear(fresh.locator('skyline-years')), [1930, 1930, '1930', 'By 1930']);
    await fresh.locator('input[type=range]').fill('1974');
    assert.deepEqual(await shownYear(fresh.locator('skyline-years')), [1974, 1974, '1974', 'By 1974']);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('removed from the page: play stops and nothing redraws it', async () => {
  await within(CITY, async (page, errors, host) => {
    await host.evaluate((el) => { window.kept = el; el.year = 1885; el.play(); el.remove(); });
    assert.equal(await page.evaluate(() => kept.timer), null);
    await page.evaluate(() => { window.n = 0; kept.render = () => { n += 1; }; });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await frames(page);
    assert.equal(await page.evaluate(() => n), 0, 'media query');
    await page.evaluate(() => { delete kept.render; });
    assert.equal(await redraws(page), 0, 'theme');
    assert.deepEqual(errors, []);
  });
});

test('a change of theme redraws it, once', async () => {
  await within(CITY, async (page, errors) => {
    assert.equal(await redraws(page), 1);
    assert.deepEqual(errors, []);
  });
});

test('put back after removal, it listens again: theme, motion setting and hidden tab', async () => {
  await within(CITY, async (page, errors, host) => {
    await host.evaluate((el) => { el.remove(); document.body.append(el); });
    assert.equal(await redraws(page), 1, 'theme');
    await host.evaluate((el) => { window.n = 0; const real = el.render; el.render = () => { n += 1; real.call(el); }; });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => n === 1, null, { timeout: 2000 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await host.evaluate((el) => {
      el.year = 1885;
      el.play();
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(await host.evaluate((el) => el.timer), null);
    assert.deepEqual(errors, []);
  });
});

const releases = (attrs, sizes, removed = '') => `<skyline-years unit="lines" noun="releases" ${attrs}><table><tbody>${sizes.map((s, i) => `<tr><th scope="row">v${i}</th><td>${2015 + i}</td><td>${s}</td><td>${i ? '' : removed}</td></tr>`).join('')}</tbody></table></skyline-years>`;

test('removed="withdrawn" is the word in the sentence and on the building; without it the word is removed', async () => {
  for (const [attrs, word] of [['removed="withdrawn"', 'withdrawn'], ['', 'removed']]) {
    await within(releases(attrs, [10, 20, 30], '2016'), async (page, errors, host) => {
      const said = await host.evaluate((el) => [el.describe(), el.querySelector('.skyline-years__hit[data-i="0"]').getAttribute('aria-label')]);
      assert.equal(said[0], `By 2017: 2 releases standing, 1\u00a0${word}; largest v2, 30\u00a0lines`);
      assert.match(said[1], new RegExp(`, ${word} 2016$`));
      assert.deepEqual(errors, []);
    });
  }
});

test('Play gives a short history time to be seen: 12 years take 8 to 12 s, one pair of years no more than a second', async () => {
  for (const [years, least_ms, most_ms] of [[12, 8000, 12000], [2, 500, 1100]]) {
    await within(releases('', Array(years).fill(10)), async (page, errors, host) => {
      await page.clock.install();
      await host.evaluate((el) => el.play());
      await page.clock.runFor(least_ms);
      assert.ok(await host.evaluate((el) => el.year < el.last), `${years} years were over in ${least_ms} ms`);
      await page.clock.runFor(most_ms - least_ms);
      assert.ok(await host.evaluate((el) => el.year === el.last), `${years} years were not over in ${most_ms} ms`);
      assert.deepEqual(errors, []);
    });
  }
});

test('the scale marks at least two heights above the ground, whatever the largest value', async () => {
  for (const [largest, marks] of [[87200, ['0', '20,000', '40,000', '60,000', '80,000']], [442, ['0', '200', '400']], [132, ['0', '50', '100']]]) {
    await within(releases('', [10, largest]), async (page, errors, host) => {
      const drawn = await host.evaluate((el) => [...el.querySelectorAll('.skyline-years__scale text')].map((t) => t.textContent).filter((t) => t !== 'lines'));
      assert.deepEqual(drawn, marks);
      assert.deepEqual(errors, []);
    });
  }
});

test('labels are measured again when a stylesheet that sets the type arrives after the drawing', async () => {
  await within(CITY, async (page, errors, host) => {
    const xs = () => host.evaluate((el) => [...el.querySelectorAll('.skyline-years__name')].map((n) => n.getAttribute('x')));
    const early = await xs();
    await page.evaluate(() => new Promise((done) => {
      const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'data:text/css,skyline-years{--font-body:monospace;--font-display:monospace;--font-mono:monospace;--text-xs:22px}' });
      link.onload = () => requestAnimationFrame(() => setTimeout(done));
      document.head.append(link);
    }));
    const late = await xs();
    await host.evaluate((el) => el.render());
    assert.deepEqual(late, await xs());
    assert.notDeepEqual(late, early);
    assert.deepEqual(errors, []);
  });
});
