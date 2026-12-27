// Run: node --test plugin/skills/evidence/pieces/survival-steps/survival-steps.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';
import { chromium } from 'playwright';
const SRC = ['../../../dataviz/assets/viz-core.js', './survival-steps.js'];
for (const f of SRC) await import(f);
const v = globalThis.atelierViz;

// '6 46+' -> [[6, true], [46, false]]
const rows = (s) => s.split(' ').map((x) => [parseFloat(x), !x.endsWith('+')]);
const PMC = rows('6 12 21 27 32 39 43 43 46+ 89 115+ 139+ 181+ 211+ 217+ 261 263 270 295+ 311 335+ 346+ 365+');

test('23 subjects, Table 1 of https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/ (rows 21 and 27 are truncated in print)', () => {
  const printed = [[6, 23, 0.9565], [12, 22, 0.9130], [21, 21, 0.8695], [27, 20, 0.8260], [32, 19, 0.7826], [39, 18, 0.7391],
    [43, 17, 0.6522], [89, 14, 0.6056], [261, 8, 0.5299], [263, 7, 0.4542], [270, 6, 0.3785], [311, 4, 0.2839]];
  const km = v.kaplanMeier(PMC);
  const got = km.steps.filter((s) => s.events);
  assert.deepEqual(got.map((s) => [s.t, s.atRisk]), printed.map(([t, n]) => [t, n]));
  got.forEach((s, i) => {
    const [t, , p] = printed[i];
    // the paper cuts these two after four decimals instead of rounding
    if (t === 21 || t === 27) assert.ok(s.s >= p && s.s < p + 1e-4, `day ${t}: ${s.s} against ${p}`);
    else assert.ok(Math.abs(s.s - p) <= 5e-5, `day ${t}: ${s.s} against ${p}`);
  });
  assert.equal(km.median, 263);
});

test('20 subjects, events before censorings at a tie, https://graphpad.com/guides/prism/latest/statistics/stat_kaplan-meier_mathematics.htm', () => {
  // participant 08 as in the page's sorted table (1, censored); its first table's (3, event) does not reproduce its results
  const km = v.kaplanMeier(rows('4 2 1 6+ 2+ 2 6 1+ 3 5+ 5+ 3 2 3 3 2 3 4+ 2 3'));
  assert.deepEqual(km.steps.map((s) => [s.t, s.atRisk, s.events, s.censored, s.s.toFixed(3)]),
    [[1, 20, 1, 1, '0.950'], [2, 18, 5, 1, '0.686'], [3, 12, 6, 0, '0.343'], [4, 6, 1, 1, '0.286'], [5, 4, 0, 2, '0.286'], [6, 2, 1, 1, '0.143']]);
});

test('the median tolerates float error at exactly one half, and is null when never reached', () => {
  // 0.9 * 8/9 * ... lands at 0.5000000000000001 after five events of ten
  const ten = Array.from({ length: 10 }, (_, i) => [i + 1, true]);
  assert.equal(v.kaplanMeier(ten).median, 5);
  assert.equal(v.kaplanMeier([[1, true], [2, false], [3, false]]).median, null);
});

test('at risk + censored + events is everyone, at any time', () => {
  const km = v.kaplanMeier(PMC);
  for (const t of [0, 6, 43, 46, 100, 365, 999]) {
    const c = km.counts(t);
    assert.equal(c.atRisk + c.censored + c.events, 23, `t=${t}`);
  }
  assert.deepEqual(km.counts(43), { atRisk: 17, censored: 0, events: 6 });
});

test('thin from the time after which fewer than the threshold are at risk', () => {
  const km = v.kaplanMeier(PMC);
  // nine are still observed after day 211, ten from day 211 on
  assert.equal(km.thinFrom(10), 211);
  assert.equal(km.thinFrom(0), null);
  assert.equal(km.thinFrom(50), 0);
});

test('bad rows are refused by name and row number', () => {
  assert.throws(() => v.kaplanMeier([[1, true], [-2, true]], 'B'), /B row 2/);
  assert.throws(() => v.kaplanMeier([[1, 'yes']], 'B'), /B row 1.*true or false/);
  assert.throws(() => v.kaplanMeier([[null, true]], 'B'), /B row 1/);
  assert.throws(() => v.kaplanMeier([], 'B'), /B/);
});

