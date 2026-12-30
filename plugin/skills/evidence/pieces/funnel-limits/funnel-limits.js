/* funnel limits: units against the limits chance alone allows at their size.
   atelierViz.funnelLimits(rows, {levels?, benchmark?, noun?, view?, log?, title?, asOf?, height?}) -> <figure>
   rows: {name, events, n} for proportions, or {name, observed, expected} for counts against expectation.
   atelierViz.funnelStats(rows, options) is the calculation alone. */
(function (g) {
  const v = g.atelierViz;
  const UNITS_MAX = 500, SIZE_MAX = 1e7, SAMPLES = 160;

  /* ---- exact tails, in log space ---- */
  const lgamma = (x) => {
    let shift = 0;
    for (; x < 15; x++) shift += Math.log(x); // at most 15 turns
    return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5) - shift;
  };
  /* The count's distribution within `reach` standard deviations of its mean, and 40 counts more.
     40 covers every tail a double can hold. 12 is enough for limits: what lies beyond is under 1e-30, and the
     smallest tail a level below 100 can ask for is 7e-17.
     proportion: Binomial(size, p). ratio: Poisson(size * p). */
  const LIMITS_REACH = 12;
  const distribution = (kind, size, p, reach = 40) => {
    const mean = size * p, ratio = kind === 'ratio';
    const sd = Math.sqrt(ratio ? mean : mean * (1 - p));
    const max = ratio ? Infinity : size;
    const lo = Math.max(0, Math.floor(mean - reach * sd - 40)), hi = Math.min(max, Math.ceil(mean + reach * sd + 40));
    const pmf = new Float64Array(hi - lo + 1);
    /* The likeliest count in log space, then each neighbour by the ratio of consecutive terms: exact, and
       far cheaper than three lgammas a term for a unit with millions of cases. */
    const mode = Math.min(hi, Math.max(lo, Math.floor(ratio ? mean : (size + 1) * p)));
    pmf[mode - lo] = Math.exp(ratio
      ? mode * Math.log(mean) - mean - lgamma(mode + 1)
      : lgamma(size + 1) - lgamma(mode + 1) - lgamma(size - mode + 1) + mode * Math.log(p) + (size - mode) * Math.log1p(-p));
    const step = ratio ? () => mean : (i) => ((size - i) * p) / (1 - p); // pmf(i + 1) = pmf(i) * step(i) / (i + 1)
    for (let i = mode; i < hi; i++) pmf[i + 1 - lo] = (pmf[i - lo] * step(i)) / (i + 1);
    for (let i = mode; i > lo; i--) pmf[i - 1 - lo] = (pmf[i - lo] * i) / step(i - 1);
    // each tail is summed from its own far end, so small tails keep their precision
    const atMost = new Float64Array(pmf.length), atLeast = new Float64Array(pmf.length);
    for (let i = 0, s = 0; i < pmf.length; i++) atMost[i] = s += pmf[i];
    for (let i = pmf.length - 1, s = 0; i >= 0; i--) atLeast[i] = s += pmf[i];
    return {
      lo, hi,
      pmf: (k) => (k < lo || k > hi ? 0 : pmf[k - lo]),
      atLeast: (k) => (k <= lo ? 1 : k > hi ? 0 : atLeast[k - lo]),
      atMost: (k) => (k < lo ? 0 : k >= hi ? 1 : atMost[k - lo]),
    };
  };
  v.funnelTails = (kind, k, size, p) => {
    const d = distribution(kind, size, p);
    return { atLeast: d.atLeast(k), atMost: d.atMost(k) };
  };
  /* One rule: a count is outside when P(X >= k) or P(X <= k) is below half of what the level leaves over.
     high/low are the first flagged counts (low -1: none). highAt/lowAt are where the line is drawn,
     interpolated between counts (Spiegelhalter's method) so that exactly the flagged counts are strictly beyond it. */
  const cuts = (d, tail, max) => {
    let high = d.lo, low = d.lo - 1;
    while (high <= d.hi && d.atLeast(high) >= tail) high++;
    while (low + 1 <= d.hi && d.atMost(low + 1) < tail) low++;
    return {
      high, low,
      highAt: high > max ? null : high - (tail - d.atLeast(high)) / d.pmf(high - 1),
      lowAt: low < 0 ? null : low + 1 - (d.atMost(low + 1) - tail) / d.pmf(low + 1),
    };
  };
  const tailOf = (level) => (100 - level) / 200;
  const cutsFor = (kind, size, p, levels) => {
    const d = distribution(kind, size, p, LIMITS_REACH); // one distribution serves every level
    return levels.map((level) => cuts(d, tailOf(level), kind === 'ratio' ? Infinity : size));
  };
  v.funnelCuts = (kind, size, p, level) => cutsFor(kind, size, p, [level])[0];

  /* ---- the finding ---- */
  const read = (row, i) => {
    const where = `funnelLimits row ${i + 1}${row?.name ? ` (${row.name})` : ''}`;
    if (!row?.name) throw new TypeError(`${where}: no name`);
    const ratio = 'observed' in row || 'expected' in row;
    if (ratio === ('events' in row || 'n' in row)) throw new TypeError(`${where}: give either events and n, or observed and expected`);
    const [kk, sk] = ratio ? ['observed', 'expected'] : ['events', 'n'];
    const k = row[kk], size = row[sk];
    if (k !== null && !(Number.isInteger(k) && k >= 0 && k <= SIZE_MAX)) throw new RangeError(`${where}: ${kk} must be a whole number from 0 to ${SIZE_MAX}, or null; got ${k}`);
    if (size !== null && !(Number.isFinite(size) && size > 0 && size <= SIZE_MAX && (ratio || Number.isInteger(size))))
      throw new RangeError(`${where}: ${sk} must be ${ratio ? 'a number' : 'a whole number'} above 0 and at most ${SIZE_MAX}, or null; got ${size}`);
    if (!ratio && k !== null && size !== null && k > size) throw new RangeError(`${where}: events ${k} is above n ${size}`);
    return { name: String(row.name), kind: ratio ? 'ratio' : 'proportion', k, size };
  };
  const count = (x) => new Intl.NumberFormat('en-US').format(x);
  const some = (x) => (x > 0 && x < 0.01 ? 'under 0.01' : `about ${+x.toFixed(x < 1 ? 2 : 1)}`);
  const plural = (n, noun) => (n === 1 ? noun.replace(/s$/, '') : noun);
  // at least one decimal (two for a ratio), and more when the number is too small to read with that
  v.funnelShow = (kind, x) => {
    const ratio = kind === 'ratio', value = ratio ? x : 100 * x;
    return `${+value.toFixed(Math.max(ratio ? 2 : 1, v.places(value)))}${ratio ? '' : '%'}`;
  };

  v.funnelStats = (rows, { levels = [95, 99.8], benchmark, noun = 'units' } = {}) => {
    if (!Array.isArray(rows) || !rows.length || rows.length > UNITS_MAX) throw new RangeError(`funnelLimits: 1 to ${UNITS_MAX} rows`);
    if (!Array.isArray(levels) || levels.length < 1 || levels.length > 2 || !levels.every((l, i) => l > (levels[i - 1] ?? 50) && l < 100))
      throw new RangeError(`funnelLimits: levels are one or two percentages above 50 and below 100, ascending; got ${levels}`);
    const all = rows.map(read);
    const kind = all[0].kind;
    const odd = all.findIndex((u) => u.kind !== kind);
    if (odd >= 0) throw new TypeError(`funnelLimits row ${odd + 1} (${all[odd].name}): proportions and observed/expected cannot be mixed`);
    const units = all.filter((u) => u.k !== null && u.size !== null);
    const missing = all.filter((u) => u.k === null || u.size === null).map((u) => u.name);
    if (!units.length) throw new RangeError('funnelLimits: no row has data');
    const events = units.reduce((s, u) => s + u.k, 0), sizes = units.reduce((s, u) => s + u.size, 0);
    const pooled = kind === 'proportion' && benchmark === undefined;
    const b = benchmark ?? (pooled ? events / sizes : 1);
    if (benchmark !== undefined && !(Number.isFinite(b) && b > 0 && (kind === 'ratio' || b < 1)))
      throw new RangeError(`funnelLimits: benchmark is ${kind === 'ratio' ? 'a ratio above 0' : 'a proportion between 0 and 1'}; got ${benchmark}`);
    const degenerate = pooled && (b === 0 || b === 1);

    const expected = levels.map(() => 0), outside = levels.map(() => 0);
    let canFlag = false;
    units.forEach((u) => {
      Object.assign(u, { value: u.k / u.size, zone: 0, side: null, zone_raw: 0, side_raw: null, limits: [] });
      if (degenerate) return;
      const d = distribution(kind, u.size, b, LIMITS_REACH), max = kind === 'ratio' ? Infinity : u.size;
      levels.forEach((level, i) => {
        const { high, low, highAt, lowAt } = cuts(d, tailOf(level), max);
        const side = u.k >= high ? 'above' : u.k <= low ? 'below' : null;
        if (side) { u.zone_raw = i + 1; u.side_raw = side; outside[i]++; }
        // the same cuts the verdict used, as rates: what the unit's bar is drawn from
        u.limits.push({ lo: lowAt === null ? null : lowAt / u.size, hi: highAt === null ? null : highAt / u.size });
        expected[i] += (highAt === null ? 0 : d.atLeast(high)) + (lowAt === null ? 0 : d.atMost(low));
        if (i === 0 && (highAt !== null || lowAt !== null)) canFlag = true;
      });
    });
    [...units].sort((x, y) => y.value - x.value).forEach((u, i) => { u.rank = i + 1; });

    /* Dispersion: mean squared z-score, after pulling the outer tenth at each end in (so a few real
       outliers do not raise it). 1 is chance alone; "clearly above" is two standard errors, 1 + 2 sqrt(2 / units). */
    let dispersion = null, limit = null;
    if (!degenerate && units.length > 1) {
      const z = units.map((u) => (u.k - u.size * b) / Math.sqrt(u.size * b * (kind === 'ratio' ? 1 : 1 - b)));
      const lo = v.quantile(z, 0.1), hi = v.quantile(z, 0.9);
      dispersion = z.reduce((s, x) => s + Math.min(hi, Math.max(lo, x)) ** 2, 0) / z.length;
      limit = 1 + 2 * Math.sqrt(2 / units.length);
    }
    const overdispersed = dispersion !== null && dispersion > limit;
    if (!overdispersed) for (const u of units) Object.assign(u, { zone: u.zone_raw, side: u.side_raw });

    const nounN = `${count(units.length)} ${plural(units.length, noun)}`;
    const tally = pooled ? `Pooled rate: ${count(events)} of ${count(sizes)}.`
      : kind === 'ratio' ? `All together: ${count(events)} observed, ${count(+sizes.toFixed(1))} expected.` : '';
    const mark = `Benchmark: ${pooled ? 'pooled ' : ''}${v.funnelShow(kind, b)}${kind === 'ratio' ? ' times expected' : ''}.`;
    const near = expected[0] < 0.1 ? 'Fewer than 0.1' : `About ${+expected[0].toFixed(expected[0] < 10 ? 1 : 0)}`;
    const chance = `${near} of ${nounN} expected outside ${levels[0]}% by chance.`;
    const gap = missing.length ? ` ${missing.length} ${plural(missing.length, noun)} ${missing.length === 1 ? 'has' : 'have'} no data.` : '';
    let state = 'quiet', text, caption = '';
    if (units.length < 2 && pooled) {
      state = 'cannot-tell';
      text = 'One unit with data is its own benchmark. At least 2 are needed.';
    } else if (degenerate) {
      state = 'cannot-tell';
      text = `The pooled rate is ${v.funnelShow(kind, b)} (${count(events)} of ${count(sizes)}), so there is no spread to set limits from.`;
    } else if (!canFlag) {
      state = 'cannot-tell';
      text = `${units.length === 1 ? 'The unit is' : `All ${nounN} are`} too small to fall outside the ${levels[0]}% limits around ${v.funnelShow(kind, b)}, whatever the count.`;
      caption = tally;
    } else if (overdispersed) {
      state = 'cannot-tell';
      text = `These limits are too narrow for this data, so no ${plural(1, noun)} is judged (dispersion factor ${dispersion.toFixed(1)}; chance alone gives about 1).`;
      caption = `${outside[0]} of ${nounN} are outside ${levels[0]}%, where chance predicts ${some(expected[0])}. The bars are faint: they show what chance alone would allow and judge nothing. ${tally}`;
    } else {
      const inZone = (z) => units.filter((u) => u.zone === z).sort((x, y) => y.value - x.value);
      const names = (list) => list.slice(0, 4).map((u) => `${u.name} (${u.side})`).join(', ') + (list.length > 4 ? ` and ${list.length - 4} more` : '');
      const parts = [];
      const strict = levels.length === 2 ? inZone(2) : [], wide = inZone(1);
      if (strict.length) parts.push(`Outside the ${levels[1]}% limits: ${names(strict)}.`);
      if (wide.length) parts.push(`Outside ${levels[0]}%${levels.length === 2 ? ' only' : ''}: ${names(wide)}.`);
      if (parts.length) state = 'look';
      else parts.push(`No ${plural(1, noun)} of ${count(units.length)} is outside the ${levels[0]}% limits.`);
      text = `${parts.join(' ')} ${mark} ${chance}`;
      caption = `${tally}${levels.length === 2 ? ` By chance alone ${some(expected[1])} would fall outside ${levels[1]}%.` : ''}`.trim();
    }
    for (const u of units) { delete u.zone_raw; delete u.side_raw; }
    return { kind, levels, benchmark: b, pooled, units, missing, dispersion, overdispersed, canFlag, expected, outside, state, text: text + gap, caption: caption.trim() };
  };

  /* ---- the drawing ---- */
  const SHAPES = [ // by zone: inside, outside the first level only, outside the second
    { size: 11, d: 'M5 1.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7z' },
    { size: 15, d: 'M5 .8L9.4 9H.6z' },
    { size: 17, d: 'M5 0L10 5L5 10L0 5z' },
  ];

  /* Where a name fits near its dot: clear of every box (dots, line labels, names already placed) and line point.
     Nearest spot first; bars are avoided if any spot allows it. null: no room, so the name is dropped. */
  const LEADER = 60;
  const SPOTS = [0, 22, 44, 56].flatMap((shift) => [-15, 16, -30, 31, -45, 46].flatMap((dy) => [1, -1].map((side) => ({ shift, dy, side }))))
    // nearest first, and never so far that the tie back to the dot crosses the plot (LEADER px)
    .filter((s) => Math.hypot(s.shift + 3, s.dy) <= LEADER)
    .sort((a, b) => Math.hypot(a.shift, a.dy) - Math.hypot(b.shift, b.dy));
  const place = (at, wide, tall, { boxes, points, bars, width, height }) => {
    const hit = (b, o) => o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0;
    for (const avoid of [[...boxes, ...bars], boxes]) {
      for (const { shift, dy, side } of SPOTS) {
        const x0 = side > 0 ? at.x + 3 + shift : at.x - 3 - shift - wide;
        const box = { x0, x1: x0 + wide, y0: at.y + dy - tall / 2, y1: at.y + dy + tall / 2 };
        if (box.x0 < 0 || box.x1 > width || box.y0 < -8 || box.y1 > height) continue;
        if (avoid.some((o) => hit(box, o))) continue;
        if (points.some(([x, y]) => x > box.x0 - 1 && x < box.x1 + 1 && y > box.y0 - 1 && y < box.y1 + 1)) continue;
        boxes.push(box);
        return { ...box, shift, dy, side };
      }
    }
    return null;
  };

  v.funnelLimits = (rows, options = {}) => {
    const { view = 'league', log = false, title, asOf, height = 320 } = options;
    if (view !== 'funnel' && view !== 'league') throw new RangeError(`funnelLimits: view is 'funnel' or 'league', got ${view}`);
    const s = v.funnelStats(rows, options);
    const { kind, levels, units, benchmark: b } = s;
    const scale = kind === 'ratio' ? 1 : 100;
    const show = (x) => v.funnelShow(kind, x);
    const sizeName = kind === 'ratio' ? 'expected' : 'n';
    const fig = v.figure('funnel-limits', `${title || (kind === 'ratio' ? 'Observed against expected' : 'Rates against chance limits')}`, title);
    v.finding(fig, { state: s.state, text: s.text, asOf });
    const bar = v.html('div', { class: 'funnel-limits__views', role: 'group', 'aria-label': 'Order' }, fig);

    const sizes = units.map((u) => u.size), most = Math.max(...sizes), least = Math.min(...sizes);
    const xMin = log ? least / 1.2 : 0, xMax = log ? most * 1.2 : most * 1.04;
    // the axis covers every unit and the limits from the median size up; limits for smaller units run off the top
    const mid = Math.max(1, Math.round(v.quantile(sizes, 0.5)));
    const near = s.pooled && (b === 0 || b === 1) ? []
      : cutsFor(kind, mid, b, levels).flatMap((c) => [c.highAt, c.lowAt].filter((x) => x !== null).map((x) => x / mid));
    const values = [...units.map((u) => u.value), ...near, b];
    // the bars should fit too, but a tiny unit's range must not squash everyone else: it runs off the plot instead
    const cap = 2 * Math.max(...values);
    const ends = units.flatMap((u) => u.limits.flatMap((l) => [l.lo, l.hi])).filter((x) => x !== null && x <= cap);
    let lo = Math.min(...values, ...ends), hi = Math.max(...values, ...ends);
    const pad = (hi - lo || 0.1) * 0.06;
    lo = Math.max(0, lo - pad);
    hi = kind === 'ratio' ? hi + pad : Math.min(1, hi + pad);
    const f = v.frame(fig, {
      x: { min: xMin, max: xMax, log, label: kind === 'ratio' ? 'Expected count' : 'Cases (n)', format: v.formatter({ digits: 0 }) },
      // decimals from the axis range, so ticks of a rare rate do not all read 0
      y: { min: lo * scale, max: hi * scale, format: v.formatter({ unit: kind === 'ratio' ? '' : '%', digits: Math.max(kind === 'ratio' ? 2 : 1, v.places(((hi - lo) * scale) / 10)) }) },
      height,
    });
    const py = (value) => f.y(value * scale);
    f.lines.setAttribute('overflow', 'hidden');
    const limits = v.svg('g', { class: `funnel-limits__limits${s.overdispersed ? ' funnel-limits__limits--narrow' : ''}` }, f.lines);
    const labels = v.svg('g', { class: 'funnel-limits__labels', 'aria-hidden': 'true' }, f.svg);
    const curves = []; // [x in %, y in px] runs, for keeping names off the lines
    const tags = []; // the levels' labels, in the gutter right of the plot: {text, at: the y of its line}
    if (near.length) {
      const from = log ? xMin : Math.min(1, xMax);
      const grid = Array.from({ length: SAMPLES + 1 }, (_, i) => (log ? from * (xMax / from) ** (i / SAMPLES) : from + ((xMax - from) * i) / SAMPLES));
      // every unit's own size is a sample, so a dot is never on the wrong side of the line between samples
      const xs = [...new Set([...grid.map((x) => (kind === 'ratio' ? x : Math.max(1, Math.round(x)))), ...sizes])].sort((p, q) => p - q);
      // a unit's own size was already worked out for its verdict
      const known = new Map(units.map((u) => [u.size, u.limits]));
      const at = xs.map((x) => known.get(x)?.map((l) => ({ highAt: l.hi === null ? null : l.hi * x, lowAt: l.lo === null ? null : l.lo * x })) ?? cutsFor(kind, x, b, levels));
      levels.forEach((level, i) => {
        for (const side of ['highAt', 'lowAt']) {
          const points = xs.map((x, j) => [f.x(x) * 10, at[j][i][side] === null ? null : py(at[j][i][side] / x)]);
          curves.push(xs.map((x, j) => [f.x(x), points[j][1]]));
          v.svg('path', { class: `funnel-limits__limit funnel-limits__limit--${i && levels.length > 1 ? 'outer' : 'inner'}`, 'data-level': level, 'data-side': side, d: v.path(points) }, limits);
        }
        const end = at.at(-1)[i].highAt;
        if (end !== null) tags.push({ text: `${level}%`, at: py(end / xs.at(-1)) });
      });
    }
    v.svg('line', { class: 'funnel-limits__benchmark', x1: 0, x2: '100%', y1: py(b), y2: py(b) }, f.svg);
    // each level with its line, moved only as far as keeps them apart; the benchmark's also shows in the league view
    tags.push({ text: show(b), at: py(b), mark: true });
    f.box.style.paddingRight = `${Math.max(4, show(b).length * 0.65 + 0.6)}em`; // the gutter holds the longest label
    v.spread(tags.map((t) => t.at + 4), 18.5, 8, height + 4).forEach((y, i) => v.svg('text', { class: tags[i].mark ? 'funnel-limits__benchmark-label' : undefined, x: '100%', dx: 5, y }, tags[i].mark ? f.svg : labels, tags[i].text));

    fig.classList.toggle('funnel-limits--untold', s.state === 'cannot-tell');
    // each unit's own chance range, under the lines; its top and height never change, only where it stands
    const ranges = v.html('div', { class: 'funnel-limits__ranges', style: `height:${height}px`, 'aria-hidden': 'true' });
    f.box.insertBefore(ranges, f.svg);
    const top = kind === 'ratio' ? Infinity : 1;
    for (const u of units) {
      u.bars = [...u.limits.entries()].reverse().map(([i, l]) => {
        const y0 = py(Math.min(l.hi ?? top, 1e9)), y1 = py(l.lo ?? 0);
        const node = v.html('div', { class: `funnel-limits__range funnel-limits__range--${i && levels.length > 1 ? 'outer' : 'inner'}`, style: `top:${y0}px;height:${y1 - y0}px` }, ranges);
        Object.assign(node.dataset, { unit: u.name, level: levels[i] });
        return { node, y0, y1 };
      });
    }
    // dots are HTML over the plot, so `left` can move them between the two orders
    const layer = v.html('div', { class: 'funnel-limits__dots', style: `height:${height}px` }, f.box);
    const ranked = [...units].sort((p, q) => p.rank - q.rank);
    const flagged = ranked.filter((u) => u.zone);
    flagged.forEach((u, i) => { u.key = i + 1; });
    const marks = ranked.map((u) => {
      const shape = SHAPES[u.zone && levels.length === 1 ? 2 : u.zone];
      const dot = v.html('div', { class: `funnel-limits__dot funnel-limits__dot--${u.zone}` }, layer);
      const svg = v.svg('svg', { viewBox: '-1 -1 12 12', width: shape.size, height: shape.size, 'aria-hidden': 'true' }, dot);
      v.svg('path', { d: shape.d }, svg);
      if (u.key) {
        dot.setAttribute('data-qa-overflow', ''); // the key number sits beside its dot on purpose
        v.html('span', { class: 'funnel-limits__num', 'aria-hidden': 'true' }, dot, String(u.key));
      }
      u.dot = dot;
      const of = kind === 'ratio' ? `${count(u.k)} observed, ${u.size} expected, ratio ${show(u.value)}` : `${count(u.k)} of ${count(u.size)}, ${show(u.value)}`;
      u.verdict = s.state === 'cannot-tell' ? 'not judged' : u.side ? `${u.side} the ${levels[u.zone - 1]}% limit` : `not outside ${levels[0]}%`;
      return { node: dot, text: `${u.name}: ${of}\nranked ${u.rank} of ${units.length}, highest first\n${u.verdict}` };
    });

    // the name may wrap; the counts stay on one line
    const tag = (cls, parent, u) => {
      const span = v.html('span', { class: cls, 'aria-hidden': 'true' }, parent, `${u.name}, `);
      v.html('span', { class: 'funnel-limits__count' }, span, `${count(u.k)} ${kind === 'ratio' ? 'against' : 'of'} ${count(u.size)}`);
      return span;
    };
    const ends2 = ranked.length > 1 ? [ranked[0], ranked.at(-1)] : [];
    // in the league table the ends are named under their own columns; in the funnel, beside their dots where there is room
    const rankAxis = v.html('div', { class: 'funnel-limits__rank viz__sub', 'aria-hidden': 'true' }, f.box);
    if (ends2.length) tag('funnel-limits__end', rankAxis, ends2[0]);
    v.html('span', { class: 'funnel-limits__order' }, rankAxis, `highest to lowest ${kind === 'ratio' ? 'ratio' : 'rate'}`);
    if (ends2.length) tag('funnel-limits__end', rankAxis, ends2[1]);
    for (const u of ends2) u.name_tag = tag('funnel-limits__end funnel-limits__name', layer, u);
    const leaders = v.svg('g', { class: 'funnel-limits__leaders', 'aria-hidden': 'true' }, f.svg);

    const spot = (u, name) => ({ x: name === 'funnel' ? f.x(u.size) : ((u.rank - 0.5) / units.length) * 100, y: py(u.value) });
    const nameDots = () => {
      leaders.replaceChildren();
      for (const u of ends2) u.name_tag.hidden = true;
      const width = layer.clientWidth; // layout px, right under a scaled ancestor too
      if (fig.dataset.view !== 'funnel' || !width) return;
      const px = (percent) => (percent / 100) * width;
      const boxes = units.map((u) => {
        const x = px(f.x(u.size)), y = py(u.value);
        return { x0: x - 9, x1: x + (u.key ? 18 : 9), y0: y - (u.key ? 13 : 9), y1: y + 9 };
      });
      const points = [[[0, py(b)], [100, py(b)]], ...curves].flatMap((run) => run.slice(1).flatMap(([x, y], j) => {
        const [fromX, fromY] = run[j];
        if (y === null || fromY === null) return [];
        const [x0, x1] = [px(fromX), px(x)];
        const steps = Math.min(400, Math.ceil(Math.hypot(x1 - x0, y - fromY) / 2)) || 1;
        return Array.from({ length: steps + 1 }, (_, k) => [x0 + ((x1 - x0) * k) / steps, fromY + ((y - fromY) * k) / steps]);
      }));
      const bars = units.flatMap((u) => u.bars.map(({ y0, y1 }) => ({ x0: px(f.x(u.size)) - 5, x1: px(f.x(u.size)) + 5, y0, y1 })));
      for (const u of ends2) {
        u.name_tag.hidden = false;
        const at = { x: px(f.x(u.size)), y: py(u.value) };
        const fit = place(at, u.name_tag.offsetWidth, u.name_tag.offsetHeight, { boxes, points, bars, width, height });
        u.name_tag.hidden = !fit;
        if (!fit) continue;
        u.name_tag.style.left = `${fit.x0}px`;
        u.name_tag.style.top = `${fit.y0}px`;
        // a name that had to move away is tied back to its dot
        if (fit.shift || Math.abs(fit.dy) > 20) v.svg('line', { x1: at.x, y1: at.y, x2: fit.side > 0 ? fit.x0 : fit.x1, y2: (fit.y0 + fit.y1) / 2 }, leaders);
      }
    };
    const set = (name) => {
      fig.dataset.view = name;
      for (const u of units) {
        u.dot.style.left = `${spot(u, name).x}%`;
        u.dot.style.top = `${spot(u, name).y}px`;
        for (const { node } of u.bars) node.style.left = `${spot(u, name).x}%`;
      }
      for (const button of bar.children) button.setAttribute('aria-pressed', String(button.value === name));
      nameDots();
    };
    new ResizeObserver(nameDots).observe(layer); // collected with the figure
    for (const [value, label] of [['league', 'League table'], ['funnel', 'Funnel']]) {
      v.html('button', { type: 'button', value }, bar, label).addEventListener('click', () => set(value));
    }
    set(view);

    const reading = s.state === 'cannot-tell' || !units[0].limits.length ? ''
      : `The bar behind each dot is what chance alone allows at its size: darker to ${levels[0]}%${levels[1] ? `, lighter on to ${levels[1]}%` : ''}.`;
    const note = `${reading} ${s.caption}`.trim();
    if (note) v.html('p', { class: 'funnel-limits__caption viz__sub' }, fig, note);
    if (flagged.length) {
      const key = v.html('ol', { class: 'funnel-limits__key' }, fig);
      for (const u of flagged) {
        const li = v.html('li', {}, key);
        v.html('b', {}, li, u.name);
        li.append(` ${kind === 'ratio' ? `${count(u.k)} against ${u.size}` : `${count(u.k)} of ${count(u.size)}`}, ${u.side} ${levels[u.zone - 1]}%`);
      }
    }
    v.marks(fig, [marks]);
    v.table(fig, ['Unit', kind === 'ratio' ? 'Observed' : 'Events', kind === 'ratio' ? 'Expected' : sizeName, kind === 'ratio' ? 'Ratio' : 'Rate', 'Rank', 'Limits'],
      [...ranked.map((u) => [u.name, count(u.k), String(u.size), show(u.value), String(u.rank), u.verdict]), ...s.missing.map((name) => [name, 'no data', 'no data', 'no data', '', 'not judged'])]);
    return fig;
  };
})(globalThis);
