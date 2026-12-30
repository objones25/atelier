// Run: node --test plugin/skills/dataviz/pieces/line-chart/line-chart-revisions.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './line-chart.js']) await import(f);
const v = globalThis.atelierViz;

const n = null;
const times = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'];
const measured = [100, 90, 80, 75, n, n, n, n, n, n];
const first = { made: 'w1', values: [n, n, 60, 30, 0, n, n, n, n, n] };
const second = { made: 'w2', values: [n, n, n, 60, 40, 20, 0, n, n, n] };
const third = { made: 'w3', values: [n, n, n, n, 60, 50, 35, 20, 10, 0] };
const opts = { times, target: 0, every: [7, 'day'] };
const shift = (revs, o = {}, m = measured) => v.forecastShift(m, revs, { ...opts, ...o });

test('the shift is counted in the caller\'s interval, from the first forecast to the newest', () => {
  assert.equal(shift([first, second, third]), 'Finish now 35 days later than first planned');
  assert.equal(shift([third].map((r) => ({ ...r, made: 'w1', values: [n, n, 0, n, n, n, n, n, n, n] })).concat(second)), 'Finish now 28 days later than first planned');
  assert.equal(shift([first, { made: 'w2', values: [n, n, n, 0, n, n, n, n, n, n] }]), 'Finish now 7 days earlier than first planned');
  assert.equal(shift([first, second], { every: [1, 'day'] }), 'Finish now 2 days later than first planned');
});

test('without an interval the two finish labels are named and nothing is computed', () => {
  assert.equal(shift([first, third], { every: undefined }), 'Finish now w9; first planned w4');
});

test('one forecast, and an unchanged finish', () => {
  assert.equal(shift([first]), 'Planned finish: w4');
  assert.equal(shift([first, { made: 'w2', values: [n, n, n, 50, 0, n, n, n, n, n] }]), 'Finish unchanged from first planned: w4');
});

test('a target that rises is reached from below', () => {
  const up = { made: 'w0', values: [n, 50, 100, n, n, n, n, n, n, n] };
  const later = { made: 'w1', values: [n, n, 40, 70, 120, n, n, n, n, n] };
  assert.equal(shift([up, later], { target: 100 }, [10, 20, n, n, n, n, n, n, n, n]), 'Finish now 14 days later than first planned');
});

test('forecasts that never reach the target are said to, not given a finish', () => {
  const short = { made: 'w2', values: [n, n, n, 60, 40, n, n, n, n, n] };
  assert.equal(shift([first, short]), 'The newest forecast does not reach 0 by w4; first planned finish was w4');
  assert.equal(shift([short, third]), 'Finish now w9; the first forecast did not reach 0');
  assert.equal(shift([short]), 'The newest forecast does not reach 0 by w4');
});

test('once the measured line reaches the target, the finish is the measured one', () => {
  assert.equal(shift([first, second], {}, [100, 90, 80, 50, 30, 10, 0, 0, n, n]), 'Finished w6, 14 days later than first planned');
});

test('with no target the largest change at one time is named', () => {
  assert.equal(shift([first, second], { target: undefined, format: (x) => `${x}%` }), 'Largest change since the first forecast: w4 moved from 0% to 40%');
  assert.equal(shift([first, { ...first, made: 'w2', values: [n, n, n, 30, 0, n, n, n, n, n] }], { target: undefined }), 'No change since the first forecast');
  assert.equal(shift([first, third], { target: undefined }), 'Largest change since the first forecast: w4 moved from 0 to 60');
  assert.equal(shift([first], { target: undefined }), 'One forecast so far, made w1');
});

const morph = (u, a = first, b = second) => v.forecastMorph(measured, { from: times.indexOf(a.made), values: a.values }, { from: times.indexOf(b.made), values: b.values }, u);

test('a move starts on the old forecast and ends on the new one', () => {
  assert.deepEqual(morph(0), [[1, 90], [2, 60], [3, 30], [4, 0]]);
  assert.deepEqual(morph(1), [[2, 80], [3, 60], [4, 40], [5, 20], [6, 0]]);
});

test('mid-move the ends slide along the shared time axis and the start stays on the measured line', () => {
  const pts = morph(0.5);
  assert.deepEqual(pts[0], [1.5, 85]);
  assert.deepEqual(pts.at(-1), [5, 0]); // halfway from w4 to w6, halfway between the two end values
  assert.deepEqual(pts.map((p) => p[0]), [1.5, 2, 3, 4, 5]);
  assert.equal(pts.find((p) => p[0] === 3)[1], 45);
});

