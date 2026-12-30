// Run: node --test plugin/skills/dataviz/pieces/line-chart/line-chart.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './line-chart.js']) await import(f);
const v = globalThis.atelierViz;

let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('no two end labels overlap, whatever the series do', () => {
  for (let run = 0; run < 500; run++) {
    const n = 1 + Math.floor(rnd() * 12), len = 2 + Math.floor(rnd() * 30);
    const tight = rnd() < 0.5; // half the runs end almost on top of each other
    const series = Array.from({ length: n }, (_, i) => ({ name: `s${i}`, values: Array.from({ length: len }, (_, k) => (tight && k === len - 1 ? 50 + rnd() : rnd() * 100)) }));
    const H = 120 + Math.floor(rnd() * 300);
    const { ends, height } = v.lineLayout(series, H);
    const ys = ends.map((e) => e.label).sort((a, b) => a - b);
    for (let i = 1; i < n; i++) assert.ok(ys[i] - ys[i - 1] >= 16 - 1e-9, `run ${run}: ${ys[i - 1]} and ${ys[i]}`);
    assert.ok(ys[0] >= 0 && ys.at(-1) <= height);
  }
});

test('labels keep the order of the values and stay put when there is room', () => {
  const { ends } = v.lineLayout([{ name: 'a', values: [0, 10] }, { name: 'b', values: [0, 90] }], 200);
  assert.ok(ends[0].label > ends[1].label);
  for (const e of ends) assert.equal(e.label, e.y);
});

test('a series with no value at the last time is refused', () => {
  assert.throws(() => v.lineLayout([{ name: 'a', values: [1, null] }], 200), /last/);
});

test('with one plot, up and down move the cursor like right and left', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', './line-chart.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => document.body.append(atelierViz.lineChart([{ name: 'a', values: [0.001, 0.004, 0.003] }], { times: ['x', 'y', 'z'] })));
    const slider = page.locator('[role=slider]');
    await slider.focus();
    const seen = [];
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
      await page.keyboard.press(key);
      seen.push(await slider.getAttribute('aria-valuenow'));
    }
    assert.deepEqual(seen, ['1', '0', '1']);
    assert.deepEqual(await page.locator('tbody td').allTextContents(), ['0.001', '0.004', '0.003']);
  } finally { await browser.close(); }
});

const drawn = async (opts) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', './line-chart.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    return await page.evaluate((opts) => {
      try {
        const fig = atelierViz.lineChart([{ name: 'a', values: [1, 2, 3, 4] }], { times: ['q1', 'q2', 'q3', 'q4'], ...opts });
        return {
          label: fig.getAttribute('aria-label'),
          // the x positions each drawn segment covers, in the 1000-wide path space
          paths: [...fig.querySelectorAll('.line-chart__line')].map((p) => ({ tail: p.classList.contains('line-chart__line--tail'), runs: p.getAttribute('d').split('M').slice(1).map((run) => [...run.matchAll(/(?:^|L)([\d.]+) /g)].map((m) => Math.round(+m[1]))) })),
          rules: fig.querySelectorAll('.line-chart__break').length,
          shade: fig.querySelectorAll('.line-chart__tail').length,
          notes: fig.querySelector('.line-chart__notes')?.textContent ?? '',
          times: [...fig.querySelectorAll('tbody th')].map((c) => c.textContent),
        };
      } catch (e) { return { error: e.message }; }
    }, opts);
  } finally { await browser.close(); }
};

test('a break is a rule with its reason, and no line crosses it', async () => {
  const fig = await drawn({ breaks: [{ at: 'q3', reason: 'new survey method' }] });
  assert.deepEqual(fig.paths.map((p) => p.runs), [[[0, 333], [667, 1000]]]);
  assert.equal(fig.rules, 1);
  assert.match(fig.notes, /new survey method/);
  assert.match(fig.times[2], /q3.*new survey method/);
  assert.match(fig.label, /new survey method/);
});

test('the provisional tail is its own dashed path over a shaded span, named in the table', async () => {
  const fig = await drawn({ provisionalFrom: 'q3', provisionalAs: 'estimate' });
  assert.deepEqual(fig.paths, [{ tail: false, runs: [[0, 333]] }, { tail: true, runs: [[333, 667, 1000]] }]);
  assert.equal(fig.shade, 1);
  assert.match(fig.notes, /estimate from q3/);
  assert.deepEqual(fig.times, ['q1', 'q2', 'q3 (estimate)', 'q4 (estimate)']);
});

test('a tail that starts at a break is not joined to the final figures', async () => {
  const fig = await drawn({ breaks: [{ at: 'q3', reason: 'r' }], provisionalFrom: 'q3' });
  assert.deepEqual(fig.paths, [{ tail: false, runs: [[0, 333]] }, { tail: true, runs: [[667, 1000]] }]);
});

test('breaks and tails that name no time, or give no reason, are refused', async () => {
  for (const [opts, message] of [
    [{ breaks: [{ at: 'q9', reason: 'r' }] }, /q9/],
    [{ breaks: [{ at: 'q1', reason: 'r' }] }, /first/],
    [{ breaks: [{ at: 'q2' }] }, /reason/],
    [{ provisionalFrom: 'q9' }, /q9/],
    [{ provisionalFrom: 'q2', provisionalAs: 'guess' }, /provisional, estimate, modelled/],
  ]) assert.match((await drawn(opts)).error ?? '', message);
});

test('the shading starts midway between the last final and the first provisional point', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', './line-chart.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const x = await page.evaluate(() => parseFloat(atelierViz.lineChart([{ name: 'a', values: [1, 2, 3, 4] }], { times: ['q1', 'q2', 'q3', 'q4'], provisionalFrom: 'q3' })
      .querySelector('.line-chart__tail').getAttribute('x')));
    assert.equal(x, 50); // q2 is at 33.3, q3 at 66.7
  } finally { await browser.close(); }
});
