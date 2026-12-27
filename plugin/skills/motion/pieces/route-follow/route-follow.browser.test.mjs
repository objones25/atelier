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
const piece = ({ a = attrs, inner = `<path data-route d="${ROUTE}" fill="none"/>`, id = 'r', vb = '0 0 600 300', svg = '' } = {}) => `<route-follow id="${id}" ${a}><svg viewBox="${vb}" ${svg}>${inner}</svg></route-follow>`;
const load = async (body, before) => {
  await page.goto('http://piece.test/');
  await page.addStyleTag({ path: file('../../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: file('route-follow.css') });
  await page.evaluate((b) => { document.body.innerHTML = `<div style="width:600px">${b}</div>`; }, body);
  if (before) await page.evaluate(before);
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

/* both lanes run 10 CSS px from the route and a marker is 7 in radius, at whatever scale it is all shown */
async function onRoute() {
  const off = await $(() => {
    const r = document.getElementById('r'), route = r.querySelector('[data-route]'), radius = r.querySelector('circle.route-follow__marker').getBoundingClientRect().width / 2;
    const on = (el, i, n) => el.getPointAtLength((el.getTotalLength() * i) / n).matrixTransform(el.getScreenCTM());
    const truth = Array.from({ length: 1500 }, (_, i) => on(route, i, 1499));
    return [...r.querySelectorAll('path.route-follow__lane')].flatMap((lane) => Array.from({ length: 101 }, (_, i) => { const p = on(lane, i, 100); return Math.min(...truth.map((q) => Math.hypot(p.x - q.x, p.y - q.y))) / radius; }));
  });
  assert.ok(off.length && off.every((d) => d > 1 && d < 1.9), `lanes are ${Math.min(...off).toFixed(2)} to ${Math.max(...off).toFixed(2)} marker radii from the route, not ${(10 / 7).toFixed(2)}`);
}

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
  await onRoute();
});

test('a scaled ancestor changes nothing in the drawing', async () => {
  // the last frame both times, or two moments of the animation get compared
  const drawn = () => $(() => { const r = document.getElementById('r'); r.paused = true; r.frame(9); return [...r.querySelectorAll('text, circle')].map((el) => el.getAttribute('x') ?? el.getAttribute('cx')); });
  await load(piece());
  const plain = await drawn();
  await load(`<div style="transform:scale(0.5);transform-origin:top left">${piece()}</div>`);
  assert.deepEqual(await drawn(), plain);
  await onRoute();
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

test('first drawn under scale(0), it is all there once shown', async () => {
  await load(piece());
  const plain = await seen();
  await load(`<div id="pop" style="transform:scale(0);transform-origin:top left">${piece()}</div>`);
  await $(() => { document.getElementById('pop').style.transform = 'none'; });
  await page.waitForTimeout(150);
  assert.deepEqual(await seen(), plain);
  await onRoute();
});

const SMALL = 'M.3 1.9C1.1 2.5 1.9 2.4 2.7 1.8S4.3 .7 5.7 1.3';
for (const [name, shape] of [
  ['scaled up by 100', { inner: `<path data-route transform="scale(100)" d="${SMALL}" fill="none"/>` }],
  ['in a viewBox of 6 by 3', { vb: '0 0 6 3', inner: `<path data-route d="${SMALL}" fill="none"/>` }],
]) test(`a route a few units long, ${name}, is drawn as smoothly as any other`, async () => {
  await load(piece());
  const plain = await seen();
  await load(piece(shape));
  const small = await seen();
  const near = (a, b) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) <= 3, `${a} is not ${b}`));
  near(small.marker, plain.marker);
  assert.equal(small.labels.length, plain.labels.length);
  small.labels.forEach((l, i) => near(l, plain.labels[i]));
  await onRoute();
});

const LOOP = 'M300 40C460 40 520 100 520 150S460 260 300 260S80 200 80 150S140 40 300 40Z';
for (const [name, d] of [['an open route', ROUTE], ['a closed one', LOOP]]) test(`from its first moment a hold shows well past the marker's ring, on ${name}`, async () => {
  await load(piece({ a: 'interval="6" run="[[0,0],[10,0.5],[40,0.5]]" plan="[[0,0],[40,1]]"', inner: `<path data-route d="${d}" fill="none"/>` }));
  const at = await $(() => {
    const r = document.getElementById('r');
    r.paused = true;
    r.frame((10.05 / 40) * 3.5);
    const ring = [...r.querySelectorAll('.route-follow__halo')].at(-1).getBoundingClientRect(), hold = r.querySelector('rect.route-follow__actual');
    const angle = hold.transform.baseVal[0].angle * (Math.PI / 180), far = ring.width / 2 + 4;
    return [1, -1].map((way) => document.elementFromPoint(ring.x + ring.width / 2 + way * Math.cos(angle) * far, ring.y + ring.height / 2 + way * Math.sin(angle) * far).getAttribute('class'));
  });
  assert.deepEqual(at, Array(2).fill('route-follow__stop route-follow__actual'));
});

test('a live update that is refused leaves no button behind', async () => {
  await load(piece());
  await $(() => document.getElementById('r').setAttribute('run', '[[0,0]]'));
  assert.match(errors.splice(0).join(), /run needs 2/);
  assert.equal(await page.locator('#r button, #r .route-follow__row, #r .route-follow__runs').count(), 0);
});

test('lifting aria-hidden gives the button and the words back', async () => {
  await load(`<div id="w" aria-hidden="true">${piece()}</div>`);
  await $(() => document.getElementById('w').removeAttribute('aria-hidden'));
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#r button').count(), 1);
  assert.match(await page.locator('#r .route-follow__sr').textContent(), /behind plan/);
});

test('a copy of a timed route has one button and one trail', async () => {
  await load(piece({ a: 'duration="4" pause-button trail' }));
  assert.deepEqual(await $(() => {
    const n = document.getElementById('r').cloneNode(true);
    n.id = 'c';
    document.body.append(n);
    return [n.querySelectorAll('button').length, n.querySelectorAll('.route-follow__trail').length];
  }), [1, 1]);
});

test('a sliced svg draws labels at their size, inside what is shown', async () => {
  const sizes = () => $(() => [...document.querySelectorAll('#r text')].map((t) => Math.round(t.getBoundingClientRect().height)));
  await load(piece());
  const plain = await sizes();
  await load(piece({ svg: 'preserveAspectRatio="xMidYMid slice" style="height:200px"' }));
  assert.deepEqual([...new Set(await sizes())], [...new Set(plain)]);
  assert.deepEqual(await $(() => {
    const svg = document.querySelector('#r svg').getBoundingClientRect();
    return [...document.querySelectorAll('#r text')].filter((t) => { const b = t.getBoundingClientRect(); return b.left < svg.left - 1 || b.right > svg.right + 1 || b.top < svg.top - 1 || b.bottom > svg.bottom + 1; }).map((t) => t.textContent);
  }), []);
});

test('at a stop too short to be labelled, the name stays with its marker', async () => {
  const run = [[0, 0], [5, 0.1], [15, 0.1], [20, 0.2], [30, 0.2], [35, 0.3], [45, 0.3], [50, 0.4], [60, 0.4], [70, 0.7], [72, 0.7], [80, 1]];
  await load(piece({ a: `interval="6" run="${JSON.stringify(run)}" plan="[[0,0],[80,1]]"`, inner: '<path data-route d="M30 150H570" fill="none"/>' }));
  assert.equal(await $(() => {
    const r = document.getElementById('r');
    r.paused = true;
    r.frame((71 / 80) * 3.5);
    return [...r.querySelectorAll('text')].some((t) => t.textContent === 'actual' && getComputedStyle(t).visibility === 'visible');
  }), true);
});

test('the clock counts in steps that fit a short run', async () => {
  await load(piece({ a: 'time-unit="d" interval="0.05" run="[[0,0],[0.5,1]]"' }));
  await $(() => { const r = document.getElementById('r'); r.paused = true; r.frame(1.75); });
  assert.match(await page.locator('#r .route-follow__key').textContent(), /at 0\.2\d?\sd/);
});

for (const [name, body, reference = piece()] of [
  ['inside a nested svg', piece({ inner: `<svg x="0" y="0" width="300" height="150" viewBox="0 0 600 300"><g transform="scale(2)"><svg x="150" y="75" width="300" height="150" viewBox="0 0 600 300" overflow="visible"><path data-route transform="translate(-300 -150) scale(2)" d="${ROUTE}" fill="none"/></svg></g></svg>` })],
  ['inside a nested svg that is only offset', piece({ inner: `<svg x="100" y="50" width="400" height="200" viewBox="0 0 600 300"><path data-route d="${ROUTE}" fill="none"/></svg>` }), null],
  ['inside a nested svg inside a scaled group', piece({ inner: `<g transform="translate(120 60) scale(0.5)"><svg x="40" y="40" width="600" height="300" viewBox="0 0 600 300"><path data-route d="${ROUTE}" fill="none"/></svg></g>` }), null],
  ['inside two nested svgs, under CSS zoom', `<div style="zoom:2;width:300px">${piece({ inner: `<svg x="100" y="50" width="400" height="200" viewBox="0 0 600 300"><svg x="100" y="50" width="400" height="200" viewBox="0 0 600 300"><path data-route d="${ROUTE}" fill="none"/></svg></svg>` })}</div>`, null],
  ['under CSS zoom', `<div style="zoom:2;width:300px">${piece()}</div>`, `<div style="transform:scale(2);transform-origin:top left;width:300px">${piece()}</div>`],
]) test(`a route ${name} draws at the same size and place`, async () => {
  if (!reference) { await load(body); return onRoute(); } // drawn smaller on purpose, so there is nothing to compare with
  await load(reference);
  const plain = await seen();
  await load(body);
  const other = await seen();
  const near = (a, b) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) <= 3, `${a} is not ${b}`));
  near(other.marker, plain.marker);
  assert.equal(other.labels.length, plain.labels.length);
  other.labels.forEach((l, i) => near(l, plain.labels[i]));
  await onRoute();
});

