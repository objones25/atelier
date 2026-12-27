import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const f of ['../../../dataviz/assets/viz-core.js', '../../../evidence/pieces/target-path/target-path.js', '../../../evidence/pieces/funnel-limits/funnel-limits.js', '../../../evidence/pieces/forecast-record/forecast-record.js']) await import(f);
const v = globalThis.atelierViz;
const page = readFileSync(new URL('demo.html', import.meta.url), 'utf8');
const script = (id) => page.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)</script>`))[1];
const data = JSON.parse(script('public-account-data'));
new Function(script('public-account-logic'))();
const P = globalThis.publicAccount;
const fresh = () => structuredClone(data);

/* independent arithmetic: nothing below calls the pieces or the page */
const one = (x) => Math.round(x * 10) / 10;
const add = (pairs) => pairs.reduce(([n, k], [a, b]) => [n + a, k + b], [0, 0]);
const region = data.quarters.map((_, q) => { const [n, k] = add(data.districts.map((d) => d.quarters[q])); return one((100 * k) / n); });
const year = data.districts.map((d) => { const [n, k] = add(d.quarters.slice(-4)); return { name: d.name, n, k, rate: k / n }; });
const [allN, allK] = add(year.map((u) => [u.n, u.k]));
const b = allK / allN;
const pmf = (n, p) => { const out = [n * Math.log1p(-p)]; for (let k = 1; k <= n; k++) out.push(out[k - 1] + Math.log(((n - k + 1) / k) * (p / (1 - p)))); return out.map(Math.exp); };
const sum = (a) => a.reduce((s, x) => s + x, 0);
/* a count is outside a level when the chance of one at least that far out is under half of what is left over */
const judge = (u, level) => { const d = pmf(u.n, b), tail = (100 - level) / 200; return sum(d.slice(u.k)) < tail ? 'above' : sum(d.slice(0, u.k + 1)) < tail ? 'below' : null; };
const chance = (level) => sum(year.map((u) => { const d = pmf(u.n, b), tail = (100 - level) / 200; return sum(d.map((p, k) => (sum(d.slice(k)) < tail || sum(d.slice(0, k + 1)) < tail ? p : 0))); }));
const comma = (x) => x.toLocaleString('en-US');

const run = (d) => {
  const i = P.inputs(d);
  const target = v.targetPace(...i.target), districts = v.funnelStats(...i.districts), record = v.forecastScores(...i.record);
  const figures = [{ panel: 'promise', finding: target }, { panel: 'places', finding: districts }, { panel: 'record', finding: record }];
  return { i, target, districts, record, answer: P.answer(v, figures, d) };
};

test('the pace, the shortfall and the missed interim target are the ones the raw calls give', () => {
  const { target } = run(fresh());
  const latest = region.at(-1), from = region[data.quarters.indexOf('2024-09')];
  const paceSoFar = (latest - from) / 2, needed = (75 - latest) / 2, end = latest + paceSoFar * 2;
  for (const piece of [`rise of ${one(needed)} pts a year from Sep\u00a02026`, `reach 75% by Sep\u00a02028`, `averaged ${one(paceSoFar)} pts over Sep\u00a02024 to Sep\u00a02026`, `end at ${+end.toPrecision(3)}%, ${+(75 - end).toPrecision(2)} pts short`])
    assert.ok(target.text.includes(piece), `${piece} | ${target.text}`);
  assert.equal(target.milestones[0].status, `missed by ${one(70 - region[data.quarters.indexOf('2026-03')])} pts`);
});

test('the district limits, the district below them and the count expected by chance match an exact binomial', () => {
  const { districts } = run(fresh());
  assert.deepEqual(year.filter((u) => judge(u, 99.8)).map((u) => [u.name, judge(u, 99.8)]), [['Brackenfold', 'below']]);
  assert.deepEqual(year.filter((u) => judge(u, 95) && !judge(u, 99.8)).map((u) => u.name), ['Ketterdale']);
  for (const piece of ['Outside the 99.8% limits: Brackenfold (below).', 'Outside 95% only: Ketterdale (above).', `pooled ${one(100 * b)}%`, `About ${one(chance(95))} of 10 districts`])
    assert.ok(districts.text.includes(piece), `${piece} | ${districts.text}`);
  assert.ok(districts.caption.includes(`${comma(allK)} of ${comma(allN)}`), districts.caption);
});

test('the small district tops the table and the page gives the range chance allows it, from an exact binomial', () => {
  const top = [...year].sort((x, y) => y.rate - x.rate)[0];
  assert.equal(top.name, 'Stennet Isle');
  assert.ok(top.n >= 25 && top.n <= 35, `${top.n} calls`);
  assert.equal(judge(top, 95), null);
  const within = Array.from({ length: top.n + 1 }, (_, k) => k).filter((k) => judge({ n: top.n, k }, 95) === null);
  const text = P.island(v, run(fresh()).i.districts[0]);
  for (const piece of [`${top.name} tops the table with ${top.k} of ${top.n}`, `anything from ${within[0]} to ${within.at(-1)} of ${top.n}`]) assert.ok(text.includes(piece), `${piece} | ${text}`);
});

test('the forecast record matches errors worked out from the raw calls', () => {
  const { record } = run(fresh());
  const errors = (ahead) => data.forecasts.flatMap(([issued, ...said], q) => (region[q + ahead] === undefined ? [] : [{ miss: region[q + ahead] - said[ahead === 1 ? 0 : 1], naive: region[q + ahead] - region[q] }]));
  const mean = (a) => sum(a) / a.length;
  for (const [ahead, name] of [[4, '1 year ahead'], [1, '3 months ahead']]) {
    const e = errors(ahead), h = record.horizons.find((x) => x.horizon === name);
    assert.equal(h.n, e.length);
    for (const piece of [`${mean(e.map((x) => x.miss)).toFixed(1).replace('-', '')} pts below`, `(${e.length} scored)`, `typical miss was ${mean(e.map((x) => Math.abs(x.miss))).toFixed(1)} pts`, `against ${mean(e.map((x) => Math.abs(x.naive))).toFixed(1)} pts`])
      assert.ok(h.text.includes(piece), `${piece} | ${h.text}`);
  }
  assert.equal(errors(4).length, 6);
  assert.ok(errors(4).every((x) => x.miss < 0), 'the page says every scored year-ahead forecast was too high');
});

test('the panels share the quarters, the totals and the as-of time', () => {
  const { i, target, record, districts } = run(fresh());
  const paced = i.target[0].values.filter((p) => data.quarters.includes(p.t));
  assert.deepEqual(paced.map((p) => p.value), region);
  assert.deepEqual(i.record[0].actuals, paced);
  assert.equal(sum(districts.units.map((u) => u.k)), allK);
  assert.deepEqual([target.asOf, record.asOf, i.target[1].expected, i.record[1].expected], Array(4).fill(data.through));
  assert.equal(i.districts[1].asOf, 'Sep\u00a02026', 'the funnel prints its as-of as given');
  assert.deepEqual(i.districts[0].map((r) => r.name), data.districts.map((d) => d.name));
});

test('the count changed: the line breaks there and the pace is measured after it', () => {
  const { i } = run(fresh());
  const values = i.target[0].values, at = values.findIndex((p) => p.value === null);
  assert.deepEqual([values[at - 1].t, values[at + 1].t], ['2024-03', '2024-06']);
  assert.ok(i.target[1].window[0] > values[at].t);
  assert.equal(values[0].value, one((100 * data.oldRule[0][2]) / data.oldRule[0][1]));
});

test('the top line is the worst finding and names its panel', () => {
  const { target, answer } = run(fresh());
  assert.deepEqual([answer.state, answer.text, answer.panel], ['look', target.text, 'promise']);
  const say = (state) => ({ panel: state, finding: { state, text: state } });
  assert.equal(P.answer(v, [say('quiet'), say('look'), say('act')], data).panel, 'act');
  assert.equal(P.answer(v, [say('quiet'), say('cannot-tell')], data).state, 'cannot-tell');
  assert.equal(P.answer(v, [say('quiet'), say('info')], data).state, 'quiet');
});

test('a district with no return, or a stale quarter, blocks the all-clear', () => {
  const gap = fresh();
  gap.districts[0].quarters[9] = null;
  const { i, target, record, districts } = run(gap);
  assert.equal(i.target[0].values.at(-1).value, null, 'no region figure without every district');
  assert.deepEqual([target.state, record.state, districts.missing], ['cannot-tell', 'cannot-tell', ['Ketterdale']]);
  const quiet = (panel) => ({ panel, finding: { state: 'quiet', text: panel } });
  const all = P.answer(v, ['promise', 'places', 'record'].map(quiet), gap);
  assert.deepEqual([all.state, all.panel], ['cannot-tell', 'places']);
  assert.ok(all.text.includes('Ketterdale'));
});

test('every figure prints short months that cannot split across lines; the top line says points and long months', () => {
  const { target, record, districts } = run(fresh());
  for (const text of [target.text, record.text, districts.asOf]) assert.doesNotMatch(text ?? '', /\d{4}-\d\d/);
  assert.ok(target.text.includes('from Sep\u00a02026'), target.text);
  assert.equal(P.month('2026-09'), 'September\u00a02026');
  assert.equal(P.plain('rise of 3 pts a year; 6,106 of 9,287'), 'rise of 3 points a year; 6,106 of 9,287');
});

/* the plain sentences a resident reads */
const NBSP = /\u00a0/g;
const numbers = (text) => (text.replace(NBSP, ' ').match(/\d+(\.\d+)?%?/g) ?? []);
const lead = (d) => { const r = run(d); return { ...r, line: P.lead(r.answer, r.target, d).replace(NBSP, ' ') }; };
const at = (t) => region[data.quarters.indexOf(t)];

test('the top line says where the recent pace leads, in this reader\'s words, with only numbers from the data', () => {
  const d = fresh();
  d.promise.target.t = '2028-06'; // inside the window's reach, so the pace can be carried
  const { line, answer } = lead(d);
  const end = +(at('2026-09') + ((at('2026-09') - at('2024-09')) / 2) * 1.75).toPrecision(3);
  assert.equal(answer.state, 'look');
  assert.equal(line, `Not on course: ${at('2026-09')}% of the most urgent calls were reached within 8 minutes in July to September 2026. At the recent pace that becomes ${end}% by June 2028, short of the promised 75%.`);
});

test('the top line on the page\'s own data prints no number the data does not give', () => {
  const { line } = lead(fresh());
  const latest = at('2026-09'), pace = (latest - at('2024-09')) / 2;
  const allowed = [`${latest}%`, '8', '2026', '2028', '2024', '75%', `${one((75 - latest) / 2)}`, `${one(pace)}`, `${+(latest + pace * 2).toPrecision(3)}%`];
  assert.ok(line.includes(`${latest}%`) && line.includes('75%') && line.includes('September 2028'), line);
  for (const n of numbers(line)) assert.ok(allowed.includes(n), `${n} | ${line}`);
});

test('when the figure cannot tell, the top line says so', () => {
  const gap = fresh();
  gap.districts[0].quarters[9] = null;
  const { line, answer } = lead(gap);
  assert.equal(answer.state, 'cannot-tell');
  assert.match(line, /^We can't tell whether the service is on course/);
  assert.ok(line.includes('April to June 2026') && line.includes('July to September 2026'), line);
});

test('a worse finding elsewhere takes the top line', () => {
  const r = run(fresh());
  assert.equal(P.lead({ state: 'act', text: 'Outside by 3 pts', panel: 'places' }, r.target, data), 'Outside by 3 points');
});

test('the first promise is reported as missed, with the figure for that period', () => {
  const text = P.interim(run(fresh()).i, data).replace(NBSP, ' ');
  assert.equal(text, `The first of these was missed: ${at('2026-03')}% in January to March 2026, against 70% promised.`);
  const easy = fresh();
  easy.promise.interim.value = 60;
  assert.match(P.interim(run(easy).i, easy), /^The first of these was met/);
});

test('the forecast sentence matches the misses worked out from the raw calls', () => {
  const year1 = data.forecasts.flatMap(([, , said], q) => (region[q + 4] === undefined ? [] : [{ miss: region[q + 4] - said, naive: region[q + 4] - region[q] }]));
  assert.ok(sum(year1.map((x) => Math.abs(x.naive))) < sum(year1.map((x) => Math.abs(x.miss))));
  assert.equal(P.record(run(fresh()).record), `A year ahead, they forecast too high all ${year1.length} times, and simply repeating the last known figure would have come closer on average.`);
});
