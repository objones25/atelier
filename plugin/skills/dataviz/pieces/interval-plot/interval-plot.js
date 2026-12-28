/* interval plot: a point estimate with its interval, per row, against an optional baseline.
   atelierViz.intervalPlot([{label, value, lo, hi, n?}], {interval, baseline?, baselineLabel?, domain?, sort?, title?, unit?,
     scale?: 'linear' | 'log', pooled?: {label?, value, lo, hi, n?, note?}}) -> <figure> */
(function (g) {
  const v = g.atelierViz;
  const TICK_GAP = 0.22; // share of the axis two log tick labels need between them in a narrow plot
  const WORDS = { above: '▲ above', below: '▼ below', includes: '○ includes' };

  /* where the whole interval sits against the baseline; a point alone cannot say */
  v.intervalVerdict = ({ label, value, lo, hi }, baseline) => {
    for (const [k, x] of Object.entries({ value, lo, hi })) v.num(x, `${label} ${k}`);
    if (!(lo <= value && value <= hi)) throw new RangeError(`${label}: expected lo <= value <= hi, got ${lo}, ${value}, ${hi}`);
    return lo > baseline ? 'above' : hi < baseline ? 'below' : 'includes';
  };

  v.intervalPlot = (rows, { interval, baseline, baselineLabel = 'baseline', domain, sort = false, title, unit, digits, format, scale = 'linear', pooled } = {}) => {
    if (!rows?.length || rows.length > 100) throw new RangeError('intervalPlot: 1 to 100 rows');
    if (!interval) throw new TypeError("intervalPlot: say what the whiskers are, e.g. {interval: '95% CI'}");
    if (scale !== 'linear' && scale !== 'log') throw new RangeError(`intervalPlot: scale is 'linear' or 'log', got ${scale}`);
    const log = scale === 'log';
    // the caller's pooled estimate, drawn last whatever the sort; nothing here computes it
    const total = pooled && { label: 'Pooled', ...pooled };
    const all = total ? [...rows, total] : rows;
    const fmt = v.formatter({ unit, digits, format });
    const verdicts = new Map(all.map((r) => [r, v.intervalVerdict(r, baseline ?? 0)]));
    if (baseline !== undefined) v.num(baseline, 'baseline');
    if (log) {
      for (const [what, x] of [...all.map((r) => [`${r.label} lo`, r.lo]), ['baseline', baseline], ['domain', domain?.[0]], ['domain', domain?.[1]]])
        if (x !== undefined && !(x > 0)) throw new RangeError(`intervalPlot: ${what} is ${x}; a log axis needs values above 0`);
    }
    const shown = sort ? [...rows].sort((a, b) => b.value - a.value) : [...rows];
    if (total) shown.push(total);
    const ends = [...all.flatMap((r) => [r.lo, r.hi]), ...(baseline === undefined ? [] : [baseline])];
    const min = Math.min(...ends), max = Math.max(...ends);
    let a, b, at, ticks;
    if (log) {
      const s = domain ? v.scale(domain[0], domain[1], { log, exact: true }) : v.scale(min, max, { log });
      ({ lo: a, hi: b, at, ticks } = s);
    } else {
      // position, not length, carries the value, so the axis need not start at zero
      const step = v.niceStep(((domain ? domain[1] - domain[0] : max - min) || 1) / 4);
      [a, b] = domain || [Math.floor(min / step) * step, Math.ceil(max / step) * step || step];
      at = (value) => (value - a) / (b - a);
      ticks = [];
      for (let i = Math.ceil(a / step - 1e-9); i * step <= b + step * 1e-9; i++) ticks.push(+(i * step).toPrecision(12));
    }
    if (!(b > a)) throw new RangeError(`intervalPlot: domain ${a} to ${b} is empty`);
    if (baseline !== undefined && (baseline < a || baseline > b)) throw new RangeError(`intervalPlot: domain ${a} to ${b} leaves out the baseline ${baseline}`);
    const x = (value) => `${at(value) * 100}%`;
    const inside = (value) => value >= a && value <= b;
    const clip = (value) => Math.min(b, Math.max(a, value));
    const clipped = all.some((r) => r.lo < a || r.hi > b);
    const key = `Dot: estimate. Line: ${interval}.${total ? ` Diamond: ${total.label}, as wide as its ${interval}.` : ''}${clipped ? ' Arrow: runs past the axis.' : ''}${baseline === undefined ? '' : ` Dashed: ${baselineLabel} ${fmt(baseline)}.`}`;

    const fig = v.figure('interval', `${title || 'Estimates with intervals'}. ${key}`, title);
    v.html('p', { class: 'interval__note viz__sub' }, fig, baseline === undefined ? key : `${key} Hollow mark: the interval includes it.`);
    const list = v.html('div', { class: 'interval__rows' }, fig);
    const table = [];
    const marks = shown.map((r) => {
      const verdict = baseline === undefined ? null : verdicts.get(r);
      const sum = r === total, open = verdict === 'includes' ? '--open' : '';
      if (sum) v.html('div', { class: 'interval__rule' }, list);
      v.html('div', { class: `interval__label${sum ? ' interval__label--pooled' : ''}` }, list, r.label);
      const plot = v.plot(list, 26);
      if (baseline !== undefined) v.svg('line', { class: 'interval__base', x1: x(baseline), x2: x(baseline), y1: 0, y2: 26 }, plot);
      const onAxis = r.hi >= a && r.lo <= b;
      if (sum && onAxis) {
        const px = (value) => +(at(clip(value)) * 1000).toFixed(3);
        v.svg('path', { class: `interval__diamond${open && ` interval__diamond${open}`}`, d: `M${px(r.lo)} 13L${px(r.value)} 6L${px(r.hi)} 13L${px(r.value)} 20Z` }, v.stretch(plot, 1000, 26));
      } else if (onAxis) {
        v.svg('line', { class: 'interval__whisker', x1: x(clip(r.lo)), x2: x(clip(r.hi)), y1: 13, y2: 13 }, plot);
        for (const end of [r.lo, r.hi].filter(inside)) v.svg('line', { class: 'interval__whisker', x1: x(end), x2: x(end), y1: 9, y2: 17 }, plot);
      }
      for (const [side, past, edge, d] of [['left', r.lo < a, '0', 'M0 13l8 -5v10z'], ['right', r.hi > b, '100%', 'M0 13l-8 -5v10z']]) {
        if (past) v.svg('path', { class: 'interval__arrow', 'data-side': side, d }, v.svg('svg', { x: edge, overflow: 'visible' }, plot));
      }
      if (!sum && inside(r.value)) v.svg('circle', { class: `interval__dot${open && ` interval__dot${open}`}`, cx: x(r.value), cy: 13, r: 4.5 }, plot);
      const read = v.html('div', { class: 'interval__read viz__num' }, list);
      v.html('b', {}, read, fmt(r.value));
      v.html('span', { class: 'viz__sub' }, read, `${fmt(r.lo)} to ${fmt(r.hi)}`);
      if (sum && r.note) v.html('div', { class: 'interval__foot viz__sub' }, list, r.note);
      const where = verdict ? `${WORDS[verdict]} ${baselineLabel}` : '';
      table.push([r.label, fmt(r.value), fmt(r.lo), fmt(r.hi), r.n === undefined ? '' : String(r.n), where]);
      return [{ node: plot, text: `${r.label}: ${fmt(r.value)}\n${interval} ${fmt(r.lo)} to ${fmt(r.hi)}${r.n === undefined ? '' : `, n=${r.n}`}${where ? `\n${where}` : ''}${sum && r.note ? `\n${r.note}` : ''}` }];
    });
    const axis = v.plot(list, 20, { class: `viz__plot interval__axis${log ? ' interval__axis--log' : ''}`, 'aria-hidden': 'true' });
    v.svg('line', { x1: 0, x2: '100%', y1: 0.5, y2: 0.5 }, axis);
    // log ticks sit unevenly: when narrow, keep the baseline's label and, outward from it, those with room
    const roomy = new Set();
    if (log) {
      const from = baseline ?? ticks[0];
      for (const side of [ticks.filter((t) => t > from), ticks.filter((t) => t < from).reverse()]) {
        let last = at(from);
        for (const t of side) if (Math.abs(at(t) - last) >= TICK_GAP) { roomy.add(t); last = at(t); }
      }
      roomy.add(from);
    }
    for (const t of ticks) {
      const anchor = at(t) < 0.05 ? 'start' : at(t) > 0.95 ? 'end' : 'middle';
      v.svg('text', { x: x(t), y: 16, 'text-anchor': anchor, class: log && !roomy.has(t) ? 'interval__tick--tight' : undefined }, axis, fmt(t));
    }
    v.marks(fig, marks);
    v.table(fig, ['Row', 'Estimate', 'Low', 'High', 'n', 'Against baseline'], table);
    return fig;
  };
})(globalThis);
