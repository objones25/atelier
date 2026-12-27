/* forecast record: past forecasts against what happened, by horizon, beside a naive forecast.
   Needs viz-core.js.
   atelierViz.forecastScores({actuals, forecasts}, {asOf?, expected?, scored?, format options}) -> {rows, horizons, state, text}
   atelierViz.forecastRecord(data, {scored, ..., max?, height?, title?}) -> <figure> */
(function (g) {
  const v = g.atelierViz;
  const N_MIN = 3; // scored forecasts at one horizon before a mean says anything
  const SAID_MAX = 6; // targets in the step readout
  const INPUT_MAX = 5000;

  /* a time is a number, or 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD' read as years: the year plus the fraction of it gone by,
     leap years included. A missing month or day means the first one. */
  const when = (x, name) => {
    if (Number.isFinite(x)) return { at: x, kind: 'number' };
    const m = /^(\d{4})(?:-(\d\d)(?:-(\d\d))?)?$/.exec(typeof x === 'string' ? x : '');
    if (!m) throw new TypeError(`${name}: expected a number, YYYY, YYYY-MM or YYYY-MM-DD, got ${x}`);
    const [year, month, day] = [+m[1], +(m[2] ?? 1), +(m[3] ?? 1)];
    const ms = (y, mo, d) => new Date(0).setUTCFullYear(y, mo - 1, d); // Date.UTC would read year 99 as 1999
    const date = new Date(ms(year, month, day));
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new TypeError(`${name}: no such date ${x}`);
    return { at: year + (date - ms(year, 1, 1)) / (ms(year + 1, 1, 1) - ms(year, 1, 1)), kind: 'date' };
  };

  const signed = (fmt, x) => (x === null ? 'not yet known' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${fmt.size(x)}`);
  const sided = (fmt, x) => (x === null ? 'not yet known' : x === 0 ? 'exact' : `${fmt.size(x)} ${x > 0 ? 'above' : 'below'}`);
  /* one number of decimals for the whole figure, set by the smallest typical miss: the reader has to tell it from zero.
     `size(x)` is how big a difference is: in points between percentages, and "less than" rather than printing a zero that is not one. */
  const precise = (misses, values, { unit = '', digits, format }) => {
    const smallest = (list) => Math.min(...list.map(Math.abs).filter((x) => x > 0));
    const by = [smallest(misses), smallest(values)].find(Number.isFinite) ?? 0;
    const places = digits ?? v.places(by);
    const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: places, maximumFractionDigits: places, signDisplay: 'negative' });
    const fmt = format ? (x) => format(x) : (x) => `${nf.format(x)}${unit === '%' || !unit ? unit : ` ${unit}`}`;
    const step = 10 ** -places;
    const diff = unit === '%' ? (x) => `${nf.format(x)} pts` : fmt;
    fmt.size = (x) => ((!format || unit === '%') && x !== 0 && Math.abs(x) < step / 2 ? `less than ${diff(step)}` : diff(Math.abs(x)));
    return fmt;
  };
  /* a difference that is only floating-point noise against what it was taken from is zero */
  const snap = (x, scale) => (Math.abs(x) <= 1e-9 * scale ? 0 : x);
  const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

  /* how a date is printed: the caller's t, or their words for it joined so they never split */
  const printed = (formatDate) => (formatDate ? (t) => String(formatDate(t)).replace(/ /g, '\u00a0') : (t) => t);
  /* axis labels stay as far apart as their words are long; 0.028 is a character's share of the narrowest plot */
  const room = (a, b, edge) => ((edge(a) ? 1 : 0.5) * a.label.length + (edge(b) ? 1 : 0.5) * b.label.length + 1) * 0.028;

  v.forecastScores = ({ actuals, forecasts } = {}, { asOf, expected, scored, horizon: chosen, unit, digits, format, formatDate } = {}) => {
    const day = printed(formatDate);
    if (!actuals?.length || !forecasts?.length) throw new RangeError('forecastRecord: at least one actual and one forecast');
    if (actuals.length > INPUT_MAX || forecasts.length > INPUT_MAX) throw new RangeError(`forecastRecord: at most ${INPUT_MAX} rows`);
    const kinds = new Set();
    const time = (x, name) => {
      const t = when(x, name);
      kinds.add(t.kind);
      if (kinds.size > 1) throw new TypeError(`${name}: do not mix numbers and dates`);
      return t.at;
    };
    const num = (x, name) => v.num(x, `forecastRecord: ${name}`);

    const outcomes = new Map();
    actuals.forEach((a, i) => {
      const row = `forecastRecord: actual row ${i + 1}`;
      const at = time(a.t, `${row}: t`);
      if (outcomes.has(at)) throw new RangeError(`${row}: repeats ${a.t}; pass the one value you score against`);
      if (a.value !== null) num(a.value, `actual row ${i + 1}: value`);
      outcomes.set(at, { t: a.t, at, value: a.value, known: a.published === undefined ? at : time(a.published, `${row}: published`), published: a.published ?? a.t });
    });
    const sorted = [...outcomes.values()].sort((a, b) => a.at - b.at);
    const cut = asOf === undefined ? Infinity : time(asOf, 'forecastRecord: asOf');

    const seen = new Set();
    const rows = forecasts.map((f, i) => {
      const name = `forecast row ${i + 1}`, row = `forecastRecord: ${name}`;
      const issuedAt = time(f.issued, `${row}: issued`), targetAt = time(f.target, `${row}: target`);
      if (f.horizon === undefined || f.horizon === '') throw new TypeError(`${row}: needs a horizon, such as '1 year ahead'`);
      const horizon = String(f.horizon);
      const key = `${issuedAt}|${targetAt}|${horizon}`;
      if (seen.has(key)) throw new RangeError(`${row}: repeats an earlier forecast (${f.issued} for ${f.target})`);
      seen.add(key);
      let lo = null, hi = null;
      if (f.lo !== undefined || f.hi !== undefined) {
        lo = num(f.lo, `${name}: lo`);
        hi = num(f.hi, `${name}: hi`);
        if (lo > hi) throw new RangeError(`${row}: lo ${lo} is above hi ${hi}`);
      }
      const forecast = f.value === undefined && lo !== null ? (lo + hi) / 2 : num(f.value, `${name}: value`);
      const actual = outcomes.get(targetAt);
      if (actual && actual.value !== null && issuedAt >= actual.known) throw new RangeError(`${row}: issued ${f.issued}, at or after the outcome for ${f.target} was known`);
      const outcome = actual && actual.value !== null && actual.known <= cut ? actual.value : null;
      const naive = sorted.findLast((a) => a.value !== null && a.known <= issuedAt && a.at < targetAt)?.value ?? null;
      return {
        issued: f.issued, target: f.target, horizon, issuedAt, targetAt, forecast, lo, hi, midpoint: f.value === undefined, outcome, naive,
        error: outcome === null ? null : snap(outcome - forecast, Math.max(Math.abs(outcome), Math.abs(forecast))),
        naiveError: outcome === null || naive === null ? null : snap(outcome - naive, Math.max(Math.abs(outcome), Math.abs(naive))),
        inside: outcome === null || lo === null ? null : outcome >= lo && outcome <= hi,
      };
    }).filter((r) => r.issuedAt <= cut);
    if (!rows.length) throw new RangeError(`forecastRecord: no forecast had been issued by ${asOf}`);

    const horizons = [...new Set(rows.map((r) => r.horizon))].map((horizon) => {
      const all = rows.filter((r) => r.horizon === horizon);
      const done = all.filter((r) => r.error !== null);
      const naive = done.filter((r) => r.naiveError !== null);
      const ranged = done.filter((r) => r.inside !== null);
      return {
        horizon, lead: mean(all.map((r) => r.targetAt - r.issuedAt)), n: done.length, pending: all.length - done.length,
        meanError: snap(mean(done.map((r) => r.error)) ?? 0, mean(done.map((r) => Math.abs(r.error))) ?? 0), meanAbsError: mean(done.map((r) => Math.abs(r.error))),
        naiveN: naive.length, naiveMeanError: snap(mean(naive.map((r) => r.naiveError)) ?? 0, mean(naive.map((r) => Math.abs(r.naiveError))) ?? 0), naiveMeanAbsError: mean(naive.map((r) => Math.abs(r.naiveError))),
        pairedMeanAbsError: mean(naive.map((r) => Math.abs(r.error))), // the forecasts' own misses over those same rows
        ranged: ranged.length, inside: ranged.filter((r) => r.inside).length,
      };
    }).sort((a, b) => a.lead - b.lead);

    // nothing scored has no mean, not a mean of zero
    for (const h of horizons) {
      if (!h.n) h.meanError = null;
      if (!h.naiveN) h.naiveMeanError = null;
    }
    const fmt = precise(horizons.flatMap((h) => [h.meanAbsError ?? 0, h.naiveMeanAbsError ?? 0, h.pairedMeanAbsError ?? 0]), [...sorted.map((a) => a.value ?? 0), ...rows.map((r) => r.forecast)], { unit, digits, format });

    const known = sorted.filter((a) => a.value !== null && a.known <= cut);
    const newest = known.at(-1);
    const stale = expected !== undefined && (!newest || newest.at < time(expected, 'forecastRecord: expected'));
    /* every scored forecast, at every horizon, out the same way. Horizons share outcomes, so this is a count and a range, no odds;
       it takes as many different outcomes as judging one horizon does. */
    const misses = rows.filter((r) => r.error !== null);
    let all = '';
    if (new Set(misses.map((r) => r.targetAt)).size >= N_MIN && misses.every((r) => r.error * misses[0].error > 0)) {
      const sizes = misses.map((r) => Math.abs(r.error));
      // two single misses, not means: whole ones need no decimals
      const size = digits === undefined && sizes.every(Number.isInteger) ? precise([], [], { unit, digits: 0, format }).size : fmt.size;
      const [least, most] = [Math.min(...sizes), Math.max(...sizes)].map(size);
      all = `All ${misses.length} scored forecasts were too ${misses[0].error < 0 ? 'high' : 'low'}, by ${least === most ? least : `${least} to ${most}`}. `;
    }
    /* what one horizon's numbers say, in a sentence */
    const late = stale ? (newest ? `Newest outcome is ${day(newest.t)}; ${day(expected)} was expected. ` : `No outcome yet; ${day(expected)} was expected. `) : '';
    const sentence = (h) => {
      const name = h.horizon[0].toUpperCase() + h.horizon.slice(1);
      if (!h.n) return `${name}: not yet known, no forecast has an outcome.`;
      const side = h.meanError === 0 ? 'the same as' : `${fmt.size(h.meanError)} ${h.meanError > 0 ? 'above' : 'below'}`;
      const against = (x) => `${x}, against ${fmt.size(h.naiveMeanAbsError)} for repeating the last known value`;
      // two means are compared only over the same forecasts
      let typical = fmt.size(h.meanAbsError);
      if (h.naiveN === h.n) typical = against(typical);
      else if (h.naiveN) typical += `; on the ${h.naiveN === 1 ? 'one' : h.naiveN} that can be compared, it was ${against(fmt.size(h.pairedMeanAbsError))}`;
      const few = h.n < N_MIN ? ` Too few to judge (${N_MIN} needed).` : '';
      if (h.n === 1) return `${name}, the one scored outcome came in ${side} the forecast${h.naiveN ? `; repeating the last known value missed by ${fmt.size(h.naiveMeanAbsError)}` : ''}.${few}`;
      return `${name}, outcomes averaged ${side} the forecast (${h.n} scored); the typical miss was ${typical}.${few}`;
    };
    for (const h of horizons) Object.assign(h, { text: late + all + sentence(h), state: stale || (!all && h.n < N_MIN) ? 'cannot-tell' : 'info' });
    // the longest horizon that can be judged leads (the misses are largest far out), else the longest with any outcome
    const lead = chosen === undefined
      ? horizons.findLast((h) => h.n >= N_MIN) ?? horizons.findLast((h) => h.n) ?? horizons.at(-1)
      : horizons.find((h) => h.horizon === String(chosen));
    if (!lead) throw new RangeError(`forecastRecord: no horizon ${chosen}; there are ${horizons.map((h) => h.horizon).join(', ')}`);
    const note = [
      'Miss and error are outcome minus forecast (+ is above it).',
      horizons.some((h) => h.naiveN) ? 'Repeating the last known value means the last value known at issue.' : '',
      rows.some((r) => r.midpoint) ? 'A range with no point is scored at its midpoint.' : '',
      scored ? `Scored against ${scored}.` : '',
      horizons.some((h) => h.naiveN && h.naiveN < h.n) ? "A last value row with a smaller n than the row above covers different forecasts, so the two can't be compared." : '',
    ].filter(Boolean).join(' ');
    const last = known.length ? known.reduce((a, b) => (b.known > a.known ? b : a)).published : undefined;
    return { rows, horizons, actuals: known, picked: lead.horizon, state: lead.state, text: lead.text, note, format: fmt, day, asOf: asOf ?? last };
  };

  /* at most `max` forecasts to draw: whole issue dates are dropped, counting back from the latest */
  /* a number and its unit never split across lines; the text itself is unchanged */
  const unbroken = (node, unit) => {
    if (!unit) return node;
    if (unit === '%') unit = 'pts';
    const found = new RegExp(`([+−]?\\d[\\d,.]* ${unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w]))`);
    for (const text of [...node.childNodes].filter((n) => n.nodeType === 3)) {
      text.replaceWith(...text.textContent.split(found).map((part, i) => (i % 2 ? v.html('span', { class: 'forecast-record__n' }, null, part) : part)));
    }
    return node;
  };

  v.forecastThin = (rows, max) => {
    const issues = [...new Set(rows.map((r) => r.issuedAt))].sort((a, b) => a - b);
    let drawn = rows;
    for (let every = 2; drawn.length > max && every <= issues.length; every++) {
      const keep = new Set(issues.filter((_, i) => (issues.length - 1 - i) % every === 0));
      drawn = rows.filter((r) => keep.has(r.issuedAt));
    }
    drawn = drawn.slice(-max); // a single issue date longer than the cap
    return { drawn, hidden: rows.length - drawn.length };
  };

  v.forecastRecord = (data, { title, max = 60, height = 260, ...options } = {}) => {
    if (!options.scored) throw new TypeError("forecastRecord: say which actual is scored, e.g. {scored: 'first estimate'}");
    if (!(max >= 1)) throw new RangeError('forecastRecord: max is 1 or more');
    const { rows, horizons, actuals, picked, note, format: fmt, day, asOf } = v.forecastScores(data, options);
    const fig = v.figure('forecast-record', `${title || 'Forecast record'}: forecasts against outcomes`, title);
    let horizon = horizons.find((h) => h.horizon === picked); // the reader's from here on
    const find = (h) => unbroken(v.finding(fig, { state: h.state, text: h.text, asOf: asOf === undefined ? asOf : day(asOf) }), options.unit);
    let said = find(horizon);
    const ranged = horizons.some((h) => h.ranged);

    /* ---- which horizon, which issue date ---- */
    const picker = v.html('fieldset', { class: 'forecast-record__pick' });
    if (horizons.length > 1) {
      fig.append(picker);
      v.html('legend', {}, picker, 'Horizon');
      const group = v.uid('forecast-horizon');
      for (const h of [...horizons].reverse()) {
        const label = v.html('label', {}, picker);
        const radio = v.html('input', { type: 'radio', name: group }, label);
        radio.checked = h === horizon;
        radio.addEventListener('change', () => pick(h));
        label.append(h.horizon);
      }
    }
    const control = v.html('div', { class: 'forecast-record__step' }, fig);
    const every = v.html('button', { type: 'button' }, control, 'All dates');
    const slider = v.html('input', { type: 'range', min: 0, step: 1, value: 0, 'aria-label': 'Issue date' }, control);
    const date = v.html('span', { class: 'forecast-record__date', 'aria-hidden': 'true' }, control);
    const out = v.html('output', { 'aria-live': 'polite' }, fig);

    const times = [...actuals.map((a) => a.at), ...rows.flatMap((r) => [r.issuedAt, r.targetAt])];
    const values = [...actuals.map((a) => a.value), ...rows.flatMap((r) => [r.forecast, r.lo, r.hi].filter((x) => x !== null))];
    const first = Math.min(...times), span = Math.max(...times) - first || 1;
    /* the axis names the periods given, not arithmetic on them */
    const names = new Map();
    for (const r of rows) { names.set(r.issuedAt, r.issued); names.set(r.targetAt, r.target); }
    for (const a of actuals) names.set(a.at, a.t);
    const ordered = [...names.keys()].sort((a, b) => a - b);
    const tick = (at) => ({ at, label: String(day(names.get(at))) });
    const edge = (t) => t.at === first || t.at === ordered.at(-1);
    const ticks = [tick(ordered.at(-1))];
    for (const next of ordered.map(tick)) if (ticks.every((t) => Math.abs(t.at - next.at) / span >= Math.max(0.3, options.formatDate ? room(next, t, edge) : 0))) ticks.push(next);
    const frame = v.frame(fig, {
      x: { min: first, max: Math.max(...times), ticks: ticks.sort((a, b) => a.at - b.at) },
      // ticks take only the decimals they need; values in the text keep one precision
      y: { min: Math.min(...values), max: Math.max(...values), format: v.formatter({ unit: options.unit, format: options.format, digits: 10 }) }, height,
    });

    const thinned = v.html('p', { class: 'viz__sub forecast-record__note' }, fig);
    const key = v.html('ul', { class: 'viz__key' }, fig);
    for (const [cls, word] of [['actual', 'Outcome'], ['forecast', 'Forecast'], ['miss', 'Miss'], ...(ranged ? [['range', 'Forecast range']] : [])]) {
      const li = v.html('li', {}, key);
      v.html('span', { class: `forecast-record__swatch forecast-record__swatch--${cls}`, 'aria-hidden': 'true' }, li);
      li.append(word);
    }
    v.html('p', { class: 'viz__sub forecast-record__note' }, fig, note);

    const layer = v.svg('g', {}, frame.svg);
    const path = (parent, cls, points) => {
      const stretched = v.stretch(v.svg('svg', { width: '100%', height }, parent), 1000, height);
      v.svg('path', { class: cls, d: v.path(points.map(([at, val]) => [frame.x(at) * 10, val === null ? null : frame.y(val)])) }, stretched);
    };
    const line = (cls, at, from, to) => v.svg('line', { class: cls, x1: `${frame.x(at)}%`, x2: `${frame.x(at)}%`, y1: frame.y(from), y2: frame.y(to) }, layer);
    const miss = (r, later) => {
      line(`forecast-record__miss${later}`, r.targetAt, r.forecast, r.outcome);
      const cap = v.svg('svg', { x: `${frame.x(r.targetAt)}%`, y: frame.y(r.outcome), overflow: 'visible' }, layer);
      v.svg('line', { class: `forecast-record__cap${later}`, x1: -5, x2: 5, y1: 0, y2: 0 }, cap);
    };
    const forecastMark = (r, mod) => {
      if (r.lo !== null) line(`forecast-record__range${mod}`, r.targetAt, r.lo, r.hi);
      v.svg('circle', { class: `forecast-record__dot${mod}`, cx: `${frame.x(r.targetAt)}%`, cy: frame.y(r.forecast), r: mod === ' is-current' ? 4.5 : 3 }, layer);
    };
    const points = (list) => list.map((a) => [a.at, a.value]);
    /* gaps in the actuals stay gaps */
    const gapped = (list) => {
      const all = [...data.actuals].map((a) => ({ at: when(a.t).at, value: a.value })).filter((a) => a.value === null);
      return points([...list, ...all.filter((a) => list.length && a.at > list[0].at && a.at < list.at(-1).at)].sort((a, b) => a.at - b.at));
    };
    let mine, thin, issues; // the picked horizon: its rows, those drawn at rest, its issue dates
    const draw = (k) => {
      layer.replaceChildren();
      const all = k < 0;
      every.setAttribute('aria-pressed', all);
      if (all) {
        for (const r of thin.drawn) forecastMark(r, '');
        path(layer, 'forecast-record__actual', gapped(actuals));
        for (const r of thin.drawn) if (r.error !== null) miss(r, '');
        date.textContent = '';
        out.textContent = 'Every forecast at this horizon. Step through the dates to see what was known at each.';
        slider.setAttribute('aria-valuetext', 'All dates');
      } else {
        const [at, issued] = issues[k];
        const now = mine.filter((r) => r.issuedAt === at);
        for (const r of thin.drawn) if (r.issuedAt < at) forecastMark(r, ' is-faded'); // later ones did not exist yet
        v.svg('line', { class: 'forecast-record__issued', x1: `${frame.x(at)}%`, x2: `${frame.x(at)}%`, y1: 0, y2: height }, layer);
        /* the outcome stops at what was known on this date */
        const known = actuals.filter((a) => a.known <= at);
        if (known.length) path(layer, 'forecast-record__actual', gapped(known));
        const from = known.length ? [[known.at(-1).at, known.at(-1).value]] : [];
        for (const r of now) path(layer, 'forecast-record__spine', [...from, [r.targetAt, r.forecast]]);
        for (const r of now) forecastMark(r, ' is-current');
        for (const r of now) {
          if (r.error === null) continue;
          miss(r, ' forecast-record__later');
          const end = frame.x(r.targetAt) > 75;
          v.svg('text', { class: 'forecast-record__known forecast-record__later', x: end ? -8 : 8, y: -6, 'text-anchor': end ? 'end' : 'start' },
            v.svg('svg', { x: `${frame.x(r.targetAt)}%`, y: frame.y(r.outcome), overflow: 'visible' }, layer), 'known later');
        }
        const told = now.slice(0, SAID_MAX).map((r) => `for ${day(r.target)}: forecast ${fmt(r.forecast)}, ${r.error === null ? 'outcome not yet known' : `outcome ${fmt(r.outcome)}, ${sided(fmt, r.error)}, known later`}`).join('; ');
        date.textContent = day(issued);
        out.textContent = `Issued ${day(issued)}, ${told}${now.length > SAID_MAX ? `; ${now.length - SAID_MAX} more in the data table` : ''}.`;
        slider.setAttribute('aria-valuetext', `Issued ${day(issued)}`);
        unbroken(out, options.unit);
      }
      fig.dispatchEvent(new CustomEvent('forecast-record:date', { detail: { issued: all ? null : issues[k][1] } }));
      if (horizon.n < N_MIN) v.svg('text', { class: 'forecast-record__unsure', x: 4, y: 12 }, layer, `? too little to judge: ${horizon.n} scored`);
    };
    const bodies = new Map();
    const show = () => {
      mine = rows.filter((r) => r.horizon === horizon.horizon);
      thin = v.forecastThin(mine, max);
      issues = [...new Map([...mine].sort((a, b) => a.issuedAt - b.issuedAt).map((r) => [r.issuedAt, r.issued]))];
      slider.max = issues.length - 1;
      slider.value = 0;
      thinned.textContent = thin.hidden ? `${thin.hidden} of ${mine.length} forecasts at this horizon are not drawn (whole issue dates are thinned). Every one is scored and in the data table.` : '';
      thinned.hidden = !thin.hidden;
      draw(-1);
    };
    const pick = (h) => {
      horizon = h;
      const next = find(h);
      said.replaceWith(next);
      said = next;
      for (const [name, body] of bodies) body.classList.toggle('is-picked', name === h.horizon);
      show();
    };
    slider.addEventListener('input', () => draw(+slider.value));
    slider.addEventListener('click', () => draw(+slider.value));
    // from "all dates" the first key press lands on the date under the thumb rather than skipping it
    slider.addEventListener('keydown', (e) => {
      if (every.getAttribute('aria-pressed') !== 'true' || !/^(Arrow|Home|End|Page|Enter| $)/.test(e.key)) return;
      e.preventDefault();
      draw(+slider.value);
    });
    every.addEventListener('click', () => draw(-1));

    const scores = v.html('table', { class: 'forecast-record__scores' }, fig);
    v.html('caption', { class: 'viz__sr' }, scores, 'Errors by horizon, outcome minus forecast');
    const head = v.html('tr', {}, v.html('thead', {}, scores));
    for (const h of ['Horizon', 'n', 'Mean error', 'Mean absolute', ...(ranged ? ['Inside range'] : [])]) v.html('th', { scope: 'col' }, head, h);
    for (const h of horizons) {
      const body = v.html('tbody', { class: h === horizon ? 'is-picked' : '' }, scores);
      bodies.set(h.horizon, body);
      const own = v.html('tr', {}, body);
      v.html('th', { scope: 'row' }, own, h.horizon);
      v.html('td', {}, own, String(h.n));
      if (!h.n) { v.html('td', { colspan: ranged ? 3 : 2 }, own, 'not yet known'); continue; }
      v.html('td', {}, own, signed(fmt, h.meanError));
      v.html('td', { class: 'forecast-record__key-number' }, own, fmt.size(h.meanAbsError));
      if (ranged) v.html('td', {}, own, h.ranged ? `${h.inside} of ${h.ranged}` : '');
      if (!h.naiveN) continue;
      const naive = v.html('tr', { class: 'forecast-record__naive' }, body);
      v.html('th', { scope: 'row' }, naive, 'last value');
      v.html('td', {}, naive, String(h.naiveN));
      v.html('td', {}, naive, signed(fmt, h.naiveMeanError));
      v.html('td', {}, naive, fmt.size(h.naiveMeanAbsError));
      if (ranged) v.html('td', {}, naive);
    }

    show();

    v.table(fig, ['Issued', 'Horizon', 'For', 'Forecast', 'Range', 'Outcome', 'Outcome against forecast', 'Naive', 'Outcome against naive'],
      rows.map((r) => [day(r.issued), r.horizon, day(r.target), fmt(r.forecast), r.lo === null ? '' : `${fmt(r.lo)} to ${fmt(r.hi)}`,
        r.outcome === null ? 'not yet known' : fmt(r.outcome), sided(fmt, r.error), r.naive === null ? 'none known' : fmt(r.naive), r.naive === null ? '' : sided(fmt, r.naiveError)]));
    return fig;
  };
})(globalThis);
