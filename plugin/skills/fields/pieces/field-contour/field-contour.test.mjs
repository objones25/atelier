// Run: node --test plugin/skills/fields/pieces/field-contour/field-contour.test.mjs
import { after, describe, test as run } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

// one browser for the file, and the cases run side by side: each still has its own pages
const cases = [];
const test = (name, body) => cases.push([name, body]);
let shared;
after(async () => (await shared)?.close());
const launch = async () => {
  const browser = await (shared ??= chromium.launch());
  const pages = [];
  return {
    newPage: async (options) => { pages.push(await browser.newPage(options)); return pages.at(-1); },
    close: () => Promise.all(pages.map((page) => page.close())),
  };
};
/* two rendering steps and a task: enough for observers and resize handlers to have run */
const tick = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r)))));

test('contour lines are joined curves with no sharp corners', async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    await tick(page);
    const out = await page.evaluate(() => [...document.querySelectorAll('field-contour:not([elevation]):not(#load)')].map((el) => {
      const g = el.canvas.getContext('2d');
      const lines = [];
      const real = { moveTo: g.moveTo, lineTo: g.lineTo, quadraticCurveTo: g.quadraticCurveTo };
      g.moveTo = (x, y) => lines.push([[x, y]]);
      g.lineTo = (x, y) => lines.at(-1).push([x, y]);
      g.quadraticCurveTo = (cx, cy, x, y) => {
        const [px, py] = lines.at(-1).at(-1);
        for (const t of [0.25, 0.5, 0.75, 1]) lines.at(-1).push([(1 - t) ** 2 * px + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * py + 2 * t * (1 - t) * cy + t * t * y]);
      };
      el.draw(el.time_s);
      Object.assign(g, real);
      let worst = 0, length = 0;
      for (const line of lines) {
        const p = line.filter((q, i) => !i || Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) > 0.5);
        for (let i = 1; i < p.length; i++) length += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        for (let i = 2; i < p.length; i++) {
          let turn = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) - Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]);
          turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180 / Math.PI;
          worst = Math.max(worst, turn);
        }
      }
      return { lines: lines.length, mean: length / lines.length, worst };
    }));
    for (const f of out) {
      assert.ok(f.mean > 60, `segments are not joined: mean line ${f.mean.toFixed(0)}px over ${f.lines} lines`);
      assert.ok(f.worst < 35, `corner of ${f.worst.toFixed(0)} degrees`);
    }
  } finally { await browser.close(); }
});

/* a paper page with the piece loaded, for tests that make their own elements */
async function open(options = {}) {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ...options });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
  return { browser, page, errors };
}

test('field-base: a change of forced colours repaints, and `forced` says which', async () => {
  const { browser, page } = await open();
  try {
    await page.evaluate(() => {
      const el = document.querySelector('field-contour');
      window.draws = 0;
      const real = el.draw;
      el.draw = function (t) { window.draws++; return real.call(this, t); };
      el.paused = true;
    });
    const read = () => page.evaluate(() => [document.querySelector('field-contour').forced, window.draws]);
    const [before, draws] = await read();
    assert.equal(before, false);
    await page.emulateMedia({ forcedColors: 'active' });
    await tick(page);
    const [on, after] = await read();
    assert.equal(on, true);
    assert.ok(after > draws, 'no repaint when forced colours turn on');
    await page.emulateMedia({ forcedColors: 'none' });
    await tick(page);
    assert.equal((await read())[0], false);
  } finally { await browser.close(); }
});

// times in hours; null columns 4 are a wall the thing never got past, going right
const WALL = Array.from({ length: 6 }, (_, j) => [0, 1, 2, 3, null, 10, 11, 12, 13].map((t) => (t === null ? t : t + j * 0.1)));

/* adds a field-contour to the demo page, off screen unless asked: nothing plays until it is seen */
const add = (page, props, { style = 'width:450px;height:300px', attrs = {}, seen = false } = {}) => page.evaluate(async ({ props, style, attrs, seen }) => {
  document.getElementById('t')?.remove();
  const el = document.createElement('field-contour');
  el.id = 't';
  el.style.cssText = style;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  Object.assign(el, props);
  const main = document.querySelector('main');
  if (seen) { main.prepend(el); scrollTo(0, 0); } else { el.style.marginTop = '400vh'; main.append(el); }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r))));
}, { props, style, attrs, seen });

/* draws the frame `clock_s` seconds into the arrival and reports it */
const frame = (page, clock_s) => page.evaluate((clock_s) => {
  const el = document.getElementById('t');
  el.clock_s = clock_s;
  el.draw(el.time_s);
  return { ...el.frame, boxes: el.boxes, labels: el.labels, w: el.w, h: el.h };
}, clock_s);

test('arrival: refuses bad grids, and refuses to sit beside elevation', async () => {
  const { browser, page, errors } = await open();
  try {
    await add(page, {});
    const threw = (prop, value, first) => page.evaluate(([prop, value, first]) => {
      const el = document.createElement('field-contour');
      document.querySelector('main').append(el);
      try { if (first) el[first[0]] = first[1]; el[prop] = value; return false; } catch { return true; } finally { el.remove(); }
    }, [prop, value, first]);
    for (const bad of [[[1, 2], [3]], [[1, 2]], [[1, 'x'], [2, 3]], [[0, -1], [2, 3]]]) assert.ok(await threw('arrival', bad), `arrival accepts ${JSON.stringify(bad)}`);
    assert.ok(!(await threw('arrival', [[0, null], [2, 3]])), 'null means never reached');
    assert.ok(await threw('arrival', [[0, 1], [2, 3]], ['elevation', [[0, 1], [2, 3]]]), 'arrival after elevation');
    assert.ok(await threw('elevation', [[0, 1], [2, 3]], ['arrival', [[0, 1], [2, 3]]]), 'elevation after arrival');
    for (const bad of [[2, 0], [0], 'x', [0, 0, 5]]) assert.ok(await threw('origin', bad, ['arrival', [[0, 1], [2, 3]]]), `origin accepts ${JSON.stringify(bad)}`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('arrival: the text twin gives earliest, latest, never reached and every cell', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: [[0, 1, 2], [1, null, 3], [2, 3, 4.5]], origin: [0, 0, 'gate failed'] }, { attrs: { unit: 'h' } });
    const twin = await page.evaluate(() => {
      const el = document.getElementById('t');
      return { text: el.textContent, cells: [...el.querySelectorAll('td')].map((c) => c.textContent) };
    });
    assert.match(twin.text, /Earliest 0 h, latest 4\.5 h/);
    assert.match(twin.text, /1 of 9 cells never reached/);
    assert.match(twin.text, /gate failed/);
    assert.equal(twin.cells.length, 9);
    assert.equal(twin.cells[4], 'not reached');
    await add(page, { arrival: Array.from({ length: 30 }, () => Array.from({ length: 30 }, () => 1)) });
    assert.equal(await page.locator('#t td').count(), 0, 'large grids get the summary only');
  } finally { await browser.close(); }
});