test('times where the two forecasts agree do not move', () => {
  const same = { made: 'w2', values: [n, n, n, 30, 0, n, n, n, n, n] };
  for (const u of [0.25, 0.5, 0.75]) assert.deepEqual(morph(u, first, same).filter((p) => p[0] >= 3), [[3, 30], [4, 0]]);
});

/* ---- in the browser ---- */
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

const open = async (revs, extra = {}, { width = 800, motion = 'no-preference', style = '' } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: motion });
  await page.setContent(`<!doctype html><body style="margin:0"><div id="slot" style="${style}"></div></body>`);
  for (const f of ['../../../foundations/assets/tokens.css', '../../assets/viz-core.css', './line-chart.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
  for (const f of ['../../assets/viz-core.js', './line-chart.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
  await page.evaluate(([m, o]) => {
    window.said = [];
    window.fig = atelierViz.lineChart([{ name: 'Open tasks', values: m }], o);
    document.getElementById('slot').append(fig);
    const status = fig.querySelector('[role=status]');
    if (status) new MutationObserver(() => said.push(status.textContent)).observe(status, { childList: true, characterData: true, subtree: true });
  }, [measured, { ...opts, revisions: revs, ...extra }]);
  return page;
};
const newestD = (page) => page.locator('.line-chart__forecast--0').getAttribute('d');
const revise = (page, rev) => page.evaluate((r) => fig.revise(r), rev);
const moving = (page) => page.evaluate(() => fig.getAnimations().length);
const overlaps = (page, within = '.line-chart__plot') => page.evaluate((sel) => {
  const plot = (fig.matches(sel) ? fig : fig.querySelector(sel)).getBoundingClientRect();
  const boxes = [...fig.querySelectorAll('.line-chart__made')].map((e) => [e.textContent, e.getBoundingClientRect()]);
  const bad = [];
  boxes.forEach(([a, r], i) => {
    if (r.left < plot.left - 1 || r.right > plot.right + 1 || r.bottom > plot.bottom + 1) bad.push(`${a} leaves the plot`);
    for (const [b, s] of boxes.slice(i + 1)) if (r.left < s.right && s.left < r.right && r.top < s.bottom - 1 && s.top < r.bottom - 1) bad.push(`${a} / ${b}`);
  });
  return bad;
}, within);

test('loads still, with the newest and at most three older forecasts, each labelled with when it was made', async () => {
  const revs = [0, 1, 2, 3].map((i) => ({ made: `w${i}`, values: times.map((_, k) => (k > i ? Math.max(0, 100 - (k - i) * 15) : n)) }));
  const p = await open(revs.slice(0, 4));
  assert.equal(await moving(p), 0);
  assert.deepEqual((await p.locator('.line-chart__made').allTextContents()).sort(), ['made w0', 'made w1', 'made w2', 'made w3']);
  assert.equal(await p.locator('path.line-chart__forecast').count(), 4);
  assert.equal(await p.locator('path.line-chart__measured').count(), 1);
  await p.close();
});

test('past four forecasts the oldest leave the chart and stay in the table and the sentence', async () => {
  const revs = [0, 1, 2, 3, 4].map((i) => ({ made: `w${i}`, values: times.map((_, k) => (k > i ? 50 - i : n)) }));
  revs[0].values = [n, 40, 20, 0, n, n, n, n, n, n];
  revs[4].values = [n, n, n, n, n, 60, 40, 20, 0, n];
  const page = await open(revs.slice(0, 4));
  await page.evaluate((r) => fig.revise(r, [100, 90, 80, 75, 70, null, null, null, null, null]), revs[4]);
  await page.waitForFunction(() => !fig.getAnimations().length);
  assert.deepEqual((await page.locator('.line-chart__made').allTextContents()).sort(), ['made w1', 'made w2', 'made w3', 'made w4']);
  assert.equal(await page.locator('thead th').count(), 7);
  assert.equal(await page.locator('.line-chart__shift').textContent(), 'Finish now 35 days later than first planned (made w0)');
  await page.close();
});

test('labels stay apart and inside the plot at 390, with forecasts ending together', async () => {
  const near = [1, 2, 3].map((i) => ({ made: `w${i}`, values: times.map((_, k) => (k <= i ? n : k === 9 ? 0 : 60 - i)) }));
  for (const revs of [near, [first, second, third]]) {
    const page = await open(revs, {}, { width: 390 });
    assert.deepEqual(await overlaps(page), []);
    await page.close();
  }
});

test('a revision holds 250 ms, then moves, says so once and steps the older lines down', async () => {
  const page = await open([first, second]);
  const old = await newestD(page);
  await revise(page, third);
  await page.waitForTimeout(120);
  assert.equal(await newestD(page), old, 'still holding');
  assert.equal(await page.locator(`path.line-chart__forecast[d="${old}"]`).count(), 2, 'old forecast copied in place');
  await page.waitForTimeout(550);
  const mid = await newestD(page);
  assert.notEqual(mid, old);
  await page.waitForFunction(() => !fig.getAnimations().length);
  assert.notEqual(await newestD(page), mid);
  assert.equal(await page.locator('.line-chart__forecast--2').count(), 1);
  assert.deepEqual(await page.evaluate(() => said), ['New forecast made w3. Finish now 35 days later than first planned']);
  assert.match(await page.locator('.line-chart__shift').textContent(), /35 days later/);
  assert.deepEqual(await page.locator('thead th').allTextContents(), ['Time', 'Open tasks', 'made w1', 'made w2', 'made w3']);
  await page.close();
});

test('a second revision mid-move finishes the first and ends like a chart built with both', async () => {
  const page = await open([first]);
  await revise(page, second);
  await page.waitForTimeout(600);
  await revise(page, third);
  assert.equal(await moving(page), 1);
  await page.waitForFunction(() => !fig.getAnimations().length);
  const fresh = await open([first, second, third]);
  const state = (p) => p.evaluate(() => [...fig.querySelectorAll('.line-chart__forecast, .line-chart__measured, .line-chart__made')].map((e) => [e.getAttribute('class'), e.getAttribute('d') ?? e.textContent, e.style.top, e.style.opacity].join()).sort());
  assert.deepEqual(await state(page), await state(fresh));
  await page.close();
  await fresh.close();
});

test('new measured values may be added with a revision, earlier ones may not change', async () => {
  const page = await open([first], {}, { motion: 'reduce' });
  const bad = await page.evaluate((r) => { try { fig.revise(r, [1, 90, 80, 75, null, null, null, null, null, null]); return 'accepted'; } catch (e) { return e.message; } }, second);
  assert.match(bad, /measured history/);
  assert.equal(await page.locator('thead th').count(), 3);
  await page.evaluate((r) => fig.revise(r, [100, 90, 80, 75, 70, null, null, null, null, null]), second);
  assert.equal((await page.locator('tbody tr').nth(4).locator('td').first().textContent()), '70');
  await page.close();
});

test('reduced motion shows the final frame at once', async () => {
  const page = await open([first], {}, { motion: 'reduce' });
  const old = await newestD(page);
  await revise(page, second);
  assert.equal(await moving(page), 0);
  assert.notEqual(await newestD(page), old);
  await page.close();
});

test('the slider reads the measured value and each drawn forecast, also under a scaled ancestor', async () => {
  const page = await open([first, second], {}, { style: 'transform:scale(0.5);transform-origin:0 0' });
  const slider = page.locator('[role=slider]');
  await slider.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'w3\nOpen tasks: 75\nmade w2: 60\nmade w1: 30');
  await revise(page, third);
  assert.equal(await slider.getAttribute('aria-valuetext'), 'w3\nOpen tasks: 75\nmade w2: 60\nmade w1: 30');
  assert.deepEqual(await overlaps(page), []);
  await page.close();
});

test('wrong input is refused', () => {
  const chart = (revs, series = [{ name: 'a', values: measured }], extra = {}) => () => v.revisionData(series, { ...opts, revisions: revs, ...extra });
  assert.throws(chart([first], [{ name: 'a', values: measured }, { name: 'b', values: measured }]), /one measured series/);
  assert.throws(chart([{ made: 'nope', values: first.values }]), /made/);
  assert.throws(chart([second, first]), /later/);
  assert.throws(chart([{ made: 'w5', values: third.values }]), /measured value/);
  assert.throws(chart([{ made: 'w1', values: [n, n, 1, n, 1, n, n, n, n, n] }]), /gap/);
  assert.throws(chart([{ made: 'w1', values: [n, n, n, n, n, n, n, n, n, n] }]), /forecast/);
  assert.throws(chart([first], undefined, { every: [0, 'day'] }), /every/);
});

// three forecasts that end at the last time, at three nearby values
const ending = (made, end) => ({ made: `w${made}`, values: times.map((_, k) => (k <= made ? n : k === 9 ? end : 60)) });
const together = [ending(1, 40), ending(2, 46), ending(3, 48)];
/* each date with the screen position of its own line's end, and whether a leader joins them */
const placed = (page) => page.evaluate(() => [...fig.querySelectorAll('.line-chart__made')].map((label) => {
  const level = label.className.match(/made--(\d)/)[1];
  const path = fig.querySelector(`path.line-chart__forecast--${level}`);
  const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(path.getScreenCTM());
  const box = label.getBoundingClientRect();
  const mid = (box.top + box.bottom) / 2;
  const lead = [...fig.querySelectorAll('.line-chart__leader')].some((l) => {
    const a = l.getPointAtLength(0).matrixTransform(l.getScreenCTM()), b = l.getPointAtLength(l.getTotalLength()).matrixTransform(l.getScreenCTM());
    return Math.abs(a.y - end.y) < 1.5 && Math.abs(b.y - mid) < 1.5 && box.left - b.x < 4;
  });
  return { text: label.textContent, mid, end: end.y, gap: box.left - end.x, right: box.right, figRight: fig.getBoundingClientRect().right, lead };
}));

test('forecasts ending together are dated beside their own ends, in the order of the ends', async () => {
  for (const width of [800, 390]) {
    const page = await open(together, { target: undefined }, { width });
    const dates = await placed(page);
    assert.equal(dates.length, 3);
    const order = (key) => [...dates].sort((a, b) => a[key] - b[key]).map((d) => d.text);
    assert.deepEqual(order('mid'), order('end'), `${width}: order`);
    for (const d of dates) {
      assert.ok(d.gap >= 0 && d.gap <= 20, `${width}: ${d.text} starts ${d.gap}px from its end`);
      assert.ok(Math.abs(d.mid - d.end) <= 2 || d.lead, `${width}: ${d.text} is nudged ${d.mid - d.end}px with no leader`);
      assert.ok(d.right <= d.figRight + 1, `${width}: ${d.text} leaves the figure`);
    }
    assert.deepEqual(await overlaps(page, '.line-chart'), []);
    const key = page.locator('.line-chart__key');
    assert.equal(await key.isVisible(), width === 390, `${width}: key`);
    if (width === 390) assert.equal(await page.locator('.line-chart__key li:visible').count(), 3);
    await page.close();
  }
});

test('the figure keeps one height before, during and after a revision', async () => {
  const cases = {
    'dates under the ends': [[first], second],
    'dates beside the ends': [together.slice(0, 2), together[2]],
    'a revision that brings two ends together': [[first, second], { made: 'w3', values: [n, n, n, n, 60, 50, 30, n, n, n] }],
  };
  for (const width of [800, 390]) {
    for (const [name, [start, next]] of Object.entries(cases)) {
      const page = await open(start, { target: name.startsWith('dates beside') ? undefined : 0 }, { width });
      const height = () => page.evaluate(() => fig.offsetHeight);
      const seen = [await height()];
      await revise(page, next);
      for (const wait of [50, 500, 800]) {
        await page.waitForTimeout(wait);
        seen.push(await height());
      }
      assert.deepEqual(seen, Array(4).fill(seen[0]), `${name} at ${width}`);
      await page.close();
    }
  }
});

/* ---- found in review ---- */
const build = async (measuredValues, o, pageOptions = {}) => {
  const page = await open([first], {}, pageOptions);
  await page.evaluate(([m, opt]) => {
    window.fig = atelierViz.lineChart([{ name: 'Open tasks', values: m }], opt);
    document.getElementById('slot').replaceChildren(fig);
  }, [measuredValues, o]);
  return page;
};
const still = { motion: 'reduce' };

test('the chart keeps its own copy of the data it is given', async () => {
  const page = await open([first], {}, still);
  const out = await page.evaluate((o) => {
    const actual = [100, 90, 80, null, null, null, null, null, null, null];
    const buffer = [null, null, 60, 30, 0, null, null, null, null, null];
    const names = [...o.times];
    const c = atelierViz.lineChart([{ name: 'Left', values: actual }], { ...o, times: names, revisions: [{ made: 'w1', values: buffer }] });
    const tried = (f) => { try { f(); return 'accepted'; } catch (e) { return e.message; } };
    names[0] = 'gone';
    actual[1] = 50;
    const rewritten = tried(() => c.revise({ made: 'w2', values: [null, null, null, 60, 0, null, null, null, null, null] }, actual));
    buffer.splice(0, 10, null, null, null, 60, 40, 0, null, null, null, null);
    const reused = tried(() => c.revise({ made: 'w2', values: buffer }));
    buffer.fill(null);
    return { rewritten, reused, rows: [...c.querySelectorAll('tbody tr')].slice(0, 4).map((r) => r.textContent) };
  }, opts);
  assert.match(out.rewritten, /measured history/);
  assert.equal(out.reused, 'accepted');
  // time, measured, made w1, made w2
  assert.deepEqual(out.rows, ['w0100', 'w190', 'w28060', 'w33060']);
  await page.close();
});

test('arithmetic residue still counts as reaching the target', () => {
  const values = [n, 0.6, 0.3, 0.9 - 0.3 - 0.3 - 0.3, n, n, n, n, n, n];
  assert.notEqual(values[3], 0);
  assert.equal(shift([{ made: 'w0', values }], {}, [0.9, n, n, n, n, n, n, n, n, n]), 'Planned finish: w3');
  // the measured line, and a target that rises
  assert.equal(shift([first], { target: 0.3 }, [0.1, 0.1 + 0.2 - 1e-16, n, n, n, n, n, n, n, n]).startsWith('Finished w1'), true);
  // a real shortfall is still one, also when the values are large next to their range
  const near = { made: 'w0', values: [n, 1000000.5, 1000000.001, n, n, n, n, n, n, n] };
  assert.match(shift([near], { target: 1000000 }, [1000001, n, n, n, n, n, n, n, n, n]), /does not reach/);
});

test('a finish the measured line has passed is not still called planned', () => {
  assert.equal(shift([first], {}, [100, 90, 80, 75, 40, 20, n, n, n, n]), 'Not finished at w5; the newest forecast said w4');
  assert.equal(shift([first], {}, [100, 90, 80, 75, 40, n, n, n, n, n]), 'Planned finish: w4'); // the time it named has not passed
  assert.equal(shift([first, second], {}, [100, 90, 80, 75, 60, 40, 20, 5, n, n]), 'Not finished at w7; the newest forecast said w6; first planned w4');
  assert.equal(shift([first, second], {}, [100, 90, 80, 75, 60, 40, n, n, n, n]), 'Finish now 14 days later than first planned');
});

test('two values that print the same are not reported as a change', () => {
  const near = { made: 'w2', values: [n, n, n, 30.2, 0.1, n, n, n, n, n] };
  assert.equal(shift([first, near], { target: undefined, format: (x) => `£${Math.round(x)}k` }), 'No change since the first forecast');
});

test('a time step must be finite', () => {
  assert.throws(() => v.revisionData([{ name: 'a', values: measured }], { ...opts, every: [Infinity, 'day'], revisions: [first] }), /every/);
});

test('on a right-to-left page the dates stay inside the figure', async () => {
  const page = await open(together, { target: undefined }, { style: 'direction:rtl' });
  assert.deepEqual(await overlaps(page, '.line-chart'), []);
  await page.close();
});

const flat = (meas, list) => list.map(([made, to, end]) => {
  const from = +made.slice(1);
  return { made, values: times.map((_, i) => (i > from && i <= to ? Math.round(meas[from] + ((end - meas[from]) * (i - from)) / (to - from)) : n)) };
});

test('only the dates whose ends are crowded move beside them', async () => {
  const meas = [100, 92, 85, 78, 70, 63, 55, n, n, n];
  const revs = flat(meas, [['w0', 5, 30], ['w2', 9, 8], ['w4', 9, 0]]);
  for (const width of [800, 390]) {
    const page = await build(meas, { times, revisions: revs, target: 0 }, { width });
    assert.deepEqual(await page.locator('.line-chart__made[data-n]').allTextContents(), ['made w2', 'made w4'], `${width}`);
    assert.deepEqual(await overlaps(page, '.line-chart'), [], `${width}`);
    await page.close();
  }
});

test('dates under and over their lines do not land on each other', async () => {
  const meas = [100, 97, 92, 91, 88, 70, 70, n, n, n, n, n];
  const all = Array.from({ length: 12 }, (_, i) => `${i + 1} Mar`);
  const rev = (made, to, end) => { const from = all.indexOf(made); return { made, values: all.map((_, i) => (i > from && i <= to ? Math.round(meas[from] + ((end - meas[from]) * (i - from)) / (to - from)) : n)) }; };
  for (const width of [800, 390]) {
    const page = await build(meas, { times: all, revisions: [rev('1 Mar', 6, 100), rev('4 Mar', 11, 105), rev('5 Mar', 7, 95)] }, { width });
    assert.deepEqual(await overlaps(page), [], `${width}`);
    await page.close();
  }
});

test('a revision updates what a focused slider says and shows', async () => {
  const page = await open([first], {}, still);
  await page.locator('[role=slider]').focus();
  await revise(page, third);
  const want = 'w9\nOpen tasks: not yet\nmade w3: 0';
  assert.equal(await page.locator('[role=slider]').getAttribute('aria-valuetext'), want);
  assert.equal(await page.locator('.viz__tip').textContent(), want);
  await page.close();
});

test('a revision that does not change the reading under the cursor leaves the slider alone', async () => {
  const page = await open([first], {}, still);
  await page.locator('[role=slider]').focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowLeft');
  await page.evaluate(() => {
    window.touched = 0;
    new MutationObserver((all) => (touched += all.length)).observe(fig.querySelector('[role=slider]'), { attributeFilter: ['aria-valuetext'] });
  });
  await revise(page, second);
  assert.equal(await page.evaluate(() => touched), 0);
  await page.close();
});

test('a chart removed mid-move stops asking for frames', async () => {
  const page = await open([first]);
  await page.evaluate(() => {
    window.frames_ = 0;
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => { frames_++; f(t); });
  });
  await revise(page, second);
  await page.waitForTimeout(400);
  await page.evaluate(() => fig.remove());
  await page.waitForTimeout(100);
  const then = await page.evaluate(() => frames_);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => frames_), then);
  await page.close();
});

