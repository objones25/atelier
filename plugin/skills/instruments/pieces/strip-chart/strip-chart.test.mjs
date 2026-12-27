// Run: node --test plugin/skills/instruments/pieces/strip-chart/strip-chart.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const path = (f) => fileURLToPath(new URL(f, import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

/* a 400px chart, 20 s of paper, trace in pure red so it can be found on the canvas; `ages` are seconds before now */
async function chart(ages, attrs = '') {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><body style="width:400px"><strip-chart label="Probe" unit="°C" min="0" max="10" seconds="20" ${attrs} style="--strip-chart-ink:rgb(255,0,0)"></strip-chart></body>`);
  // real tokens: with none, the grid keeps the trace's red from the frame before
  for (const f of ['../../../foundations/assets/tokens.css', './strip-chart.css']) await page.addStyleTag({ path: path(f) });
  for (const f of ['../../assets/instrument.js', './strip-chart.js']) await page.addScriptTag({ path: path(f) });
  await page.evaluate((ages) => {
    const el = document.querySelector('strip-chart'), now = performance.now();
    for (const age of ages) el.push(7, now - age * 1000);
    el.draw();
  }, ages);
  return page;
}
/* is there trace ink in the column that shows `age` seconds ago? */
const inked = (page, age) => page.evaluate((age) => {
  const el = document.querySelector('strip-chart');
  el.draw();
  const c = el.canvas, dpr = c.width / c.clientWidth, nib = c.clientWidth - 14;
  const d = c.getContext('2d').getImageData(Math.round((nib - (age / 20) * nib) * dpr), 0, 1, c.height).data;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 60 && d[i + 2] < 60) return true;
  return false;
}, age);
const readout = (page) => page.locator('.strip-chart__value').textContent();
const NONE = /no signal since \d\d:\d\d:\d\d/;

for (const [how, attrs] of [['with expires="5"', 'expires="5"'], ['by default, from the sampling interval', '']]) {
  test(`a silent source stops the trace at its last sample, ${how}`, async () => {
    const page = await chart([17, 16, 15], attrs);
    assert.equal(await inked(page, 15.5), true, 'the samples are drawn');
    for (const age of [10, 5, 1, 0]) assert.equal(await inked(page, age), false, `no ink ${age} s ago`);
    assert.match(await readout(page), NONE);
    assert.match(await page.locator('[aria-live=polite]').textContent(), NONE);
    await page.close();
  });
}

test('a slow feed is not called silent: every 30 s, last one 40 s ago', async () => {
  const page = await chart([130, 100, 70, 40]);
  assert.doesNotMatch(await readout(page), /no signal/);
  assert.equal(await inked(page, 1), true, 'the pen still holds the value');
  await page.close();
});

test('one sample has no interval to judge by: not called silent, and no line is run on from it', async () => {
  const page = await chart([15]);
  assert.equal(await readout(page), '7 °C');
  assert.equal(await inked(page, 7), false);
  await page.close();
});

test('an outage stays blank after the signal returns', async () => {
  const page = await chart([18, 17, 16, 2, 1, 0], 'expires="5"');
  assert.equal(await inked(page, 9), false, 'not joined across');
  assert.equal(await inked(page, 17), true);
  assert.equal(await inked(page, 0.5), true);
  assert.doesNotMatch(await readout(page), /no signal/);
  await page.close();
});

test('it goes silent on its own, without another push', async () => {
  const page = await chart([0.2, 0.1, 0], 'expires="0.3"');
  await page.waitForFunction(() => document.querySelector('.strip-chart__value').textContent.startsWith('no signal since'), null, { timeout: 3000 });
  await page.close();
});

test('an expires that is not a number of seconds above 0 is refused', async () => {
  const page = await chart([], 'expires="soon"');
  const message = await page.evaluate(() => { try { document.querySelector('strip-chart').push(1); return ''; } catch (e) { return e.message; } });
  assert.match(message, /expires/);
  await page.close();
});

test('the axis numbers stay clear of the punched holes, and of each other, at every height', async () => {
  for (const [height, max] of [['5rem', 900], ['8rem', 900], ['11rem', 12], ['16rem', 12000]]) {
    const page = await chart([3, 2, 1]);
    const { numbers, holes } = await page.evaluate(([height, max]) => {
      const el = document.querySelector('strip-chart'), proto = CanvasRenderingContext2D.prototype, { arc, fillText } = proto;
      el.setAttribute('max', max);
      el.style.setProperty('--strip-chart-height', height);
      const numbers = [], holes = [];
      proto.arc = function (x, y, r, ...rest) { holes.push({ left: x - r, right: x + r, top: y - r, bottom: y + r }); return arc.call(this, x, y, r, ...rest); };
      proto.fillText = function (text, x, y) {
        const m = this.measureText(text);
        numbers.push({ text, left: x - m.actualBoundingBoxLeft, right: x + m.actualBoundingBoxRight, top: y - m.actualBoundingBoxAscent, bottom: y + m.actualBoundingBoxDescent });
        return fillText.call(this, text, x, y);
      };
      el.draw();
      Object.assign(proto, { arc, fillText });
      return { numbers, holes };
    }, [height, max]);
    // the holes travel the whole width, so a number that enters their row is covered sooner or later
    const inRow = (a, b) => a.top < b.bottom && b.top < a.bottom;
    const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    assert.ok(numbers.length >= 2 && holes.length > 2, `${height}: drew ${numbers.length} numbers, ${holes.length} holes`);
    numbers.forEach((n, i) => {
      assert.ok(!holes.some((h) => inRow(n, h)), `${height}: ${n.text} sits on a hole`);
      assert.ok(!numbers.slice(i + 1).some((m) => meet(n, m)), `${height}: ${n.text} sits on another number`);
    });
    await page.close();
  }
});

test('forced colours: the canvas is drawn in system colours', async () => {
  const page = await chart([3, 2, 1]);
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
  assert.equal(await inked(page, 2), false, 'not the theme ink');
  assert.equal(await page.evaluate(() => {
    const el = document.querySelector('strip-chart'), c = el.canvas, dpr = c.width / c.clientWidth, nib = c.clientWidth - 14;
    const probe = document.createElement('canvas').getContext('2d');
    probe.fillStyle = 'Highlight';
    probe.fillRect(0, 0, 1, 1);
    const want = probe.getImageData(0, 0, 1, 1).data.slice(0, 3).join();
    const d = c.getContext('2d').getImageData(Math.round((nib - 0.1 * nib) * dpr), 0, 1, c.height).data;
    for (let i = 0; i < d.length; i += 4) if (d.slice(i, i + 3).join() === want) return true;
    return false;
  }), true, 'the trace is Highlight');
  await page.close();
});

test('the trace does not strike through an axis number', async () => {
  // a full paper of readings at the middle of the scale, so the trace runs where the middle number sits
  const page = await chart(Array.from({ length: 41 }, (_, i) => 20 - i / 2), 'data-full');
  const red = await page.evaluate(() => {
    const el = document.querySelector('strip-chart'), proto = CanvasRenderingContext2D.prototype, { fillText } = proto;
    el.setAttribute('max', '14');
    let box;
    proto.fillText = function (text, x, y) {
      const m = this.measureText(text);
      if (text === 7) box = [x, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent];
      return fillText.call(this, text, x, y);
    };
    el.draw();
    proto.fillText = fillText;
    const c = el.canvas, dpr = c.width / c.clientWidth;
    const d = c.getContext('2d').getImageData(...box.map((v) => Math.round(v * dpr))).data;
    let red = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 60 && d[i + 2] < 60) red++;
    return red;
  });
  assert.equal(red, 0);
  await page.close();
});