test("arrival: the front's data time is linear in clock time, as in NOAA's Chile 2010 propagation video, and leaves a line at each interval", async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: [[0, 2, 4, 6, 8], [0, 2, 4, 6, 8]], origin: [0, 0] }, { attrs: { interval: '2' } });
    const start = await frame(page, 0.2);
    assert.deepEqual([start.front, start.lines, start.labels, start.hatched], [null, 0, [], false], 'origin alone for 300 ms');
    for (const [clock_s, front, lines] of [[0.3 + 3.5 / 4, 2, 1], [0.3 + 3.5 / 2, 4, 2], [0.3 + 3.5 * 0.9, 7.2, 3]]) {
      const f = await frame(page, clock_s);
      assert.ok(Math.abs(f.front - front) < 1e-6, `front at ${clock_s} s is ${f.front}, not ${front}`);
      assert.equal(f.lines, lines, `lines at ${clock_s} s`);
      assert.equal(f.labels.length, lines, `labels at ${clock_s} s`);
    }
    const fading = await frame(page, 3.9);
    assert.ok(fading.front_alpha > 0 && fading.front_alpha < 1, 'the front fades');
    assert.equal(fading.hatched, false, 'hatching waits for the front to go');
    const rest = await frame(page, 4);
    assert.deepEqual([rest.front, rest.lines, rest.hatched], [null, 3, false], 'nothing to hatch: all reached');
    assert.deepEqual(rest.labels, ['2', '4', '6']);
  } finally { await browser.close(); }
});

test('arrival: no line is drawn across or around never-reached cells', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL }, { attrs: { interval: '1' } });
    const rest = await frame(page, 4);
    assert.equal(rest.hatched, true);
    const out = await page.evaluate(() => {
      const el = document.getElementById('t');
      // the wall's samples are column 4 of 0..8
      const x = (col) => (col / 8) * el.w;
      const points = el.cache.levels.flatMap(({ value, lines }) => lines.flatMap((l) => l.points.map((p) => [value, p[0]])));
      return { count: points.length, inWall: points.filter((p) => p[1] > x(3.5) + 1 && p[1] < x(4.5) - 1),
        between: points.filter((p) => p[0] > 4 && p[0] < 10) };
    });
    assert.ok(out.count > 0, 'no lines at all');
    assert.deepEqual(out.inWall, [], 'lines inside the never-reached wall');
    assert.deepEqual(out.between, [], 'times interpolated across the wall');
  } finally { await browser.close(); }
});

test('arrival: levels are traced once; a frame only traces the front', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL });
    await frame(page, 1);
    const calls = await page.evaluate(() => {
      const el = document.getElementById('t');
      let n = 0;
      const real = el.lines;
      el.lines = function (...a) { n++; return real.apply(this, a); };
      for (let i = 0; i < 10; i++) { el.clock_s = 1 + i / 10; el.draw(el.time_s); }
      return n;
    });
    assert.equal(calls, 10);
  } finally { await browser.close(); }
});

test('arrival: plays once when first seen, rests, replays on request', async () => {
  const { browser, page, errors } = await open();
  try {
    const read = () => page.evaluate(() => { const el = document.getElementById('t'); return { raf: !!el.raf, clock: el.clock_s, frame: el.frame }; });
    await add(page, { arrival: WALL, origin: [0, 0] }, { attrs: { 'pause-button': '' } });
    await tick(page);
    assert.deepEqual([(await read()).raf, (await read()).clock], [false, 0], 'must wait until seen');
    await page.evaluate(() => { const el = document.getElementById('t'); el.style.marginTop = ''; document.querySelector('main').prepend(el); });
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0.5; });
    const mid = await read();
    assert.ok(mid.raf && mid.clock > 0.5 && mid.clock < 1.5, `playing: ${mid.clock}`);
    await page.waitForFunction(() => { const el = document.getElementById('t'); return !el.raf && el.frame?.hatched; });
    const end = await read();
    assert.equal(end.raf, false, 'rests after one pass, even with a pause button');
    assert.equal(end.frame.hatched, true);
    assert.equal(await page.locator('#t .field__pause').textContent(), 'Replay', 'the button stays, to play it again');
    await page.locator('#t').hover();
    assert.equal((await read()).raf, false, 'the pointer does not restart it');
    await page.evaluate(() => document.getElementById('t').replay());
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.raf && el.clock_s > 0.1; });
    const again = await read();
    assert.ok(again.raf && again.clock < 1.5 && !again.frame.hatched, 'replay starts over');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('arrival: reduced motion, a still theme and a paused start all show the full map', async () => {
  const { browser, page } = await open({ reducedMotion: 'reduce' });
  try {
    const state = () => page.evaluate(() => { const el = document.getElementById('t'); return [!!el.raf, el.frame?.hatched, el.frame?.lines > 0]; });
    await add(page, { arrival: WALL }, { seen: true });
    assert.deepEqual(await state(), [false, true, true], 'reduced motion');
    await page.evaluate(() => document.getElementById('t').replay());
    assert.deepEqual(await state(), [false, true, true], 'replay under reduced motion');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'brutalist'; });
    await add(page, { arrival: WALL }, { seen: true });
    assert.deepEqual(await state(), [false, true, true], 'brutalist');
    await page.evaluate(() => { document.documentElement.dataset.theme = 'paper'; });
    await add(page, { arrival: WALL }, { seen: true, attrs: { paused: '' } });
    assert.deepEqual(await state(), [false, true, true], 'paused before it started');
  } finally { await browser.close(); }
});

test('arrival: a stepped theme finishes inside the 5 s limit', async () => {
  const { browser, page } = await open();
  try {
    await page.evaluate(() => { document.documentElement.dataset.theme = 'phosphor'; });
    await add(page, { arrival: WALL }, { seen: true });
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0 && !el.raf; });
    assert.deepEqual(await page.evaluate(() => { const el = document.getElementById('t'); return [!!el.raf, el.frame?.hatched]; }), [false, true]);
  } finally { await browser.close(); }
});

