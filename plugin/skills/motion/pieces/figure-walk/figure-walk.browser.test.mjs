import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const table = (rows, heads = ['2025', '2026']) => `<div class="figure-walk" id="w"><table><caption>Levels</caption><thead><tr><th scope="col">Reservoir</th>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, ...v]) => `<tr><th scope="row">${n}</th>${v.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const TWO = [['Ashmere', '38%', '71%'], ['Blackwater', '82%', '64%'], ['Hollin', '88%', '96%'], ['Kelder', '–', '33%']];
const html = (body) => `<!doctype html><html lang="en"><style>${read('../../../foundations/assets/tokens.css')}${read('../../../foundations/assets/base.css')}${read('figure-walk.css')}</style><body style="margin:40px">${body}
<script>${read('figure-walk.js')}</script><script>
const cells = (r) => [...w.querySelectorAll('tbody tr')[r].querySelectorAll('td')], dots = (r) => [...w.querySelectorAll('tbody tr')[r].querySelectorAll('.figure-walk__dot')];
const mid = (e) => { const b = e.getBoundingClientRect(); return b.left + b.width / 2; }, wait = (ms) => new Promise((f) => setTimeout(f, ms));
const at = (pct) => { const t = [...w.querySelectorAll('.figure-walk__tick')].map((e) => [parseFloat(e.textContent), e.getBoundingClientRect().left]); const [a, b] = [t[0], t.at(-1)]; return a[1] + (b[1] - a[1]) * (pct - a[0]) / (b[0] - a[0]); };
</script></body></html>`;
let browser; before(async () => { browser = await chromium.launch(); }); after(() => browser.close());
async function run(fn, { reducedMotion = 'no-preference', width = 1000, body = table(TWO), style = '' } = {}) {
  const page = await browser.newPage({ reducedMotion, viewport: { width, height: 800 } }); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent(html(body)); if (style) await page.addStyleTag({ content: style });
  const out = await page.evaluate(fn); assert.deepEqual(errors, []); await page.close(); return out;
}
describe('figure-walk', { concurrency: 4 }, () => {
  test('scale: zero based, round steps, covers the data', async () => {
    const o = await run(() => [figureWalk.scale([38, 96]), figureWalk.scale([3, 1240]), figureWalk.scale([-4, 7]), figureWalk.scale([0.02, 0.07]), figureWalk.scale([5], { min: 0, max: 10 })]);
    assert.deepEqual(o[0], { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] });
    assert.deepEqual(o[1].ticks, [0, 500, 1000, 1500]);
    assert.ok(o[2].min <= -4 && o[2].max >= 7 && o[2].ticks.includes(0));
    assert.ok(o[3].max >= 0.07 && o[3].ticks.length <= 6); assert.equal(o[4].max, 10);
  });
  test('scale refuses an empty or upside-down range', async () => {
    assert.deepEqual(await run(() => [[], [5]].map((v, i) => { try { figureWalk.scale(v, i ? { min: 9, max: 1 } : {}); return 'accepted'; } catch (e) { return /figure-walk/.test(e.message); } })), [true, true]);
  });
  test('in the chart every dot sits at its value on the axis', async () => {
    const o = await run(async () => { figureWalk(w).show('chart'); await wait(1600); return [[0, 0, 38], [0, 1, 71], [1, 0, 82], [2, 1, 96]].map(([r, c, v]) => mid(dots(r)[c]) - at(v)); });
    assert.ok(o.every((d) => Math.abs(d) < 1.5), o.join());
  });
  test('figures stay on their own row and end beside their dot, on the outer side', async () => {
    const o = await run(async () => { const f = figureWalk(w); const y = cells(1)[0].getBoundingClientRect().top; f.show('chart'); await wait(1600); const [was, now] = cells(1).map((c) => c.getBoundingClientRect()), [d0, d1] = dots(1).map((d) => d.getBoundingClientRect()); return [Math.abs(cells(1)[0].getBoundingClientRect().top - y), was.left - d0.right, d1.left - now.right]; });
    assert.ok(o[0] < 1); assert.ok(o[1] >= 0 && o[1] < 14, `right of the higher dot by ${o[1]}`); assert.ok(o[2] >= 0 && o[2] < 14, `left of the lower dot by ${o[2]}`);
  });
  test('the figures move first, and turn round midway without a jump', async () => {
    const o = await run(async () => { const f = figureWalk(w), c = cells(1)[0], x = () => c.getBoundingClientRect().left, a = x(); f.show('chart'); await wait(420); const b = x(); const dot = getComputedStyle(dots(1)[0]).scale; f.show('table'); const now = x(); await wait(1600); return [a, b, dot, now, x()]; });
    assert.ok(Math.abs(o[0] - o[1]) > 5, 'moving'); assert.equal(o[2], '0'); assert.ok(Math.abs(o[1] - o[3]) < 4, 'no jump'); assert.ok(Math.abs(o[0] - o[4]) < 1, 'back in its column');
  });
  test('a missing figure keeps its column and gets no dot', async () => {
    const o = await run(async () => { const f = figureWalk(w), x = cells(3)[0].getBoundingClientRect().left; f.show('chart'); await wait(1600); return [Math.abs(cells(3)[0].getBoundingClientRect().left - x), dots(3).length, cells(3)[0].textContent]; });
    assert.ok(o[0] < 1); assert.deepEqual(o.slice(1), [1, '–']);
  });
  test('it stays a table to screen readers in both forms', async () => {
    const o = await run(() => { const roles = () => ['table', 'thead tr', 'thead th', 'tbody th', 'td'].map((s) => w.querySelector(s).role); const f = figureWalk(w), a = roles(); f.show('chart'); return [a, roles(), [...w.querySelectorAll('.figure-walk__dot, .figure-walk__span, .figure-walk__axis')].every((e) => e.closest('[aria-hidden=true]'))]; });
    assert.deepEqual(o, [['table', 'row', 'columnheader', 'rowheader', 'cell'], ['table', 'row', 'columnheader', 'rowheader', 'cell'], true]);
  });
  test('one column of figures draws bars from zero', async () => {
    const o = await run(async () => { figureWalk(w).show('chart'); await wait(1600); const s = w.querySelectorAll('.figure-walk__span')[0].getBoundingClientRect(); return [s.left - at(0), s.right - at(120)]; }, { body: table([['core', '120 kB'], ['charts', '340 kB']], ['Size']) });
    assert.ok(o.every((d) => Math.abs(d) < 1.5), o.join());
  });
  test('three columns, or words where figures belong, are refused', async () => {
    const say = () => { try { figureWalk(w); return 'accepted'; } catch (e) { return e.message; } };
    assert.match(await run(say, { body: table([['a', '1', '2', '3']], ['x', 'y', 'z']) }), /one or two/);
    assert.match(await run(say, { body: table([['a', 'lots', '2']]) }), /lots/);
  });
  test('a missing figure is not drawn on the scale', async () => {
    assert.deepEqual(await run(async () => { const f = figureWalk(w), o = () => getComputedStyle(cells(3)[0]).opacity, a = o(); f.show('chart'); await wait(1600); return [a, o()]; }), ['1', '0']);
  });
  test('the scale lines stay below the caption', async () => {
    assert.ok(await run(() => { figureWalk(w).show('chart'); return w.querySelector('.figure-walk__axis').getBoundingClientRect().top >= w.querySelector('caption').getBoundingClientRect().bottom; }));
  });
  test('without the script it is an ordinary table', async () => {
    assert.ok(await run(() => { const x = [...w.querySelectorAll('thead th')].map((c) => c.getBoundingClientRect().left); return x[0] < x[1] && x[1] < x[2]; }));
  });
  test('setting it up moves nothing', async () => {
    assert.equal(await run(async () => { figureWalk(w); await wait(50); return document.getAnimations().length; }), 0);
  });
  test('reduced motion lands at once', async () => {
    assert.ok(await run(() => { figureWalk(w).show('chart'); return document.getAnimations().length === 0 && Math.abs(mid(dots(0)[1]) - at(71)) < 1.5; }, { reducedMotion: 'reduce' }));
  });
  test('the labels of the scale never touch at 390', async () => {
    for (const body of [table(TWO), table([['photos', '412 kB'], ['fonts', '96 kB']], ['Size'])]) {
      const gaps = await run(async () => { figureWalk(w).show('chart'); await wait(1600); const r = [...w.querySelectorAll('.figure-walk__tick > span')].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()); return r.slice(1).map((b, i) => b.left - r[i].right); }, { width: 390, body });
      assert.ok(gaps.length >= 1 && gaps.every((g) => g >= 6), gaps.join());
    }
  });
  test('figures stay inside at 390', async () => {
    assert.ok(await run(async () => { figureWalk(w).show('chart'); await wait(1600); const b = w.getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && [...w.querySelectorAll('td')].every((c) => { const r = c.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right + 1; }); }, { width: 390 }));
  });
  test('figures are read whole: signs, currency, thousands and a leading point', async () => {
    const xs = () => { figureWalk(w); return [[...w.querySelectorAll('tbody td')].map((c) => +c.style.getPropertyValue('--x')), [...w.querySelectorAll('.figure-walk__tick')].map((t) => t.textContent)]; };
    const near = (a, b) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 0.001), `${a} is not ${b}`);
    let [x, ticks] = await run(xs, { body: table([['a', '-$40'], ['b', '$20']], ['Net']) }); near(x, [0, 1]); assert.deepEqual(ticks, ['−$40', '−$20', '$0', '$20']);
    [x] = await run(xs, { body: table([['a', '.5'], ['b', '2']], ['v']) }); near(x, [0.25, 1]);
    [x] = await run(xs, { body: table([['a', '1,000 kB'], ['b', '\u2212500 kB']], ['v']) }); near(x, [1, 0]);
  });
  test('a figure it cannot read whole is refused, never guessed', async () => {
    const say = () => { try { figureWalk(w); return 'accepted'; } catch (e) { return e.message; } };
    for (const odd of ['(40)', '1\u00a0200', '1.234,5', '12–18', '1e6', 'about 5 of 9', '&lt;1%', '1,20']) assert.match(await run(say, { body: table([['a', odd], ['b', '9']], ['v']) }), /is not a figure/, odd);
    assert.match(await run(say, { body: table([['a', '$40k'], ['b', '$1M']], ['v']) }), /one unit/);
  });
  test('values off the scale and bars without a zero are refused', async () => {
    const o = await run(() => [{ max: 50 }, { min: 60 }].map((s) => { try { figureWalk(w, s); return 'accepted'; } catch (e) { return e.message; } })); assert.ok(o.every((m) => /outside/.test(m)), o.join());
    assert.match(await run(() => { try { figureWalk(w, { min: 10 }); return 'accepted'; } catch (e) { return e.message; } }, { body: table([['a', '20'], ['b', '30']], ['v']) }), /zero/);
  });
  test('a table it cannot lay out is refused: a foot, two bodies, joined cells', async () => {
    const o = await run(() => ['<tfoot><tr><th>All</th><td>1%</td><td>2%</td></tr></tfoot>', '<tbody><tr><th>More</th><td>1%</td><td>2%</td></tr></tbody>'].map((extra) => { const t = w.querySelector('table'); t.insertAdjacentHTML('beforeend', extra); try { figureWalk(w); return 'accepted'; } catch (e) { return e.message; } finally { t.lastElementChild.remove(); } })); assert.ok(o.every((m) => /one tbody/.test(m)), o.join());
    assert.match(await run(() => { cells(0)[1].remove(); try { figureWalk(w); return 'accepted'; } catch (e) { return e.message; } }), /cells/);
  });
  test('on a right-to-left page names, figures and dots stay apart', async () => {
    assert.ok(await run(async () => { figureWalk(w).show('chart'); await wait(1600); return cells(0).every((c) => c.getBoundingClientRect().left >= w.querySelector('tbody th').getBoundingClientRect().right) && Math.abs(mid(dots(0)[1]) - at(71)) < 1.5; }, { style: 'html{direction:rtl}' }));
  });
  test('setting up twice, or showing after destroy, says so', async () => {
    const o = await run(() => { const f = figureWalk(w), out = []; try { figureWalk(w); } catch (e) { out.push(e.message); } f.destroy(); try { f.show('chart'); } catch (e) { out.push(e.message); } return [...out, w.hasAttribute('data-form')]; });
    assert.equal(o.length, 3); assert.match(o[0], /already/); assert.match(o[1], /destroyed/); assert.equal(o[2], false);
  });
  test('destroy leaves the author\'s table', async () => {
    assert.ok(await run(() => { const was = w.innerHTML; const f = figureWalk(w); f.show('chart'); f.destroy(); return w.innerHTML === was && !w.hasAttribute('data-form'); }));
  });
});
