// Run: node --test plugin/skills/dataviz/pieces/size-compare/size-compare.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import './size-compare.js';
const { fit } = globalThis.sizeCompare;

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('worked example: 300 px for 10 m and 20 m is 10 px per m', () => {
  const r = fit({ widths: [10, 20], heights: [1, 1], column_px: 50, room_px: 300, height_px: 200 });
  assert.equal(r.stacked, false);
  near(r.px_per_unit, 10);
});
test('worked example: a tiny item keeps its 60 px column and the big one gets the rest', () => {
  near(fit({ widths: [1, 20], heights: [1, 1], column_px: 60, room_px: 460, height_px: 900 }).px_per_unit, 20);
});
test('worked example: the height cap wins when it is tighter', () => {
  near(fit({ widths: [1, 1], heights: [50, 5], column_px: 10, room_px: 1000, height_px: 200 }).px_per_unit, 4);
});
test('worked example: labels that cannot sit side by side are stacked, and the widest fills the room', () => {
  const r = fit({ widths: [1, 20, 5], heights: [1, 1, 1], column_px: 120, room_px: 340, height_px: 900 });
  assert.equal(r.stacked, true);
  near(r.px_per_unit, 17);
});
test('columns exactly as wide as the room still sit side by side', () => {
  const r = fit({ widths: [2, 1], heights: [1, 1], column_px: 100, room_px: 200, height_px: 900 });
  assert.equal(r.stacked, false);
  near(r.px_per_unit, 50);
});

// seeded so a failure repeats; the reference finds the same scale by bisection
test('matches a bisection over 500 random sets', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    const n = 1 + Math.floor(rnd() * 7);
    const size = () => 10 ** (rnd() * 4 - 2);
    const o = { widths: Array.from({ length: n }, size), heights: Array.from({ length: n }, size), column_px: rnd() < 0.1 ? 0 : rnd() * 140, room_px: 200 + rnd() * 1000, height_px: 50 + rnd() * 400 };
    const stacked = n * o.column_px > o.room_px;
    const fits = (s) => o.heights.every((h) => h * s <= o.height_px)
      && (stacked ? o.widths.every((w) => w * s <= o.room_px) : o.widths.reduce((sum, w) => sum + Math.max(w * s, o.column_px), 0) <= o.room_px);
    let lo = 0, hi = 1e7;
    for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    const got = fit(o);
    assert.equal(got.stacked, stacked, JSON.stringify(o));
    near(got.px_per_unit, lo, lo * 1e-6);
  }
});

let browser, page, errors;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  page.on('pageerror', (e) => errors.push(e.message));
});
after(() => browser.close());

// the car's drawing has empty space round it, which must not count as length
const CAR = '<svg viewBox="0 0 400 300"><path d="M100 100H300V150H100z"/></svg>';
const MAN = '<svg viewBox="0 0 10 40"><path d="M0 0H10V40H0z"/></svg>';
const load = async (items, { width_px = 800, attrs = 'unit="m"', wrap = '' } = {}) => {
  errors = [];
  await page.goto('about:blank'); // a new document, or the element would be defined twice
  await page.setContent(`<!doctype html><body style="margin:0"><div id="box" style="width:${width_px}px;${wrap}"><size-compare ${attrs}><ul>${items}</ul></size-compare></div>`);
  await page.addStyleTag({ path: file('../../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: file('size-compare.css') });
  await page.addScriptTag({ path: file('size-compare.js') });
  await settle();
};
const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => r()), 60)));
const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const drawn = () => page.evaluate(() => [...document.querySelectorAll('size-compare li')].map((li) => {
  const p = li.querySelector('path').getBoundingClientRect(), l = li.getBoundingClientRect();
  return { w: p.width, h: p.height, bottom: p.bottom, x: l.x, right: l.right, text: li.innerText.replace(/\s*\n\s*/g, '|') };
}));

const PAIR = `<li data-length="20">${CAR}Car</li><li data-height="2" data-subject>${MAN}Person</li>`;