test('arrival: at phone width, and scaled down, labels stay inside and apart', async () => {
  const { browser, page } = await open({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
  try {
    const rings = Array.from({ length: 12 }, (_, j) => Array.from({ length: 20 }, (_, i) => Math.round(Math.hypot(i - 1, j - 6) * 10) / 10));
    for (const style of ['width:340px;height:220px', 'width:340px;height:220px;transform:scale(0.5)']) {
      await add(page, { arrival: rings, origin: [1, 6, 'cooling unit stopped 14:05'] }, { seen: true, style, attrs: { interval: '1', unit: 'min' } });
      const f = await frame(page, 4);
      assert.equal(f.w, 340, 'sized from layout, not from the scaled rectangle');
      assert.ok(f.boxes?.length > 5, `labels placed: ${f.boxes?.length}`);
      assert.ok(f.labels.includes('cooling unit stopped 14:05'), 'origin label');
      for (const [i, a] of f.boxes.entries()) {
        assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= f.w && a.y + a.h <= f.h, `label off the edge: ${JSON.stringify(a)}`);
        for (const b of f.boxes.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `labels collide: ${JSON.stringify([a, b])}`);
      }
    }
  } finally { await browser.close(); }
});

test('arrival: line numbers stay off the never-reached ground, wide and at phone width', async () => {
  const { browser, page } = await open({ reducedMotion: 'reduce' });
  try {
    // a wall one sample wide, beside the path the numbers would otherwise follow; on a phone it is narrower than a label
    for (const [width, height] of [[600, 360], [340, 204]]) {
      for (const wall of [7, 9, 11]) {
        const grid = Array.from({ length: 13 }, (_, j) => Array.from({ length: 21 }, (_, i) => (i === wall && j < 9 ? null : Math.round(Math.hypot(i - 3, j - 3) * 18) / 10)));
        await add(page, { arrival: grid, origin: [3, 3] }, { seen: true, style: `width:${width}px;height:${height}px`, attrs: { interval: '3', unit: 'min' } });
        const f = await frame(page, 4);
        const [left, right, bottom] = [((wall - 0.5) / 20) * f.w, ((wall + 0.5) / 20) * f.w, (8.5 / 12) * f.h];
        // the rectangle a page would draw over those samples: corners included, though the hatching rounds them off
        const on = f.boxes.map((b, n) => ({ ...b, text: f.labels[n] })).filter((b) => b.text !== 'not reached' && b.x < right && b.x + b.w > left && b.y < bottom);
        assert.ok(f.boxes.length > 4);
        assert.deepEqual(on, [], `numbers cut into the hatching at ${width} px, wall at column ${wall}`);
      }
    }
  } finally { await browser.close(); }
});

test('arrival: a level of a distance field is drawn as a circle, within a tenth of a sample spacing', async () => {
  const { browser, page } = await open({ reducedMotion: 'reduce' });
  try {
    // 30 px between samples, origin at sample (10, 7)
    const grid = Array.from({ length: 15 }, (_, j) => Array.from({ length: 21 }, (_, i) => Math.hypot(i - 10, j - 7)));
    await add(page, { arrival: grid, origin: [10, 7] }, { seen: true, style: 'width:600px;height:420px', attrs: { interval: '2' } });
    await frame(page, 4);
    const rings = await page.evaluate(() => document.getElementById('t').cache.levels.filter((l) => l.value <= 6)
      .map((l) => ({ value: l.value, off: Math.max(...l.lines.flatMap((n) => n.points).map(([x, y]) => Math.abs(Math.hypot(x / 30 - 10, y / 30 - 7) - l.value))) })));
    assert.deepEqual(rings.map((r) => r.value), [2, 4, 6]);
    for (const r of rings) assert.ok(r.off < 0.1, `level ${r.value} is ${r.off.toFixed(3)} samples off a circle`);
  } finally { await browser.close(); }
});

test('demo: the machine room heats in round fronts across open floor, and no number sits on its wall at 390', async () => {
  const { browser, page } = await open({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
  try {
    const open_floor = await page.evaluate(() => {
      const { arrival, origin: [c, r] } = document.getElementById('room');
      // every sample west of the wall is in straight line of sight of the origin; 0.55 samples a minute
      return arrival.flatMap((row, j) => row.slice(0, 9).map((t, i) => Math.abs(t - Math.hypot(i - c, j - r) / 0.55)));
    });
    assert.ok(Math.max(...open_floor) < 0.5, `a grid solver's corners: ${Math.max(...open_floor).toFixed(2)} min off straight-line spread`);
    for (const theme of ['paper', 'nocturne', 'brutalist', 'riso']) {
      const on = await page.evaluate(async (theme) => {
        document.documentElement.dataset.theme = theme;
        await document.fonts.ready;
        const el = document.getElementById('room');
        el.refresh();
        const [left, right, bottom] = [(8.5 / 20) * el.w, (9.5 / 20) * el.w, (8.5 / 12) * el.h];
        return el.boxes.map((b, n) => ({ ...b, text: el.labels[n] })).filter((b) => !b.text.startsWith('stayed') && b.x < right && b.x + b.w > left && b.y < bottom);
      }, theme);
      assert.deepEqual(on, [], theme);
    }
  } finally { await browser.close(); }
});

test('arrival: numbers clear the whole cell of a never-reached sample, so a wall drawn over it hides none', async () => {
  const { browser, page } = await open({ reducedMotion: 'reduce' });
  try {
    // coarse grid: the rounded end of the never-reached ground stops well short of the cell's corners
    const grid = [[0, 2, null, 9, 11], [2, 3, null, 8, 10], [4, 5, 6, 7, 9]];
    await add(page, { arrival: grid, origin: [0, 0] }, { seen: true, style: 'width:640px;height:320px', attrs: { interval: '1' } });
    const f = await frame(page, 4);
    // the caption belongs to the hatching; only the numbers must keep off
    const on = f.boxes.filter((b, n) => f.labels[n] !== 'not reached' && b.x < (2.5 / 4) * 640 && b.x + b.w > (1.5 / 4) * 640 && b.y < (1.5 / 2) * 320);
    assert.ok(f.boxes.length > 4);
    assert.deepEqual(on, []);
  } finally { await browser.close(); }
});

test('arrival: waits for half the map, or a windowful of a taller one', async () => {
  const { browser, page } = await open();
  try {
    const read = () => page.evaluate(() => { const el = document.getElementById('t'); return el.clock_s > 0 || !!el.raf; });
    /* scrolls so that `px` of the map shows at the foot of the window */
    const show = async (px) => {
      await page.evaluate((px) => { const el = document.getElementById('t'); scrollBy(0, el.getBoundingClientRect().top - (innerHeight - px)); }, px);
      await tick(page);
      await tick(page);
    };
    await add(page, { arrival: WALL });
    await page.evaluate(() => { document.querySelector('main').style.paddingBottom = '200vh'; });
    await show(60);
    assert.equal(await read(), false, 'a sliver of a 300 px map starts it');
    await show(170);
    assert.equal(await read(), true, 'more than half shows and it does not start');
    await add(page, { arrival: WALL }, { style: 'width:450px;height:2000px' });
    await show(400);
    assert.equal(await read(), false, 'half a window of a 2000 px map starts it');
    await show(800);
    assert.equal(await read(), true, 'the map fills the window and does not start');
    await add(page, { arrival: WALL });
    await show(60);
    await page.evaluate(() => document.getElementById('t').replay());
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0 || !!el.raf; });
    assert.equal(await read(), true, 'replay() is asked for, so it plays');
  } finally { await browser.close(); }
});

test('arrival: forced colours paint with system colours', async () => {
  const { browser, page } = await open({ forcedColors: 'active', colorScheme: 'dark', reducedMotion: 'reduce' });
  try {
    await add(page, { arrival: WALL, origin: [0, 0] }, { seen: true });
    const paints = await page.evaluate(() => {
      const el = document.getElementById('t');
      const g = el.canvas.getContext('2d');
      const used = new Set();
      const real = { stroke: g.stroke, fill: g.fill, fillText: g.fillText };
      g.stroke = function (...a) { used.add(this.strokeStyle); return real.stroke.apply(this, a); };
      g.fill = function (...a) { used.add(this.fillStyle); return real.fill.apply(this, a); };
      g.fillText = function (...a) { used.add(this.fillStyle); return real.fillText.apply(this, a); };
      el.draw(el.time_s);
      Object.assign(g, real);
      const probe = (c) => { g.fillStyle = c; return g.fillStyle; };
      return { used: [...used], system: ['CanvasText', 'Highlight'].map(probe) };
    });
    assert.ok(paints.used.length > 0);
    for (const c of paints.used) assert.ok(paints.system.includes(c), `theme colour in forced colours: ${c} (system: ${paints.system})`);
  } finally { await browser.close(); }
});

/* runs `body` on a fresh page under reduced motion, where the finished map is drawn at once */
const rest = async (body, options = {}) => {
  const { browser, page, errors } = await open({ reducedMotion: 'reduce', ...options });
  try { await body(page); assert.deepEqual(errors, []); } finally { await browser.close(); }
};
const state = (page) => page.evaluate(() => { const el = document.getElementById('t'); return { raf: !!el.raf, clock: el.clock_s, hatched: !!el.frame?.hatched, front: el.frame?.front ?? null }; });
/* sets properties on #t and says what was thrown */
const thrown = (page, props) => page.evaluate((props) => {
  try { Object.assign(document.getElementById('t'), props); return ''; } catch (e) { return e.message; }
}, props);
/* every traced point of the arrival levels and the never-reached outline, in sample units */
const traced = (page) => page.evaluate(() => {
  const el = document.getElementById('t');
  const sx = el.w / (el.arrival[0].length - 1), sy = el.h / (el.arrival.length - 1);
  return el.cache.levels.map((l) => ({ value: l.value, points: l.lines.flatMap((n) => n.points).map(([x, y]) => [x / sx, y / sy]) }));
});

test('arrival: one-sample walls and passages survive samples closer than a drawing cell, with no invented time', () => rest(async (page) => {
  // 161 samples across: under 4 px apart at 600, about 2 px at phone width
  for (const [width, height] of [[600, 200], [340, 200]]) {
    const bad = await page.evaluate(async ({ width, height }) => {
      const el = document.createElement('field-contour');
      el.style.cssText = `width:${width}px;height:${height}px`;
      el.setAttribute('interval', '5');
      document.querySelector('main').prepend(el);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r))));
      const out = [];
      const W = 161, H = 9, sx = width / (W - 1);
      for (let wall = 1; wall < W - 1; wall++) {
        for (const kind of ['wall', 'passage']) {
          // times left of the wall are 0..30, right of it 100 more: nothing holds a time between
          const left = (i) => (i / W) * 30, right = (i) => 100 + (i / W) * 30;
          const grid = Array.from({ length: H }, (_, j) => Array.from({ length: W }, (_, i) => {
            if (kind === 'passage') return Math.abs(i - wall) === 1 ? null : j * 4; // times run down, so lines cross it
            return i === wall ? null : i < wall ? left(i) : right(i);
          }));
          el.arrival = grid;
          el.clock_s = 4;
          el.draw(0);
          const points = el.cache.levels.flatMap((l) => l.lines.flatMap((n) => n.points.map(([x]) => [l.value, x / sx])));
          if (!el.cache.region) out.push(`${kind} ${wall}: nothing hatched`);
          if (kind === 'passage' && el.cache.levels.some((l) => !l.lines.some((n) => n.points.some(([x]) => Math.abs(x / sx - wall) < 0.4)))) out.push(`passage ${wall}: lines stop at it`);
          if (kind === 'wall') {
            const gap = points.find(([v]) => v > left(wall - 1) + 0.01 && v < right(wall + 1) - 0.01);
            if (gap) out.push(`wall ${wall}: a line at ${gap[0]}, which no cell holds`);
            const inside = points.find(([, x]) => Math.abs(x - wall) < 0.4);
            if (inside) out.push(`wall ${wall}: a line inside it`);
          }
          if (out.length > 4) break;
        }
        if (out.length > 4) break;
      }
      el.remove();
      return out;
    }, { width, height });
    assert.deepEqual(bad, [], `at ${width} px`);
  }
  // a passage one sample wide stays open ground, and lines cross it
  await add(page, { arrival: Array.from({ length: 101 }, (_, j) => Array.from({ length: 5 }, (_, i) => (i === 1 || i === 3 ? null : j))) }, { seen: true, style: 'width:340px;height:200px', attrs: { interval: '10' } });
  await frame(page, 4);
  for (const l of await traced(page)) assert.ok(l.points.some(([x]) => Math.abs(x - 2) < 0.3), `level ${l.value} stops at the passage`);
}));