test('reduced motion holds on a page that sets its own --dur-4', async () => {
  const page = await open([first], {}, still);
  await page.evaluate(() => fig.style.setProperty('--dur-4', '900ms'));
  await revise(page, second);
  assert.equal(await moving(page), 0);
  await page.close();
});

test('forced colours repaint every line, dot and swatch in system colours', async () => {
  const page = await build(measured, { times, revisions: [first, second], target: 0 });
  const beside = await open(together, { target: undefined });
  for (const p of [page, beside]) await p.emulateMedia({ forcedColors: 'active' });
  const paint = (p, list) => p.evaluate((list) => list.map(([sel, prop, system]) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.cssText = `forced-color-adjust:none;color:${system}`;
    const want = getComputedStyle(probe).color;
    probe.remove();
    const got = getComputedStyle(fig.querySelector(sel))[prop];
    return got === want ? null : `${sel} ${prop}: ${got}, not ${system}`;
  }).filter(Boolean), list);
  assert.deepEqual(await paint(page, [
    ['.line-chart__measured', 'stroke', 'CanvasText'],
    ['.line-chart__forecast--0', 'stroke', 'Highlight'],
    ['.line-chart__forecast--1', 'stroke', 'CanvasText'],
    ['.line-chart__grid', 'stroke', 'GrayText'],
    ['.line-chart__dot--start', 'fill', 'CanvasText'],
    ['.line-chart__dot--end', 'fill', 'Highlight'],
    ['.line-chart__swatch--measured', 'borderTopColor', 'CanvasText'],
    ['.line-chart__swatch--newest', 'borderTopColor', 'Highlight'],
  ]), []);
  assert.deepEqual(await paint(beside, [
    ['.line-chart__leader:not(.line-chart__leader--on)', 'stroke', 'CanvasText'],
    ['.line-chart__leader--on', 'stroke', 'Highlight'],
  ]), []);
  await page.close();
  await beside.close();
});

