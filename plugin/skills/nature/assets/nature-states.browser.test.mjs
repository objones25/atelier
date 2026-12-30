// The nature pieces through what a page does to them: hidden at first, changed quickly, fed new data, given a bad value.
// Run: node --test plugin/skills/nature/assets/nature-states.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

/* a piece's own demo page, emptied, so its scripts and theme are loaded the way a reader loads them */
async function open(t, piece) {
  const page = await browser.newPage({ viewport: { width: 700, height: 600 }, reducedMotion: 'reduce' });
  t.after(() => page.close());
  await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
  const demo = new URL(`../pieces/${piece}/demo.html`, import.meta.url);
  await page.route(demo.href, (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(demo, 'utf8').replace(/<body[\s\S]*<\/body>/, '<body></body>') }));
  await page.goto(demo.href);
  await page.waitForFunction((name) => customElements.get(name), piece);
  return page;
}

test('a peak-plate first shown inside a hidden panel draws once the panel opens', async (t) => {
  const page = await open(t, 'peak-plate');
  await page.evaluate(async () => {
    document.body.innerHTML = '<div hidden><peak-plate peak="half-dome"></peak-plate></div>';
    await document.querySelector('peak-plate').ready;
    document.querySelector('div').hidden = false;
  });
  await page.waitForFunction(() => document.querySelector('peak-plate').plate && document.querySelector('.peak-plate__caption').textContent);
});

test('a peak-plate whose peak changes while the first one loads draws the last one asked for', async (t) => {
  const page = await open(t, 'peak-plate');
  const drawn = await page.evaluate(async () => {
    const { dem } = window.atelierNature, unpack = dem.unpack;
    let calls = 0;
    dem.unpack = async (...a) => { const h = await unpack(...a); if (!calls++) await new Promise((r) => setTimeout(r, 300)); return h; }; // the first is slow
    document.body.innerHTML = '<peak-plate peak="half-dome"></peak-plate>';
    const el = document.querySelector('peak-plate'), first = el.ready;
    el.setAttribute('peak', 'grand-teton');
    await Promise.all([first, el.ready]);
    return [el.grid.name, el.plate.grid.name, el.stage.getAttribute('aria-label')];
  });
  assert.equal(drawn[0], 'Grand Teton');
  assert.equal(drawn[1], 'Grand Teton');
  assert.match(drawn[2], /Grand Teton/);
});

test('a peak-plate keeps the links in its station list', async (t) => {
  const page = await open(t, 'peak-plate');
  const item = await page.evaluate(async () => {
    document.body.innerHTML = '<peak-plate peak="grand-teton"><ul><li data-lat="43.7412" data-lon="-110.8024"><a href="#summit">Summit</a></li></ul></peak-plate>';
    const el = document.querySelector('peak-plate');
    await el.ready;
    el.setAttribute('time', '10:00');
    await el.ready;
    const li = el.querySelector('li');
    return { link: li.querySelector('a')?.getAttribute('href'), text: li.textContent };
  });
  assert.equal(item.link, '#summit');
  assert.match(item.text, /^Summit, [\d,]+\u00a0m/);
  assert.equal(item.text.match(/\u00a0m/g).length, 1, 'the height is said once');
});

test('new data leaves the keyboard on the crest it was on', async (t) => {
  const page = await open(t, 'river-gauge');
  const at = await page.evaluate(() => {
    document.body.innerHTML = `<river-gauge name="Sample" stage="4.4" levels='{"minor":30}' crests='[["1993-08",49.58],["2019-06",46.02]]'></river-gauge>`;
    const el = document.querySelector('river-gauge');
    el.querySelectorAll('.river-gauge__crest')[1].focus();
    el.setAttribute('stage', '4.5');
    const stops = [...el.querySelectorAll('.river-gauge__crest')].map((b) => b.tabIndex);
    return { focus: document.activeElement.textContent, stops, reading: el.querySelector('.river-gauge__reading').textContent };
  });
  assert.match(at.focus, /^Jun 2019/);
  assert.deepEqual(at.stops, [-1, 0]);
  assert.equal(at.reading, '4.5\u00a0ft', 'the new reading shows, not the crest');
});

for (const [piece, name, bad, good] of [['engraved-tree', 'height_m', '100', '14'], ['lake-view', 'wind', 'gale', '4']]) {
  test(`${piece} draws once a bad ${name} is put right`, async (t) => {
    const page = await open(t, piece);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(([piece, name, bad]) => {
      const el = document.createElement(piece);
      el.setAttribute(name, bad);
      document.body.append(el);
    }, [piece, name, bad]);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // every report of the bad value is in
    assert.ok(errors.some((e) => e.includes(bad)), `the bad value is reported: ${errors}`);
    errors.length = 0;
    await page.evaluate(([piece, name, good]) => document.querySelector(piece).setAttribute(name, good), [piece, name, good]);
    await page.waitForFunction((piece) => document.querySelector(`${piece} .creature__caption`)?.textContent, piece);
    await page.evaluate((piece) => { const el = document.querySelector(piece); el.remove(); document.body.append(el); }, piece);
    await page.waitForFunction((piece) => document.querySelector(piece).gl, piece);
    assert.deepEqual(errors, []);
  });
}

test('the pieces that use the landscape materials have them in their shader', async (t) => {
  for (const [piece, uniform] of [['lake-view', 'rip'], ['mountain-stream', 'clock']]) {
    const page = await open(t, piece);
    await page.evaluate((piece) => document.body.append(document.createElement(piece)), piece);
    await page.waitForFunction((piece) => document.querySelector(`${piece} .creature__caption`)?.textContent, piece);
    assert.ok(await page.evaluate(([piece, uniform]) => { const { gl, shade } = document.querySelector(piece); return !!gl.getUniformLocation(shade, uniform); }, [piece, uniform]), piece);
  }
});