test('arrival: samples touching only at a corner pass nothing between them', () => rest(async (page) => {
  const grid = Array.from({ length: 9 }, (_, j) => Array.from({ length: 9 }, (_, i) => (i === j ? null : i < j ? i + j / 10 : 100 + i + j / 10)));
  await add(page, { arrival: grid }, { seen: true, style: 'width:600px;height:600px', attrs: { interval: '2' } });
  await frame(page, 4);
  const between = (await traced(page)).filter((l) => l.value > 20 && l.value < 100 && l.points.length);
  assert.deepEqual(between.map((l) => l.value), []);
}));

test('arrival: the first ring and a one-cell pocket are drawn within a tenth of a sample of their true place', () => rest(async (page) => {
  for (const [n, m, width, height] of [[41, 29, 600, 420], [21, 15, 600, 420], [21, 15, 340, 238]]) {
    const cx = (n - 1) / 2, cy = (m - 1) / 2;
    await add(page, { arrival: Array.from({ length: m }, (_, j) => Array.from({ length: n }, (_, i) => Math.hypot(i - cx, j - cy))) }, { seen: true, style: `width:${width}px;height:${height}px`, attrs: { interval: '1' } });
    await frame(page, 4);
    for (const l of (await traced(page)).slice(0, 4)) {
      const off = Math.max(...l.points.map(([x, y]) => Math.abs(Math.hypot(x - cx, y - cy) - l.value)));
      assert.ok(off < 0.1, `${n} by ${m} on ${width}: level ${l.value} is ${off.toFixed(2)} samples off`);
    }
  }
  for (const [n, m] of [[21, 15], [61, 45]]) {
    await add(page, { arrival: Array.from({ length: m }, (_, j) => Array.from({ length: n }, (_, i) => (i === 10 && j === 7 ? null : i))) }, { seen: true, style: 'width:600px;height:420px' });
    // the hatch outline of one never-reached sample: half a sample each way along the grid
    const size = await page.evaluate((n) => {
      const el = document.getElementById('t');
      const xs = [], ys = [];
      const real = Path2D.prototype.quadraticCurveTo;
      Path2D.prototype.quadraticCurveTo = function (cx, cy, x, y) { xs.push(cx); ys.push(cy); return real.call(this, cx, cy, x, y); };
      el.cache = null;
      el.clock_s = 0.1;
      el.draw(0);
      Path2D.prototype.quadraticCurveTo = real;
      const span = (v) => Math.max(...v) - Math.min(...v);
      return [span(xs) / (el.w / (n - 1)), span(ys) / (el.h / (el.arrival.length - 1))];
    }, n);
    for (const s of size) assert.ok(Math.abs(s - 1) < 0.2, `pocket is ${s.toFixed(2)} samples across on ${n} by ${m}`);
  }
}));

