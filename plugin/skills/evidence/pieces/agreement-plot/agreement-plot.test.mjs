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