/* ---- found in the second review ---- */
const days = Array.from({ length: 16 }, (_, i) => `${i + 1} Mar`);
const along = (meas, made, to, end) => {
  const from = days.indexOf(made);
  return { made, values: days.map((_, i) => (i > from && i <= to ? Math.round(meas[from] + ((end - meas[from]) * (i - from)) / (to - from)) : n)) };
};

test('rising and falling revisions never take height from the plot or turn the axis over', async () => {
  const meas = days.map((_, i) => (i < 9 ? 100 - 2 * i : n));
  const f = (from, to, end) => along(meas, days[from], to, end);
  const starts = { 'all dates beside': [f(0, 15, 40), f(1, 15, 50)], 'dates under': [f(0, 6, 20)] };
  const later = [f(3, 6, 20), f(5, 8, 130), f(6, 11, 10), f(7, 14, 140), f(8, 12, 0)];
  for (const width of [800, 320]) {
    for (const height of [260, 160, 120, 80]) {
      for (const [name, revisions] of Object.entries(starts)) {
        const page = await build(meas, { times: days, height, revisions }, { width, ...still });
        const look = () => page.evaluate(() => {
          const y = [...fig.querySelectorAll('.line-chart__grid')].map((l) => +l.getAttribute('y1'));
          return { span: Math.round(y[0] - y.at(-1)), height: fig.offsetHeight };
        });
        const before = await look();
        assert.equal(before.span, height - 16);
        for (const next of later.filter((r) => days.indexOf(r.made) > days.indexOf(revisions.at(-1).made))) {
          await revise(page, next);
          assert.deepEqual(await look(), before, `${name}, height ${height} at ${width}, after ${next.made}`);
          const outside = await page.evaluate(() => {
            const plot = fig.querySelector('.line-chart__plot').getBoundingClientRect();
            return [...fig.querySelectorAll('.line-chart__made')].filter((e) => { const b = e.getBoundingClientRect(); return b.top < plot.top - 1 || b.bottom > plot.bottom + 1; }).map((e) => e.textContent);
          });
          assert.deepEqual(outside, [], `${name}, height ${height} at ${width}, after ${next.made}: dates outside the plot`);
        }
        await page.close();
      }
    }
  }
});