test('arrival: reduced motion turned on mid-play, or before first sight, draws the finished map at once', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL }, { seen: true });
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0.5; });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tick(page);
    assert.deepEqual([(await state(page)).raf, (await state(page)).hatched, (await state(page)).front], [false, true, null], 'mid-play');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await tick(page);
    assert.equal((await state(page)).hatched, true, 'it was shown: it does not start over');
    // held mid-play, so no frame of the running loop can finish it by accident
    await add(page, { arrival: WALL }, { seen: true });
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0.5; });
    await page.evaluate(() => { document.getElementById('t').paused = true; });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tick(page);
    assert.equal((await state(page)).hatched, true, 'paused mid-play');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await add(page, { arrival: WALL });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tick(page);
    assert.equal((await state(page)).hatched, true, 'before first sight');
  } finally { await browser.close(); }
});

test('arrival: a map seen while nothing may move has had its showing', () => rest(async (page) => {
  await add(page, { arrival: WALL }, { seen: true });
  await tick(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await tick(page);
  const s = await state(page);
  assert.deepEqual([s.raf, s.hatched], [false, true]);
}));

test('arrival: printing shows the whole map, seen or not', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL });
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    assert.equal((await state(page)).hatched, true);
  } finally { await browser.close(); }
});

test('arrival: time spent as a backdrop does not count against it, and a stop does not move its clock', async () => {
  const { browser, page } = await open();
  try {
    await add(page, {}, { seen: true });
    await page.evaluate((grid) => { const el = document.getElementById('t'); el.ran_s = 4.9; el.arrival = grid; }, WALL);
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0.5; });
    assert.ok((await state(page)).clock > 0.5, 'cut off by the 5 s already spent');
    const jump = await page.evaluate(async () => {
      const el = document.getElementById('t');
      el.stop();
      const before = el.clock_s;
      await new Promise((r) => setTimeout(r, 400));
      const real = el.draw;
      const first = new Promise((r) => { el.draw = function (t) { real.call(this, t); r(this.clock_s); }; });
      el.sync();
      const after = await first;
      el.draw = real;
      return after - before;
    });
    assert.ok(jump < 0.02, `the clock jumped ${jump.toFixed(2)} s across a stop`);
  } finally { await browser.close(); }
});

test('arrival: removal leaves no observer watching', () => rest(async (page) => {
  const left = await page.evaluate(async (grid) => {
    const Real = IntersectionObserver;
    const watching = new Set();
    window.IntersectionObserver = class extends Real {
      observe(el) { watching.add(this); super.observe(el); }
      disconnect() { watching.delete(this); super.disconnect(); }
    };
    const el = document.createElement('field-contour');
    el.arrival = grid;
    document.querySelector('main').prepend(el);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r))));
    el.remove();
    window.IntersectionObserver = Real;
    return watching.size;
  }, WALL);
  assert.equal(left, 0);
}));

test('arrival: interval must be a positive number that needs no more than 60 lines', () => rest(async (page) => {
  const ramp = [[0, 24, 48, 72], [0, 24, 48, 72]];
  for (const interval of ['0', '-2', '', 'often']) {
    await add(page, {}, { attrs: { interval } });
    assert.match(await thrown(page, { arrival: ramp }), /interval.*positive number/, `interval="${interval}"`);
  }
  await add(page, {}, { attrs: { interval: '1' } });
  assert.match(await thrown(page, { arrival: ramp }), /71 lines.*limit is 60/);
  await add(page, { arrival: ramp }, { seen: true, attrs: { interval: '1.2' } });
  assert.equal((await traced(page)).length, 59);
}));

test('arrival: small times are labelled and tabled as they are', () => rest(async (page) => {
  await add(page, { arrival: [[0, 0.001, 0.002, 0.003], [0, 0.001, 0.002, 0.003]] }, { seen: true, attrs: { interval: '0.00025', unit: 's' } });
  const f = await frame(page, 4);
  assert.ok(f.labels.includes('0.00025 s') && f.labels.includes('0.00075 s'), `labels: ${f.labels}`);
  await add(page, { arrival: [[0, 0.00025], [0.001, 0.003]] }, { attrs: { unit: 's' } });
  assert.deepEqual(await page.locator('#t td').allTextContents(), ['0 s', '0.00025 s', '0.001 s', '0.003 s']);
}));

test('sparse arrays are refused, for both grids', () => rest(async (page) => {
  await add(page, {});
  for (const expr of ['[new Array(3), [1, 2, 3]]', '[[0, , 2], [1, 2, 3]]', '[[1, 2], , [1, 2]]']) {
    for (const prop of ['arrival', 'elevation']) {
      assert.match(await page.evaluate(([expr, prop]) => { try { document.getElementById('t')[prop] = eval(expr); return ''; } catch (e) { return e.message; } }, [expr, prop]), /rectangle/, `${prop} takes ${expr}`);
    }
  }
}));