test('the figure: finding, refusals, direction and intervals', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<!doctype html><body></body>');
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const got = await page.evaluate((pmc) => {
      const V = atelierViz;
      const make = (groups, o) => { const f = V.survivalSteps(groups, { unit: 'days', ...o }); document.body.append(f); return f; };
      const err = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
      const late = Array.from({ length: 12 }, (_, i) => [i + 1, i < 3]);
      const a = make([{ name: 'All', rows: pmc }, { name: 'Late', rows: late }]);
      const small = make([{ name: 'Pilot', rows: [[1, true], [2, false], [3, true]] }]);
      const up = make([{ name: 'All', rows: pmc, interval: { method: '95% CI, log-log', points: [[6, 0.72, 0.99]] } }], { direction: 'incidence' });
      const worded = make([{ name: 'All', rows: pmc }], { event: 'leaked' });
      return {
        worded: worded.finding.text,
        a: a.finding, small: small.finding, up: up.finding.text, upText: up.textContent,
        bands: up.querySelectorAll('.survival-steps__band').length,
        notReached: a.querySelector('svg').textContent,
        five: err(() => V.survivalSteps([1, 2, 3, 4, 5].map((i) => ({ name: `g${i}`, rows: pmc })), {})),
        method: err(() => V.survivalSteps([{ name: 'All', rows: pmc, interval: { points: [[6, 0.7, 0.9]] } }], {})),
        band: err(() => V.survivalSteps([{ name: 'All', rows: pmc, interval: { method: 'x', points: [[6, 0.9, 0.7]] } }], {})),
      };
    }, PMC);
    assert.deepEqual(errors, []);
    assert.match(got.a.text, /13 of 23 had the event/);
    assert.match(got.worded, /13 of 23 leaked/);
    assert.equal(got.a.state, 'info');
    assert.match(got.a.text, /All 263 days/);
    assert.match(got.a.text, /Late not reached/);
    assert.doesNotMatch(got.a.text, /lasts? longer/i);
    assert.match(got.notReached, /not reached/);
    assert.equal(got.small.state, 'cannot-tell');
    assert.match(got.up, /1 − Kaplan-Meier/);
    assert.match(got.upText, /95% CI, log-log/);
    assert.equal(got.bands, 1);
    assert.match(got.five, /1 to 4/);
    assert.match(got.method, /method/);
    assert.match(got.band, /All interval row 1/);
  } finally { await browser.close(); }
});

test('the thin tail is the same line, thinner and lighter, with its curve\'s hue and dash in every theme', async () => {
  const assets = new URL('../../../foundations/assets/', import.meta.url);
  const themes = readdirSync(new URL('themes/', assets)).map((f) => f.replace('.css', ''));
  assert.equal(themes.length, 16);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><body></body>');
    const css = ['tokens.css', ...themes.map((t) => `themes/${t}.css`)].map((f) => new URL(f, assets));
    for (const f of [...css, new URL('../../../dataviz/assets/viz-core.css', import.meta.url), new URL('./survival-steps.css', import.meta.url)])
      await page.addStyleTag({ path: fileURLToPath(f) });
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    const got = await page.evaluate((names) => {
      const rows = Array.from({ length: 30 }, (_, i) => [i + 1, true]);
      document.body.append(atelierViz.survivalSteps(['a', 'b', 'c', 'd'].map((name) => ({ name, rows })), {}));
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      /* any CSS colour to OKLab, through the sRGB pixel the screen gets */
      const lab = (colour) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
        const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
        const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
        const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
        const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
        const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
        return { L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180) / Math.PI };
      };
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'var(--surface)';
      return names.flatMap((theme) => {
        document.documentElement.dataset.theme = theme;
        const surface = lab(getComputedStyle(probe).color);
        return [0, 1, 2, 3].map((g) => {
          const read = (sel) => { const s = getComputedStyle(document.querySelector(sel)); return { ...lab(s.stroke), width: parseFloat(s.strokeWidth), dash: s.strokeDasharray }; };
          return { theme, g, surface, main: read(`.survival-steps__line.survival-steps__g${g}:not(.survival-steps__line--thin)`), tail: read(`.survival-steps__line.survival-steps__g${g}.survival-steps__line--thin`) };
        });
      });
    }, themes);
    const bad = got.flatMap(({ theme, g, surface, main, tail }) => {
      const turn = Math.abs(((tail.H - main.H + 540) % 360) - 180);
      return [
        main.C > 0.04 && tail.C > 0.02 && turn > 4 ? `${theme} group ${g}: hue turns ${turn.toFixed(1)} degrees` : '',
        tail.width < main.width ? '' : `${theme} group ${g}: not thinner`,
        tail.dash === main.dash ? '' : `${theme} group ${g}: dash ${tail.dash} against ${main.dash}`,
        Math.abs(tail.L - surface.L) < Math.abs(main.L - surface.L) ? '' : `${theme} group ${g}: not lighter`,
      ].filter(Boolean);
    });
    assert.deepEqual(bad, []);
  } finally { await browser.close(); }
});