test('dates exactly one gap apart are not printed over each other', async () => {
  const cases = [
    [[100, 98, 93, 87, 81, 79], [['1 Mar', 12, 56], ['4 Mar', 7, 5], ['6 Mar', 14, 0]]],
    [[100, 97, 94, 90, 86, 85, 84], [['2 Mar', 5, 76], ['3 Mar', 8, 88], ['4 Mar', 12, 74], ['7 Mar', 10, 7]]],
  ];
  for (const width of [390, 320]) {
    for (const [known, list] of cases) {
      const meas = days.map((_, i) => known[i] ?? n);
      const page = await build(meas, { times: days, target: 0, revisions: list.map((r) => along(meas, ...r)) }, { width, ...still });
      assert.deepEqual(await overlaps(page, '.line-chart'), [], `${width}`);
      await page.close();
    }
  }
});

test('no two dates overlap over a seeded sweep of forecasts at 390 and 320', async () => {
  for (const width of [390, 320]) {
    const page = await open([first], {}, { width, ...still });
    const bad = await page.evaluate((days) => {
      let seed = 11;
      const rnd = (k) => { seed = (seed * 16807) % 2147483647; return seed % k; };
      const n = null, T = days.length, found = [];
      for (let t = 0; t < 120; t++) {
        const meas = [100];
        for (let i = 1; i < T; i++) meas.push(meas[i - 1] - 1 - rnd(6));
        const froms = [...new Set(Array.from({ length: 1 + rnd(10) }, () => rnd(T - 3)))].sort((a, b) => a - b);
        const revs = froms.map((from) => {
          const to = from + 1 + rnd(T - from - 1), end = t % 2 ? rnd(120) : rnd(3) ? 0 : rnd(Math.max(1, meas[from]));
          return { made: days[from], values: days.map((_, i) => (i > from && i <= to ? Math.round(meas[from] + ((end - meas[from]) * (i - from)) / (to - from)) : n)) };
        });
        const upto = (from) => meas.map((x, i) => (i <= from ? x : n));
        const c = atelierViz.lineChart([{ name: 'Open', values: upto(froms[0]) }], { times: days, revisions: [revs[0]], ...(t % 2 ? {} : { target: 0 }) });
        document.getElementById('slot').replaceChildren(c);
        for (let k = 0; k < revs.length; k++) {
          if (k) c.revise(revs[k], upto(froms[k]));
          const boxes = [...c.querySelectorAll('.line-chart__made')].map((e) => [e.textContent, e.getBoundingClientRect()]);
          boxes.forEach(([a, r], i) => {
            for (const [b, s] of boxes.slice(i + 1)) if (r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) found.push(`run ${t}.${k}: ${a} / ${b}`);
          });
        }
      }
      return found;
    }, days);
    assert.deepEqual(bad.slice(0, 5), [], `${width}: ${bad.length} overlaps`);
    await page.close();
  }
});

