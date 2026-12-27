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
    assert.match(got.worded, /13 of 23 seen to have leaked/);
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

test('the thin tail is the same line in the same colour, only thinner, with its curve\'s dash in every theme', async () => {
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
        Math.hypot(tail.L - main.L, tail.C - main.C) < 0.005 ? '' : `${theme} group ${g}: washed out`,
      ].filter(Boolean);
    });
    assert.deepEqual(bad, []);
  } finally { await browser.close(); }
});

/* a page with the piece and its CSS, for the tests that read where things were drawn */
async function onPage(run) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    for (const f of ['../../../foundations/assets/tokens.css', '../../../dataviz/assets/viz-core.css', './survival-steps.css']) await page.addStyleTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    for (const f of SRC) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await run(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

test('a share close to all or nothing never prints as 100% or 0%', async () => {
  await onPage(async (page) => {
    const got = await page.evaluate(() => {
      const nearAll = Array.from({ length: 1000 }, (_, i) => [i ? 2 : 1, i === 0]);
      const nearNone = Array.from({ length: 1000 }, (_, i) => [i < 999 ? 1 : 2, i < 999]);
      return ['survival', 'incidence'].map((direction) => [nearAll, nearNone].map((rows) => {
        const fig = atelierViz.survivalSteps([{ name: 'a', rows }], { direction });
        document.body.replaceChildren(fig);
        fig.querySelector('[role=slider]').focus(); // starts at the last time
        return [fig.querySelector('[role=slider]').getAttribute('aria-valuetext').match(/a: (\S+),/)[1], [...fig.querySelectorAll('.viz__data tbody tr')].at(-1).cells[7].textContent];
      }));
    });
    assert.deepEqual(got, [[['>99%', '>99%'], ['<1%', '<1%']], [['<1%', '<1%'], ['>99%', '>99%']]]);
  });
});

/* n = 5: S is .8 from t=2, .5333 from t=5, .2667 from t=8; censored at 4 and 10 */
const FIVE = [[2, true], [4, false], [5, true], [8, true], [10, false]];
const S = [[0, 1], [2, 0.8], [5, 8 / 15], [8, 4 / 15]];

test('drawing: steps, censor ticks, the rule, the median drop and the table columns stand where the axes put them', async () => {
  await onPage(async (page) => {
    for (const direction of ['survival', 'incidence']) {
      const got = await page.evaluate(([rows, dir]) => {
        const fig = atelierViz.survivalSteps([{ name: 'a', rows }], { direction: dir, thinBelow: 3 });
        fig.style.width = '700px';
        document.body.replaceChildren(fig);
        const box = (e) => e.getBoundingClientRect();
        /* the axes as drawn: where each tick label stands, and the number it shows */
        const xs = [...fig.querySelector('.viz-frame__x:not(.survival-steps__cells)').children].map((s) => {
          const r = box(s);
          return [+s.textContent, s.classList.contains('is-first') ? r.left : s.classList.contains('is-last') ? r.right : (r.left + r.right) / 2];
        });
        const ys = [...fig.querySelectorAll('.viz-frame__y span')].map((s) => [parseFloat(s.textContent) / 100, (box(s).top + box(s).bottom) / 2]);
        const read = (ticks) => (px) => {
          const [[a, pa], [b, pb]] = [ticks[0], ticks.at(-1)];
          return a + ((px - pa) / (pb - pa)) * (b - a);
        };
        const x = read(xs), y = read(ys);
        const corners = (sel) => {
          const path = fig.querySelector(sel), m = path.getScreenCTM();
          // a path may end by repeating its last point, which draws nothing
          return [...path.getAttribute('d').matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((c) => [c[1], c[2]])
            .filter(([px, py], i, all) => !i || px !== all[i - 1][0] || py !== all[i - 1][1])
            .map(([px, py]) => [x(m.a * px + m.e), y(m.d * py + m.f)]);
        };
        const mid = (e) => [x((box(e).left + box(e).right) / 2), y((box(e).top + box(e).bottom) / 2)];
        return {
          solid: corners('.survival-steps__line:not(.survival-steps__line--thin)'),
          thin: corners('.survival-steps__line--thin'),
          censor: [...fig.querySelectorAll('line.survival-steps__censor')].map(mid),
          rule: mid(fig.querySelector('.survival-steps__rule'))[1],
          drop: mid(fig.querySelector('.survival-steps__drop'))[0],
          dot: mid(fig.querySelector('.survival-steps__dot')),
          columns: [...fig.querySelector('.survival-steps__cells').children].map((s, i) => {
            const r = box(s), tick = fig.querySelector('.viz-frame__x:not(.survival-steps__cells)').children[i];
            return (tick.classList.contains('is-first') ? r.left : tick.classList.contains('is-last') ? r.right : (r.left + r.right) / 2) - xs[i][1];
          }),
        };
      }, [FIVE, direction]);
      const at = (s) => (direction === 'incidence' ? 1 - s : s);
      const near = (actual, expected, tolerance, what) => assert.ok(Math.abs(actual - expected) <= tolerance, `${direction} ${what}: ${actual} against ${expected}`);
      const stairs = [[0, 1], [2, 1], [2, 0.8], [5, 0.8], [5, 8 / 15]];
      assert.equal(got.solid.length, stairs.length);
      stairs.forEach(([t, s], i) => { near(got.solid[i][0], t, 0.1, `corner ${i} time`); near(got.solid[i][1], at(s), 0.01, `corner ${i} share`); });
      const tail = [[5, 8 / 15], [8, 8 / 15], [8, 4 / 15], [10, 4 / 15]];
      assert.equal(got.thin.length, tail.length);
      tail.forEach(([t, s], i) => { near(got.thin[i][0], t, 0.1, `tail ${i} time`); near(got.thin[i][1], at(s), 0.01, `tail ${i} share`); });
      [[4, S[1][1]], [10, S[3][1]]].forEach(([t, s], i) => { near(got.censor[i][0], t, 0.05, 'censor time'); near(got.censor[i][1], at(s), 0.01, 'censor share'); });
      near(got.rule, 0.5, 0.01, 'rule');
      near(got.drop, 8, 0.1, 'median drop');
      near(got.dot[0], 8, 0.1, 'median dot time');
      near(got.dot[1], 0.5, 0.01, 'median dot share');
      for (const off of got.columns) near(off, 0, 1.5, 'table column');
    }
  });
});

test('scaled, twice on one page, resized and removed: the pointer lands on its time and nothing is left running', async () => {
  await onPage(async (page) => {
    await page.evaluate((rows) => {
      window.timers = 0;
      for (const name of ['setTimeout', 'setInterval', 'requestAnimationFrame']) {
        const real = window[name].bind(window);
        window[name] = (...a) => { window.timers += 1; return real(...a); };
      }
      const scaled = document.body.appendChild(document.createElement('div'));
      scaled.style.cssText = 'transform: scale(0.5); transform-origin: top left; width: 800px';
      scaled.append(atelierViz.survivalSteps([{ name: 'a', rows }], { thinBelow: 0 }));
      document.body.append(atelierViz.survivalSteps([{ name: 'b', rows }], { thinBelow: 0 }));
    }, FIVE);
    const plots = page.locator('[role=slider]');
    const plot = await plots.nth(0).boundingBox();
    const x = plot.x + plot.width * 0.5; // the axis runs 0 to 10, so this is t = 5
    await page.mouse.move(x, plot.y + plot.height / 2);
    assert.match(await plots.nth(0).getAttribute('aria-valuetext'), /^5\b/);
    const tip = await page.locator('.viz__tip:visible').boundingBox();
    assert.ok(tip.x <= x && tip.x + tip.width >= x, `tooltip from ${tip.x} to ${tip.x + tip.width} misses the pointer at ${x}`);
    assert.equal(await page.locator('.viz__tip:visible').count(), 1);
    assert.match(await plots.nth(1).getAttribute('aria-valuetext'), /^10\b/); // the other figure did not move
    await page.setViewportSize({ width: 420, height: 900 });
    const drop = await page.evaluate(() => {
      const fig = document.querySelectorAll('.survival-steps')[1];
      const svg = fig.querySelector('[role=slider]').getBoundingClientRect();
      return (fig.querySelector('.survival-steps__drop').getBoundingClientRect().left - svg.left) / svg.width;
    });
    assert.ok(Math.abs(drop - 0.8) < 0.01, `after a resize the median drop sits at ${drop}`);
    await page.evaluate(() => document.body.replaceChildren());
    assert.equal(await page.evaluate(() => window.timers), 0);
  });
});

/* a board's own case: 12 monthly and 10 annual customers */
const MONTHLY = rows('1 1 2 3 4 4 4 6+ 8+ 10+ 12+ 12+');
const ANNUAL = rows('6+ 8 12 12+ 12+ 12+ 12+ 12+ 12+ 12+');

/* every word the figure prints or speaks */
const words = (page, groups, o) => page.evaluate(([g, opts]) => {
  const fig = atelierViz.survivalSteps(g, opts);
  document.body.replaceChildren(fig);
  const slider = fig.querySelector('[role=slider]');
  slider.focus();
  const all = (sel) => [...fig.querySelectorAll(sel)].map((e) => e.textContent);
  return {
    finding: fig.finding.text,
    plot: all('.viz svg text, .viz-frame__y-label, .survival-steps__label'),
    rows: all('.survival-steps__row'),
    key: all('.survival-steps__key li'),
    note: all('.survival-steps__note')[0],
    head: all('.viz__data thead th'),
    spoken: [slider.getAttribute('aria-label'), slider.getAttribute('aria-valuetext'), fig.getAttribute('aria-label')],
    printed: fig.textContent + [...fig.querySelectorAll('[aria-label],[aria-valuetext]')].map((e) => ` ${e.getAttribute('aria-label')} ${e.getAttribute('aria-valuetext')}`).join(''),
  };
}, [groups, o]);
const BOARD = [{ name: 'Monthly', rows: MONTHLY }, { name: 'Annual', rows: ANNUAL }];

test('with event and still given, every printed and spoken label uses those words', async () => {
  await onPage(async (page) => {
    for (const direction of ['survival', 'incidence']) {
      const got = await words(page, BOARD, { unit: 'months', event: 'cancelled', still: 'still subscribed', direction });
      assert.equal(got.finding, 'Monthly: an estimated half had cancelled by 4 months (7 of 12 seen to have cancelled; follow-up of 5 ended first). Annual: an estimated fewer than half had cancelled by 12 months (2 of 10 seen to have cancelled; follow-up of 8 ended first).');
      assert.doesNotMatch(got.printed, /censor|at risk|without the event|median|had the event|the event|Events|not reached/i);
      assert.ok(got.printed.includes(direction === 'survival' ? 'Estimated share still subscribed' : 'Estimated share cancelled (1 − Kaplan-Meier)'), direction);
      assert.deepEqual(got.rows.slice(0, 3), ['Followed to this time', 'Follow-up ended', 'Cancelled']);
      assert.ok(got.key.includes('follow-up ended'));
      assert.ok(got.key.includes('thinner: fewer than 10 followed to that time'));
      assert.match(got.note, /Kaplan-Meier/);
    }
    const one = await words(page, [BOARD[0]], { unit: 'months', event: 'cancelled' });
    assert.equal(one.finding, 'An estimated half had cancelled by 4 months (7 of 12 seen to have cancelled; follow-up of 5 ended first).');
    assert.ok(one.printed.includes('Estimated share not cancelled'));
    await assert.rejects(words(page, BOARD, { still: 'still subscribed' }), /still.*event/);
  });
});

test('without event and still, the statistical wording is exactly as before', async () => {
  await onPage(async (page) => {
    const got = await words(page, BOARD, { unit: 'months' });
    assert.equal(got.finding, 'Median time to event: Monthly 4 months (7 of 12 had the event); Annual not reached (2 of 10 had the event).');
    assert.ok(got.printed.includes('Share without the event yet'));
    assert.deepEqual(got.rows.slice(0, 3), ['At risk', 'Censored', 'Events']);
    assert.deepEqual(got.key, ['censored', 'thinner: fewer than 10 at risk']);
    assert.equal(got.note, 'Kaplan-Meier. The table counts who is still at risk at each time, and who was censored or had the event before it.');
    assert.deepEqual(got.head, ['Group', 'Time', 'At risk', 'Events at this time', 'Censored at this time', 'Events before', 'Censored before', 'Without the event']);
    assert.match(got.spoken[1], /Monthly: \d+%, \d+ at risk/);
  });
});

test('exactly 1 takes the singular of a whole unit word, and leaves symbols alone', async () => {
  await onPage(async (page) => {
    for (const [unit, one] of [['months', '1 month'], ['days', '1 day'], ['working days', '1 working day'], ['ms', '1 ms'], ['h', '1 h'], ['hrs', '1 hrs']]) {
      const got = await words(page, [{ name: 'a', rows: rows('1 1 21+') }], { unit, thinBelow: 0 });
      assert.equal(got.finding, `Median time to event: a ${one} (2 of 3 had the event).`);
      assert.ok(got.plot.includes(one.replaceAll(' ', '\u00a0').replace('working\u00a0', 'working ')), `${unit}: ${got.plot}`);
      assert.ok(got.printed.includes(`21\u00a0${unit}`), `21 keeps ${unit}`);
    }
  });
});

test('a share in everyday words is called an estimate wherever it is stated', async () => {
  await onPage(async (page) => {
    // most follow-up ends early, so "half" is nowhere near half of the 40
    const early = rows([...Array(35).fill('1+'), '9 9 9 10+ 10+'].join(' '));
    for (const direction of ['survival', 'incidence']) {
      const got = await words(page, [{ name: 'a', rows: early }], { unit: 'months', event: 'cancelled', thinBelow: 0, direction });
      assert.equal(got.finding, 'An estimated half had cancelled by 9 months (3 of 40 seen to have cancelled; follow-up of 37 ended first).');
      assert.match(got.spoken[1], /a: estimated \d+% /);
      assert.match(got.spoken[2], direction === 'survival' ? /^Estimated share not cancelled/ : /^Estimated share/);
      assert.match(got.head.at(-1), /^Estimated share/);
    }
    const annual = await words(page, [BOARD[1]], { event: 'cancelled' });
    assert.ok(annual.plot.includes('est. under half cancelled'), `${annual.plot}`);
    const whole = await words(page, [{ name: 'a', rows: rows('1 2 3') }], { event: 'cancelled', thinBelow: 0 });
    assert.equal(whole.finding, 'An estimated half had cancelled by 2 (3 of 3 seen to have cancelled).');
  });
});

test('the count beside a share is of those followed to that time, so both can be true', async () => {
  await onPage(async (page) => {
    const got = await words(page, [{ name: 'a', rows: Array(10).fill([1, true]) }], { event: 'cancelled', still: 'still subscribed' });
    assert.deepEqual(got.head.slice(2, 4), ['Followed to this time', 'Cancelled at this time']);
    assert.equal(got.spoken[1], '1\na: estimated 0% still subscribed, 10 followed to this time');
    assert.match(got.note, /followed/);
    assert.doesNotMatch(got.printed, /still followed|10 still subscribed/);
  });
});

test('times too small or too close for two decimals are still told apart', async () => {
  await onPage(async (page) => {
    for (const [times, printed] of [[[0.001, 0.002, 0.004], ['0.001', '0.002', '0.004']], [[5, 5.001, 5.002], ['5', '5.001', '5.002']], [[0.1 + 0.2, 1, 2], ['0.3', '1', '2']]]) {
      const got = await page.evaluate((ts) => {
        const fig = atelierViz.survivalSteps([{ name: 'a', rows: ts.map((t) => [t, true]) }], { unit: 'h', thinBelow: 0 });
        document.body.replaceChildren(fig);
        return [...fig.querySelectorAll('.viz__data tbody tr')].map((tr) => tr.cells[1].textContent);
      }, times);
      for (const t of printed) assert.ok(got.includes(`${t}\u00a0h`), `${t} h not among ${got}`);
    }
  });
});
