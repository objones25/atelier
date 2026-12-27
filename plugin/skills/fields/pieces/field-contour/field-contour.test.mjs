// Run: node --test plugin/skills/fields/pieces/field-contour/field-contour.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

test('contour lines are joined curves with no sharp corners', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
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
  const browser = await chromium.launch();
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
    await page.waitForTimeout(100);
    const [on, after] = await read();
    assert.equal(on, true);
    assert.ok(after > draws, 'no repaint when forced colours turn on');
    await page.emulateMedia({ forcedColors: 'none' });
    await page.waitForTimeout(100);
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
  await new Promise((r) => setTimeout(r, 100));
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
    await page.waitForTimeout(500);
    assert.deepEqual([(await read()).raf, (await read()).clock], [false, 0], 'must wait until seen');
    await page.evaluate(() => { const el = document.getElementById('t'); el.style.marginTop = ''; document.querySelector('main').prepend(el); });
    await page.waitForTimeout(1000);
    const mid = await read();
    assert.ok(mid.raf && mid.clock > 0.5 && mid.clock < 1.5, `playing: ${mid.clock}`);
    await page.waitForTimeout(3900);
    const end = await read();
    assert.equal(end.raf, false, 'rests after one pass, even with a pause button');
    assert.equal(end.frame.hatched, true);
    assert.equal(await page.locator('#t .field__pause').count(), 0, 'nothing left to pause');
    await page.locator('#t').hover();
    assert.equal((await read()).raf, false, 'the pointer does not restart it');
    await page.evaluate(() => document.getElementById('t').replay());
    await page.waitForTimeout(600);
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
    await page.waitForTimeout(4900);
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
    const read = () => page.evaluate(() => { const el = document.getElementById('t'); return el.clock_s > 0; });
    /* scrolls so that `px` of the map shows at the foot of the window */
    const show = async (px) => {
      await page.evaluate((px) => { const el = document.getElementById('t'); scrollBy(0, el.getBoundingClientRect().top - (innerHeight - px)); }, px);
      await page.waitForTimeout(400);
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
    await page.waitForTimeout(400);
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