test('shapes are drawn at one scale, measured by their outline and not their viewBox', async () => {
  await load(PAIR);
  const [car, man] = await drawn();
  near(car.w / 20, man.h / 2, 0.05);
  near(car.w / car.h, 4, 0.02);
  near(car.bottom, man.bottom, 0.6);
  assert.ok(car.w > 500, `${car.w}`);
});
test('the printed size comes from the same number, joined to its unit by a no-break space', async () => {
  await load(`<li data-length="18.35">${CAR}Car</li><li data-width="1200">${CAR}Wing</li><li data-height="2">${MAN}Person</li>`);
  assert.deepEqual((await drawn()).map((d) => d.text), ['Car|18.35\u00a0m long', 'Wing|1,200\u00a0m wide', 'Person|2\u00a0m tall']);
});
test('it refits when the container or an item changes', async () => {
  await load(PAIR);
  const wide = (await drawn())[0].w;
  await page.evaluate(() => { document.getElementById('box').style.width = '500px'; });
  await settle();
  const [car, man] = await drawn();
  assert.ok(car.w < wide && man.right <= 500.5);
  near(car.w / 20, man.h / 2, 0.05);
  await page.evaluate(() => { document.querySelectorAll('li')[1].dataset.height = '4'; document.querySelector('size-compare').update(); });
  const [car2, man2] = await drawn();
  near(car2.w / 20, man2.h / 4, 0.05);
  assert.equal(man2.text, 'Person|4\u00a0m tall');
});
test('stacked on a phone, still at one scale and inside the box', async () => {
  await load(PAIR + PAIR + PAIR, { width_px: 340 });
  const all = await drawn();
  assert.ok(all[1].bottom > all[0].bottom + 20);
  near(all[0].w / 20, all[1].h / 2, 0.05);
  assert.ok(all.every((d) => d.right <= 340.5));
});
test('true inside a scaled ancestor, and drawn once a hidden one is shown', async () => {
  await load(PAIR, { wrap: 'transform:scale(.5);transform-origin:0 0' });
  let [car, man] = await drawn();
  near(car.w / 20, man.h / 2, 0.05);
  assert.ok(car.w > 250 && car.w < 400);
  await load(PAIR, { wrap: 'display:none' });
  assert.deepEqual(errors, []);
  await page.evaluate(() => { document.getElementById('box').style.display = 'block'; });
  await settle();
  [car, man] = await drawn();
  assert.ok(car.w > 500);
});
test('bad input throws and names the item', async () => {
  for (const [items, attrs, want] of [
    [`<li>${CAR}Car</li>`, 'unit="m"', /"Car".*data-length/],
    [`<li data-length="0">${CAR}Car</li>`, 'unit="m"', /"Car".*positive/],
    [`<li data-length="about 5">${CAR}Car</li>`, 'unit="m"', /"Car".*positive/],
    [`<li data-length="5" data-height="2">${CAR}Car</li>`, 'unit="m"', /"Car".*one of/],
    ['<li data-length="5">Car</li>', 'unit="m"', /"Car".*svg/],
    ['<li data-length="5"><svg></svg>Car</li>', 'unit="m"', /"Car".*empty/],
    [PAIR, '', /unit/],
    ['', 'unit="m"', /no items/],
  ]) {
    await load(items, { attrs });
    assert.match(errors.join(), want);
  }
});
test('a removed element stops watching', async () => {
  await load(PAIR);
  const calls = await page.evaluate(async () => {
    const el = document.querySelector('size-compare'); let n = 0;
    el.remove(); el.layout = () => { n++; };
    document.getElementById('box').style.width = '300px';
    await new Promise((r) => setTimeout(r, 80));
    return n;
  });
  assert.equal(calls, 0);
  assert.deepEqual(errors, []);
});

