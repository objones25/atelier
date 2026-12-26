// Behaviour check for the kit in a real browser. Run from the repo root: node plugin/skills/dataviz/test/behaviour.test.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(new URL('../pieces/kpi-tile/demo.html?bare', import.meta.url).href);
const tile = page.locator('figure.kpi').first();
const read = () => tile.evaluate((f) => [f.querySelector('.kpi__value').textContent, f.querySelector('.kpi__delta').textContent]);
const spark = tile.locator('.kpi__spark svg').first();
const before = await read();
const box = await spark.boundingBox();
await page.mouse.move(box.x + 2, box.y + box.height / 2);
const during = await read();
assert.notDeepEqual(during, before, 'the headline shows the scrubbed point');
assert.equal(await tile.locator('.viz__tip:visible').count(), 0, 'no floating tip over the tile');
assert.equal((await spark.boundingBox()).y, box.y, 'nothing moves under the pointer');
await page.mouse.move(0, 0);
assert.deepEqual(await read(), before, 'today is restored');

await page.goto(new URL('../pieces/chart-notes/demo.html?bare', import.meta.url).href);
const off = await page.evaluate(() => {
  const V = atelierViz, items = [{ name: 'a', before: 100, after: 300 }, { name: 'b', before: 250, after: 150 }];
  const fig = V.slopeChart(items, { labels: ['then', 'now'], unit: 'ms' });
  document.body.append(fig);
  V.chartNotes(fig, [{ at: 'now', series: 'a', text: 'slower' }, { y: 100, text: 'floor' }]);
  const dot = Number(fig.querySelector('.slope__dot').getAttribute('cy'));
  const line = Number(fig.querySelector('.chart-notes__line').getAttribute('y1'));
  return { off_px: Math.abs(line - dot), where: fig.querySelector('.chart-notes__list').textContent };
});
assert.ok(off.off_px < 0.01, 'the threshold sits on the chart scale');
assert.match(off.where, /a, now: 300 ms/, 'the hidden note text has the unit');

await page.goto(new URL('../pieces/marey-chart/demo.html?bare', import.meta.url).href);
for (const id of ['ci', 'lab']) {
  const { bars, rows } = await page.evaluate((id) => {
    const fig = document.querySelector(`#${id} figure`), min = id === 'ci' ? 8 : 3;
    return {
      bars: [...fig.querySelectorAll('.marey__stall')].map((p) => { const b = p.getBBox(); return [b.x, b.x + b.width, b.y]; }),
      rows: [...fig.querySelectorAll('tbody tr')].filter((r) => parseFloat(r.cells[4].textContent) >= min).length,
    };
  }, id);
  assert.equal(bars.length, rows, `${id}: the table lists each stall`);
  assert.ok(bars.length > 1, id);
  bars.forEach(([a, b, y], i) => bars.slice(i + 1).forEach(([c, d, z]) => assert.ok(b < c || d < a || Math.abs(y - z) >= 4, `${id}: two waits drawn on top of each other`)));
}

await page.goto(new URL('../pieces/uptime-strip/demo.html?bare', import.meta.url).href);
const strips = await page.evaluate(() => {
  const one = [{ name: 'Search', days: [{ date: '2026-12-24', status: 'ok' }, { date: '2026-12-25', status: 'ok' }] }];
  const read = (fig) => ({ names: fig.querySelectorAll('.uptime__name').length, axis: [...fig.querySelectorAll('.uptime__axis span')].map((s) => s.textContent) });
  return [read(atelierViz.uptimeStrip(one, { title: 'Search uptime' })), read(atelierViz.uptimeStrip(one)), read(atelierViz.uptimeStrip(one, { formatDate: (d) => d.slice(5) }))];
});
assert.deepEqual(strips.map((s) => s.names), [0, 1, 1], 'a title already names a lone service');
assert.deepEqual(strips[0].axis, ['24 December', '25 December']);
assert.deepEqual(strips[2].axis, ['12-24', '12-25']);

// in a CSS-scaled ancestor (a preview, a zoomed slide) the tip stays over its mark
await page.goto(new URL('../pieces/waffle-chart/demo.html?bare', import.meta.url).href);
await page.evaluate(() => { Object.assign(document.body.style, { transform: 'scale(0.5)', transformOrigin: '0 0' }); });
const mark = page.locator('.viz__mark').nth(3);
await mark.focus();
const astray = await mark.evaluate((node) => {
  const tip = node.closest('figure').querySelector('.viz__tip').getBoundingClientRect(), at = node.getBoundingClientRect(), fig = node.closest('figure').getBoundingClientRect();
  const centre = Math.max(fig.left + tip.width / 2, Math.min(at.left + at.width / 2, fig.right - tip.width / 2));
  return { x: Math.abs(tip.left + tip.width / 2 - centre), y: Math.min(Math.abs(at.top - tip.bottom - 3), Math.abs(tip.top - at.bottom - 3)) };
});
assert.ok(astray.x < 3 && astray.y < 3, `the tip is off by ${astray.x}px, ${astray.y}px`);

await browser.close();
assert.deepEqual(errors, []);
console.log('dataviz: all behaviour checks passed');
