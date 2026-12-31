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
