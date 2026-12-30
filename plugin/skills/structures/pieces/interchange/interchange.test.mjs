// Run: node --test plugin/skills/structures/pieces/interchange/interchange.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
globalThis.HTMLElement = class {};
globalThis.customElements = { define() {} };
await import('../../assets/facade.js');
await import('./interchange.js');
const { describe, scaled } = globalThis.interchangePlan;
const at = (p) => fileURLToPath(new URL(p, import.meta.url));

test('the sentence names the longest queue, its trend and what waits beyond, and admits missed exits and a full queue', () => {
  const q = { place: 'weave', a: 0, length_m: 138, trend: 'growing', waiting: 25 };
  assert.equal(describe({ queues: [q], missed: 0, capped: 0 }), 'Longest queue at the weave, westbound: 140\u00a0m, growing, 25\u00a0waiting to enter.');
  assert.equal(describe({ queues: [], missed: 1, capped: 7 }), 'No queue anywhere. 1\u00a0driver gave up and missed an exit. 7\u00a0arrivals were turned away: an entry queue is full.');
});

const some = { through: 1000, left: 400, right: 200 };
const volumes = { westbound: some, southbound: some, eastbound: some, northbound: some };
test('sliders scale all traffic and then left turns, clamped to the limit; bad volumes throw', () => {
  assert.deepEqual(scaled(volumes, 150, 200, 5000).westbound, { through: 1500, left: 1200, right: 300 });
  assert.equal(scaled(volumes, 150, 200, 1000).westbound.left, 1000);
  assert.throws(() => scaled({ ...volumes, eastbound: { through: -1, left: 0, right: 0 } }, 100, 100, 5000), /eastbound\.through/);
  assert.throws(() => scaled({ westbound: some }, 100, 100, 5000), /southbound/);
});

