// Behaviour of timed runs in a page. Run: node --test plugin/skills/motion/pieces/route-follow/route-follow.browser.test.mjs
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
});
after(() => browser.close());
afterEach(() => assert.deepEqual(errors.splice(0), [], 'no page errors'));

const ROUTE = 'M30 190C110 250 190 240 270 180S430 70 570 130';
const attrs = 'time-unit="h" interval="6" run="[[0,0],[18,0.24],[30,0.36],[60,0.36],[84,0.7]]" plan="[[0,0],[18,0.24],[30,0.36],[36,0.36],[84,0.96]]"';
const piece = ({ a = attrs, inner = `<path data-route d="${ROUTE}" fill="none"/>`, id = 'r' } = {}) => `<route-follow id="${id}" ${a}><svg viewBox="0 0 600 300">${inner}</svg></route-follow>`;
const load = async (body) => {
  await page.goto('http://piece.test/');
  await page.addStyleTag({ path: file('../../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: file('route-follow.css') });
  await page.evaluate((b) => { document.body.innerHTML = `<div style="width:600px">${b}</div>`; }, body);
  await page.addScriptTag({ path: file('route-follow.js') });
  await page.waitForTimeout(150);
};
const $ = (fn, arg) => page.evaluate(fn, arg);

test('a redraw keeps the button, and so the keyboard focus', async () => {
  await load(piece());
  await page.focus('#r button');
  await $(() => { window.button = document.activeElement; });
  for (const change of ['run', 'width', 'now']) {
    await $((c) => {
      const r = document.getElementById('r');
      if (c === 'run') r.setAttribute('run', '[[0,0],[18,0.24],[30,0.36],[60,0.36],[84,0.72]]');
      if (c === 'width') r.parentNode.style.width = '500px';
      if (c === 'now') r.setAttribute('now', '80');
    }, change);
    await page.waitForTimeout(150);
    assert.ok(await $(() => document.activeElement === window.button), `focus lost on ${change}`);
  }
  assert.equal(await page.locator('#r .route-follow__row').count(), 1);
});

/* where things land on screen, relative to the svg */
const seen = () => $(() => {
  const r = document.getElementById('r'), o = r.querySelector('svg').getBoundingClientRect();
  r.paused = true;
  r.frame(9); // the last frame, so the same moment is compared
  const rel = (el) => { const b = el.getBoundingClientRect(); return [b.x - o.x, b.y - o.y, b.width, b.height].map((n) => Math.round(n)); };
  return { marker: rel(r.querySelector('circle.route-follow__marker')), labels: [...r.querySelectorAll('text.route-follow__label')].map(rel) };
});

for (const [name, inner] of [
  ['a transformed group', `<g transform="translate(100 50) scale(0.25)"><path data-route transform="scale(1)" d="M-280 560C40 800 360 760 680 520S1320 80 1880 320" fill="none"/></g>`],
  ['its own transform', `<path data-route transform="scale(3)" d="M10 63.333C36.667 83.333 63.333 80 90 60S143.333 23.333 190 43.333" fill="none"/>`],
]) test(`a route under ${name} draws at the same size and place`, async () => {
  await load(piece());
  const plain = await seen();
  await load(piece({ inner }));
  const moved = await seen();
  const near = (a, b) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) <= 2, `${a} is not ${b}`));
  near(moved.marker, plain.marker);
  assert.equal(moved.labels.length, plain.labels.length);
  moved.labels.forEach((l, i) => near(l, plain.labels[i]));
});

test('a scaled ancestor changes nothing in the drawing', async () => {
  // the last frame both times, or two moments of the animation get compared
  const drawn = () => $(() => { const r = document.getElementById('r'); r.paused = true; r.frame(9); return [...r.querySelectorAll('text, circle')].map((el) => el.getAttribute('x') ?? el.getAttribute('cx')); });
  await load(piece());
  const plain = await drawn();
  await load(`<div style="transform:scale(0.5);transform-origin:top left">${piece()}</div>`);
  assert.deepEqual(await drawn(), plain);
});

test('a route in pieces is refused, since marks would land in the gap', async () => {
  await load(piece({ inner: '<path data-route d="M10 10H200M300 100H500" fill="none"/>' }));
  assert.match(errors.splice(0).join(), /one unbroken path/);
  assert.equal(await page.locator('#r .route-follow__runs').count(), 0);
  await load(piece({ a: 'progress="0.5"', inner: '<path data-route d="M10 10H200M300 100H500" fill="none"/>' })); // as before
});

