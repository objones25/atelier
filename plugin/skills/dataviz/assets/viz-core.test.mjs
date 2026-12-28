// Run: node --test plugin/skills/dataviz/assets/viz-core.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./viz-core.js');
const v = globalThis.atelierViz;

test('a linear scale rounds out to whole ticks and covers the data', () => {
  const s = v.scale(3, 97);
  assert.deepEqual(s.ticks, [0, 50, 100]);
  assert.equal(s.at(0), 0);
  assert.equal(s.at(50), 0.5);
  assert.equal(s.at(100), 1);
});

test('exact bounds are kept when asked for, with ticks only inside them', () => {
  const s = v.scale(1, 24, { exact: true });
  assert.equal(s.at(1), 0);
  assert.equal(s.at(24), 1);
  assert.ok(s.ticks.length >= 2 && s.ticks.every((t) => t >= 1 && t <= 24), String(s.ticks));
});

test('on a log scale 0.5 and 2 are the same distance from 1', () => {
  const s = v.scale(0.25, 4, { log: true });
  assert.ok(Math.abs((s.at(1) - s.at(0.5)) - (s.at(2) - s.at(1))) < 1e-12);
  assert.ok(s.ticks.includes(1));
});

test('log ticks stay few over many decades and at least two over a short range', () => {
  for (const [a, b] of [[1e-6, 1e9], [0.9, 1.1], [20, 2000], [1, 1], [3, 7]]) {
    const { ticks, at } = v.scale(a, b, { log: true });
    assert.ok(ticks.length >= 2 && ticks.length <= 9, `${a} to ${b}: ${ticks}`);
    assert.ok(at(a) >= -1e-9 && at(b) <= 1 + 1e-9, `${a} to ${b} is not covered`);
  }
});

test('ticks stay few and cover the data on random linear ranges', () => {
  let seed = 11;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    const a = (rnd() - 0.5) * 10 ** (rnd() * 8 - 3), b = a + rnd() * 10 ** (rnd() * 8 - 3);
    const { ticks, at } = v.scale(a, b);
    assert.ok(ticks.length >= 2 && ticks.length <= 8, `${a} to ${b}: ${ticks}`);
    assert.ok(at(a) >= -1e-6 && at(b) <= 1 + 1e-6);
  }
});

test('a scale refuses what it cannot draw', () => {
  assert.throws(() => v.scale(0, 10, { log: true }), /log/);
  assert.throws(() => v.scale(-1, 10, { log: true }), /log/);
  assert.throws(() => v.scale(5, 1), /min/);
  assert.throws(() => v.scale(NaN, 1), /finite/);
});

test('the headline is the worst finding, and a figure that cannot tell blocks the all-clear', () => {
  const f = (state, text) => ({ finding: { state, text } });
  assert.equal(v.headline([f('quiet', 'a'), f('look', 'b'), f('act', 'c'), f('cannot-tell', 'd')]).text, 'c');
  assert.equal(v.headline([f('quiet', 'a'), f('look', 'b'), f('cannot-tell', 'd')]).text, 'b');
  assert.deepEqual(v.headline([f('quiet', 'a'), f('cannot-tell', 'd')]), { state: 'cannot-tell', text: 'd' });
  assert.deepEqual(v.headline([f('quiet', 'a'), f('info', 'b')]), { state: 'quiet', text: 'Nothing needs you.' });
  // figures that only inform have judged nothing, so there is no all-clear to give
  assert.deepEqual(v.headline([f('info', 'b'), f('info', 'c')]), { state: 'info', text: 'b' });
  assert.throws(() => v.headline([]), /at least one/);
  assert.throws(() => v.headline([{}]), /finding/);
});