test('a few units left of billions is not finished', () => {
  const big = (end) => [{ made: 'w0', values: [n, end * 2, end, 5, n, n, n, n, n, n] }];
  for (const [start, end] of [[6e9, 2e9], [1e12, 3e11]])
    assert.match(shift(big(end), {}, [start, n, n, n, n, n, n, n, n, n]), /does not reach/);
});

test('repeated labels in `times` are refused by name', () => {
  const twice = ['Jan', 'Feb', 'Jan', 'Feb'];
  assert.throws(() => v.revisionData([{ name: 'a', values: [5, 4, n, n] }], { times: twice, revisions: [{ made: 'Jan', values: [n, n, 2, 1] }] }), /`times`.*once/);
});

/* ---- found in the third review ---- */
test('a later, longer label adds no line to the key', async () => {
  const names = ['May 1', 'Jun 1', 'Jul 1', 'Aug 23', 'September 24', 'September 25', 'September 26', 'September 27', 'September 28', 'September 29', 'September 30', 'September 31'];
  const meas = names.map((_, i) => (i < 8 ? 100 - 2 * i : n));
  const rev = (from, end) => ({ made: names[from], values: names.map((_, i) => (i > from ? Math.round(meas[from] + ((end - meas[from]) * (i - from)) / (11 - from)) : n)) });
  for (const width of [390, 320]) {
    const page = await build(meas.map((x, i) => (i < 1 ? x : n)), { times: names, revisions: [rev(0, 30)] }, { width, ...still });
    const height = () => page.evaluate(() => fig.offsetHeight);
    const seen = [await height()];
    for (const [from, end] of [[4, 40], [5, 50], [6, 60]]) {
      await page.evaluate(([r, m]) => fig.revise(r, m), [rev(from, end), meas.map((x, i) => (i <= from ? x : n))]);
      seen.push(await height());
    }
    assert.deepEqual(seen, Array(4).fill(seen[0]), `${width}`);
    await page.close();
  }
});