test('arrival: data too small for the origin is refused, the old map stays, and clearing the origin lets it in', () => rest(async (page) => {
  await add(page, { arrival: [[0, 1, 2], [1, 2, 3], [2, 3, 4]], origin: [2, 2] }, { seen: true });
  const small = [[0, 1], [1, 2]];
  assert.match(await thrown(page, { arrival: small }), /origin.*null/);
  assert.equal(await page.locator('#t td').count(), 9);
  assert.equal(await thrown(page, { origin: null, arrival: small }), '');
  assert.equal(await page.locator('#t td').count(), 4);
}));

test('the text twin lines its header up, with or without row names, and passes axe', () => rest(async (page) => {
  await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core') });
  for (const prop of ['arrival', 'elevation']) {
    for (const attrs of [{ columns: '["A","B"]' }, { columns: '["A","B"]', rows: '["x","y"]' }]) {
      await add(page, { [prop]: [[0, 1], [1, 2]] }, { seen: true, attrs });
      const { widths, violations } = await page.evaluate(async () => ({
        widths: [...document.querySelectorAll('#t tr')].map((r) => r.children.length),
        violations: (await window.axe.run('#t')).violations.map((v) => v.id),
      }));
      assert.equal(new Set(widths).size, 1, `${prop} ${Object.keys(attrs)}: row widths ${widths}`);
      assert.deepEqual(violations, [], `${prop} ${Object.keys(attrs)}`);
    }
  }
}));

test('arrival: plays in a scroll panel smaller than the map, and a map many windows tall', async () => {
  const { browser, page } = await open();
  try {
    await page.evaluate((grid) => {
      const panel = document.createElement('div');
      panel.style.cssText = 'height:180px;overflow:auto';
      const el = document.createElement('field-contour');
      el.id = 't';
      el.style.cssText = 'width:600px;height:400px';
      el.arrival = grid;
      panel.append(el);
      document.querySelector('main').prepend(panel);
      scrollTo(0, 0);
    }, WALL);
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0; });
    assert.ok((await state(page)).clock > 0, 'it fills its panel and does not start');
    await page.evaluate(() => document.getElementById('t').parentElement.remove());
    await add(page, { arrival: WALL }, { style: 'width:450px;height:20000px' });
    await page.evaluate(() => { const el = document.getElementById('t'); scrollBy(0, el.getBoundingClientRect().top - 400); });
    await tick(page);
    assert.deepEqual([(await state(page)).raf, (await state(page)).clock], [false, 0], 'half a window of it');
    await page.evaluate(() => scrollBy(0, 1000));
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0; });
    assert.ok((await state(page)).clock > 0, 'it fills the window and does not start');
  } finally { await browser.close(); }
});

test('arrival: the pause button keeps focus at the end and becomes Replay', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL }, { seen: true, attrs: { 'pause-button': '' } });
    const button = page.locator('#t .field__pause');
    await button.focus();
    const held = () => page.evaluate(() => [document.activeElement === document.querySelector('#t .field__pause'), document.activeElement.textContent]);
    await page.waitForFunction(() => document.querySelector('#t .field__pause').textContent === 'Replay');
    assert.deepEqual(await held(), [true, 'Replay']);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => { const el = document.getElementById('t'); return el.clock_s > 0.1; });
    assert.deepEqual(await held(), [true, 'Pause motion']);
    const s = await state(page);
    assert.ok(s.raf && s.clock < 1.5 && !s.hatched, 'replays');
    await page.keyboard.press('Enter');
    assert.deepEqual(await held(), [true, 'Play motion']);
    assert.equal((await state(page)).raf, false);
  } finally { await browser.close(); }
});

test('labels read left to right on a right-to-left page', () => rest(async (page) => {
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  for (const prop of ['arrival', 'elevation']) {
    await add(page, { [prop]: [[0, 5, 10], [0, 5, 10]] }, { seen: true, attrs: { unit: 'min', interval: '1' } });
    const directions = await page.evaluate(() => {
      const el = document.getElementById('t');
      const g = el.canvas.getContext('2d');
      const seen = [];
      const real = g.fillText;
      g.fillText = function (text, ...a) { seen.push([text, this.direction]); return real.call(this, text, ...a); };
      el.clock_s = 4;
      el.draw(0);
      g.fillText = real;
      return seen;
    });
    assert.ok(directions.length > 0, prop);
    assert.deepEqual(directions.filter(([, d]) => d !== 'ltr'), [], prop);
  }
}));

test('arrival: hatching reaches into the corners where never-reached ground meets the edge of the map', () => rest(async (page) => {
  // samples 30 px apart; columns 3 to 6 of the top two rows were never reached, so the hatching runs from x 75 to 195
  await add(page, { arrival: Array.from({ length: 9 }, (_, j) => Array.from({ length: 11 }, (_, i) => (j < 2 && i >= 3 && i <= 6 ? null : i + j))) }, { seen: true, style: 'width:300px;height:240px' });
  await frame(page, 4);
  const inside = await page.evaluate(() => {
    const el = document.getElementById('t');
    const g = el.canvas.getContext('2d');
    return [[77, 1], [193, 1]].map(([x, y]) => g.isPointInPath(el.cache.region, x * el.px, y * el.px, 'evenodd'));
  });
  assert.deepEqual(inside, [true, true]);
}));

test('arrival: the interpolated times have no steps in them beside never-reached ground', () => rest(async (page) => {
  // a curved field with two bites out of it; neighbouring samples differ by at most 1.5
  const grid = Array.from({ length: 17 }, (_, j) => Array.from({ length: 25 }, (_, i) =>
    (Math.hypot(i - 11, j - 2) < 3.2 || Math.hypot(i - 19, j - 13) < 2.5 ? null : Math.hypot(i - 2, j - 10) * (1 + 0.3 * Math.sin(i / 3)))));
  // the steepest change per drawing step, in time per sample: a slope reads the same on any drawing grid,
  // a step grows as the grid gets finer
  const steepest = async (width, height) => {
    await add(page, { arrival: grid }, { seen: true, style: `width:${width}px;height:${height}px` });
    await frame(page, 4);
    return page.evaluate(() => {
      const { field, cols, rows } = document.getElementById('t');
      const per = (cols - 1) / 24;
      let worst = 0;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v = field[j * cols + i];
        for (const n of [i + 1 < cols ? field[j * cols + i + 1] : NaN, j + 1 < rows ? field[(j + 1) * cols + i] : NaN]) {
          if (Math.abs(n - v) * per > worst) worst = Math.abs(n - v) * per;
        }
      }
      return worst;
    });
  };
  const [coarse, fine] = [await steepest(360, 240), await steepest(1440, 960)];
  assert.ok(fine < coarse * 1.3, `the field jumps: ${coarse.toFixed(1)} per sample on a coarse grid, ${fine.toFixed(1)} on a fine one`);
}));