async function open(context = {}, width = 640) {
  const browser = await chromium.launch();
  const page = await (await browser.newContext(context)).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent(`<body style="margin:0;width:${width}px"><interchange-plan volumes='${JSON.stringify(volumes)}'></interchange-plan>`);
  await page.addStyleTag({ path: at('../../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: at('interchange.css') });
  for (const f of ['../../../foundations/assets/atelier.js', '../../assets/facade.js', 'interchange-sim.js', 'interchange.js']) await page.addScriptTag({ path: at(f) });
  const ready = () => page.waitForFunction(() => { const e = document.querySelector('interchange-plan'); return e.sim && e.warm === 0; }, null, { timeout: 60000 });
  return { browser, page, errors, ready };
}

test('in the page: text twin, pause, offscreen stop and clean disconnect', async () => {
  const { browser, page, errors, ready } = await open();
  try {
    await ready();
    const el = page.locator('interchange-plan');
    assert.equal(await el.locator('.interchange__data tbody tr').count(), 8);
    assert.match(await el.locator('.interchange__data table').first().textContent(), /westbound1,000400200/);
    assert.match(await el.locator('.interchange__said').textContent(), /queue/i);
    const running = () => el.evaluate((e) => e.raf > 0);
    assert.equal(await running(), true);
    await el.locator('button').click();
    assert.equal(await running(), false);
    await el.locator('button').click();
    await el.evaluate((e) => { e.style.marginTop = '5000px'; });
    await page.waitForFunction(() => !document.querySelector('interchange-plan').raf);
    const after = await el.evaluate((e) => { e.remove(); return [e.raf, e.abort]; });
    assert.deepEqual(after, [0, null]);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('reduced motion: one still after 10 model minutes, no loop, no pause button', async () => {
  const { browser, page, errors, ready } = await open({ reducedMotion: 'reduce' });
  try {
    await ready();
    const el = page.locator('interchange-plan');
    assert.deepEqual(await el.evaluate((e) => [e.sim.t, e.raf]), [600, 0]);
    assert.equal(await el.locator('button').isVisible(), false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

/* a still page holding two queues set by hand: the weave through the deck and a loop ramp */
async function staged(width, queues) {
  const h = await open({}, width);
  await h.ready();
  await h.page.evaluate((given) => {
    const e = document.querySelector('interchange-plan');
    e.paused = true; e.stop();
    const none = { through: 0, left: 0, right: 0 };
    e.sim = globalThis.interchangeSim.create({ volumes: { westbound: none, southbound: none, eastbound: none, northbound: none }, seed: 1 });
    for (let s = 700; s <= 950; s += 6.5) e.sim.add(e.sim.links.find((l) => l.id === 'main0'), 1, s, 0);
    e.measure = () => {};
    const q = { waiting: 0, trend: '' };
    e.queues = [
      { ...q, link: 'main0', a: 0, place: 'weave', vehicles: 39, head: 950, tail: 700, length_m: 254 },
      { ...q, link: 'loop3', a: 3, place: 'loop ramp', vehicles: 12, head: 340, tail: 260, length_m: 84 },
    ];
    if (given) e.queues = given.map((x) => ({ ...q, place: 'weave', vehicles: 20, length_m: x.head - x.tail + 4.5, a: Number(x.link.slice(-1)), ...x }));
    e.lag = 0;
    e.draw();
  }, queues);
  return h;
}

/* every segment marks() and traffic() stroke, in plan metres */
const strokes = (page) => page.evaluate(() => {
  const e = document.querySelector('interchange-plan'), half = e.half ?? 450;
  const world = (px, py) => [px / e.scale - half, half - py / e.scale];
  const record = () => {
    const out = [];
    let at, dash = false;
    return { out, lineWidth: 0, beginPath() {}, stroke() {}, setLineDash(d) { dash = d.length > 0; }, moveTo(x, y) { at = world(x, y); }, lineTo(x, y) { const to = world(x, y); out.push({ from: at, to, dash, width: this.lineWidth }); at = to; } };
  };
  const marks = record();
  e.marks(marks);
  const real = globalThis.Path2D, cars = record();
  globalThis.Path2D = function () { return cars; };
  e.traffic({ stroke() {} });
  globalThis.Path2D = real;
  const road = [];
  for (const [id, lane, to] of [['main0', 1, 1585], ['loop3', 0, 353]]) for (let s = 0; s <= to; s += 2) road.push(globalThis.interchangeSim.point(id, lane, s));
  const off = (p) => Math.min(...road.map((r) => Math.hypot(r[0] - p[0], r[1] - p[1])));
  return { marks: marks.out.map((m) => ({ ...m, far: Math.max(off(m.from), off(m.to)) })), cars: cars.out, scale: e.scale };
});

test('no leader lines: every stroke stays beside its own queue, and a number on the bracket keys it to its label', async () => {
  const { browser, page, errors } = await staged(900);
  try {
    const { marks } = await strokes(page);
    assert.ok(marks.length > 4);
    assert.ok(Math.max(...marks.map((m) => m.far)) < 25, `a stroke ${Math.max(...marks.map((m) => m.far))} m from its road`);
    assert.deepEqual(await page.locator('.interchange__badge:visible').allTextContents(), ['1', '2']);
    const labels = await page.locator('.interchange__queue:visible').allTextContents();
    assert.match(labels[0], /^1\. Longest: weave, westbound/);
    assert.match(labels[1], /^2\. loop ramp, northbound/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a queue under the deck carries on as a dashed hidden line, with no car drawn on the deck', async () => {
  const { browser, page } = await staged(900);
  try {
    const { marks, cars } = await strokes(page);
    const hidden = marks.filter((m) => m.dash && Math.abs(m.from[1] - 7.2) < 0.5 && Math.abs(m.to[1] - 7.2) < 0.5);
    assert.ok(hidden.some((m) => Math.min(m.from[0], m.to[0]) <= -15 && Math.max(m.from[0], m.to[0]) >= 15), JSON.stringify(hidden));
    assert.ok(cars.length > 10);
    for (const c of cars) assert.ok(Math.abs(c.from[0]) >= 15.5 && Math.abs(c.to[0]) >= 15.5, `car on the deck at ${c.from[0]}`);
  } finally { await browser.close(); }
});

test('at phone width the plan is cropped to the four weaves, cars are at least 6 px, and no label sits on the plan', async () => {
  const { browser, page, errors } = await staged(342);
  try {
    assert.equal(await page.locator('svg').getAttribute('viewBox'), '-110 -110 220 220');
    const { cars, scale } = await strokes(page);
    assert.ok(Math.max(...cars.map((c) => Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]) * scale)) >= 6);
    const stage = await page.locator('.interchange__stage').boundingBox();
    const labels = page.locator('.interchange__queue:visible');
    assert.equal(await labels.count(), 2);
    for (const label of await labels.all()) assert.ok((await label.boundingBox()).y >= stage.y + stage.height);
    assert.equal(await page.locator('.interchange__data tbody tr').count(), 8);
    assert.match(await page.locator('.interchange__note').textContent(), /crossing/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('from 400 px the whole cloverleaf is drawn, and the ground is trees and hachure with no contour lines', async () => {
  const { browser, page } = await staged(400);
  try {
    assert.equal(await page.locator('svg').getAttribute('viewBox'), '-450 -450 900 900');
    const kinds = await page.locator('.interchange__ground > *').evaluateAll((els) => els.map((el) => el.getAttribute('class')));
    assert.ok(kinds.filter((k) => k === 'interchange__tree').length > 40);
    assert.deepEqual(kinds.filter((k) => k !== 'interchange__tree' && k !== 'interchange__hachure'), []);
  } finally { await browser.close(); }
});

test('number badges stay inside the plate and off the road names and each other', async () => {
  for (const width of [342, 640, 900]) {
    const { browser, page } = await staged(width);
    try {
      const box = (els) => els.filter((el) => el.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
      const badges = await page.locator('.interchange__badge').evaluateAll(box), names = await page.locator('.interchange__road').evaluateAll(box);
      const [stage] = await page.locator('.interchange__stage').evaluateAll(box);
      const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
      badges.forEach((b, i) => {
        assert.ok(b[0] >= stage[0] && b[1] >= stage[1] && b[2] <= stage[2] && b[3] <= stage[3], `${width}: badge ${i + 1} leaves the plate`);
        for (const other of [...names, ...badges.slice(i + 1)]) assert.ok(!hit(b, other), `${width}: badge ${i + 1} at ${b} covers ${other}`);
      });
    } finally { await browser.close(); }
  }
});

test('canvas colours are read again when the run-up ends, so a theme that loads late still reaches a still', async () => {
  const { browser, page, ready } = await open({ reducedMotion: 'reduce' });
  try {
    const left = await page.locator('interchange-plan').evaluate((e) => { e.style.setProperty('--interchange-worst', 'rgb(1, 2, 3)'); return e.warm; });
    assert.ok(left > 0, 'the run-up was already over');
    await ready();
    assert.equal(await page.locator('interchange-plan').evaluate((e) => e.accent), 'rgb(1, 2, 3)');
  } finally { await browser.close(); }
});

/* paved discs [x, y, half width] along every road, from the same geometry the plan is drawn from */
const paved = (page) => page.evaluate(() => {
  const out = [], run = (id, lane, from, to, half) => { for (let s = from; s <= to; s += 2) out.push([...globalThis.interchangeSim.point(id, lane, s).slice(0, 2), half]); };
  for (let a = 0; a < 4; a++) {
    for (const lane of [0, 1]) run(`main${a}`, lane, 0, 1585, 1.8);
    for (const [lane, from, to] of [[2, 421.8, 521.5], [3, 800, 971.6], [4, 1250.1, 1360]]) run(`main${a}`, lane, from, to, 1.8);
    run(`loop${a}`, 0, 0, 353, 2.7);
    run(`outer${a}`, 0, 0, 523, 2.7);
  }
  return out;
});

/* element boxes as discs or rectangles in plan metres */
const placed = (page, selector) => page.locator(selector).evaluateAll((els) => {
  const e = document.querySelector('interchange-plan'), stage = e.stage.getBoundingClientRect();
  return els.filter((el) => el.getClientRects().length).map((el) => {
    const r = el.getBoundingClientRect();
    const x = (v) => (v - stage.left) / e.scale - e.half, y = (v) => e.half - (v - stage.top) / e.scale;
    return { text: el.textContent, left: x(r.left), right: x(r.right), top: y(r.top), bottom: y(r.bottom) };
  });
});

const toSegment = (p, { from, to }) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], k = Math.max(0, Math.min(1, ((p[0] - from[0]) * dx + (p[1] - from[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - from[0] - k * dx, p[1] - from[1] - k * dy);
};

test('on every approach each badge touches its own bracket and is clear of every carriageway and ramp', async () => {
  for (const width of [342, 900]) {
    for (let a = 0; a < 4; a++) {
      for (const ramp of [{ link: `loop${a}`, head: 340, tail: 260 }, { link: `loop${a}`, head: 120, tail: 20 }, { link: `outer${a}`, head: 260, tail: 120 }]) {
        const { browser, page } = await staged(width, [{ link: `main${a}`, head: 950, tail: 700 }, ramp]);
        try {
          const { marks, scale } = await strokes(page), roads = await paved(page), badges = await placed(page, '.interchange__badge');
          const brackets = [2.25, 1.25].map((w) => marks.filter((m) => !m.dash && m.width === w));
          const at = `${width}px approach ${a} ${ramp.link} ${ramp.head}`;
          assert.deepEqual(badges.map((b) => b.text), ['1', '2'].slice(0, brackets.filter((b) => b.length).length), `${at}: a bracket without its badge`);
          badges.forEach((b, i) => {
            const c = [(b.left + b.right) / 2, (b.top + b.bottom) / 2], r = (b.right - b.left) / 2;
            const clear = Math.min(...roads.map((d) => Math.hypot(d[0] - c[0], d[1] - c[1]) - d[2]));
            assert.ok(clear >= r - 0.5 / scale, `${at}: badge ${i + 1} is ${(r - clear).toFixed(1)} m into a road`);
            const [own, other] = [i, 1 - i].map((k) => Math.min(Infinity, ...brackets[k].map((m) => toSegment(c, m))));
            assert.ok(own <= r + 3 / scale, `${at}: badge ${i + 1} is ${((own - r) * scale).toFixed(0)} px off its bracket`);
            assert.ok(own < other, `${at}: badge ${i + 1} is as near the other bracket`);
          });
        } finally { await browser.close(); }
      }
    }
  }
});

test('labels read in number order, longest first, top to bottom', async () => {
  for (const width of [342, 640, 900]) {
    const { browser, page } = await staged(width, [{ link: 'main0', head: 950, tail: 700 }, { link: 'loop3', head: 340, tail: 260 }, { link: 'outer0', head: 260, tail: 160 }]);
    try {
      const boxes = [];
      for (const label of await page.locator('.interchange__queue:visible').all()) boxes.push({ n: Number((await label.textContent())[0]), ...(await label.boundingBox()) });
      assert.deepEqual(boxes.sort((p, q) => p.y - q.y).map((b) => b.n), [1, 2, 3], `${width}px`);
      for (let i = 1; i < 3; i++) assert.ok(boxes[i].y >= boxes[i - 1].y + boxes[i - 1].height, `${width}px: labels overlap`);
    } finally { await browser.close(); }
  }
});

test('the cropped phone plan has a locator of the whole plan, off every road, name and badge; a wide plan has none', async () => {
  const wide = await staged(900);
  try { assert.equal(await wide.page.locator('.interchange__locator').isVisible(), false); } finally { await wide.browser.close(); }
  for (let a = 0; a < 4; a++) {
    const { browser, page } = await staged(342, [{ link: `main${a}`, head: 950, tail: 700 }, { link: `loop${a}`, head: 340, tail: 260 }]);
    try {
      const [box] = await placed(page, '.interchange__locator rect.interchange__locator-paper');
      assert.ok(box, 'no locator');
      assert.ok(box.left >= -110 && box.right <= 110 && box.bottom >= -110 && box.top <= 110, JSON.stringify(box));
      for (const [x, y, half] of await paved(page)) assert.ok(x + half < box.left || x - half > box.right || y + half < box.bottom || y - half > box.top, `road at ${x}, ${y}`);
      for (const other of [...(await placed(page, '.interchange__badge')), ...(await placed(page, '.interchange__road'))]) {
        assert.ok(other.right < box.left || other.left > box.right || other.top < box.bottom || other.bottom > box.top, `covers ${other.text}`);
      }
      assert.equal(await page.locator('.interchange__locator .interchange__locator-road').count(), 10);
      assert.equal(await page.locator('.interchange__locator rect.interchange__locator-crop').getAttribute('width'), '220');
    } finally { await browser.close(); }
  }
});

test('in the crop no tree is wider than a carriageway with its weaving lane', async () => {
  const { browser, page } = await staged(342);
  try {
    const trees = await placed(page, '.interchange__tree');
    assert.ok(trees.length > 40);
    for (const t of trees) assert.ok(Math.max(t.right - t.left, t.top - t.bottom) <= 11.5, `a tree ${(t.right - t.left).toFixed(1)} m wide`);
  } finally { await browser.close(); }
});

test('the bracket runs from the first nose to the last tail, the length the words give', async () => {
  const { browser, page } = await staged(900, [{ link: 'main0', head: 950, tail: 700 }]);
  try {
    const { marks } = await strokes(page);
    const xs = marks.filter((m) => !m.dash && m.width === 2.25).flatMap((m) => [m.from[0], m.to[0]]);
    assert.ok(Math.abs(Math.min(...xs) - (885.8 - 950)) < 0.5, `${Math.min(...xs)}`);
    assert.ok(Math.abs(Math.max(...xs) - (885.8 - 700 + 4.5)) < 0.5, `${Math.max(...xs)}`);
  } finally { await browser.close(); }
});

test('key, sentence and table show one measurement, running and paused; the announcement is throttled and catches up', async () => {
  const { browser, page, errors, ready } = await open();
  try {
    await ready();
    // stop the real loop before the clock is swapped: a frame asked of the real one cannot be cancelled by the other
    await page.locator('interchange-plan').evaluate((e) => e.stop());
    await page.clock.install();
    await page.evaluate(() => {
      const e = document.querySelector('interchange-plan'), live = e.querySelector('[aria-live]');
      // a queue that reads differently at every half second of traffic, and the same while the traffic stands still
      e.measure = () => { const n = Math.floor(e.sim.t * 2); e.queues = [{ link: 'main0', a: 0, place: 'weave', vehicles: 40, waiting: n % 3, head: 950, tail: 700, length_m: 200 + (n % 40) * 5, trend: n % 2 ? 'growing' : 'steady' }]; };
      window.heard = [];
      new MutationObserver(() => live.textContent && window.heard.push([performance.now(), live.textContent])).observe(live, { childList: true, characterData: true, subtree: true });
      e.sync();
    });
    const seen = () => page.evaluate(() => {
      const e = document.querySelector('interchange-plan');
      return {
        key: e.querySelector('.interchange__queue').textContent.replace('1. Longest: ', ''),
        said: e.querySelector('.interchange__said').textContent.replace('Longest queue at the ', '').replace(/\.$/, ''),
        cell: e.querySelector('.interchange__data table + table tbody td').textContent,
      };
    });
    const agree = async (when) => {
      const { key, said, cell } = await seen();
      assert.equal(said, key, when);
      assert.equal(cell, `${/: (\d+\u00a0m)/.exec(key)[1]}, weave`, when);
    };

    for (let i = 0; i < 12; i++) { await page.clock.runFor(500); await agree(`running, step ${i}`); }
    await page.locator('button').click();
    await agree('paused');
    await page.clock.runFor(4100);
    await agree('still paused');
    const times = await page.evaluate(() => window.heard.map(([t]) => t));
    assert.ok(times.length >= 2, `${times.length} announcements`);
    for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 4000, `announced ${times[i] - times[i - 1]} ms apart`);
    const el = page.locator('interchange-plan');
    assert.equal(await el.locator('[aria-live]').textContent(), await el.locator('.interchange__said').textContent(), 'pausing left the announcement behind');
    // read once when browsing: the visible copy is hidden from the tree and the plate's name does not repeat it
    assert.equal((await el.ariaSnapshot()).match(/Longest queue at the/g).length, 1);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a theme change that stops or starts motion resets the plate; any other only restyles it', async () => {
  const { browser, page, errors, ready } = await open();
  try {
    for (const t of ['paper', 'nocturne', 'brutalist']) await page.addStyleTag({ path: at(`../../../foundations/assets/themes/${t}.css`) });
    const el = page.locator('interchange-plan');
    const theme = (t) => page.evaluate((name) => new Promise((done) => { document.documentElement.dataset.theme = name; setTimeout(done, 50); }), t);
    await theme('paper');
    await ready();
    await el.evaluate((e) => { e.was = e.sim; });
    await theme('nocturne');
    assert.equal(await el.evaluate((e) => e.sim === e.was), true, 'a plain theme change restarted the model');

    await theme('brutalist');
    await ready();
    assert.deepEqual(await el.evaluate((e) => [e.sim.t, e.raf]), [600, 0]);
    assert.equal(await el.locator('button').isVisible(), false);
    assert.match(await el.locator('.interchange__note').textContent(), /A still after 10 minutes/);

    await theme('paper');
    await ready();
    await page.waitForFunction(() => document.querySelector('interchange-plan').raf > 0, null, { timeout: 5000 });
    assert.equal(await el.locator('button').isVisible(), true);
    assert.match(await el.locator('.interchange__note').textContent(), /real time/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('an instance that has not run says so in the sentence, the table and describe(), not "No queue"', async () => {
  for (const context of [{}, { reducedMotion: 'reduce' }]) {
    const { browser, page, errors, ready } = await open(context);
    try {
      await ready();
      const el = page.locator('interchange-plan');
      // below the fold, then new input: reset, and nothing runs it
      await el.evaluate((e) => { e.style.marginTop = '5000px'; });
      await page.waitForFunction(() => !document.querySelector('interchange-plan').visible);
      await el.evaluate((e) => e.setAttribute('seed', '9'));
      assert.equal(await el.evaluate((e) => e.sim.t), 0);
      assert.equal(await el.locator('.interchange__said').textContent(), 'The model has not run yet.');
      assert.equal(await el.evaluate((e) => e.describe()), 'The model has not run yet.');
      const cells = await el.locator('.interchange__data table + table tbody td').allTextContents();
      assert.deepEqual(cells, Array(16).fill('not run yet'));
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});

test('the table counts vehicles waiting to enter even when too few to be reported as a queue', async () => {
  const { browser, page } = await staged(900);
  try {
    const cell = await page.locator('interchange-plan').evaluate((e) => {
      e.sim.waiting = (a) => (a === 2 ? 3 : 0);
      e.queues = [];
      e.draw();
      return e.queueCells[2][1].textContent;
    });
    assert.equal(cell, '3');
  } finally { await browser.close(); }
});

test('part way through the run-up, the table still fits a 342 px column in a wide typeface', async () => {
  const { browser, page } = await staged(342);
  try {
    const [width, content] = await page.locator('interchange-plan').evaluate((e) => {
      e.style.fontFamily = 'Courier, monospace';
      // the test page is in quirks mode, where a table does not inherit the font size
      for (const table of e.querySelectorAll('table')) table.style.fontSize = '15px';
      e.warm = 5;
      e.queues = [];
      e.sim = Object.create(e.sim, { t: { value: 9 } });
      e.tell();
      const details = e.querySelector('details');
      details.open = true;
      return [details.clientWidth, details.scrollWidth];
    });
    assert.ok(content <= width, `content ${content} px in a ${width} px box`);
  } finally { await browser.close(); }
});
