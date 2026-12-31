// Run: node --test plugin/skills/craft/pieces/load-line/load-line.browser.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

async function open(run, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, ...options });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
    await page.goto(new URL('demo.html', import.meta.url).href);
    await page.waitForSelector('#ship .load-line__sea');
    await run(page, errors);
  } finally { await page.close(); }
}
const set = (page, attrs) => page.evaluate((a) => { for (const [k, v] of Object.entries(a)) v === null ? ship.removeAttribute(k) : ship.setAttribute(k, v); }, attrs);
const seaTop = (page) => page.evaluate(() => new DOMMatrix(document.querySelector('#ship .load-line__sea').style.transform).f);

test('a new value moves the same sea: more load, higher water, and the words agree', () => open(async (page, errors) => {
  await page.evaluate(() => { window.kept = document.querySelector('#ship .load-line__sea'); });
  await set(page, { value: '1500' }); const low = await seaTop(page);
  await set(page, { value: '4200' }); const high = await seaTop(page);
  assert.ok(high < low - 50, `${high} against ${low}`);
  assert.equal(await page.evaluate(() => window.kept === document.querySelector('#ship .load-line__sea')), true);
  const { shown, label } = await page.evaluate(() => ({ shown: ship.querySelector('.load-line__status').textContent, label: ship.querySelector('svg').getAttribute('aria-label') }));
  assert.equal(shown, '700\u00a0pallets over the Quarter end limit');
  assert.ok(label.includes(shown));
  assert.deepEqual(errors, []);
}));

test('the season decides: the same load is over one limit and under another', () => open(async (page) => {
  assert.equal(await page.evaluate(() => ship.hasAttribute('data-over')), true);
  await page.selectOption('#season', 'Holiday peak');
  assert.equal(await page.evaluate(() => ship.hasAttribute('data-over')), false);
  assert.deepEqual(await page.evaluate(() => [...ship.querySelectorAll('[data-now]')].map((e) => e.firstChild.textContent)), ['Holiday peak']);
}));

test('no reading leaves her dry; a bad one empties the element, and a good one brings it back', () => open(async (page, errors) => {
  await set(page, { value: null });
  assert.equal(await page.evaluate(() => getComputedStyle(ship.querySelector('.load-line__sea')).display), 'none');
  assert.equal(await page.evaluate(() => ship.querySelector('.load-line__reading').textContent), 'No reading');
  await set(page, { value: 'lots' });
  assert.equal(await page.evaluate(() => ship.childElementCount), 0);
  assert.match(errors.at(-1), /value must be a number/);
  await set(page, { value: '3000' });
  assert.equal(await page.evaluate(() => ship.querySelectorAll('.load-line__sea').length), 1);
}));

test('labels stay inside the element and apart from each other, and numerals clear of the bow marks, at every width', () => open(async (page) => {
  await set(page, { limits: '[["Normal weeks",4000],["Quarter end",3950],["Holiday peak",4050],["Audit",4100]]', now: 'Quarter end' });
  for (const width of [300, 342, 480, 640, 944]) {
    const bad = await page.evaluate(async (w) => {
      ship.style.width = `${w}px`;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const box = ship.getBoundingClientRect(), b = [...ship.querySelectorAll('.load-line__label')].map((e) => e.getBoundingClientRect()).sort((p, q) => p.top - q.top);
      const ring = ship.querySelector('.load-line__ring').getBoundingClientRect();
      return { n: b.length, out: b.filter((r) => r.right > box.right + 0.5 || r.left < box.left).length, hit: b.filter((r, i) => i && r.top < b[i - 1].bottom - 0.5).length,
        numerals: [...ship.querySelectorAll('.load-line__numeral')].filter((t) => { const r = t.getBoundingClientRect(); return r.left < box.left || r.right > ring.left; }).length };
    }, width);
    assert.deepEqual(bad, { n: 4, out: 0, hit: 0, numerals: 0 }, `at ${width}`);
  }
}));

test('a scaled ancestor does not change the drawing', () => open(async (page) => {
  const box = () => page.evaluate(() => ship.querySelector('svg').getAttribute('viewBox'));
  const plain = await box();
  await page.evaluate(() => { ship.parentElement.style.transform = 'scale(0.5)'; });
  await set(page, { note: 'Redrawn.' });
  assert.equal(await box(), plain);
}));

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const over = (page) => page.evaluate(() => { const right = ship.getBoundingClientRect().right; return Math.max(0, ...[...ship.querySelectorAll('p, .load-line__label span')].map((e) => Math.round(e.getBoundingClientRect().right - right))); });

test('changed or put back while hidden, it is drawn when it is shown, and later values still move it', () => open(async (page, errors) => {
  await page.evaluate(() => { ship.parentElement.style.display = 'none'; });
  await frames(page);
  await set(page, { max: '6000' }); await set(page, { value: '2000' });
  await page.evaluate(() => { const home = ship.parentElement; ship.remove(); home.append(ship); });
  await set(page, { value: '2500' });
  await page.evaluate(() => { ship.parentElement.style.display = ''; });
  await page.waitForSelector('#ship .load-line__sea', { timeout: 5000 });
  const was = await seaTop(page); await set(page, { value: '4000' });
  assert.ok(await seaTop(page) < was);
  assert.deepEqual(errors, []);
}));