test('arrival: a level that lands exactly on a sample beside never-reached ground grows no spur', () => rest(async (page) => {
  // cut from the flood sample: the sample under the gap (column 5, row 4) is exactly 5, one of the levels
  const grid = [[7.6, null, null, null, null, null, null, null, 7.6, 7.5], [6.9, null, null, null, null, null, null, null, 6.8, 6.7],
    [6.2, null, null, null, null, null, null, null, 6.1, 6], [5.5, 5.9, 6.1, null, null, null, 5.6, 5.4, 5.3, 5.2],
    [4.9, 5.2, 5.3, 5.3, 5.1, 5, 4.8, 4.7, 4.6, 4.5], [4.2, 4.5, 4.5, 4.5, 4.4, 4.3, 4.1, 4, 4, 4], [3.5, 3.7, 3.8, 3.7, 3.7, 3.6, 3.5, 3.5, 3.6, 3.7]];
  await add(page, { arrival: grid }, { seen: true, style: 'width:276px;height:184px', attrs: { interval: '1' } });
  await frame(page, 4);
  const worst = await page.evaluate(() => Math.max(...document.getElementById('t').cache.levels.find((l) => l.value === 5).lines.flatMap(({ points }) => {
    // steps shorter than a pixel say nothing about the shape
    const p = points.filter((q, i) => !i || Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 1);
    return p.slice(2).map((c, i) => {
      const turn = Math.atan2(c[1] - p[i + 1][1], c[0] - p[i + 1][0]) - Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
      return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180 / Math.PI;
    });
  })));
  assert.ok(worst < 75, `a corner of ${worst.toFixed(0)} degrees`);
}));

// a field's own demo, with motion allowed
const onDemo = async (piece, body) => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 }, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(new URL(`../${piece}/demo.html?theme=paper&bare`, import.meta.url).href);
    await body(page, page.locator(piece).first());
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
};

// field-dots swells under the pointer and rests flat, so a frame left over from motion shows
test("field-base: reduced motion turned on mid-play draws field-dots's resting frame", () => onDemo('field-dots', async (page, el) => {
  await el.scrollIntoViewIfNeeded();
  await el.hover({ position: { x: 80, y: 60 } });
  await page.waitForFunction(() => { const e = document.querySelector('field-dots'); return e.raf && e.lens > 0.5; });
  assert.equal(await el.evaluate((e) => !!e.raf && e.lens > 0.5), true, 'it should be moving, swelled under the pointer');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tick(page);
  const [raf, same] = await el.evaluate((e) => {
    const shown = e.canvas.toDataURL();
    e.draw(e.time_s);
    return [!!e.raf, e.canvas.toDataURL() === shown];
  });
  assert.deepEqual([raf, same], [false, true], 'the frame left up is not the resting one');
}));

test('field-base: a shader field hides its canvas while the WebGL context is lost', () => onDemo('field-engrave', async (page, el) => {
  await el.scrollIntoViewIfNeeded();
  const seen = () => el.evaluate((e) => getComputedStyle(e.canvas).visibility);
  await el.evaluate((e) => { window.loss = e.gl.getExtension('WEBGL_lose_context'); window.loss.loseContext(); });
  await page.waitForFunction(() => getComputedStyle(document.querySelector('field-engrave').canvas).visibility === 'hidden');
  assert.equal(await seen(), 'hidden');
  await el.evaluate(() => window.loss.restoreContext());
  await page.waitForFunction(() => getComputedStyle(document.querySelector('field-engrave').canvas).visibility === 'visible');
  assert.equal(await seen(), 'visible');
  assert.equal(await el.evaluate((e) => !!e.program), true);
}));

/* whether anything is on the canvas */
const painted = (page) => page.evaluate(() => { const c = document.getElementById('t').canvas; return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); });
/* sets an attribute on #t and says what was thrown from the callback */
const refusedAttribute = (page, name, value) => page.evaluate(([name, value]) => {
  let message = '';
  const hear = (e) => { message = e.message; e.preventDefault(); };
  addEventListener('error', hear);
  document.getElementById('t').setAttribute(name, value);
  removeEventListener('error', hear);
  return message;
}, [name, value]);

