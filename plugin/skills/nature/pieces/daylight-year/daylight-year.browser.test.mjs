// What a reader does with a <daylight-year>: keys, attribute changes, themes, narrow screens, forced colours.
// Run: node --test plugin/skills/nature/pieces/daylight-year/daylight-year.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

const OSLO = { name: 'Oslo', latitude: '59.91', longitude: '10.75', zone: 'Europe/Oslo', year: '2026', date: '2026-10-14' };
const SHIFT = '[{"label":"Early shift","from":"07:00","to":"15:00"}]';
const STATION = { name: 'Station at 70° north', latitude: '70', longitude: '19', zone: 'Europe/Oslo', year: '2026', date: '2026-09-30',
  events: '[{"label":"Sampling","from":"22:00","start":"2026-05-01","end":"2026-09-30"},{"label":"Supply flight","date":"2026-11-18","at":"14:30"}]' };

/* the demo page, emptied, with one element of the test's own */
async function open(t, attrs = { ...OSLO, events: SHIFT }, options = {}) {
  const page = await browser.newPage({ viewport: { width: 900, height: 800 }, ...options });
  t.after(() => page.close());
  await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
  const demo = new URL('demo.html', import.meta.url);
  await page.route(demo.href, (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(demo, 'utf8').replace(/<body[\s\S]*<\/body>/, '<body></body>') }));
  await page.addInitScript(() => { /* which elements are still being watched */
    const Real = window.ResizeObserver;
    window.watched = new Set();
    window.ResizeObserver = class extends Real {
      observe(el) { this.el = el; window.watched.add(this); super.observe(el); }
      disconnect() { window.watched.delete(this); super.disconnect(); }
    };
  });
  await page.goto(demo.href);
  await page.evaluate((attrs) => {
    const el = document.createElement('daylight-year');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.body.append(el);
  }, attrs);
  return page;
}
const slider = (page) => page.locator('daylight-year [role=slider]');
const day = async (page) => +(await slider(page).getAttribute('aria-valuenow'));
const theme = (page, name) => page.evaluate(async (name) => {
  document.documentElement.dataset.theme = name;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}, name);

test('the keys move the day, a day, thirty or to an end', async (t) => {
  const page = await open(t);
  const rest = await day(page);
  assert.equal(rest, 287, '14 October');
  for (const [key, want] of [['ArrowRight', 288], ['ArrowUp', 289], ['ArrowLeft', 288], ['ArrowDown', 287], ['PageUp', 317], ['PageDown', 287], ['Home', 1], ['End', 365]]) {
    await slider(page).press(key);
    assert.equal(await day(page), want, key);
  }
  assert.match(await page.locator('.daylight-year__when').textContent(), /^31\u00a0December$/);
});

