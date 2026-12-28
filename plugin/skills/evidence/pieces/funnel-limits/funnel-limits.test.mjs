// Run: node --test plugin/skills/evidence/pieces/funnel-limits/funnel-limits.test.mjs
// Sources: exact limits and pooled benchmark https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/
// 99.8% (3 sigma) limits https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const SCRIPTS = ['../../../dataviz/assets/viz-core.js', './funnel-limits.js'];
for (const f of SCRIPTS) await import(f);
const v = globalThis.atelierViz;

/* independent oracle: binomial tails as exact integer fractions, p = a / b */
const SCALE = 10n ** 30n;
function exactBinomial(n, a, b) {
  const [N, A, C] = [BigInt(n), BigInt(a), BigInt(b - a)];
  const terms = [];
  let choose = 1n;
  for (let i = 0n; i <= N; i++) { terms.push(choose * A ** i * C ** (N - i)); choose = (choose * (N - i)) / (i + 1n); }
  const all = BigInt(b) ** N;
  const sum = (from, to) => Number((terms.slice(from, to).reduce((s, t) => s + t, 0n) * SCALE) / all) / 1e30;
  return { atLeast: (k) => sum(k, n + 1), atMost: (k) => sum(0, k + 1) };
}
/* independent oracle: P(X >= k) for Poisson is the gamma integral from 0 to the mean (Simpson) */
function poissonByIntegral(k, mean) {
  let logFact = 0;
  for (let i = 2; i < k; i++) logFact += Math.log(i);
  const f = (t) => (t === 0 ? (k === 1 ? 1 : 0) : Math.exp((k - 1) * Math.log(t) - t - logFact));
  const steps = 20000, h = mean / steps;
  let s = f(0) + f(mean);
  for (let i = 1; i < steps; i++) s += f(i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
const close = (got, want, rel = 1e-9) => assert.ok(Math.abs(got - want) <= rel * Math.max(Math.abs(want), 1e-12), `got ${got}, want ${want}`);

test('binomial tails match exact integer fractions (independent implementation)', () => {
  for (const [n, a, b] of [[1, 1, 2], [20, 1, 10], [56, 345, 1406], [80, 97, 100]]) {
    const want = exactBinomial(n, a, b);
    for (let k = 0; k <= n; k++) {
      const got = v.funnelTails('proportion', k, n, a / b);
      for (const side of ['atLeast', 'atMost']) if (want[side](k) > 1e-12) close(got[side], want[side](k));
    }
  }
});

test('Poisson tails match the gamma integral (independent implementation)', () => {
  for (const mean of [0.4, 3, 17.5, 120]) for (const k of [1, 2, 5, 20, 100, 150]) {
    const want = poissonByIntegral(k, mean);
    if (want < 1e-10 || want > 1 - 1e-10) continue;
    close(v.funnelTails('ratio', k, mean, 1).atLeast, want, 1e-8);
    close(v.funnelTails('ratio', k - 1, mean, 1).atMost, 1 - want, 1e-6);
  }
});

test('a large unit keeps its precision in log space', () => {
  const t = v.funnelTails('proportion', 500000, 1000000, 0.5);
  close(t.atLeast + t.atMost - 1, 0.000797884, 1e-4); // the middle term, sqrt(2 / (pi n))
});

test('n = 56, p = 345/1406: cuts are where the exact tail drops below 0.025 and 0.001 (https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/ for 3 sigma)', () => {
  const exact = exactBinomial(56, 345, 1406);
  const k = [...Array(57).keys()];
  for (const level of [95, 99.8]) {
    const tail = (100 - level) / 200;
    const cuts = v.funnelCuts('proportion', 56, 345 / 1406, level);
    assert.equal(cuts.high, k.find((x) => exact.atLeast(x) < tail), `upper ${level}`);
    assert.equal(cuts.low, k.findLast((x) => exact.atMost(x) < tail), `lower ${level}`);
  }
});

test('a count is strictly outside the drawn line exactly when the tail rule flags it', () => {
  for (const p of [0.02, 0.2454, 0.5, 0.93]) for (const n of [1, 3, 8, 25, 56, 143]) for (const level of [95, 99.8]) {
    const { lowAt, highAt } = v.funnelCuts('proportion', n, p, level);
    const tail = (100 - level) / 200;
    for (let k = 0; k <= n; k++) {
      const t = v.funnelTails('proportion', k, n, p);
      assert.equal(highAt !== null && k > highAt, t.atLeast < tail, `p ${p} n ${n} k ${k} above, line ${highAt}`);
      assert.equal(lowAt !== null && k < lowAt, t.atMost < tail, `p ${p} n ${n} k ${k} below, line ${lowAt}`);
    }
  }
});

// twelve units at 10 of 100 give or take, one far above, one a little above
const sites = () => [
  ...[9, 11, 10, 8, 12, 10, 9, 11, 10, 9, 11, 10].map((events, i) => ({ name: `Site ${i + 1}`, events, n: 100 })),
  { name: 'Harbour', events: 27, n: 100 }, { name: 'Mill', events: 18, n: 100 }, { name: 'Tiny', events: 2, n: 6 },
];

test('the benchmark is pooled over cases, and only units beyond a limit are flagged', () => {
  const s = v.funnelStats(sites());
  close(s.benchmark, 167 / 1406);
  assert.equal(s.overdispersed, false, `dispersion ${s.dispersion}`);
  assert.equal(s.state, 'look');
  const flagged = Object.fromEntries(s.units.filter((u) => u.side).map((u) => [u.name, `${u.zone} ${u.side}`]));
  assert.deepEqual(flagged, { Harbour: '2 above' });
  assert.match(s.text, /Harbour/);
  assert.match(s.text, /by chance/i);
  assert.doesNotMatch(s.text, /worse|the same/i);
});

test('the finding is short: units outside, benchmark, one clause on chance; counts go in the caption', () => {
  const s = v.funnelStats(sites());
  assert.match(s.text, /^Outside the 99\.8% limits: Harbour \(above\)\. Benchmark: pooled 11\.9%\. About 0\.4 of 15 units expected outside 95% by chance\.$/);
  assert.match(s.caption, /167 of 1,406/);
  assert.match(s.caption, /99\.8%/);
});

test('the number expected outside by chance is the sum of each unit\'s own flagged probability', () => {
  const rows = [{ name: 'a', events: 3, n: 20 }, { name: 'b', events: 4, n: 40 }, { name: 'c', events: 1, n: 12 }];
  const s = v.funnelStats(rows, { benchmark: 0.1, levels: [95] });
  let want = 0;
  for (const r of rows) {
    const exact = exactBinomial(r.n, 1, 10);
    for (let k = 0; k <= r.n; k++) if (exact.atLeast(k) < 0.025 || exact.atMost(k) < 0.025) want += exact.atMost(k) - (k ? exact.atMost(k - 1) : 0);
  }
  close(s.expected[0], want);
});

test('dispersion clearly above 1: limits called too narrow, no unit gets a verdict', () => {
  // benchmark 50%, n = 100: every unit is 2 standard errors out, so the factor is 4
  const rows = Array.from({ length: 12 }, (_, i) => ({ name: `u${i}`, events: i % 2 ? 60 : 40, n: 100 }));
  const s = v.funnelStats(rows, { benchmark: 0.5 });
  close(s.dispersion, 4);
  assert.equal(s.overdispersed, true);
  assert.equal(s.state, 'cannot-tell');
  assert.match(s.text, /too narrow/);
  assert.ok(s.units.every((u) => u.side === null && u.zone === 0));
});

test('observed against expected uses Poisson limits around 1', () => {
  const s = v.funnelStats([
    { name: 'North', observed: 30, expected: 14 }, { name: 'South', observed: 11, expected: 12.5 },
    { name: 'East', observed: 0, expected: 9 }, { name: 'West', observed: 21, expected: 19 },
    ...Array.from({ length: 10 }, (_, i) => ({ name: `w${i}`, observed: 10 + (i % 3) - 1, expected: 10 })),
  ]);
  assert.equal(s.kind, 'ratio');
  assert.equal(s.benchmark, 1);
  const flagged = Object.fromEntries(s.units.filter((u) => u.side).map((u) => [u.name, `${u.zone} ${u.side}`]));
  // P(X >= 30 | 14) = 0.00014, P(X <= 0 | 9) = 0.00012
  assert.deepEqual(flagged, { North: '2 above', East: '2 below' });
});

test('units too small to be flagged at any count, or a single unit, are cannot-tell', () => {
  assert.equal(v.funnelStats([{ name: 'a', events: 1, n: 2 }, { name: 'b', events: 1, n: 2 }]).state, 'cannot-tell');
  assert.equal(v.funnelStats([{ name: 'a', events: 3, n: 40 }]).state, 'cannot-tell');
  assert.equal(v.funnelStats([{ name: 'a', events: 0, n: 40 }, { name: 'b', events: 0, n: 30 }]).state, 'cannot-tell');
});

test('null is a gap, counted and said, never zero', () => {
  const s = v.funnelStats([...sites(), { name: 'Closed', events: null, n: 40 }]);
  close(s.benchmark, 167 / 1406);
  assert.equal(s.missing.length, 1);
  assert.match(s.text, /1 unit has no data/);
});

test('bad input names the row and the reason', () => {
  const bad = (row, why) => assert.throws(() => v.funnelStats([{ name: 'ok', events: 1, n: 9 }, row]), why);
  bad({ name: 'Ward 2', events: 12, n: 9 }, /row 2 \(Ward 2\).*events.*above n/);
  bad({ name: 'Ward 2', events: 1.5, n: 9 }, /Ward 2.*whole number/);
  bad({ name: 'Ward 2', events: 0, n: 0 }, /Ward 2.*n/);
  bad({ name: 'Ward 2', observed: 3, expected: 2 }, /Ward 2/);
  bad({ events: 1, n: 9 }, /row 2.*name/);
  assert.throws(() => v.funnelStats([]), /rows/);
  assert.throws(() => v.funnelStats(sites(), { levels: [99.8, 95] }), /levels/);
});

test('the toggle moves the same dots sideways, and reduced motion does not animate', async () => {
  const browser = await chromium.launch();
  try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      await page.setContent('<!doctype html><body style="width:700px;--dur-4:400ms"></body>');
      for (const f of SCRIPTS) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
      await page.addStyleTag({ path: fileURLToPath(new URL('./funnel-limits.css', import.meta.url)) });
      await page.evaluate((rows) => document.body.append(atelierViz.funnelLimits(rows)), sites());
      assert.match(await page.locator('.viz__finding').textContent(), /Harbour/);
      // the ends of the ranking are named with their size in the league table
      await page.getByRole('button', { name: 'League table' }).click();
      assert.deepEqual(await page.locator('.funnel-limits__end:visible').allTextContents(), ['Tiny, 2 of 6', 'Site 4, 8 of 100']);
      await page.getByRole('button', { name: 'Funnel' }).click();
      await page.getByRole('button', { name: 'Funnel' }).click();
      const dots = () => page.locator('.funnel-limits__dot').evaluateAll((els) => els.map((e) => [e.style.left, e.style.top]));
      const funnel = await dots();
      await page.getByRole('button', { name: 'League table' }).click();
      const league = await dots();
      assert.equal(league.length, 15);
      assert.deepEqual(league.map((d) => d[1]), funnel.map((d) => d[1]), 'the rate does not move');
      assert.notDeepEqual(league.map((d) => d[0]), funnel.map((d) => d[0]));
      const duration = await page.locator('.funnel-limits__dot').first().evaluate((e) => getComputedStyle(e).transitionDuration);
      assert.equal(duration, reducedMotion === 'reduce' ? '0s' : '0.4s');
      await page.close();
    }
  } finally { await browser.close(); }
});