test('it keeps refitting after a first update that failed, and when unit arrives late', async () => {
  await load('');
  await page.evaluate((items) => { const el = document.querySelector('size-compare'); el.querySelector('ul').innerHTML = items; el.update(); document.getElementById('box').style.width = '300px'; }, PAIR);
  await settle();
  let all = await drawn();
  assert.ok(all.every((d) => d.right <= 300.5), JSON.stringify(all));
  await load(PAIR, { attrs: '' });
  await page.evaluate(() => document.querySelector('size-compare').setAttribute('unit', 'ft'));
  await settle();
  all = await drawn();
  assert.equal(all[0].text, 'Car|20\u00a0ft long');
  near(all[0].w / 20, all[1].h / 2, 0.05);
});
test('a size label wider than the column widens it, so labels never overlap', async () => {
  await load(`<li data-width="1235.56">${CAR}Part</li>`.repeat(6), { width_px: 700, attrs: 'unit="micrometres"' });
  const over = await page.evaluate(() => [...document.querySelectorAll('size-compare li')].map((li) => {
    const r = document.createRange(); r.selectNodeContents(li.querySelector('.size-compare__size'));
    return r.getBoundingClientRect().right - li.getBoundingClientRect().right;
  }));
  assert.ok(Math.max(...over) <= 0.5, `${over}`);
  assert.ok((await drawn()).every((d) => d.right <= 700.5));
});
test('the number is printed as given', async () => {
  await load(`<li data-width="12756274">${CAR}Earth</li>`);
  assert.equal((await drawn())[0].text, 'Earth|12,756,274\u00a0m wide');
});
test('an update that fails changes nothing', async () => {
  for (const spoil of ["b.dataset.height = ''", "b.querySelector('path').setAttribute('d', '')"]) {
    await load(PAIR);
    const labels = () => page.evaluate(() => [...document.querySelectorAll('.size-compare__size')].map((e) => e.textContent));
    const old = await labels();
    const message = await page.evaluate((code) => {
      const [a, b] = document.querySelectorAll('li');
      a.dataset.length = '100'; new Function('b', code)(b);
      try { document.querySelector('size-compare').update(); return ''; } catch (e) { return e.message; }
    }, spoil);
    assert.match(message, /"Person"/);
    assert.deepEqual(await labels(), old, spoil);
  }
});
test('a height or column that is not a length throws instead of drawing a false scale', async () => {
  for (const knob of ['height:none', 'height:50%', 'column:50%']) {
    await load(PAIR.replace('<li', `<li style="--size-compare-${knob}"`), { });
    assert.match(errors.join(), /--size-compare-(height|column) must be a length/, knob);
  }
});
test('it takes the width it is given in a centring flex column', async () => {
  await load(PAIR, { wrap: 'display:flex;flex-direction:column;align-items:center' });
  assert.equal(await page.evaluate(() => document.querySelector('size-compare').clientWidth), 800);
});
test('a script in the head waits for the list, and moving the element meanwhile leaves one observer', async () => {
  const { readFileSync } = await import('node:fs');
  errors = [];
  await page.goto('about:blank');
  await page.setContent(`<!doctype html><script>window.live = 0; const RO = ResizeObserver;
    window.ResizeObserver = class extends RO { constructor(f) { super(f); live++; } disconnect() { if (!this.off) { this.off = 1; live--; } super.disconnect(); } };
    ${readFileSync(file('size-compare.js'), 'utf8')}</script><div id="a"></div>
    <size-compare unit="m"><ul>${PAIR}</ul></size-compare><script>document.getElementById('a').append(document.querySelector('size-compare'));</script>
    <style>${readFileSync(file('size-compare.css'), 'utf8')}</style>`);
  await settle();
  assert.deepEqual(errors, []);
  assert.equal(await page.evaluate(() => live), 1);
  assert.equal((await drawn())[0].text, 'Car|20\u00a0m long');
});
test('the list has its role, drawings are hidden from screen readers, and the subject stands out', async () => {
  await load(PAIR);
  const look = () => page.evaluate(() => ({
    role: document.querySelector('ul').getAttribute('role'),
    hidden: [...document.querySelectorAll('svg')].map((s) => s.getAttribute('aria-hidden')),
    fill: [...document.querySelectorAll('path')].map((s) => getComputedStyle(s).fill),
    weight: [...document.querySelectorAll('li')].map((s) => Number(getComputedStyle(s).fontWeight)),
  }));
  const seen = await look();
  assert.equal(seen.role, 'list');
  assert.deepEqual(seen.hidden, ['true', 'true']);
  assert.notEqual(seen.fill[0], seen.fill[1]);
  assert.ok(seen.weight[1] > seen.weight[0]);
  await page.emulateMedia({ forcedColors: 'active' });
  const text = await page.evaluate(() => { document.body.style.color = 'CanvasText'; return getComputedStyle(document.body).color; });
  assert.deepEqual((await look()).fill, [text, text]);
  await page.emulateMedia({ forcedColors: 'none' });
});