test('only what the piece hid is shown again', async () => {
  await load(piece({ a: 'progress="0.5"', inner: `<path data-route style="visibility:hidden" d="${ROUTE}"/>` }) + piece({ id: 't' }));
  assert.equal(await $(() => { const r = document.getElementById('r'); r.parentNode.append(r); return r.querySelector('[data-route]').style.visibility; }), 'hidden');
  assert.equal(await $(() => { const t = document.getElementById('t'); t.removeAttribute('run'); return t.querySelector('[data-route]').style.visibility; }), '');
});

test('a copy of the element draws itself once', async () => {
  await load(piece());
  const counts = await $(async () => {
    const n = document.getElementById('r').cloneNode(true);
    n.id = 'c';
    document.body.append(n);
    await new Promise((done) => setTimeout(done, 150));
    const of = (s) => n.querySelectorAll(s).length;
    const made = [of('.route-follow__runs'), of('.route-follow__row'), of('button'), of('.route-follow__sr')];
    n.removeAttribute('run');
    return { made, route: n.querySelector('[data-route]').style.visibility };
  });
  assert.deepEqual(counts, { made: [1, 1, 1, 1], route: '' });
});

test('inside an aria-hidden wrapper there is nothing to focus', async () => {
  await load(`<div aria-hidden="true">${piece()}</div>`);
  assert.equal(await page.locator('[aria-hidden="true"] button').count(), 0);
});

test('a waiting marker is set off from its hold by a ring of the background', async () => {
  for (const forced of ['none', 'active']) {
    await page.emulateMedia({ forcedColors: forced });
    await load(piece());
    const at = await $(() => {
      const r = document.getElementById('r');
      r.paused = true;
      r.frame(2.2);
      const marker = r.querySelector('circle.route-follow__marker.route-follow__actual'), hold = r.querySelector('rect.route-follow__actual');
      const b = marker.getBoundingClientRect(), angle = hold.transform.baseVal[0].angle * (Math.PI / 180);
      const d = b.width / 2 + 2; // just outside the marker and its outline, along the bar
      return document.elementFromPoint(b.x + b.width / 2 + Math.cos(angle) * d, b.y + b.height / 2 + Math.sin(angle) * d).getAttribute('class');
    });
    assert.equal(at, 'route-follow__halo', `forced colours ${forced}`);
  }
  await page.emulateMedia({ forcedColors: 'none' });
});

test('a redraw while printing keeps the finished picture', async () => {
  await load(`<div style="height:900px"></div>${piece()}`); // not yet seen, so not played
  const clock = () => page.locator('#r .route-follow__key').textContent();
  await $(() => { dispatchEvent(new Event('beforeprint')); document.getElementById('r').parentNode.style.width = '480px'; });
  await page.waitForTimeout(150);
  assert.match(await clock(), /at 84\sh/);
  await $(() => { dispatchEvent(new Event('afterprint')); });
  assert.match(await clock(), /at 0\sh/);
});

test('a timed route that is put back has one pause button', async () => {
  await load(piece({ a: 'duration="4" pause-button' }));
  await $(() => { const r = document.getElementById('r'); r.parentNode.append(r); });
  assert.equal(await page.locator('#r button').count(), 1);
});

test('at no moment of the play does one label cross another or a place name', async () => {
  const places = '<text data-at="0" data-place="the port" x="12" y="252">Port</text><text data-at="0.36" data-place="customs" x="238" y="284" text-anchor="middle">Customs</text>';
  const crossings = [];
  for (const width of [300, 420, 520, 600, 700]) {
    await load(piece({ inner: `<path data-route d="${ROUTE}" fill="none"/>${places}` }));
    await $((w) => { document.getElementById('r').parentNode.style.width = `${w}px`; }, width);
    await page.waitForTimeout(150);
    crossings.push(...await $((w) => {
      const r = document.getElementById('r'), found = [];
      r.paused = true;
      for (let s = 0; s <= 3.8; s += 0.02) {
        r.frame(s);
        const texts = [...r.querySelectorAll('text')].filter((t) => getComputedStyle(t).visibility === 'visible' && t.textContent);
        const boxes = texts.map((t) => t.getBoundingClientRect());
        for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
          const a = boxes[i], b = boxes[j];
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) found.push(`${w}px ${s.toFixed(2)}s: "${texts[i].textContent}" over "${texts[j].textContent}"`);
        }
      }
      return found;
    }, width));
  }
  assert.deepEqual(crossings.slice(0, 5), [], `${crossings.length} crossings`);
});