test('the drawn finding names its state in words, and points land on their ticks', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 500 } });
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['./viz-core.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.addStyleTag({ path: fileURLToPath(new URL('./viz-core.css', import.meta.url)) });
    const out = await page.evaluate(() => {
      const v = atelierViz, fig = v.figure('t', 'test');
      document.body.append(fig);
      v.finding(fig, { state: 'look', text: 'Point 6 is above the limit.', asOf: '11:40' });
      const frame = v.frame(fig, { x: { min: 1, max: 100, log: true, label: 'Cases' }, y: { min: 0, max: 10, label: 'Rate' }, height: 200 });
      const dot = v.svg('circle', { cx: `${frame.x(10)}%`, cy: frame.y(5), r: 1 }, frame.svg);
      const mid = (n) => { const r = n.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
      const tick = (axis, text) => [...fig.querySelectorAll(`.viz-frame__${axis} span`)].find((n) => n.textContent === text);
      let bad = null;
      try { v.finding(fig, { state: 'fine', text: 'x' }); } catch (e) { bad = e.message; }
      return { text: fig.querySelector('.viz__finding').textContent, state: fig.finding.state, dot: mid(dot), x: mid(tick('x', '10'))[0], y: mid(tick('y', '5'))[1], bad };
    });
    assert.match(out.text, /Look.*Point 6 is above the limit\..*11:40/);
    assert.equal(out.state, 'look');
    assert.ok(Math.abs(out.dot[0] - out.x) < 1, `x ${out.dot[0]} against tick ${out.x}`);
    assert.ok(Math.abs(out.dot[1] - out.y) < 1.5, `y ${out.dot[1]} against tick ${out.y}`);
    assert.match(out.bad, /state/);
  } finally { await browser.close(); }
});

test('a frame takes its own x ticks, scrub a starting point, and one-dimensional marks answer both arrow pairs', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 500 } });
    await page.setContent('<!doctype html><body></body>');
    await page.addScriptTag({ path: fileURLToPath(new URL('./viz-core.js', import.meta.url)) });
    const out = await page.evaluate(() => {
      const v = atelierViz, fig = v.figure('t', 'test');
      document.body.append(fig);
      const frame = v.frame(fig, { x: { min: 0, max: 10, ticks: [{ at: 0, label: 'Jan' }, { at: 5, label: 'Jun' }] }, y: { min: 0, max: 1 } });
      v.scrub(fig, [{ node: frame.svg, label: 'plot', text: (i) => `at ${i}` }], 10, (i) => i * 10, null, { start: 3 });
      const before = frame.svg.getAttribute('aria-valuenow');
      frame.svg.focus();
      const press = (key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      press('ArrowRight');
      const walk = (rows, key) => {
        const host = v.figure('m', 'marks');
        document.body.append(host);
        const node = (text) => ({ node: v.html('button', {}, host, text), text });
        const made = rows.map((row) => row.map(node));
        v.marks(host, made);
        made[0][0].node.focus();
        press(key);
        return document.activeElement.textContent;
      };
      return {
        ticks: [...fig.querySelectorAll('.viz-frame__x span')].map((n) => [n.textContent, n.style.getPropertyValue('--at')]),
        before, after: frame.svg.getAttribute('aria-valuenow'),
        rowDown: walk([['a', 'b']], 'ArrowDown'), columnRight: walk([['a'], ['b']], 'ArrowRight'), gridDown: walk([['a', 'b'], ['c', 'd']], 'ArrowDown'),
      };
    });
    assert.deepEqual(out.ticks, [['Jan', '0'], ['Jun', '50']]);
    assert.deepEqual([out.before, out.after], ['3', '4']);
    assert.deepEqual([out.rowDown, out.columnRight, out.gridDown], ['b', 'b', 'c']);
  } finally { await browser.close(); }
});

test('places: decimals that show a size to two significant digits, so a small one does not print as 0', () => {
  assert.deepEqual([250, 39, 3.9, 0.25, 0.04, 0.001, 0.00015].map((size) => v.places(size)), [0, 0, 1, 2, 3, 4, 5]);
  assert.equal(v.places(-0.25), 2);
  assert.equal(v.places(0), 0);
  assert.throws(() => v.places(NaN), /places/);
});

test('formatter: a negative value that rounds to nothing prints 0, not -0', () => {
  assert.equal(v.formatter({ digits: 1 })(-0.04), '0');
  assert.equal(v.formatter()(-0), '0');
  assert.equal(v.formatter({ digits: 1, unit: 'g/dL' })(-0.26), '-0.3 g/dL');
});
