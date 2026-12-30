// Run: node --test plugin/skills/evidence/pieces/agreement-plot/agreement-plot.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const SCRIPTS = ['../../../dataviz/assets/viz-core.js', './agreement-plot.js'];
for (const f of SCRIPTS) await import(f);
const v = globalThis.atelierViz;

// peak flow, l/min: Wright meter and mini Wright meter, first readings
const PEAK = [[494, 512], [395, 430], [516, 520], [434, 428], [476, 500], [557, 600], [413, 364], [442, 380], [650, 658],
  [433, 445], [417, 432], [656, 626], [267, 260], [478, 477], [178, 259], [423, 350], [427, 451]];
const round1 = (x) => Math.round(x * 10) / 10;
const close = (got, want, tol = 5e-7) => assert.ok(Math.abs(got - want) < tol, `got ${got}, want ${want}`);

test('Bland and Altman 17 pairs: bias -2.1, s 38.8 (https://www-users.york.ac.uk/~mb55/meas/ba.htm)', () => {
  const s = v.agreementStats(PEAK, { multiplier: 2 });
  assert.equal(s.n, 17);
  assert.equal(round1(s.bias), -2.1);
  assert.equal(round1(s.sd), 38.8);
  // the page computes its limits from the rounded values: -2.1 -/+ 2 x 38.8
  assert.equal(round1(round1(s.bias) - 2 * round1(s.sd)), -79.7);
  assert.equal(round1(round1(s.bias) + 2 * round1(s.sd)), 75.5);
  close(s.lo, s.bias - 2 * s.sd);
  close(s.hi, s.bias + 2 * s.sd);
});

test('the default multiplier is 1.96 and is printed, with the direction of the difference', () => {
  const s = v.agreementStats(PEAK, { names: ['Wright', 'mini Wright'], unit: 'l/min' });
  close(s.lo, s.bias - 1.96 * s.sd);
  assert.match(s.text, /Wright minus mini Wright/);
  assert.match(s.caption, /1\.96.*17 pairs/);
  assert.doesNotMatch(s.text, /1\.96/);
  assert.equal(s.state, 'info');
  assert.match(s.text, /no verdict/i);
  assert.doesNotMatch(s.text, /correlat/i);
});

test('verdict only with an acceptable range: inside is quiet, poking out is look with the overshoot', () => {
  const out = v.agreementStats(PEAK, { acceptable: [-40, 40] });
  assert.equal(out.state, 'look');
  close(out.over.low, -40 - out.lo);
  close(out.over.high, out.hi - 40);
  assert.equal(out.outside, 5); // pairs whose difference is beyond 40: 43, 49, 62, 73, -81
  const fits = v.agreementStats(PEAK, { acceptable: [-100, 100] });
  assert.equal(fits.state, 'quiet');
  assert.deepEqual(fits.over, { low: 0, high: 0 });
});

test('the acceptable range is inclusive despite floating point: 12.1 against 12.4 is inside 0.3, both ways', () => {
  const ten = (pair) => Array.from({ length: 10 }, () => pair);
  for (const pair of [[12.1, 12.4], [12.4, 12.1]]) {
    const s = v.agreementStats(ten(pair), { acceptable: [-0.3, 0.3] });
    assert.equal(s.outside, 0, `${pair}`);
    assert.ok(s.points.every((p) => p.outside === false));
    // the limits sit on the edge of the corridor: they fit, with no overshoot
    assert.deepEqual(s.over, { low: 0, high: 0 }, `${pair}`);
    assert.equal(s.state, 'quiet');
  }
  for (const pair of [[12.099, 12.4], [12.4, 12.099]]) {
    const s = v.agreementStats(ten(pair), { acceptable: [-0.3, 0.3] });
    assert.equal(s.outside, 10, `${pair}`);
    assert.equal(s.state, 'look');
  }
  const r = v.agreementStats(ten([0.33, 0.3]), { ratio: true, acceptable: [0.9, 1.1] }); // 1.1000000000000003
  assert.equal(r.outside, 0);
  assert.equal(r.state, 'quiet');
});

test('the finding leads with the verdict and the overshoot, then limits and bias', () => {
  const s = v.agreementStats(PEAK, { acceptable: [-40, 40], unit: 'l/min', names: ['Wright', 'mini'] });
  assert.match(s.text, /^The limits of agreement reach .*below and .*above the acceptable .*Limits .*, bias .*Wright minus mini/);
  assert.match(s.caption, /5 of 17 pairs/);
});

test('ratio form works on logs (checked against Python statistics on the same pairs)', () => {
  // python3: d=[math.log(a/b)]; exp(mean), exp(mean -/+ 1.96*stdev)
  const s = v.agreementStats(PEAK, { ratio: true });
  close(s.bias, 0.9882846257676574);
  close(s.lo, 0.7782674288598955);
  close(s.hi, 1.2549754304372234);
});