test('a key with Alt, Control or Command is left to the browser', async (t) => {
  const page = await open(t);
  const taken = await slider(page).evaluate((el) => ['altKey', 'ctrlKey', 'metaKey'].flatMap((mod) => ['ArrowLeft', 'ArrowRight', 'Home', 'End'].map((key) => {
    const e = new KeyboardEvent('keydown', { key, [mod]: true, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e.defaultPrevented || el.getAttribute('aria-valuenow') !== '287' ? `${mod} ${key}` : null;
  })).filter(Boolean));
  assert.deepEqual(taken, []);
});

test('the bands are drawn where the sun puts them (USNO: Oslo)', async (t) => {
  const page = await open(t, OSLO);
  const at = await page.locator('daylight-year').evaluate((el) => {
    const svg = el.querySelector('svg');
    return [[171, 12], [354, 12], [354, 8.75], [354, 17], [354, 0.5]].map(([i, h]) => {
      const p = new DOMPoint(el.X(i + 0.5), el.Y(h));
      return ['day', 'civil', 'nautical', 'astronomical'].find((k) => svg.querySelector(`.daylight-year__band--${k}`).isPointInFill(p)) ?? 'night';
    });
  });
  assert.deepEqual(at, ['day', 'day', 'civil', 'nautical', 'night']);
});

test('the table gives the 15th of each month (USNO: Oslo, 15 June 2026)', async (t) => {
  const page = await open(t);
  const cells = await page.locator('.daylight-year__table tbody tr').nth(5).locator('th, td').allTextContents();
  assert.equal(cells[0], '15 June');
  const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
  ['02:14', '03:54', '22:41', '00:21'].forEach((want, i) => assert.ok(Math.abs(mins(cells[i + 1]) - mins(want)) <= 6, `${cells[i + 1]} for ${want}`));
});

test('the sentence under the plot says the chosen day\'s light', async (t) => {
  const page = await open(t);
  await slider(page).press('Home');
  for (let i = 0; i < 5; i++) await slider(page).press('PageUp');
  for (let i = 0; i < 21; i++) await slider(page).press('ArrowRight');
  assert.match(await page.locator('.daylight-year__events li').textContent(), /On 21\u00a0June: daylight\.$/);
});

test('each clock change is named with its direction: forward in March, back in October', async (t) => {
  const page = await open(t);
  assert.deepEqual(await page.locator('.daylight-year__clocks text').allTextContents(), ['Clocks +1\u00a0h', 'Clocks \u22121\u00a0h']);
});

test('a changed attribute redraws, and keeps the focus and the chosen day', async (t) => {
  const page = await open(t);
  await slider(page).focus();
  await slider(page).press('PageUp');
  const read = () => page.evaluate(() => ({ focus: document.activeElement.getAttribute('role'), text: document.querySelector('[role=slider]').getAttribute('aria-valuetext') }));
  const set = (k, v) => page.locator('daylight-year').evaluate((el, [k, v]) => el.setAttribute(k, v), [k, v]);
  const before = await read();
  await set('latitude', '65');
  const after = await read();
  assert.equal(after.focus, 'slider');
  assert.match(after.text, /^Oslo, 13\u00a0November/);
  assert.notEqual(after.text, before.text);
  await set('date', '2026-03-01');
  assert.match((await read()).text, /^Oslo, 13\u00a0November/, 'the chosen day outlives a new today');
  await set('year', '2027');
  assert.equal(await day(page), 1, 'a year without that date, or today, rests on 1 January');
});

test('a removed element stops watching, and comes back as one', async (t) => {
  const page = await open(t);
  const counts = await page.evaluate(() => {
    const el = document.querySelector('daylight-year');
    el.remove();
    el.setAttribute('note', 'Away.');
    const gone = window.watched.size;
    document.body.append(el);
    return [gone, window.watched.size, el.querySelectorAll('[role=slider]').length];
  });
  assert.deepEqual(counts, [0, 1, 1]);
});

for (const [width, name, attrs] of [[320, 'phosphor', STATION], [360, 'paper', STATION], [320, 'phosphor', { ...OSLO, date: '2026-09-30', events: SHIFT }]]) {
  test(`choosing a day moves nothing: ${attrs.name} at ${width} in ${name}`, async (t) => {
    const page = await open(t, attrs, { viewport: { width, height: 800 } });
    await theme(page, name);
    const seen = async () => page.locator('daylight-year').evaluate((el) => {
      const s = el.querySelector('[role=slider]');
      const press = (key) => s.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      const boxes = new Set();
      press('Home');
      for (let i = 0; i < 365; i++, press('ArrowRight')) boxes.add(`${s.getBoundingClientRect().top - el.getBoundingClientRect().top} ${el.getBoundingClientRect().height}`);
      return [...boxes];
    });
    const first = await seen();
    assert.equal(first.length, 1, `plot top and height: ${first.join(' | ')}`);
    await page.setViewportSize({ width: width + 70, height: 800 });
    await page.waitForFunction(() => document.querySelector('daylight-year').width === document.querySelector('[role=slider]').clientWidth);
    const wider = await seen();
    assert.equal(wider.length, 1, `after a resize: ${wider.join(' | ')}`);
  });
}

test('on every dark theme a label on the plot is plain text at 4.5:1 against what is behind it', async (t) => {
  const page = await open(t, STATION);
  const themes = await page.evaluate(() => ['paper', 'phosphor', 'blueprint', 'riso', 'swiss', 'nocturne', 'eink', 'museum', 'almanac', 'kinari', 'broadsheet', 'brutalist', 'fineliner', 'maison', 'crayon', 'affiche']);
  let dark = 0;
  for (const name of themes) for (const width of [900, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await theme(page, name);
    const found = await page.locator('daylight-year').evaluate((el) => {
      el.draw();
      if (!el.hasAttribute('data-dark')) return null;
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const lum = (colour) => {
        c.fillStyle = colour; c.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const svg = el.querySelector('svg'), s = el.querySelector('[role=slider]'), poor = [];
      const press = (key) => s.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      const bands = ['day', 'civil', 'nautical', 'astronomical', 'night'].map((k) => svg.querySelector(`.daylight-year__band--${k}`));
      press('Home');
      for (let i = 0; i < 365; i += 5) {
        for (const text of svg.querySelectorAll('.daylight-year__tags text')) {
          const style = getComputedStyle(text), box = text.getBBox();
          if (style.stroke !== 'none') { poor.push(`${text.textContent}: outlined`); continue; }
          /* no outline to cover it, so today's line has to stop at the label */
          const today = svg.querySelector('.daylight-year__today');
          if (today) for (let b = 0.3; b < 0.8; b += 0.2) {
            const p = today.getBBox(), x = p.x, y = box.y + b * box.height;
            if (x > box.x && x < box.x + box.width && today.getAttribute('d').match(/M[^M]+/g).some((s) => { const [, top, bottom] = s.match(/[\d.]+/g).map(Number); return y > top && y < bottom; })) poor.push(`${text.textContent}: today's line through it, day ${i}`);
          }
          const chip = text.previousElementSibling?.matches('.daylight-year__chip') ? text.previousElementSibling : null;
          for (let a = 0; a <= 8; a++) for (const b of [0.3, 0.5, 0.7]) {
            const p = new DOMPoint(box.x + 1 + (a / 8) * (box.width - 2), box.y + b * box.height);
            const behind = chip ?? bands.find((band) => band.isPointInFill(p)) ?? bands.at(-1);
            const [hi, lo] = [lum(style.fill), lum(getComputedStyle(behind).fill)].sort((x, y) => y - x);
            if ((hi + 0.05) / (lo + 0.05) < 4.5) poor.push(`${text.textContent} on ${behind.getAttribute('class')}: ${((hi + 0.05) / (lo + 0.05)).toFixed(2)}, day ${i}`);
          }
        }
        for (let k = 0; k < 5; k++) press('ArrowRight');
      }
      return poor.slice(0, 4);
    });
    if (found === null) continue;
    dark++;
    assert.deepEqual(found, [], `${name} at ${width}`);
  }
  assert.ok(dark >= 6, `only ${dark} dark renders`);
});

for (const colorScheme of ['light', 'dark']) {
  test(`forced colours, ${colorScheme}: night is never lighter than day, and the day and civil keys differ`, async (t) => {
    const page = await open(t, { ...OSLO, events: SHIFT }, { viewport: { width: 390, height: 800 }, forcedColors: 'active', colorScheme });
    const got = await page.locator('daylight-year').evaluate((el) => {
      const lum = (c) => c.match(/[\d.]+/g).slice(0, 3).reduce((s, v, i) => s + v * [0.21, 0.72, 0.07][i], 0);
      const fill = (k) => lum(getComputedStyle(el.querySelector(`.daylight-year__band--${k}`)).fill);
      const key = (k) => { const s = getComputedStyle(el.querySelector(`.daylight-year__swatch--${k}`)); return [s.backgroundColor, s.borderTop, s.borderBottom].join(); };
      return { bands: ['day', 'civil', 'nautical', 'astronomical', 'night'].map(fill), day: key('day'), civil: key('civil') };
    });
    got.bands.forEach((v, i) => i && assert.ok(v <= got.bands[i - 1], `bands, day first: ${got.bands}`));
    assert.ok(got.bands[0] > got.bands[4], `${got.bands}`);
    assert.notEqual(got.day, got.civil);
  });
}