test('each unit carries the limits its verdict was taken from, and its side follows from them', () => {
  const rows = sites();
  const s = v.funnelStats(rows);
  for (const u of s.units) {
    s.levels.forEach((level, i) => {
      const { lowAt, highAt } = v.funnelCuts('proportion', u.size, s.benchmark, level);
      assert.deepEqual(u.limits[i], { lo: lowAt === null ? null : lowAt / u.size, hi: highAt === null ? null : highAt / u.size });
    });
    const past = (x) => u.limits.filter((l) => x(l)).length;
    const above = past((l) => l.hi !== null && u.value > l.hi), below = past((l) => l.lo !== null && u.value < l.lo);
    assert.equal(u.zone, above || below, u.name);
    assert.equal(u.side, above ? 'above' : below ? 'below' : null, u.name);
  }
});

async function withFigure(rows, width, run, options = {}) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><body style="width:${width}px;margin:0">`);
    for (const f of SCRIPTS) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../../dataviz/assets/viz-core.css', './funnel-limits.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(([r, o]) => document.body.append(atelierViz.funnelLimits(r, o)), [rows, options]);
    const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await frames();
    const show = async (name) => { await page.getByRole('button', { name }).click(); await frames(); };
    await run(page, show);
  } finally { await browser.close(); }
}

test('opens on the league table; each bar keeps its ends and lands on the limit curves in the funnel; verdicts do not change', () =>
  withFigure(sites(), 700, async (page, show) => {
    assert.equal(await page.locator('figure').getAttribute('data-view'), 'league');
    const read = () => page.evaluate(() => ({
      bars: [...document.querySelectorAll('.funnel-limits__range')].map((e) => ({ unit: e.dataset.unit, level: +e.dataset.level, left: parseFloat(e.style.left), top: parseFloat(e.style.top), height: parseFloat(e.style.height) })),
      verdicts: [...document.querySelectorAll('.funnel-limits__dot')].map((e) => `${e.className} ${e.getAttribute('aria-label')}`),
      finding: document.querySelector('.viz__finding').textContent,
      curves: [...document.querySelectorAll('.funnel-limits__limit')].map((e) => ({ level: +e.dataset.level, side: e.dataset.side, points: [...e.getAttribute('d').matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map((m) => [+m[1], +m[2]]) })),
      height: document.querySelector('.funnel-limits__dots').clientHeight,
    }));
    const league = await read();
    await show('Funnel');
    const funnel = await read();
    assert.equal(league.bars.length, 15 * 2);
    assert.deepEqual(funnel.verdicts, league.verdicts);
    assert.equal(funnel.finding, league.finding);
    assert.deepEqual(funnel.bars.map((b) => [b.top, b.height]), league.bars.map((b) => [b.top, b.height]));
    let landed = 0;
    for (const bar of funnel.bars) for (const [side, y] of [['highAt', bar.top], ['lowAt', bar.top + bar.height]]) {
      const curve = funnel.curves.find((c) => c.level === bar.level && c.side === side);
      const vertex = curve.points.find(([x]) => Math.abs(x - bar.left * 10) < 0.01);
      if (!vertex) continue; // no limit on this side at this n: nothing for the bar to land on
      assert.ok(Math.abs(vertex[1] - y) < 0.01, `${bar.unit} ${bar.level} ${side}: bar ${y}, curve ${vertex[1]}`);
      landed++;
    }
    assert.ok(landed >= 15 * 2, `${landed} ends checked`);
  }));

test('when the spread is too wide for verdicts the bars are faint and the caption says so', () =>
  withFigure(Array.from({ length: 12 }, (_, i) => ({ name: `u${i}`, events: i % 2 ? 60 : 40, n: 100 })), 700, async (page) => {
    assert.equal(await page.locator('.funnel-limits--untold').count(), 1);
    assert.match(await page.locator('.funnel-limits__caption').textContent(), /bars are faint/);
  }, { benchmark: 0.5 }));

test('names in the funnel are clear of curves, dots, line labels and each other, or dropped', async () => {
  let placed = 0;
  for (const width of [320, 700, 1100]) await withFigure(sites(), width, async (page, show) => {
    assert.deepEqual(await page.locator('.funnel-limits__end:visible').allTextContents(), ['Tiny, 2 of 6', 'Site 4, 8 of 100']);
    await show('Funnel');
    const hits = await page.evaluate(() => {
      const rect = (e) => e.getBoundingClientRect();
      const meet = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const names = [...document.querySelectorAll('.funnel-limits__end')].filter((e) => e.offsetParent && !e.hidden);
      const others = [...document.querySelectorAll('.funnel-limits__dot svg, .funnel-limits__num, .funnel-limits svg.viz__plot text')].filter((e) => !e.closest('[hidden]'));
      const points = [...document.querySelectorAll('.funnel-limits__limit, .funnel-limits__benchmark')].flatMap((line) => {
        const m = line.getScreenCTM(), length = line.getTotalLength(), box = rect(line.ownerSVGElement);
        return Array.from({ length: 1500 }, (_, i) => line.getPointAtLength((length * i) / 1499).matrixTransform(m)).filter((p) => p.y >= box.top && p.y <= box.bottom);
      });
      return { names: names.length, hits: names.flatMap((n, i) => [
        ...others.filter((o) => meet(rect(n), rect(o))).map((o) => `${n.textContent} on ${o.textContent || 'a dot'}`),
        ...names.slice(i + 1).filter((o) => meet(rect(n), rect(o))).map((o) => `${n.textContent} on ${o.textContent}`),
        ...(points.some((p) => p.x > rect(n).left && p.x < rect(n).right && p.y > rect(n).top && p.y < rect(n).bottom) ? [`${n.textContent} on a line`] : []),
      ]) };
    });
    assert.deepEqual(hits.hits, [], `width ${width}`);
    const leaders = await page.locator('.funnel-limits__leaders line').evaluateAll((lines) => lines.map((l) => Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value)));
    assert.ok(leaders.every((length) => length <= 62), `width ${width}: leaders ${leaders.map(Math.round)}`);
    placed += hits.names;
  });
  assert.ok(placed > 0, 'at least one name is placed at some width');
});

test('the line labels sit in a gutter right of the plot, level with their lines and apart', async () => {
  // the demo's clinics: the 95% limit ends close above the benchmark
  const rows = [[4, 14], [0, 18], [7, 41], [9, 66], [22, 131], [49, 196], [31, 240], [26, 355], [61, 486], [79, 612]]
    .map(([events, n], i) => ({ name: `c${i}`, events, n }));
  await withFigure(rows, 1000, async (page, show) => {
    await show('Funnel');
    const at = await page.evaluate(() => {
      const rect = (e) => e.getBoundingClientRect();
      const plot = document.querySelector('.funnel-limits svg.viz__plot');
      const texts = [...plot.querySelectorAll('text')].map((t) => ({ name: t.textContent, left: rect(t).left, top: rect(t).top, bottom: rect(t).bottom }));
      const figure = rect(document.querySelector('figure'));
      return { texts: texts.sort((a, b) => a.top - b.top), line: rect(document.querySelector('.funnel-limits__benchmark')).top, edge: rect(plot).right, right: Math.max(...[...plot.querySelectorAll('text')].map((t) => rect(t).right)), figure: figure.right };
    });
    for (const t of at.texts) assert.ok(t.left >= at.edge, `${t.name} starts inside the plot`);
    assert.ok(at.right <= at.figure, 'the gutter is inside the figure');
    const mark = at.texts.at(-1);
    assert.ok(Math.abs((mark.top + mark.bottom) / 2 - at.line) <= 8, `${mark.name} is ${(mark.top + mark.bottom) / 2 - at.line}px off its line`);
    for (let i = 1; i < at.texts.length; i++) assert.ok(at.texts[i].top >= at.texts[i - 1].bottom - 1, `${at.texts[i - 1].name} over ${at.texts[i].name}`);
  }, { height: 360 });
});

test('in the funnel the bars are opaque hairlines without end ticks; in the league table they are bars', () =>
  withFigure(sites(), 700, async (page, show) => {
    const look = () => page.locator('.funnel-limits__range').evaluateAll((bars) => bars.map((b) => {
      const css = getComputedStyle(b);
      return { inner: b.classList.contains('funnel-limits__range--inner'), width: b.getBoundingClientRect().width, tick: css.borderTopColor, fill: css.backgroundColor };
    }));
    const clear = /transparent|rgba\([^)]*, 0\)|\/ 0\)/;
    const opaque = (colour) => !/transparent|rgba|\//.test(colour);
    const tokens = ':root{--ink:#222;--ink-3:#777;--surface:#fff}';
    await page.addStyleTag({ content: tokens });
    for (const b of await look()) {
      assert.ok(Math.abs(b.width - 9) < 0.1, `league width ${b.width}`);
      assert.ok(opaque(b.fill), `league fill ${b.fill}`);
    }
    await show('Funnel');
    for (const b of await look()) {
      assert.ok(Math.abs(b.width - (b.inner ? 2 : 1)) < 0.1, `funnel width ${b.width}`);
      assert.match(b.tick, clear);
      assert.ok(opaque(b.fill), `funnel fill ${b.fill}`);
    }
  }));

test('every dot is painted on top of the bars and lines, in both views', () =>
  withFigure(sites(), 700, async (page, show) => {
    const covered = () => page.locator('.funnel-limits__dot').evaluateAll((dots) => dots.filter((d) => {
      const r = d.getBoundingClientRect();
      return !d.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }).map((d) => d.getAttribute('aria-label').split(':')[0]));
    const overlapped = (names) => names.filter((n) => !/^Site/.test(n)); // equal sites share a spot in the funnel
    assert.deepEqual(await covered(), [], 'league');
    await show('Funnel');
    assert.deepEqual(overlapped(await covered()), [], 'funnel');
  }));

const RARE = [6, 7, 30, 6, 7, 6, 7, 6, 7, 6].map((events, i) => ({ name: `u${i}`, events, n: 100000 }));
const LONG = 'Saint Bartholomew and All Angels Community Outpatient Clinic, North Wing';

test('units far outside the limits still get no verdict when the spread is too wide', () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ name: `u${i}`, events: i % 2 ? 80 : 20, n: 100 }));
  const s = v.funnelStats(rows, { benchmark: 0.5 });
  assert.ok(s.outside[0] === 12 && s.overdispersed);
  assert.deepEqual(s.units.filter((u) => u.side !== null || u.zone !== 0), []);
});

test('rare rates stay readable in the words, ticks, labels, list and table', async () => {
  assert.match(v.funnelStats(RARE).text, /pooled 0\.0088%/);
  await withFigure(RARE, 700, async (page, show) => {
    await show('Funnel');
    const ticks = await page.locator('.viz-frame__y span').allTextContents();
    assert.equal(new Set(ticks).size, ticks.length, `${ticks}`);
    assert.deepEqual(ticks.filter((t) => t === '0%' ).length <= 1, true, `${ticks}`);
    assert.equal(await page.locator('.funnel-limits__benchmark-label').textContent(), '0.0088%');
    const rates = await page.locator('tbody tr td:nth-child(4)').allTextContents();
    assert.equal(rates[0], '0.03%');
    assert.ok(!rates.includes('0%'), `${rates}`);
    assert.match(await page.locator('.funnel-limits__dot').first().getAttribute('aria-label'), /0\.03%/);
  });
});

test('long names wrap on a phone and stay whole', async () => {
  const rows = ['Northgate Community Health Centre', LONG, 'Hillcrest', 'Oakfield', LONG.replace('North', 'South'), 'X'.repeat(60)]
    .map((name, i) => ({ name, events: [30, 60, 12, 14, 2, 3][i], n: 100 }));
  await withFigure(rows, 390, async (page, show) => {
    await page.setViewportSize({ width: 390, height: 800 });
    for (const view of ['League table', 'Funnel']) {
      await show(view);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, `${view}: ${await page.evaluate(() => document.documentElement.scrollWidth)}`);
    }
    assert.match(await page.locator('figure').textContent(), new RegExp(LONG));
  });
});

test('500 units of a million cases each are worked out in under 0.7 s', () => {
  const big = Array.from({ length: 500 }, (_, i) => ({ name: `u${i}`, events: 100000 + i, n: 1000000 + i * 7 }));
  const t = performance.now();
  v.funnelStats(big);
  assert.ok(performance.now() - t < 700, `${performance.now() - t} ms`);
});

test('dots, limit curves and benchmark are drawn where the axis ticks put their values', () =>
  withFigure(sites(), 700, async (page, show) => {
    await show('Funnel');
    await page.waitForTimeout(50);
    const s = v.funnelStats(sites());
    const got = await page.evaluate(() => {
      const mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const fit = (which, dim) => {
        const t = [...document.querySelectorAll(`.viz-frame__${which} span:not(.is-first):not(.is-last)`)].filter((e) => e.offsetParent).map((e) => [parseFloat(e.textContent.replaceAll(',', '')), mid(e)[dim]]);
        return [t[0], t.at(-1)];
      };
      const screen = (path) => { const m = path.getScreenCTM(); return [...path.getAttribute('d').matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map((p) => new DOMPoint(+p[1], +p[2]).matrixTransform(m)).map((p) => ({ x: p.x, y: p.y })); };
      return {
        x: fit('x', 'x'), y: fit('y', 'y'),
        dots: [...document.querySelectorAll('.funnel-limits__dot')].map((d) => ({ name: d.getAttribute('aria-label').split(':')[0], at: mid(d.querySelector('svg')) })),
        curves: [...document.querySelectorAll('.funnel-limits__limit')].map((e) => ({ level: +e.dataset.level, side: e.dataset.side, points: screen(e) })),
        line: mid(document.querySelector('.funnel-limits__benchmark')).y,
      };
    });
    const at = ([a, b]) => (value) => a[1] + ((value - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    const x = at(got.x), y = at(got.y);
    assert.ok(Math.abs(got.line - y(s.benchmark * 100)) < 1.5, `benchmark ${got.line} vs ${y(s.benchmark * 100)}`);
    for (const d of got.dots) {
      const u = s.units.find((q) => q.name === d.name);
      assert.ok(Math.abs(d.at.x - x(u.size)) < 2 && Math.abs(d.at.y - y(u.value * 100)) < 2, `${d.name}: ${d.at.x},${d.at.y} belongs ${x(u.size)},${y(u.value * 100)}`);
    }
    let checked = 0;
    for (const u of s.units) s.levels.forEach((level, i) => {
      for (const [side, key] of [['highAt', 'hi'], ['lowAt', 'lo']]) {
        const value = u.limits[i][key];
        const point = got.curves.find((c) => c.level === level && c.side === side).points.find((p) => Math.abs(p.x - x(u.size)) < 0.8);
        if (value === null || !point) continue;
        assert.ok(Math.abs(point.y - y(value * 100)) < 1.5, `${u.name} ${level} ${side}: ${point.y} vs ${y(value * 100)}`);
        checked++;
      }
    });
    assert.ok(checked > 20, `${checked} curve points checked`);
  }));