test('a live update past the share where the plan ends keeps the drawing and drops the lateness', async () => {
  await load(piece({ a: 'time-unit="h" interval="10" run="[[0,0],[50,0.75]]" plan="[[0,0],[40,0.8]]"' }));
  const read = () => $(() => {
    const r = document.getElementById('r');
    return { markers: r.querySelectorAll('.route-follow__marker').length, bracket: r.querySelectorAll('.route-follow__bracket').length,
      drawn: [...r.querySelectorAll('text')].map((t) => t.textContent).join(' '), words: r.querySelector('.route-follow__sr').textContent };
  });
  const before = await read();
  assert.equal(before.bracket, 1);
  assert.match(before.drawn, /behind/);
  await $(() => document.getElementById('r').setAttribute('run', '[[0,0],[50,0.75],[60,0.9]]'));
  const after = await read();
  assert.equal(after.markers, 2);
  assert.equal(after.bracket, 0);
  assert.doesNotMatch(after.drawn, /behind|ahead/);
  assert.match(after.words, /The plan ends at 80% of the way, so lateness isn't known here\./);
});

test('a first draw samples the route no more finely than it is drawn', async () => {
  await load(piece(), () => {
    window.calls = { getTotalLength: 0, getPointAtLength: 0 };
    for (const name in calls) { const real = SVGGeometryElement.prototype[name]; SVGGeometryElement.prototype[name] = function (...a) { calls[name]++; return real.apply(this, a); }; }
  });
  const calls = await $(() => window.calls);
  assert.ok(calls.getTotalLength <= 3 && calls.getPointAtLength <= 700, JSON.stringify(calls));
});

test('as its marker leaves, a hold bar shrinks without jumping', async () => {
  await load(piece());
  const widths = await $(() => {
    const r = document.getElementById('r'), out = [];
    r.paused = true;
    for (let t = 59; t <= 70; t += 0.4) { r.frame((t / 84) * 3.5); out.push(Number(r.querySelector('rect.route-follow__actual').getAttribute('width'))); }
    return out;
  });
  const steps = widths.slice(1).map((w, i) => widths[i] - w);
  assert.ok(widths[0] >= 34 && widths.at(-1) <= widths[0] - 8, `${widths[0]} to ${widths.at(-1)}`);
  assert.ok(steps.every((d) => d > -0.5 && d < 8), steps.map((d) => d.toFixed(1)).join(' '));
});

test('a browser that has no matrix for a drawing that is not rendered gets no drawing and no error', async () => {
  await load(piece(), () => { SVGGraphicsElement.prototype.getCTM = () => null; });
  assert.equal(await page.locator('#r .route-follow__runs').count(), 0);
  assert.equal(await $(() => document.querySelector('#r [data-route]').style.visibility), '');
});

test('a hold label beside a cropped edge stays inside what a sliced svg shows', async () => {
  await load(piece({ a: 'time-unit="h" interval="10" run="[[0,0],[20,0.5],[40,0.5],[60,1]]"', inner: '<path data-route d="M30 242H570" fill="none"/>', svg: 'preserveAspectRatio="xMidYMid slice" style="height:200px"' }));
  assert.deepEqual(await $(() => {
    const r = document.getElementById('r'), svg = r.querySelector('svg').getBoundingClientRect();
    r.paused = true;
    r.frame(9);
    return [...r.querySelectorAll('text')].filter((t) => { const b = t.getBoundingClientRect(); return b.width && (b.top < svg.top - 1 || b.bottom > svg.bottom + 1); }).map((t) => t.textContent);
  }), []);
});

test('a mark for a place in another drawing inside the element is not looked for on the route', async () => {
  await load(piece({ inner: `<path data-route d="${ROUTE}" fill="none"/>` }).replace('</route-follow>', '<svg width="20" height="20"><circle data-at="0.5" r="4"/></svg></route-follow>'));
  assert.equal(await page.locator('#r .route-follow__marker').count(), 2);
});