test('arrival: the button stays the same node, and focused, through data changes; it changes only with the mode', async () => {
  const { browser, page, errors } = await open();
  try {
    await add(page, { arrival: WALL }, { seen: true, attrs: { 'pause-button': '' } });
    await page.locator('#t .field__pause').focus();
    const later = WALL.map((r) => r.map((v) => (v === null ? v : v * 2)));
    const kept = await page.evaluate((later) => {
      const el = document.getElementById('t'), button = el.querySelector('.field__pause');
      const same = () => el.querySelector('.field__pause') === button && document.activeElement === button;
      return [() => { el.arrival = later; }, () => { el.arrival = el.arrival; }, () => { el.origin = [1, 1]; }, () => el.setAttribute('arrival', JSON.stringify(later))]
        .map((change) => { change(); return same(); });
    }, later);
    assert.deepEqual(kept, [true, true, true, true]);
    // to the backdrop and back: each mode gets the button that works for it
    // finished, so a button still wired to Replay would do nothing on the backdrop
    await page.evaluate(() => { const el = document.getElementById('t'); el.clock_s = 4; el.arrival = null; });
    await page.locator('#t .field__pause').click();
    assert.equal(await page.evaluate(() => document.getElementById('t').paused), true, 'the backdrop pauses');
    await page.evaluate((grid) => { const el = document.getElementById('t'); el.paused = false; el.clock_s = 4; el.arrival = grid; }, WALL);
    await page.locator('#t .field__pause').click();
    assert.equal(await page.evaluate(() => document.getElementById('t').clock_s < 1), true, 'Replay replays');
    // an element that began as the backdrop gets the arrival button when it is given data
    await add(page, {}, { seen: true, attrs: { 'pause-button': '' } });
    await page.evaluate((grid) => { const el = document.getElementById('t'); el.clock_s = 4; el.arrival = grid; }, WALL);
    await page.locator('#t .field__pause').click();
    assert.equal(await page.evaluate(() => document.getElementById('t').clock_s < 1), true, 'Replay, not pause');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

// 0 to 72 h needs 71 lines an hour apart
const DAYS = [[0, 24, 48, 72], [0, 24, 48, 72]];

test('arrival: a refused map draws nothing, not the decorative contours', () => rest(async (page) => {
  await add(page, {}, { seen: true, attrs: { interval: '1' } });
  assert.equal(await painted(page), true, 'the backdrop, before arrival is asked for');
  assert.match(await thrown(page, { arrival: DAYS }), /limit is 60/);
  assert.deepEqual([await painted(page), await page.locator('#t p').count(), (await state(page)).raf], [false, 0, false], 'property');
  await page.evaluate(() => { document.getElementById('t').refresh(); });
  assert.equal(await painted(page), false, 'still nothing on a repaint');
  await page.evaluate((grid) => { document.getElementById('t').arrival = grid; }, WALL);
  assert.equal(await painted(page), true, 'good data draws');
  for (const bad of ['[[', JSON.stringify(DAYS)]) {
    await add(page, {}, { seen: true, attrs: { interval: '1' } });
    assert.notEqual(await refusedAttribute(page, 'arrival', bad), '');
    assert.equal(await painted(page), false, `attribute ${bad}`);
  }
  // and runs no loop over the blank, though motion is allowed
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await add(page, {}, { seen: true, attrs: { interval: '1', 'pause-button': '' } });
  await thrown(page, { arrival: DAYS });
  await tick(page);
  assert.deepEqual([(await state(page)).raf, await page.locator('#t button').count()], [false, 0]);
}));

test('arrival: an interval refused on a live map blanks it at once; refused data leaves the old map', () => rest(async (page) => {
  await add(page, { arrival: WALL }, { seen: true, attrs: { interval: '1' } });
  assert.match(await thrown(page, { arrival: DAYS }), /limit is 60/);
  assert.deepEqual(await page.evaluate(() => { const el = document.getElementById('t'); el.refresh(); return el.arrival; }), WALL);
  assert.equal(await painted(page), true, 'the old map stays');
  for (const bad of ['0.01', '-2']) {
    await page.evaluate(() => document.getElementById('t').setAttribute('interval', '1'));
    assert.equal(await painted(page), true);
    assert.notEqual(await refusedAttribute(page, 'interval', bad), '');
    assert.deepEqual([await painted(page), await page.locator('#t p').count()], [false, 0], `interval ${bad}`);
    await page.evaluate(() => { document.getElementById('t').style.width = '400px'; });
    await tick(page);
    assert.equal(await painted(page), false, 'and after a resize');
  }
  await page.evaluate(() => document.getElementById('t').setAttribute('interval', '2'));
  assert.deepEqual([await painted(page), await page.locator('#t p').count()], [true, 1], 'a good interval brings it back');
}));

test('arrival: scrolled away mid-play, then nothing may move: that was its showing', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL }, { seen: true });
    await page.waitForFunction(() => document.getElementById('t').clock_s > 0.3);
    await page.evaluate(() => { document.querySelector('main').style.paddingBottom = '300vh'; scrollTo(0, document.body.scrollHeight); });
    await page.waitForFunction(() => { const el = document.getElementById('t'); return !el.enough && !el.visible; });
    assert.ok((await state(page)).clock < 4, 'mid-play');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tick(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await tick(page);
    assert.equal((await state(page)).clock, 4);
  } finally { await browser.close(); }
});

test('arrival: beside never-reached ground the drawn times stay true', () => rest(async (page) => {
  // value of the drawing point at sample (col, row) of #t
  const value = (grid, col, row) => page.evaluate(([col, row]) => {
    const { field, cols, rows, arrival } = document.getElementById('t');
    return field[Math.round(row * (rows - 1) / (arrival.length - 1)) * cols + Math.round(col * (cols - 1) / (arrival[0].length - 1))];
  }, [col, row]);
  const draw = async (grid, style) => { await add(page, { arrival: grid }, { seen: true, style }); await frame(page, 4); };
  // never-reached samples touching at a corner close the way between them
  await draw([[1, null], [null, 3]], 'width:240px;height:240px');
  assert.ok(Number.isNaN(await value(null, 0.5, 0.5)), 'the middle of two diagonal nulls');
  // along a grid line the curve is the same whether or not never-reached ground is near (6.25, not the chord's 6.5)
  const squares = [0, 1, 4, 9, 16, 25];
  await draw([squares, squares.map((v, i) => (i === 4 ? null : v)), squares, squares], 'width:400px;height:240px');
  assert.ok(Math.abs(await value(null, 2.5, 0) - 6.25) < 1e-3, `on the line: ${await value(null, 2.5, 0)}`);
  // and no point gets a time outside those around it: unclamped, this one comes to -0.2
  await draw([[9, 2, 6, 9], [2, null, 0, 8], [0, 0, 1, 9], [7, 1, 5, 0]], 'width:240px;height:240px');
  const at = await value(null, 1.75, 1.5);
  assert.ok(at >= 0 && at <= 1, `outside the samples around it: ${at}`);
}));

test('arrival: a map over a hundred windows tall plays once it fills the window', async () => {
  const { browser, page } = await open();
  try {
    await add(page, { arrival: WALL }, { style: 'width:450px;height:100000px' });
    // a sliver first, so the callback that sees it enter is not the one that sees it fill the window
    await page.evaluate(() => { const el = document.getElementById('t'); scrollBy(0, el.getBoundingClientRect().top - (innerHeight - 60)); });
    await tick(page);
    assert.equal((await state(page)).clock, 0);
    await page.evaluate(() => scrollBy(0, 2000));
    await page.waitForFunction(() => document.getElementById('t').clock_s > 0, null, { timeout: 3000 });
  } finally { await browser.close(); }
});

test('demo: the flood lines near the upper dry patch have no detached ends or kinks', async () => {
  for (const width of [1440, 390]) {
    const { browser, page } = await open({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    try {
      await page.waitForFunction(() => document.getElementById('flood').cache);
      const found = await page.evaluate(() => {
        const el = document.getElementById('flood');
        const sx = el.w / 24, sy = el.h / 16;
        const near = ([x, y]) => y < 6 && x > 5 && x < 17;
        const found = [];
        for (const level of el.cache.levels) for (const line of level.lines) {
          const p = line.points.map(([x, y]) => [x / sx, y / sy]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.08);
          const length = p.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
          if (p.some(near) && length < 3) found.push(`${level.value} h: a piece ${length.toFixed(1)} samples long`);
          for (let i = 2; i < p.length; i++) {
            const turn = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) - Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]);
            const degrees = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180 / Math.PI;
            if (near(p[i]) && degrees > 45) found.push(`${level.value} h: a ${degrees.toFixed(0)} degree turn`);
          }
        }
        return found;
      });
      assert.deepEqual(found, [], `at ${width}`);
    } finally { await browser.close(); }
  }
});

describe('field-contour', { concurrency: 4 }, () => { for (const [name, body] of cases) run(name, body); });
