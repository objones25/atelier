// Run from the repo root: node plugin/skills/dataviz/pieces/string-timetable/test.mjs  (logic tests are in string-timetable.test.mjs)
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><div id="slot" style="width:700px"></div>' }));
await page.goto('http://piece.test/');
for (const s of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', 'string-timetable.css']) await page.addStyleTag({ path: file(s) });
for (const s of ['../../assets/viz-core.js', 'string-timetable.js']) await page.addScriptTag({ path: file(s) });
const $ = (fn) => page.evaluate(fn);

await $(() => document.getElementById('slot').append(atelierViz.stringTimetable([
  { name: 'Early', calls: [{ stop: 'A', depart: 420 }, { stop: 'B', arrive: 430, depart: 445 }, { stop: 'C', arrive: 480 }] },
  { name: 'Return', calls: [{ stop: 'C', depart: 450 }, { stop: 'A', arrive: 510 }] },
], { stops: [{ name: 'A', at: 0 }, { name: 'B', at: 3 }, { name: 'C', at: 12 }], now: 440, unit: 'km' })));

// stops are spaced by distance
const ys = await $(() => [...document.querySelectorAll('.string-timetable__stopline')].map((l) => l.y1.baseVal.value));
assert.equal(ys.length, 3);
assert.ok(Math.abs((ys[2] - ys[1]) / (ys[1] - ys[0]) - 3) < 0.01, String(ys));
// directions differ by dash, and a dwell is a flat run
const lines = await $(() => [...document.querySelectorAll('.string-timetable__line')].map((p) => ({ dash: getComputedStyle(p).strokeDasharray, d: p.getAttribute('d') })));
assert.notEqual(lines[0].dash, lines[1].dash);
const pts = lines[0].d.match(/[ML][\d.]+ [\d.]+/g).map((s) => s.slice(1).split(' ').map(Number));
assert.equal(pts.length, 4);
assert.equal(pts[1][1], pts[2][1]);
assert.ok(pts[2][0] > pts[1][0]);
assert.equal(await $(() => document.querySelectorAll('.string-timetable__now').length), 1);
assert.match(await $(() => document.querySelector('.string-timetable__next').textContent), /^Next departure: 07:25 from B to C \(Early\)\.$/);
// one table per direction, columns in travel order
assert.deepEqual(await $(() => [...document.querySelectorAll('.viz__data')].map((d) => [d.querySelector('summary').textContent, [...d.querySelectorAll('thead th')].map((t) => t.textContent).join('|')])),
  [['Times to C', 'Trip|A (0 km)|B (3 km)|C (12 km)'], ['Times to A', 'Trip|C (12 km)|B (3 km)|A (0 km)']]);
assert.match(await $(() => document.querySelector('.viz__data tbody tr').textContent), /07:00arr 07:10, dep 07:2508:00/);
// one tab stop; down reaches the other direction
await page.locator('.viz__mark').first().focus();
await page.keyboard.press('ArrowDown');
assert.match(await $(() => document.activeElement.getAttribute('aria-label')), /^Return, to A/);
assert.equal(await $(() => document.querySelectorAll('.viz__mark[tabindex="0"]').length), 1);
// no now, no line and no sentence
assert.equal(await $(() => atelierViz.stringTimetable([{ name: 'x', calls: [{ stop: 'A', depart: 1 }, { stop: 'B', arrive: 9 }] }], { stops: [{ name: 'A', at: 0 }, { name: 'B', at: 1 }] }).querySelectorAll('.string-timetable__now, .string-timetable__next').length), 0);

// forced colours: the now label takes the text colour like the other labels
await page.emulateMedia({ forcedColors: 'active' });
const fills = await $(() => ['.string-timetable__nowtext', '.viz__plot > text'].map((s) => getComputedStyle(document.querySelector(s)).fill));
assert.equal(fills[0], fills[1], 'now label in forced colours');
await page.emulateMedia({ forcedColors: 'none' });
// on a narrow screen the scroller opens on `now`, and a focused trip comes into view
await page.setViewportSize({ width: 390, height: 700 });
await $(() => {
  const slot = document.getElementById('slot');
  slot.style.width = '340px';
  slot.replaceChildren(atelierViz.stringTimetable([360, 720, 1080].map((t) => ({ name: `t${t}`, calls: [{ stop: 'A', depart: t }, { stop: 'B', arrive: t + 40 }] })),
    { stops: [{ name: 'A', at: 0 }, { name: 'B', at: 9 }], now: 1090 }));
});
const inView = () => $(() => {
  const s = document.querySelector('.string-timetable__scroll').getBoundingClientRect();
  const r = (document.activeElement.matches('.viz__mark') ? document.activeElement : document.querySelector('.string-timetable__now')).getBoundingClientRect();
  return r.left < s.right && r.right > s.left;
});
assert.ok(await inView(), 'now is in view');
await page.locator('.viz__mark[tabindex="0"]').focus();
assert.ok(await inView(), 'the first trip scrolls into view on focus');
await page.keyboard.press('End');
assert.ok(await inView(), 'the last trip scrolls into view on focus');

// a branch line of 17 stops fits without asking for a height; a height too small to hold the names says what would
const branch = (n, height) => page.evaluate(({ n, height }) => {
  const stops = Array.from({ length: n }, (_, i) => ({ name: `S${i}`, at: i }));
  try {
    const fig = atelierViz.stringTimetable([{ name: 't', calls: [{ stop: 'S0', depart: 0 }, { stop: `S${n - 1}`, arrive: 60 }] }], { stops, height });
    document.getElementById('slot').replaceChildren(fig);
    const tops = [...fig.querySelectorAll('.string-timetable__stop')].map((s) => s.getBoundingClientRect().top);
    return { gap: Math.min(...tops.slice(1).map((t, i) => t - tops[i])), svg: fig.querySelector('.viz__plot').height.baseVal.value };
  } catch (e) { return { error: e.message }; }
}, { n, height });
const long = await branch(17);
assert.equal(long.error, undefined, '17 stops at the default height');
assert.ok(long.gap >= 17.9, `names do not overlap: ${long.gap}`);
assert.equal((await branch(3)).svg, 240 + 44, 'a short line keeps the 240px default');
assert.equal((await branch(16, 240)).error, undefined, 'an explicit height that fits still works');
assert.match((await branch(17, 240)).error, /17 stops need a `height` of at least 253/);
assert.equal((await branch(17, 253)).error, undefined, 'the named minimum is enough');

// appended after an await, the scroller still opens on `now`
const late = await $(async () => {
  const fig = atelierViz.stringTimetable([360, 720, 1080].map((t) => ({ name: `t${t}`, calls: [{ stop: 'A', depart: t }, { stop: 'B', arrive: t + 40 }] })),
    { stops: [{ name: 'A', at: 0 }, { name: 'B', at: 9 }], now: 1090 });
  await new Promise((r) => setTimeout(r, 20));
  const slot = document.getElementById('slot');
  slot.replaceChildren(fig);
  const frames = async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); };
  await frames();
  const scroll = fig.querySelector('.string-timetable__scroll');
  const first = scroll.scrollLeft;
  // it scrolls once: a reader's own position survives a later resize
  scroll.scrollLeft = 0;
  slot.style.width = '320px';
  await frames();
  return { first, after: scroll.scrollLeft };
});
assert.ok(late.first > 0, 'now is in view after a delayed append');
assert.equal(late.after, 0, 'a resize does not move the reader');

await browser.close();
assert.deepEqual(errors, []);
console.log('string-timetable: all checks passed');
