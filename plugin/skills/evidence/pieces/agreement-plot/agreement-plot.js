/* agreement plot (Bland and Altman): can one way of measuring replace another?
   atelierViz.agreementPlot([[a, b], ...], {acceptable?, multiplier?, ratio?, names?, unit?, title?, asOf?, height?}) -> <figure>
   The difference is a - b (a / b with ratio). atelierViz.agreementStats is the calculation alone. */
(function (g) {
  const v = g.atelierViz;
  const PAIRS_MAX = 5000, PAIRS_MIN = 10;

  v.agreementStats = (pairs, { acceptable, multiplier = 1.96, ratio = false, names = ['A', 'B'], unit, digits } = {}) => {
    if (!Array.isArray(pairs) || !pairs.length || pairs.length > PAIRS_MAX) throw new RangeError(`agreementPlot: 1 to ${PAIRS_MAX} pairs`);
    if (!(Number.isFinite(multiplier) && multiplier > 0)) throw new RangeError(`agreementPlot: multiplier must be above 0, got ${multiplier}`);
    const same = ratio ? 1 : 0;
    if (acceptable !== undefined) {
      if (!(Array.isArray(acceptable) && acceptable.length === 2 && acceptable.every(Number.isFinite) && acceptable[0] < acceptable[1] && (!ratio || acceptable[0] > 0)))
        throw new RangeError(`agreementPlot: acceptable is [low, high]${ratio ? ', ratios above 0' : ''}; got ${JSON.stringify(acceptable)}`);
      if (acceptable[0] > same || acceptable[1] < same) throw new RangeError(`agreementPlot: acceptable ${acceptable} must include ${same}, no difference`);
    }
    const points = [];
    pairs.forEach((pair, i) => {
      if (!Array.isArray(pair) || pair.length < 2) throw new TypeError(`agreementPlot pair ${i + 1}: expected [a, b]`);
      const [a, b] = pair;
      for (const x of [a, b]) {
        if (x !== null && !Number.isFinite(x)) throw new TypeError(`agreementPlot pair ${i + 1}: ${JSON.stringify(x)} is not a number or null`);
        if (ratio && x !== null && x <= 0) throw new RangeError(`agreementPlot pair ${i + 1}: a ratio needs both readings above 0, got ${x}`);
      }
      if (a !== null && b !== null) points.push({ index: i + 1, a, b, mean: (a + b) / 2, diff: ratio ? a / b : a - b });
    });
    const n = points.length, missing = pairs.length - n;
    /* The acceptable range is inclusive, and 12.1 - 12.4 is -0.3000000000000007: a value this close to a bound is on it.
       Decided here only; the count, drawing and table read the answer. */
    const size = (p) => (ratio ? p.diff : Math.max(Math.abs(p.a), Math.abs(p.b)));
    const beyond = (x, scale) => {
      if (!acceptable) return { low: 0, high: 0 };
      const past = (d) => (d > 1e-9 * scale ? d : 0);
      return { low: past(acceptable[0] - x), high: past(x - acceptable[1]) };
    };
    for (const p of points) {
      const b = beyond(p.diff, size(p));
      p.outside = b.low > 0 || b.high > 0;
    }
    // with ratio, everything is worked on logs and turned back into ratios
    const d = points.map((p) => (ratio ? Math.log(p.diff) : p.diff));
    const back = (x) => (ratio ? Math.exp(x) : x);
    const mean = d.reduce((s, x) => s + x, 0) / n;
    const sd = n > 1 ? Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : null;
    const bias = n ? back(mean) : null;
    const lo = sd === null ? null : back(mean - multiplier * sd), hi = sd === null ? null : back(mean + multiplier * sd);

    /* Decimals: enough for the finer of the limits' width and the acceptable amount (`digits` is a floor),
       then as many more as it takes for no number to read as the other side of an acceptable line. */
    const scale = points.reduce((m, p) => Math.max(m, size(p)), 0);
    const width = lo === null || hi - lo <= 1e-9 * scale ? 0 : hi - lo; // identical differences: float noise, not a width
    const amounts = (acceptable || []).map((bound) => Math.abs(bound - same)).filter(Boolean);
    const base = Math.min(8, Math.max(digits ?? (ratio ? 2 : 1), v.places(width), v.places(amounts.length ? Math.min(...amounts) : 0)));
    const decimals = (x, from = base) => {
      const misreads = (d) => {
        const shown = +x.toFixed(d), was = beyond(x, scale), reads = beyond(shown, scale);
        return (acceptable || []).some((bound) => Math.abs(+bound.toFixed(d) - bound) > 1e-12) || was.low > 0 !== reads.low > 0 || was.high > 0 !== reads.high > 0;
      };
      let d = from;
      while (acceptable && d < 12 && misreads(d)) d++;
      return d;
    };
    let shown = lo === null ? base : decimals(hi, decimals(lo));
    for (const past of lo === null ? [] : [beyond(lo, scale).low, beyond(hi, scale).high]) {
      while (past && shown < 12 && !+past.toFixed(shown)) shown++; // an overshoot is never printed as 0
    }
    const num = v.formatter({ digits: shown });
    const amount = (x) => (ratio ? `${num(x)}\u00a0times` : `${num(x)}${unit ? `${unit === '%' ? '' : '\u00a0'}${unit}` : ''}`);
    // one pair's readings and difference share their decimals, so the row adds up as printed
    const row = (p) => v.formatter({ digits: decimals(p.diff, shown) });
    const direction = `${names[0]} ${ratio ? 'divided by' : 'minus'} ${names[1]}`;
    const gap = missing ? ` ${missing} ${missing === 1 ? 'pair' : 'pairs'} with a missing reading left out.` : '';
    let state = 'info', over = null, outside = null, text, caption = '';
    if (acceptable) {
      over = lo === null ? null : { low: beyond(lo, scale).low, high: beyond(hi, scale).high };
      outside = points.filter((p) => p.outside).length;
    }
    if (n < PAIRS_MIN) {
      state = 'cannot-tell';
      text = `${n} complete ${n === 1 ? 'pair' : 'pairs'}. This figure needs at least ${PAIRS_MIN} before it states limits of agreement.`;
    } else {
      const limits = `Limits ${num(lo)} to ${amount(hi)}, bias ${amount(bias)} (${direction}).`;
      caption = `Limits of agreement are bias ± ${multiplier} SD, from ${n} pairs.`;
      if (!acceptable) {
        text = `${limits} No acceptable difference was given, so there is no verdict.`;
      } else {
        const range = `${num(acceptable[0])} to ${amount(acceptable[1])}`;
        state = over.low || over.high ? 'look' : 'quiet';
        const by = [over.low && `${amount(over.low)} below`, over.high && `${amount(over.high)} above`].filter(Boolean).join(' and ');
        text = `${state === 'look' ? `The limits of agreement reach ${by} the acceptable ${range}.` : `The limits of agreement fit inside the acceptable ${range}.`} ${limits}`;
        caption += ` ${outside} of ${n} pairs differ by more than the acceptable amount.`;
      }
    }
    return { n, missing, multiplier, ratio, mean, sd, bias, lo: n < PAIRS_MIN ? null : lo, hi: n < PAIRS_MIN ? null : hi, points, over: n < PAIRS_MIN ? null : over, outside, direction, state, text: text + gap, caption, num, amount, row };
  };

  v.agreementPlot = (pairs, options = {}) => {
    const { acceptable, names = ['A', 'B'], unit, title, asOf, height = 320 } = options;
    const s = v.agreementStats(pairs, options);
    const { points, num, ratio } = s;
    const fig = v.figure('agreement-plot', title || `Agreement of ${names[0]} and ${names[1]}`, title);
    v.finding(fig, { state: s.state, text: s.text, asOf });
    if (!points.length) return fig;

    const limits = s.lo === null ? [] : [['upper limit', s.hi, 'limit'], ['bias', s.bias, 'bias'], ['lower limit', s.lo, 'limit']];
    const ys = [...points.map((p) => p.diff), ...limits.map((l) => l[1]), ...(acceptable || []), ratio ? 1 : 0];
    const means = points.map((p) => p.mean);
    const first = Math.min(...means), last = Math.max(...means), span = last - first || Math.abs(last) || 1;
    const low = Math.min(...ys), high = Math.max(...ys), edge = (high - low || 1) * 0.08;
    // our own ticks, over the data only: the default rounds to two or three on a narrow range
    const from = first - span * 0.05, to = last + span * 0.45;
    const step = v.niceStep((to - from) / 14);
    const ticks = Array.from({ length: Math.floor((last + span * 0.1) / step) - Math.ceil(from / step) + 1 }, (_, i) => {
      const at = +((Math.ceil(from / step) + i) * step).toPrecision(12);
      return { at, label: v.formatter()(at) };
    });
    const f = v.frame(fig, {
      // room on the right for the limit labels and the bar that compares them with the corridor
      x: { min: from, max: to, ticks, label: `Mean of the two${unit ? ` (${unit})` : ''}` },
      y: { min: ratio ? Math.max(low - edge, low / 2) : low - edge, max: high + edge, log: ratio, exact: true, label: `Difference: ${s.direction}${unit && !ratio ? ` (${unit})` : ''}` },
      height,
    });
    if (acceptable) {
      const top = f.y(acceptable[1]), bottom = f.y(acceptable[0]);
      v.svg('rect', { class: 'agreement-plot__corridor', x: 0, width: '100%', y: top, height: bottom - top }, f.svg);
    }
    v.svg('line', { class: 'agreement-plot__zero', x1: 0, x2: '100%', y1: f.y(ratio ? 1 : 0), y2: f.y(ratio ? 1 : 0) }, f.svg);
    // all right-hand labels are spread together, clear of the points and of each other
    const labels = limits.map(([word, value]) => ({ text: `${word} ${num(value)}`, at: f.y(value) - 4 }));
    if (acceptable) {
      // inside the corridor's lower edge, or its upper one when a line would run through the word there
      const struck = (at) => limits.some(([, value]) => Math.abs(f.y(value) - (at - 4)) < 8);
      const low = f.y(acceptable[0]) - 5;
      labels.push({ text: 'acceptable', at: struck(low) ? f.y(acceptable[1]) + 13 : low, class: 'agreement-plot__corridor-label' });
    }
    v.spread(labels.map((l) => l.at), 15, 10, height - 4).forEach((y, i) => {
      v.svg('text', { class: labels[i].class || 'agreement-plot__label', x: '100%', dx: -14, y, 'text-anchor': 'end' }, f.svg, labels[i].text);
    });
    limits.forEach(([, value, kind]) => {
      v.svg('line', { class: `agreement-plot__${kind}`, x1: 0, x2: '100%', y1: f.y(value), y2: f.y(value) }, f.svg);
    });
    if (limits.length) {
      // the span of agreement as one bar at the right edge; what sticks out of the corridor is drawn heavier
      const bar = v.svg('svg', { x: '100%', overflow: 'visible' }, f.svg);
      v.svg('rect', { class: 'agreement-plot__span', x: -8, width: 6, y: f.y(s.hi), height: f.y(s.lo) - f.y(s.hi) }, bar);
      if (acceptable) {
        for (const [past, from, to] of [[s.over.high, Math.max(s.lo, acceptable[1]), s.hi], [s.over.low, s.lo, Math.min(s.hi, acceptable[0])]]) {
          if (past) v.svg('rect', { class: 'agreement-plot__over', x: -11, width: 12, y: f.y(to), height: f.y(from) - f.y(to) }, bar);
        }
      }
    }
    const byMean = [...points].sort((p, q) => p.mean - q.mean);
    const marks = byMean.map((p) => {
      const out = p.outside, num = s.row(p);
      const node = v.svg('circle', { class: `agreement-plot__dot${out ? ' agreement-plot__dot--out' : ''}`, cx: `${f.x(p.mean)}%`, cy: f.y(p.diff), r: points.length > 200 ? 2.5 : 4 }, f.svg);
      return { node, text: `Pair ${p.index}: ${names[0]} ${num(p.a)}, ${names[1]} ${num(p.b)}\n${s.direction} ${num(p.diff)} at mean ${num(p.mean)}${out ? '\noutside the acceptable range' : ''}` };
    });
    if (s.caption) v.html('p', { class: 'agreement-plot__caption viz__sub' }, fig, s.caption);
    v.marks(fig, [marks]);
    v.table(fig, ['Pair', names[0], names[1], 'Mean', ratio ? 'Ratio' : 'Difference', 'Acceptable'],
      points.map((p) => {
        const num = s.row(p);
        return [String(p.index), num(p.a), num(p.b), num(p.mean), num(p.diff), !acceptable ? 'not given' : p.outside ? 'outside' : 'inside'];
      }));
    return fig;
  };
})(globalThis);