test('long names wrap and never squeeze the ship away', () => open(async (page, errors) => {
  for (const [width, length] of [[342, 45], [952, 120]]) {
    const name = 'Contracted overflow capacity across regions '.repeat(3).slice(0, length).trim();
    await page.evaluate((w) => { ship.style.width = `${w}px`; }, width);
    await set(page, { now: null }); await set(page, { limits: JSON.stringify([[name, 4000], ['x'.repeat(length), 3500], ['Peak', 4500]]) });
    await frames(page);
    const r = await page.evaluate(() => +ship.querySelector('.load-line__ring').getAttribute('r'));
    assert.ok(r > 10, `ring ${r} at ${width}`);
    assert.equal(await over(page), 0, `at ${width}`);
    const gaps = await page.evaluate(() => { const b = [...ship.querySelectorAll('.load-line__label')].map((e) => e.getBoundingClientRect()).sort((p, q) => p.top - q.top); return b.slice(1).map((q, i) => q.top - b[i].bottom); });
    assert.ok(gaps.every((g) => g >= -0.5), `${gaps}`);
  }
  assert.deepEqual(errors, []);
}));

test('a long reading stays inside a tile', () => open(async (page) => {
  await page.evaluate(() => { ship.style.width = '200px'; });
  await set(page, { now: null }); await set(page, { unit: 'requests/month', max: '100000000', limits: '[["Plan",80000000]]', value: '87654321' });
  await frames(page);
  assert.equal(await over(page), 0);
}));

test('numerals that would run into the faded end are left out, never cut', () => open(async (page) => {
  await set(page, { now: null }); await set(page, { max: '1000100', min: '1000000', limits: '[["Plan",1000080]]', value: '1000050' });
  for (const width of [600, 640, 944]) {
    await page.evaluate((w) => { ship.style.width = `${w}px`; }, width); await frames(page);
    const cut = await page.evaluate(() => { const left = ship.getBoundingClientRect().left; const S = +ship.querySelector('mask rect, svg').getAttribute('width'); return [...ship.querySelectorAll('.load-line__numeral')].filter((t) => t.getBoundingClientRect().left - left < S * 0.06).length; });
    assert.equal(cut, 0, `at ${width}`);
  }
}));

test('type that changes size at the same width is laid out again', () => open(async (page) => {
  await page.evaluate(() => { ship.style.setProperty('--text-xs', '1.4rem'); });
  await frames(page); await frames(page);
  assert.equal(await over(page), 0);
}));

test('the pointer follows the limit in force, and labels are not read twice', () => open(async (page) => {
  const gap = () => page.evaluate(() => { const l = ship.querySelector('[data-now]').getBoundingClientRect(), y = new DOMMatrix(ship.querySelector('.load-line__pointer').style.transform).f + ship.querySelector('svg').getBoundingClientRect().top; return Math.abs(y - (l.top + l.bottom) / 2); });
  assert.ok(await gap() < 1);
  await set(page, { now: 'Holiday peak' });
  assert.ok(await gap() < 1);
  assert.equal(await page.evaluate(() => [...ship.querySelectorAll('.load-line__label')].every((l) => l.getAttribute('aria-hidden') === 'true')), true);
}));

test('a fresh drawing has the water at its level at once; only a new value moves it', () => open(async (page) => {
  const moving = () => page.evaluate(() => ship.querySelector('.load-line__sea').getAnimations().length);
  await page.evaluate(() => { ship.style.width = '700px'; });
  await frames(page);
  assert.equal(await moving(), 0);
  await set(page, { value: '1000' });
  assert.equal(await moving(), 1);
}));

test('taken out, it stops watching its size', () => open(async (page) => {
  const stopped = await page.evaluate(() => { const real = ResizeObserver.prototype.disconnect; let n = 0; ResizeObserver.prototype.disconnect = function () { n++; return real.call(this); }; ship.remove(); ResizeObserver.prototype.disconnect = real; return n; });
  assert.equal(stopped, 1);
}));

test('it can be taken out and put back', () => open(async (page, errors) => {
  await page.evaluate(() => { const home = ship.parentElement; ship.remove(); ship.setAttribute('value', '1000'); home.append(ship); });
  assert.match(await page.evaluate(() => ship.querySelector('svg').getAttribute('aria-label')), /1,000 of 5,000/);
  assert.deepEqual(errors, []);
}));

test('reduced motion: the water is at its new level at once', () => open(async (page) => {
  assert.equal(await page.evaluate(() => parseFloat(getComputedStyle(ship.querySelector('.load-line__sea')).transitionDuration)), 0);
}, { reducedMotion: 'reduce' }));

test('forced colours: a value under its limit has no visible rule under its words', () => open(async (page) => {
  await set(page, { value: '1000' });
  const [rule, ground] = await page.evaluate(() => { const c = getComputedStyle(ship.querySelector('.load-line__status')); const p = document.body.appendChild(document.createElement('i')); p.style.color = 'Canvas'; return [c.borderBottomColor, getComputedStyle(p).color]; });
  assert.equal(rule, ground);
}, { forcedColors: 'active' }));
