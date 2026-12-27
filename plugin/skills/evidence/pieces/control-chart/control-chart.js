/* control chart: is this change a signal or ordinary noise? Individuals and p-charts. Needs viz-core.js.
   atelierViz.controlChart(rows, {chart?, baseline?, rebase?, runLength?, spec?, stale?, asOf?, title?, unit?, digits?, format?, height?}) -> <figure>
   atelierViz.controlLimits(rows, options) is the calculation alone. */
(function (g) {
  const v = g.atelierViz;
  const MIN = 10, FIRM = 20, D2 = 1.128; // points for any limits, for firm ones; d2 for a moving range of two
  const LANES = 5; // named brackets; older signals share one unnamed row
  const PILE_MAX = 150; // beyond this the margin piles stop being countable
  const ordinal = (k) => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;

  const show = (options, segments = []) => {
    const raw = plain(options, segments);
    return (x) => raw(x).replaceAll(' ', '\u00a0'); // a number never parts from its unit
  };
  const plain = ({ chart = 'individuals', unit, digits, format } = {}, segments) => {
    if (chart !== 'p') {
      // decimals enough to tell the limits from the centre, when the spread is small
      const sigma = Math.min(...segments.map((s) => s.sigma).filter((x) => x > 0));
      return v.formatter({ unit, digits: digits ?? (sigma < 0.1 ? v.places(sigma) : undefined), format });
    }
    // a rare rate keeps its significant digits: 3 in 100000 is 0.003%, not 0%
    return format || ((x) => (x === null ? 'no data' : v.formatter({ unit: '%', digits: digits ?? (x && Math.abs(x) < 0.01 ? v.places(x * 100) + 1 : 1) })(x * 100)));
  };

  /* rows: [{at, value}] or, for chart 'p', [{at, count, n}]; a null value or count is a gap */
  const read = (rows, chart) => {
    if (!Array.isArray(rows) || !rows.length || rows.length > 2000) throw new RangeError('controlChart: 1 to 2000 rows');
    const seen = new Set();
    return rows.map((r, i) => {
      const fail = (why) => { throw new TypeError(`controlChart: row ${i + 1}: ${why}`); };
      if (r.at === undefined || r.at === null || r.at === '') fail('needs `at`');
      const at = String(r.at);
      if (seen.has(at)) fail(`"${at}" appears twice`);
      seen.add(at);
      if (chart !== 'p') {
        if (r.value !== null && !Number.isFinite(r.value)) fail(`value is a finite number or null, got ${r.value}`);
        return { at, value: r.value };
      }
      if (r.count === null) return { at, value: null, count: null, n: r.n };
      if (!Number.isInteger(r.n) || r.n < 1) fail(`n is a whole number above 0, got ${r.n}`);
      if (!Number.isInteger(r.count) || r.count < 0 || r.count > r.n) fail(`count is a whole number from 0 to n, got ${r.count}`);
      return { at, value: r.count / r.n, count: r.count, n: r.n };
    });
  };

  v.controlLimits = (rows, options = {}) => {
    const { chart = 'individuals', baseline, rebase = [], runLength = 8, spec, stale = false } = options;
    if (chart !== 'individuals' && chart !== 'p') throw new RangeError(`controlChart: chart is 'individuals' or 'p', got ${chart}`);
    if (!Number.isInteger(runLength) || runLength < 2 || runLength > 50) throw new RangeError(`controlChart: runLength is a whole number from 2 to 50, got ${runLength}`);
    if (spec) {
      for (const k of ['lo', 'hi']) if (spec[k] !== undefined) v.num(spec[k], `controlChart: spec.${k}`);
      if (spec.lo === undefined && spec.hi === undefined) throw new TypeError('controlChart: spec needs lo or hi');
      if (spec.lo > spec.hi) throw new RangeError('controlChart: spec.lo is above spec.hi');
    }
    const points = read(rows, chart);
    let fmt = show(options);
    const index = (at) => {
      const i = points.findIndex((p) => p.at === String(at));
      if (i < 0) throw new RangeError(`controlChart: no row at "${at}"`);
      return i;
    };

    const starts = [{ from: 0 }];
    for (const r of rebase) {
      if (!r.reason) throw new TypeError(`controlChart: rebase at "${r.at}" needs a reason`);
      const from = index(r.at);
      if (from <= starts.at(-1).from) throw new RangeError(`controlChart: rebase at "${r.at}" is out of order`);
      starts.push({ from, reason: r.reason, until: r.to === undefined ? undefined : index(r.to) });
    }

    const segments = starts.map((s, k) => {
      const to = (starts[k + 1]?.from ?? points.length) - 1;
      let base = [s.from, s.until ?? to];
      if (!k && baseline) base = [index(baseline[0]), index(baseline[1])];
      if (base[0] < s.from || base[1] > to || base[0] > base[1]) throw new RangeError(`controlChart: baseline ${points[base[0]].at} to ${points[base[1]].at} does not sit inside its own segment`);
      const inBase = points.slice(base[0], base[1] + 1);
      const have = inBase.filter((p) => p.value !== null);
      const seg = { from: s.from, to, baseline: base, reason: s.reason, used: have.length, centre: null, sigma: null, mr: null, upper: [], lower: [], provisional: have.length < FIRM, why: null };
      if (have.length < MIN) seg.why = `${have.length} readings in the baseline; limits need at least ${MIN}`;
      else if (chart === 'p') {
        const p = have.reduce((n, d) => n + d.count, 0) / have.reduce((n, d) => n + d.n, 0);
        if (p === 0 || p === 1) seg.why = `every baseline share is ${fmt(p)}, so there is no spread to set limits from`;
        else seg.centre = p;
      } else {
        const mr = inBase.slice(1).flatMap((d, i) => (d.value === null || inBase[i].value === null ? [] : [Math.abs(d.value - inBase[i].value)]));
        seg.mr = mr.length ? mr.reduce((a, b) => a + b, 0) / mr.length : null;
        if (!mr.length) seg.why = 'no two neighbouring readings in the baseline, so there is no moving range';
        else if (seg.mr === 0) seg.why = `every baseline reading is ${fmt(have[0].value)}, so there is no spread to set limits from`;
        else {
          seg.centre = have.reduce((n, d) => n + d.value, 0) / have.length;
          seg.sigma = seg.mr / D2;
        }
      }
      for (let i = s.from; i <= to; i++) {
        let half = null;
        if (seg.centre !== null) {
          if (chart !== 'p') half = 3 * seg.sigma;
          else if (points[i].n > 0) half = 3 * Math.sqrt((seg.centre * (1 - seg.centre)) / points[i].n);
        }
        const clip = (x) => (chart === 'p' ? Math.max(0, Math.min(1, x)) : x);
        seg.upper.push(half === null ? null : clip(seg.centre + half));
        seg.lower.push(half === null ? null : clip(seg.centre - half));
      }
      return seg;
    });

    fmt = show(options, segments);

    const signals = [];
    for (const seg of segments) {
      if (seg.centre === null) continue;
      let beyond = null, run = null;
      const close = (s, rule, min) => { if (s && s.to - s.from + 1 >= min) signals.push({ rule, from: s.from, to: s.to, side: s.side, length: s.to - s.from + 1, fired: s.from + min - 1 }); };
      for (let i = seg.from; i <= seg.to; i++) {
        const x = points[i].value;
        const out = x === null ? null : x > seg.upper[i - seg.from] ? 'above' : x < seg.lower[i - seg.from] ? 'below' : null;
        const side = x === null || Math.abs(x - seg.centre) < 1e-9 * (Math.abs(seg.centre) || 1) ? null : x > seg.centre ? 'above' : 'below';
        if (beyond && beyond.side === out) beyond.to = i;
        else { close(beyond, 'beyond', 1); beyond = out && { from: i, to: i, side: out }; }
        if (run && run.side === side) run.to = i;
        else { close(run, 'run', runLength); run = side && { from: i, to: i, side }; }
      }
      close(beyond, 'beyond', 1);
      close(run, 'run', runLength);
    }
    signals.sort((a, b) => a.to - b.to || a.from - b.from);

    const last = segments.at(-1), end = points.at(-1);
    const outside = spec ? points.filter((p) => p.value !== null && (p.value > spec.hi || p.value < spec.lo)) : [];
    const span = (s) => (s.from === s.to ? `at ${points[s.from].at}` : `from ${points[s.from].at} to ${points[s.to].at}`);
    const say = (s) => (s.rule === 'run' ? `${s.length} in a row ${s.side} the centre line since ${points[s.from].at}; the rule of ${runLength} in a row was first met at ${points[s.fired].at}` : `${s.length === 1 ? '1 reading' : `${s.length} readings`} ${s.side} the ${s.side === 'above' ? 'upper' : 'lower'} limit ${span(s)}`);
    const readings = (s) => points.slice(s.from, s.to + 1).filter((p) => p.value !== null).length;
    // only a stretch with limits has been tested; an earlier one without is named, and does not block quiet:
    // a rebase says that process is gone, so nothing will ever test it
    const count = segments.reduce((n, s) => n + (s.why ? 0 : readings(s)), 0);
    const skipped = segments.slice(0, -1).filter((s) => s.why && readings(s));

    const parts = [];
    if (stale) parts.push('The source is stale.');
    else if (end.value === null) parts.push(`No reading at ${end.at}.`);
    if (last.why) parts.push(`No limits${segments.length > 1 ? ` since ${points[last.from].at}` : ''}: ${last.why}.`);
    // a run leads: when it began and when it could be known are the two things a reader asks
    const lead = signals.findLast((s) => s.rule === 'run') ?? signals.at(-1);
    const others = signals.filter((s) => s !== lead);
    if (lead) parts.push(`${say(lead)}.`);
    if (others.length) parts.push(`Also ${others.length === 1 ? '' : `${others.length} other signals, latest: `}${say(others.at(-1))}.`);
    if (!lead && !last.why) parts.push(`Neither rule (beyond the limits, ${runLength} in a row on one side) is broken in ${skipped.length ? `the ${count} readings tested` : `${count} readings`}.`);
    for (const s of skipped) parts.push(`Not tested: ${points[s.from].at}${s.to > s.from ? ` to ${points[s.to].at}` : ''} (${s.why}).`);
    if (outside.length) parts.push(`${outside.length === 1 ? '1 reading' : `${outside.length} readings`} outside specification.`);
    if (last.centre !== null) {
      const limits = chart === 'p' ? 'limits vary with n' : `limits ${fmt(last.lower[0])} to ${fmt(last.upper[0])}`;
      parts.push(`Centre ${fmt(last.centre)}, ${limits}.`);
      if (last.provisional) parts.push(`Limits are provisional: ${last.used} of ${FIRM} readings.`);
    }
    const state = stale || end.value === null || last.why ? 'cannot-tell' : signals.length || outside.length ? 'look' : 'quiet';
    return { points, segments, signals, outside: outside.map((p) => p.at), state, text: parts.join(' ') };
  };

  v.controlChart = (rows, options = {}) => {
    const { chart = 'individuals', spec, runLength = 8, title, asOf, height = 240 } = options;
    const r = v.controlLimits(rows, options);
    const { points, segments, signals } = r;
    const fmt = show(options, segments), n = points.length;
    const fig = v.figure('control-chart', `${title || 'Control chart'}: ${points[0].at} to ${points.at(-1).at}`);
    v.finding(fig, { state: r.state, text: r.text, asOf: asOf ?? points.findLast((p) => p.value !== null)?.at });
    if (title) v.html('figcaption', { class: 'viz__title' }, fig, title);

    const body = v.html('div', { class: 'control-chart__body' }, fig);
    const all = [...points.map((p) => p.value), ...segments.flatMap((s) => [...s.upper, ...s.lower]), spec?.lo, spec?.hi].filter(Number.isFinite);
    if (!all.length) all.push(0, 1);
    const f = v.frame(body, {
      // first, middle and last only: labels are the caller's strings, of any length
      x: { min: -0.5, max: n - 0.5, ticks: [...new Set([0, Math.floor((n - 1) / 2), n - 1])].map((i) => ({ at: i, label: points[i].at })) },
      y: { min: Math.min(...all), max: Math.max(...all), format: fmt },
      height,
    });
    const left = (i) => ((i + 0.5) / n) * 100; // left edge of point i's slot, percent

    /* each tick label shows only where it fits: the last first, then the first, then the middle.
       The font is monospace, so ch gives a label's width, and CSS re-decides on every resize. */
    const tickSpans = [...f.box.querySelectorAll('.viz-frame__x span')];
    const [a, b] = [tickSpans[0], tickSpans.at(-1)].map((s) => s.textContent.length);
    tickSpans.forEach((tick, k) => {
      const m = tick.textContent.length, end = k === tickSpans.length - 1;
      const c = (Math.floor((n - 1) / 2) + 0.5) / n;
      const room = end ? `100% * ${1 - 0.5 / n} - ${b}ch`
        : k === 0 ? `100% * ${1 - 1 / n} - ${a + b + 1}ch`
        : `min(100% * ${c - 0.5 / n} - ${a + 1 + m / 2}ch, 100% * ${1 - 0.5 / n - c} - ${b + 1 + m / 2}ch)`;
      tick.className = end ? 'is-last' : k === 0 ? 'is-first' : '';
      tick.style.width = `clamp(0px, (${room}) * 999, ${m}ch)`;
    });

    const untested = segments.filter((s) => s.why);
    for (const s of untested) {
      const x = f.x(s.from - 0.5);
      v.svg('rect', { class: 'control-chart__untested', x: `${x}%`, y: 0, width: `${f.x(s.to + 0.5) - x}%`, height: f.height }, f.svg);
    }
    // behind the gridlines and readings
    f.svg.prepend(...f.svg.querySelectorAll('.control-chart__untested'));

    const signalled = new Set();
    for (const s of signals) for (let i = s.from; i <= s.to; i++) signalled.add(i);

    /* brackets sit above the plot, one row each, so they never cover a reading or each other */
    if (signals.length || untested.length) {
      const band = v.html('div', { class: 'control-chart__band', 'aria-hidden': 'true' });
      f.box.prepend(band);
      const span = (row, a, b, cls = '') => v.html('div', { class: `control-chart__bracket${cls}`, style: `left:${a}%;width:${b - a}%` }, row);
      // a name starts at its mark, or ends at `to` if it would run past the plot.
      // The font is monospace, so ch gives its width without measuring.
      const label = (row, name, at, to) => {
        const from = `${at}%`, end = `${to}% - ${name.length}ch`;
        v.html('div', { class: 'control-chart__rule', style: `margin-left:max(0px, clamp(min(${from}, ${end}), (100% - ${name.length}ch - ${from}) * 999, ${from}))` }, row, name);
      };
      for (const s of untested) {
        const row = v.html('div', { class: 'control-chart__lane' }, band);
        const a = left(s.from - 0.5), b = left(s.to + 0.5);
        label(row, 'not tested', a, b);
        span(row, a, b, ' control-chart__bracket--untested');
      }
      const older = signals.slice(0, -LANES);
      if (older.length) {
        const row = v.html('div', { class: 'control-chart__lane control-chart__lane--old' }, band);
        for (const s of older) span(row, left(s.from - 0.5), left(s.to + 0.5));
      }
      for (const s of signals.slice(-LANES)) {
        const row = v.html('div', { class: 'control-chart__lane' }, band);
        const a = left(s.from - 0.5), b = left(s.to + 0.5);
        if (s.rule !== 'run') {
          label(row, `${s.length > 1 ? `${s.length} ` : ''}beyond ${s.side === 'above' ? 'upper' : 'lower'} limit`, a, b);
          span(row, a, b);
          continue;
        }
        // began, then the span in which nobody could yet know, then the reading that met the rule
        const known = left(s.fired);
        label(row, `began ${points[s.from].at}`, a, b);
        const bar = v.html('div', { class: 'control-chart__spans' }, row);
        span(bar, a, known, ' control-chart__bracket--unknown');
        span(bar, known, b, ' control-chart__bracket--known');
        label(row, `${ordinal(runLength)} in a row, ${points[s.fired].at}`, known, known);
      }
    }
    for (const s of signals.filter((x) => x.rule === 'run')) {
      v.svg('line', { class: 'control-chart__since', x1: `${f.x(s.from - 0.5)}%`, x2: `${f.x(s.from - 0.5)}%`, y1: 0, y2: f.height }, f.svg);
      const y = f.y(points[s.fired].value);
      v.svg('line', { class: 'control-chart__known', x1: `${f.x(s.fired)}%`, x2: `${f.x(s.fired)}%`, y1: -4, y2: y - 8 }, f.svg); // towards its name, with a gap
      v.svg('circle', { class: 'control-chart__ring', cx: `${f.x(s.fired)}%`, cy: y, r: 8 }, f.svg);
    }

    const path = (cls, pts) => v.svg('path', { class: cls, d: v.path(pts.map(([x, y]) => [x * 10, y === null ? null : f.y(y)])) }, f.lines);
    for (const seg of segments) {
      // each limit is a step across its slot: solid over the baseline it came from, dashed where carried
      const steps = (at, solid) => {
        const pts = [];
        for (let i = seg.from; i <= seg.to; i++) {
          const inside = i >= seg.baseline[0] && i <= seg.baseline[1];
          const y = inside === solid ? at(i - seg.from) : null;
          if (y === null) pts.push([0, null]);
          else pts.push([f.x(i - 0.5), y], [f.x(i + 0.5), y]);
        }
        return pts;
      };
      if (seg.centre === null) continue;
      for (const solid of [true, false]) {
        const mod = solid ? '' : ' control-chart__carried';
        path(`control-chart__limit${mod}`, steps((i) => seg.upper[i], solid));
        path(`control-chart__limit${mod}`, steps((i) => seg.lower[i], solid));
        path(`control-chart__centre${mod}`, steps(() => seg.centre, solid));
      }
    }
    for (const seg of segments.slice(1))
      v.svg('line', { class: 'control-chart__rebase', x1: `${f.x(seg.from - 0.5)}%`, x2: `${f.x(seg.from - 0.5)}%`, y1: 0, y2: f.height }, f.svg);
    for (const y of [spec?.lo, spec?.hi]) if (y !== undefined) v.svg('line', { class: 'control-chart__spec', x1: 0, x2: '100%', y1: f.y(y), y2: f.y(y) }, f.svg);

    path('control-chart__line', points.map((p, i) => [f.x(i), p.value]));
    const size = n > 60 ? 0.65 : 1;
    points.forEach((p, i) => {
      if (p.value === null) return;
      const on = signalled.has(i) || r.outside.includes(p.at);
      // square for a flagged reading, so it is not told by colour alone
      const tag = { 'data-reading': i, 'data-y': f.y(p.value) };
      if (!on) return v.svg('circle', { ...tag, class: 'control-chart__dot', cx: `${f.x(i)}%`, cy: f.y(p.value), r: 2.75 * size }, f.svg);
      const side = (signalled.has(i) ? 8 : 6) * size;
      v.svg('rect', { ...tag, class: signalled.has(i) ? 'control-chart__flag' : 'control-chart__out', x: `${f.x(i)}%`, y: f.y(p.value), width: side, height: side, transform: `translate(${-side / 2} ${-side / 2})` }, f.svg);
    });

    const last = segments.at(-1);
    /* the current limits' readings piled by value on the same scale: a shift shows as a second pile.
       Not for p-charts, whose limits differ from point to point. */
    const piled = chart !== 'p' && last.centre !== null && n <= PILE_MAX;
    if (piled) {
      const pile = v.svg('svg', { class: 'control-chart__pile', height: f.height, 'aria-hidden': 'true' }, body);
      const rules = [[last.upper[0], 'limit'], [last.centre, 'centre'], [last.lower[0], 'limit']];
      for (const [y, cls] of rules)
        v.svg('line', { class: `control-chart__${cls}${last.baseline[1] < last.to ? ' control-chart__carried' : ''}`, x1: 0, x2: '100%', y1: f.y(y), y2: f.y(y) }, pile);
      // two piles side by side on one scale: what the limits were made from, then what broke a rule
      const dots = [], quiet = [], flagged = [];
      for (let i = last.from; i <= last.to; i++) {
        if (points[i].value === null) continue;
        const kind = signalled.has(i) ? 'flag' : i >= last.baseline[0] && i <= last.baseline[1] ? 'base' : 'other';
        (kind === 'flag' ? flagged : quiet).push({ i, kind, y: f.y(points[i].value) });
      }
      let from = 5;
      for (const group of [quiet, flagged]) {
        for (const d of group) {
          let x = from;
          for (let k = 0; k < PILE_MAX && dots.some((o) => Math.hypot(o.x - x, o.y - d.y) < 6); k++) x += 6;
          dots.push({ x, y: d.y });
          const tag = { class: `control-chart__pile-${d.kind}`, 'data-i': d.i, 'data-x': x, 'data-y': d.y };
          if (d.kind === 'flag') v.svg('rect', { ...tag, x: x - 2.75, y: d.y - 2.75, width: 5.5, height: 5.5 }, pile);
          else v.svg('circle', { ...tag, cx: x, cy: d.y, r: 2.6 }, pile);
        }
        if (dots.length) from = Math.max(...dots.map((o) => o.x)) + 12;
      }
      pile.setAttribute('width', Math.max(...dots.map((o) => o.x)) + 5);
    }

    /* names at the right-hand end, where the lines arrive */
    const ends = [];
    if (last.centre !== null) ends.push(['limit', last.upper.at(-1)], ['mean', last.centre], ['limit', last.lower.at(-1)]);
    if (spec?.hi !== undefined) ends.push(['spec max', spec.hi]);
    if (spec?.lo !== undefined) ends.push(['spec min', spec.lo]);
    const shown = ends.filter(([, y]) => y !== null);
    const names = v.html('div', { class: 'control-chart__names', 'aria-hidden': 'true', style: `height:${f.height}px` }, body);
    const at = v.spread(shown.map(([, y]) => f.y(y)), 29, 14, f.height - 14);
    shown.forEach(([name, y], i) => {
      const item = v.html('div', { class: `control-chart__name${name.startsWith('spec') ? ' control-chart__name--spec' : ''}`, style: `top:${at[i]}px` }, names);
      v.html('span', {}, item, name);
      v.html('b', {}, item, fmt(y));
    });

    const notes = v.html('p', { class: 'control-chart__note viz__sub' }, fig,
      `Limits are 3 sigma, solid over the baseline readings and dashed where carried forward. Square: a flagged reading.${spec ? ` Long dashes: specification (${[spec.lo === undefined ? '' : `min ${fmt(spec.lo)}`, spec.hi === undefined ? '' : `max ${fmt(spec.hi)}`].filter(Boolean).join(', ')}), what is required, not what the process does.` : ''}`);
    if (piled) v.html('span', { class: 'control-chart__pile-note' }, notes, ` Right of the plot, the same readings piled by value${signals.length ? ', the flagged ones in their own pile' : ''}.`);
    if (untested.length) v.html('span', {}, notes, ' Shaded: not tested, as there are no limits there.');
    for (const seg of segments.slice(1)) v.html('span', { class: 'control-chart__reason' }, notes, `New limits from ${points[seg.from].at}: ${seg.reason}.`);

    const segOf = (i) => segments.find((s) => i >= s.from && i <= s.to);
    const ruleAt = (i) => [
      ...signals.filter((s) => i >= s.from && i <= s.to).map((s) => (s.rule === 'run' ? `${s.length} in a row ${s.side}${i === s.from ? ', run starts' : ''}${i === s.fired ? ', rule first met' : ''}` : `beyond ${s.side === 'above' ? 'upper' : 'lower'} limit`)),
      ...(r.outside.includes(points[i].at) ? ['outside specification'] : []),
    ].join('; ');
    const cells = (i) => {
      const s = segOf(i), k = i - s.from, p = points[i];
      return [p.at, fmt(p.value), ...(chart === 'p' ? [String(p.count ?? 'no data'), String(p.n ?? '')] : []), ...[s.centre, s.lower[k], s.upper[k]].map((x) => (x === null ? 'none' : fmt(x))), ruleAt(i)];
    };
    const text = (i) => {
      const s = segOf(i), k = i - s.from, p = points[i], rule = ruleAt(i);
      return [`${p.at}: ${fmt(p.value)}${chart === 'p' && p.count !== null ? ` (${p.count} of ${p.n})` : ''}`,
        s.centre === null ? 'no limits' : `limits ${fmt(s.lower[k])} to ${fmt(s.upper[k])}`, ...(rule ? [rule] : [])].join('\n');
    };
    v.scrub(fig, [{ node: f.svg, label: `${title || 'Readings'} by ${runLength}-in-a-row and limit rules`, text }], n, f.x);
    v.table(fig, ['At', chart === 'p' ? 'Share' : 'Value', ...(chart === 'p' ? ['Count', 'n'] : []), 'Centre', 'Lower', 'Upper', 'Rule broken'], points.map((_, i) => cells(i)));
    return fig;
  };
})(globalThis);