test('a plot too low for four dates is refused at construction', async () => {
  const build64 = (height) => () => v.revisionData([{ name: 'a', values: measured }], { ...opts, height, revisions: [first] });
  assert.throws(build64(63), /`height`.*at least 64/);
  assert.throws(build64(NaN), /`height`.*at least 64/);
  assert.doesNotThrow(build64(64));
  // the chart without revisions has its own rule for height
  const page = await open([first]);
  assert.equal(await page.evaluate(() => atelierViz.lineChart([{ name: 'a', values: [1, 2] }], { times: ['x', 'y'], height: 50 }).tagName), 'FIGURE');
  await page.close();
});

test('a date placed upward clears two dates already stacked at one point', async () => {
  const meas = [100, 90, 70, 65, 55, 15, n, n, n, n];
  const falling = (from) => ({ made: `w${from}`, values: times.map((_, i) => (i > from && i <= 8 ? Math.round(meas[from] + ((50 - meas[from]) * (i - from)) / (8 - from)) : n)) });
  const rising = { made: 'w5', values: [n, n, n, n, n, n, 21, 26, n, n] };
  const page = await build(meas, { times, revisions: [falling(0), falling(1), rising], target: 0 }, { width: 390 });
  assert.deepEqual(await overlaps(page), []);
  await page.close();
});

test('breaks and a provisional tail are refused with revisions, not dropped', () => {
  const build = (o) => v.revisionData([{ name: 'Work left', values: measured }], { ...opts, revisions: [first], ...o });
  assert.throws(() => build({ breaks: [{ at: 'w2', reason: 'recounted' }] }), /breaks/);
  assert.throws(() => build({ provisionalFrom: 'w3' }), /provisionalFrom/);
  build({ breaks: [] });
});