test('under 10 complete pairs is cannot-tell; a null reading is a gap', () => {
  const s = v.agreementStats(PEAK.slice(0, 9), { acceptable: [-100, 100] });
  assert.equal(s.state, 'cannot-tell');
  assert.match(s.text, /10/);
  const g = v.agreementStats([...PEAK, [400, null]]);
  assert.equal(g.n, 17);
  assert.match(g.text, /1 pair .*left out/);
  assert.equal(v.agreementStats([[1, 2]]).state, 'cannot-tell');
});

test('bad input names the row and the reason', () => {
  const bad = (pairs, o, why) => assert.throws(() => v.agreementStats(pairs, o), why);
  bad([[1, 2], [3]], {}, /pair 2/);
  bad([[1, 2], ['3', 4]], {}, /pair 2.*number/);
  bad([[1, 2], [0, 4]], { ratio: true }, /pair 2.*above 0/);
  bad([], {}, /pairs/);
  bad(PEAK, { acceptable: [10, -10] }, /acceptable/);
  bad(PEAK, { acceptable: [5, 10] }, /acceptable.*no difference/);
  bad(PEAK, { multiplier: 0 }, /multiplier/);
});

test('the figure draws one point per pair and the parts of the limits outside the corridor', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body style="width:700px"></body>');
    for (const f of SCRIPTS) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate((pairs) => {
      document.body.append(atelierViz.agreementPlot(pairs, { acceptable: [-40, 40] }));
      document.body.append(atelierViz.agreementPlot(pairs, { acceptable: [-100, 100] }));
      document.body.append(atelierViz.agreementPlot(pairs));
    }, PEAK);
    const count = (sel) => page.locator('figure').evaluateAll((figs, s) => figs.map((f) => f.querySelectorAll(s).length), sel);
    assert.deepEqual(await count('.agreement-plot__dot'), [17, 17, 17]);
    assert.deepEqual(await count('.agreement-plot__corridor'), [1, 1, 0]);
    assert.deepEqual(await count('.agreement-plot__over'), [2, 0, 0]);
    assert.deepEqual(await count('tbody tr'), [17, 17, 17]);
  } finally { await browser.close(); }
});

test('the mean axis has enough ticks to read a narrow range', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body style="width:700px"></body>');
    for (const f of SCRIPTS) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(() => document.body.append(atelierViz.agreementPlot(Array.from({ length: 30 }, (_, i) => [36.2 + i * 0.117 + 0.1, 36.2 + i * 0.117]))));
    const ticks = (await page.locator('.viz-frame__x span').allTextContents()).map(Number);
    assert.ok(ticks.length >= 6 && ticks.length <= 14, `${ticks}`);
  } finally { await browser.close(); }
});

const SMALL = [[.031, .052], [.044, .040], [.050, .071], [.038, .033], [.061, .090], [.022, .020], [.047, .066], [.055, .049], [.029, .045], [.042, .040]];
const ten = (pair) => Array.from({ length: 10 }, () => pair);

test('small readings get enough decimals to be read against the acceptable amount', () => {
  const s = v.agreementStats(SMALL, { acceptable: [-.01, .01], unit: 'g/dL' });
  assert.match(s.text, /reach 0\.025\sg\/dL below and 0\.008\sg\/dL above the acceptable -0\.01 to 0\.01\sg\/dL/);
  assert.match(s.text, /Limits -0\.035 to 0\.018\sg\/dL, bias -0\.009\sg\/dL/);
});

test('rounding never moves a limit to the other side of the acceptable line', () => {
  const over = v.agreementStats(ten([10.3004, 10]), { acceptable: [-0.3, 0.3] });
  assert.match(over.text, /reach 0\.0004 above the acceptable -0\.3 to 0\.3\. Limits 0\.3004 to 0\.3004/);
  const under = v.agreementStats(ten([10, 10.3004]), { acceptable: [-0.3, 0.3], digits: 0 });
  assert.match(under.text, /reach 0\.0004 below the acceptable -0\.3 to 0\.3\. Limits -0\.3004 to -0\.3004/);
  const fine = v.agreementStats(ten([10.2, 10]), { acceptable: [-0.245, 0.245] });
  assert.match(fine.text, /acceptable -0\.245 to 0\.245\. Limits 0\.2 to 0\.2,/);
});

async function inPage(run, width = 700) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><body style="width:${width}px;margin:0">`);
    for (const f of SCRIPTS) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of ['../../../dataviz/assets/viz-core.css', './agreement-plot.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await run(page);
  } finally { await browser.close(); }
}
const rows = (page) => page.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent)));

test('pairs outside the acceptable range are ringed, and the table says which, in numbers that agree', () => inPage(async (page) => {
  await page.evaluate((pairs) => document.body.append(atelierViz.agreementPlot(pairs, { acceptable: [-40, 40] })), PEAK);
  const far = PEAK.map(([a, b], i) => [i + 1, Math.abs(a - b) > 40]).filter(([, out]) => out).map(([i]) => i);
  const ringed = await page.locator('.agreement-plot__dot--out').evaluateAll((dots) => dots.map((d) => +d.getAttribute('aria-label').match(/Pair (\d+)/)[1]).sort((a, b) => a - b));
  assert.deepEqual(ringed, far);
  assert.deepEqual((await rows(page)).filter((r) => r[5] === 'outside').map((r) => +r[0]), far);
  assert.equal((await rows(page)).filter((r) => r[5] === 'inside').length, 17 - far.length);
  await page.evaluate((pairs) => document.body.replaceChildren(atelierViz.agreementPlot(pairs, { acceptable: [-.01, .01] })), [...SMALL, [.0312, .0211]]);
  for (const [, a, b, , diff, says] of await rows(page)) {
    assert.ok(Math.abs(Number(a) - Number(b) - Number(diff)) < 1e-9, `${a} - ${b} shown as ${diff}`);
    assert.equal(says, Math.abs(Number(diff)) > .01 ? 'outside' : 'inside', `${diff} ${says}`);
  }
}));

/* geometry: where a value belongs is worked out from the axis ticks as drawn, never from the piece's scales */
const axes = () => {
  const mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const axis = (fig, which, dim, log) => {
    const ticks = [...fig.querySelectorAll(`.viz-frame__${which} span:not(.is-first):not(.is-last)`)].map((e) => [Number(e.textContent.replaceAll(',', '')), mid(e)[dim]]);
    const [a, b] = [ticks[0], ticks.at(-1)], u = log ? Math.log : (n) => n;
    return (value) => a[1] + ((u(value) - u(a[0])) / (u(b[0]) - u(a[0]))) * (b[1] - a[1]);
  };
  return { mid, axis };
};

test('points, limits, bias and corridor are drawn where the axis ticks put them', () => inPage(async (page) => {
  for (const ratio of [false, true]) {
    const acceptable = ratio ? [0.9, 1.1] : [-40, 40];
    await page.evaluate(([pairs, o]) => document.body.replaceChildren(atelierViz.agreementPlot(pairs, o)), [PEAK, { acceptable, ratio }]);
    const s = v.agreementStats(PEAK, { acceptable, ratio });
    const got = await page.evaluate(([source, ratio]) => {
      const { mid, axis } = new Function(`return (${source})()`)();
      const fig = document.querySelector('figure'), x = axis(fig, 'x', 'x'), y = axis(fig, 'y', 'y', ratio);
      return {
        dots: [...fig.querySelectorAll('.agreement-plot__dot')].map((d) => {
          const i = +d.getAttribute('aria-label').match(/Pair (\d+)/)[1], at = mid(d);
          return { i, at, x };
        }).map(({ i, at }) => ({ i, at })),
        lines: [...fig.querySelectorAll('.agreement-plot__limit, .agreement-plot__bias')].map((l) => mid(l).y),
        corridor: (({ top, bottom }) => [top, bottom])(fig.querySelector('.agreement-plot__corridor').getBoundingClientRect()),
        x: [x(0), x(1000)], y0: y(1), y1: y(ratio ? 2 : 101),
      };
    }, [String(axes), ratio]);
    const x = (m) => got.x[0] + (m / 1000) * (got.x[1] - got.x[0]);
    const y = (d) => got.y0 + (ratio ? Math.log(d) / Math.log(2) : (d - 1) / 100) * (got.y1 - got.y0);
    for (const { i, at } of got.dots) {
      const p = s.points[i - 1];
      assert.ok(Math.abs(at.x - x(p.mean)) < 1.5 && Math.abs(at.y - y(p.diff)) < 1.5, `ratio ${ratio} pair ${i}: at ${at.x},${at.y}, belongs ${x(p.mean)},${y(p.diff)}`);
    }
    [s.hi, s.bias, s.lo].forEach((value, i) => assert.ok(Math.abs(got.lines[i] - y(value)) < 1.5, `line ${value}: ${got.lines[i]} vs ${y(value)}`));
    assert.ok(Math.abs(got.corridor[0] - y(acceptable[1])) < 1.5 && Math.abs(got.corridor[1] - y(acceptable[0])) < 1.5, `corridor ${got.corridor}`);
  }
}));

test('no limit or bias line runs through the word "acceptable"', () => inPage(async (page) => {
  await page.evaluate((pairs) => document.body.append(atelierViz.agreementPlot(pairs, { acceptable: [-.01, .01] })), SMALL);
  const struck = await page.evaluate(() => {
    const word = document.querySelector('.agreement-plot__corridor-label').getBoundingClientRect();
    return [...document.querySelectorAll('.agreement-plot__limit, .agreement-plot__bias')].map((l) => l.getBoundingClientRect())
      .filter((r) => r.top > word.top + 1 && r.top < word.bottom - 1).length;
  });
  assert.equal(struck, 0);
}));
