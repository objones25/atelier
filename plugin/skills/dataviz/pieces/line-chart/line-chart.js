/* line chart: several series over the same times, each named at the end of its line.
   Needs viz-core.js.
   atelierViz.lineChart([{name, values}], {times, highlight?, title?, unit?, digits?, format?, height?,
     breaks?: [{at, reason}], provisionalFrom?, provisionalAs?: 'provisional' | 'estimate' | 'modelled'}) -> <figure>
   With `revisions: [{made, values}]` (and `target?`, `every?`): one measured series and the forecasts made of it;
   the figure then has revise({made, values}, measured?). */
(function (g) {
  const v = g.atelierViz;
  const GAP = 16, PAD = 8; // px between label centres; px above and below the data
  const WORDS = ['provisional', 'estimate', 'modelled'];

  /* vertical scale over [min, max] rounded out to whole ticks; y is in px from the top */
  v.scaleY = (min, max, height) => {
    const step = v.niceStep((max - min || Math.abs(max) || 1) / 4);
    const lo = Math.floor(min / step) * step;
    const hi = Math.max(Math.ceil(max / step) * step, lo + step);
    const ticks = [];
    for (let i = 0; i <= 20 && lo + i * step <= hi + step / 2; i++) ticks.push(+(lo + i * step).toPrecision(12));
    return { ticks, y: (x) => PAD + (height - 2 * PAD) * (1 - (x - lo) / (hi - lo)) };
  };

  /* where each series ends (y) and where its name goes (label), names never closer than GAP */
  v.lineLayout = (series, height) => {
    for (const s of series) {
      v.series(s.values, s.name);
      if (s.values.at(-1) === null) throw new TypeError(`${s.name}: needs a value at the last time, where its name sits`);
    }
    const H = Math.max(height, (series.length - 1) * GAP + 2 * PAD);
    const all = series.flatMap((s) => v.present(s.values));
    const scale = v.scaleY(Math.min(...all), Math.max(...all), H);
    const want = series.map((s) => scale.y(s.values.at(-1)));
    const at = v.spread(want, GAP, PAD, H - PAD);
    return { ...scale, height: H, ends: want.map((y, i) => ({ y, label: at[i] })) };
  };

  /* the frame shared with fan-chart: y ticks, plot, leader column, end labels, time axis */
  v.timeFrame = (fig, { times, scale, height, fmt }) => {
    const body = v.html('div', { class: 'line-chart__body' }, fig);
    const axis = v.html('div', { class: 'line-chart__y', 'aria-hidden': 'true', style: `height:${height}px` }, body);
    const sizer = v.html('div', { class: 'line-chart__sizer' }, axis);
    for (const t of scale.ticks) {
      v.html('div', {}, sizer, fmt(t));
      v.html('span', { style: `top:${scale.y(t)}px` }, axis, fmt(t));
    }
    const svg = v.plot(body, height, { class: 'viz__plot line-chart__plot' });
    for (const t of scale.ticks) v.svg('line', { class: 'line-chart__grid', x1: 0, x2: '100%', y1: scale.y(t), y2: scale.y(t) }, svg);
    const x = (i) => (times.length === 1 ? 50 : (i / (times.length - 1)) * 100);

    /* ends: [{name, y, label (px), on?, value}] */
    const ends = (list) => {
      const lead = v.svg('svg', { class: 'line-chart__lead', width: '100%', height, 'aria-hidden': 'true' }, body);
      const column = v.html('div', { class: 'line-chart__names', 'aria-hidden': 'true', style: `height:${height}px` }, body);
      const size = v.html('div', { class: 'line-chart__sizer' }, column);
      const key = v.html('ol', { class: 'viz__key line-chart__key', 'aria-hidden': 'true' });
      [...list].sort((a, b) => a.label - b.label).forEach((end, i) => {
        v.svg('path', { class: `line-chart__leader${end.on ? ' line-chart__leader--on' : ''}`, d: `M0 ${end.y}H3L11 ${end.label}H14` }, lead);
        const fill = (row) => {
          v.html('span', { class: 'line-chart__num' }, row, String(i + 1));
          v.html('span', { class: 'line-chart__name' }, row, end.name);
        };
        fill(v.html('div', {}, size));
        fill(v.html('div', { class: `line-chart__end${end.on ? ' line-chart__end--on' : ''}`, style: `top:${end.label}px` }, column));
        v.html('li', {}, key, `${i + 1}. ${end.name}${end.value ? `: ${end.value}` : ''}`);
      });
      xAxis();
      fig.append(key);
    };
    const xAxis = () => {
      const xs = v.html('div', { class: 'line-chart__x', 'aria-hidden': 'true' }, body);
      const n = Math.min(5, times.length);
      for (let k = 0; k < n; k++) {
        const i = n === 1 ? 0 : Math.round((k * (times.length - 1)) / (n - 1));
        v.html('span', { style: `--at:${x(i)}`, class: k === 0 ? 'is-first' : k === n - 1 ? 'is-last' : k === 2 && n === 5 ? '' : 'is-minor' }, xs, times[i]);
      }
    };
    return { svg, x, ends, xAxis };
  };

  /* ---- revisions: one measured series and the forecasts made of it ---- */
  const HOLD = 250, SHOWN = 4; // ms the old forecast holds before the new one leaves it; newest plus three older
  const BAND = SHOWN * GAP + PAD, NEAR = 8, REACH = 14; // px for the dates; % of the width that counts as one end time; px from an end to its date
  const lastAt = (values) => values.findLastIndex((x) => x !== null);
  const lerp = (a, b, u) => a + (b - a) * u;
  /* linear between the two nearest times that have a value */
  const read = (values, x) => {
    let lo = Math.floor(x), hi = Math.ceil(x);
    while (lo > 0 && values[lo] === null) lo--;
    while (hi < values.length - 1 && values[hi] === null) hi++;
    const a = values[lo] ?? values[hi];
    return lo === hi ? a : lerp(a, values[hi] ?? a, (x - lo) / (hi - lo));
  };

  /* The newest line u of the way from forecast a to forecast b ({from, values}), as [time index, value] points.
     Matched by time, so times where the two agree stay still; the start stays on the measured line. */
  v.forecastMorph = (measured, a, b, u) => {
    const curve = (r) => {
      const to = lastAt(r.values), values = r.values.map((x, i) => (i === r.from ? measured[i] : x));
      return { from: r.from, to, at: (x) => (x <= r.from ? read(measured, x) : read(values, Math.min(x, to))) };
    };
    const old = curve(a), next = curve(b);
    const mix = (x) => lerp(old.at(x), next.at(x), u);
    const s = lerp(old.from, next.from, u), e = lerp(old.to, next.to, u);
    const made = Math.max(old.from, next.from), shared = Math.min(old.to, next.to);
    const y = (x) => mix(x)
      + (x < made ? (read(measured, s) - mix(s)) * ((made - x) / (made - s)) : 0)
      + (x > shared ? (lerp(old.at(old.to), next.at(next.to), u) - mix(e)) * ((x - shared) / (e - shared)) : 0);
    const xs = [s];
    for (let i = Math.floor(s) + 1; i < e; i++) xs.push(i);
    xs.push(e);
    return xs.map((x) => [x, y(x)]);
  };

  v.revisionData = (series, { times, revisions, target, every, highlight = [], height = 260, breaks = [], provisionalFrom } = {}) => {
    if (series?.length !== 1 || highlight.length) throw new TypeError('lineChart: `revisions` takes one measured series and no `highlight`');
    if (breaks.length || provisionalFrom !== undefined) throw new TypeError('lineChart: `revisions` does not take `breaks` or `provisionalFrom`');
    const measured = [...v.series(series[0].values, series[0].name)];
    if (!times?.length || measured.length !== times.length) throw new TypeError('lineChart: `times` needs one label per value');
    if (new Set(times).size !== times.length) throw new TypeError('lineChart: with `revisions`, each label in `times` may appear only once');
    if (!revisions?.length || revisions.length > 24) throw new RangeError('lineChart: 1 to 24 revisions');
    // dates beside the line ends are GAP apart inside the plot, and there can be SHOWN of them
    if (!(height >= SHOWN * GAP)) throw new RangeError(`lineChart: with \`revisions\`, \`height\` must be at least ${SHOWN * GAP}`);
    if (target !== undefined) v.num(target, 'target');
    if (every !== undefined && !(Number.isFinite(every?.[0]) && every[0] > 0 && typeof every[1] === 'string')) throw new TypeError("lineChart: `every` is one time step as [count, unit], e.g. [7, 'day']");
    let prev = -1;
    const revs = revisions.map(({ made, values }) => {
      const from = times.indexOf(made), who = `forecast made ${made}`;
      if (from < 0) throw new RangeError(`lineChart: \`made\` must be one of \`times\`, got ${made}`);
      if (from <= prev) throw new RangeError(`lineChart: ${who}: each revision must be made later than the one before`);
      prev = from;
      if (values?.length !== times.length) throw new TypeError(`lineChart: ${who} needs one value or null per time`);
      values = [...v.series(values, who)];
      if (measured[from] === null || (values[from] !== null && values[from] !== measured[from]))
        throw new RangeError(`lineChart: ${who} starts at the measured value on that date, which must exist and match`);
      const to = lastAt(values);
      if (to <= from || values.slice(0, from).some((x) => x !== null)) throw new RangeError(`lineChart: ${who}: a forecast runs forward from the date it was made`);
      if (values.slice(from + 1, to + 1).includes(null)) throw new TypeError(`lineChart: ${who} has a gap`);
      return { made, from, to, values };
    });
    return { measured, revs };
  };

  /* the change from the first forecast to the newest, in words, from the caller's own numbers and labels */
  v.forecastShift = (measured, revisions, { times, target, every, format = String }) => {
    const revs = revisions.map((r) => ({ ...r, from: times.indexOf(r.made) }));
    const first = revs[0], newest = revs.at(-1);
    if (target === undefined) {
      if (revs.length === 1) return `One forecast so far, made ${first.made}`;
      let worst = null, shared = false;
      for (let i = newest.from + 1; i < times.length; i++) {
        const a = first.values[i], b = newest.values[i];
        if (a === null || b === null) continue;
        shared = true;
        if (format(a) !== format(b) && (!worst || Math.abs(b - a) > Math.abs(worst.b - worst.a))) worst = { i, a, b };
      }
      if (!shared) return 'The first and newest forecasts cover no common time';
      return worst ? `Largest change since the first forecast: ${times[worst.i]} moved from ${format(worst.a)} to ${format(worst.b)}` : 'No change since the first forecast';
    }
    // computed values miss a target by float residue, which is tiny next to the range the data covers
    const seen = [target, ...[measured, first.values, newest.values].flatMap(v.present)];
    const slop = 1e-12 * (Math.max(...seen) - Math.min(...seen));
    const start = v.present(measured)[0] - target;
    const dir = Math.abs(start) <= slop ? 1 : Math.sign(start);
    const reached = (values, after) => {
      const i = values.findIndex((x, k) => k > after && x !== null && (x - target) * dir <= slop);
      return i < 0 ? null : i;
    };
    const planned = reached(first.values, first.from), now = reached(newest.values, newest.from), done = reached(measured, -1);
    // past SHOWN the first forecast is off the chart, so say which one is meant
    const than = `than first planned${revs.length > SHOWN ? ` (made ${first.made})` : ''}`;
    const gap = (i) => {
      const n = +(Math.abs(i - planned) * every[0]).toPrecision(12);
      return `${n} ${every[1]}${n === 1 ? '' : 's'} ${i > planned ? 'later' : 'earlier'} ${than}`;
    };
    if (done !== null) return `Finished ${times[done]}${planned === null ? '' : done === planned ? ', as first planned' : every ? `, ${gap(done)}` : `; first planned ${times[planned]}`}`;
    const last = lastAt(measured);
    if (now !== null && last > now) return `Not finished at ${times[last]}; the newest forecast said ${times[now]}${planned !== null && planned !== now ? `; first planned ${times[planned]}` : ''}`;
    if (now === null) return `The newest forecast does not reach ${format(target)} by ${times[lastAt(newest.values)]}${revs.length > 1 && planned !== null ? `; first planned finish was ${times[planned]}` : ''}`;
    if (revs.length === 1) return `Planned finish: ${times[now]}`;
    if (planned === null) return `Finish now ${times[now]}; the first forecast did not reach ${format(target)}`;
    if (now === planned) return `Finish unchanged from first planned: ${times[now]}`;
    return every ? `Finish now ${gap(now)}` : `Finish now ${times[now]}; first planned ${times[planned]}`;
  };

  const revisionChart = (series, options) => {
    const { target, every, title, unit, digits, format, height = 260 } = options;
    const times = [...(options.times ?? [])];
    const name = series[0].name;
    let state = v.revisionData(series, options);
    const fmt = v.formatter({ unit, digits, format });
    const x = (i) => (times.length === 1 ? 50 : (i / (times.length - 1)) * 100);

    // a date goes under a line that arrives falling and over one that arrives rising, clear of the line itself
    const under = (measured, r) => r.values[r.to] <= (r.to - 1 === r.from ? measured[r.from] : r.values[r.to - 1]);
    // ends at one time but different values: nothing under them would say which date is whose
    const crowded = (drawn) => drawn.filter((a) => drawn.some((b) => Math.abs(x(a.to) - x(b.to)) < NEAR && a.values[a.to] !== b.values[b.to]));
    /* a crowded date goes beside its line end; the others go under or over theirs, in rows held for all four.
       Rows are only made now: a later date with none goes beside its end, so the plot never gives up height */
    const beside = new Set(); // by `made`; a date that has moved beside stays there
    const band = { top: 0, bottom: 0 };
    const side = (measured, r) => (under(measured, r) ? 'bottom' : 'top');
    for (const r of crowded(state.revs.slice(-SHOWN))) beside.add(r.made);
    for (const r of state.revs.slice(-SHOWN)) if (!beside.has(r.made)) band[side(state.measured, r)] = BAND;
    const fit = ({ measured, revs }) => {
      const drawn = revs.slice(-SHOWN);
      for (const r of crowded(drawn)) beside.add(r.made);
      for (const r of drawn) if (!band[side(measured, r)]) beside.add(r.made);
    };

    /* scale and where each drawn forecast's date sits */
    const layout = ({ measured, revs }) => {
      const all = [...v.present(measured), ...revs.flatMap((r) => v.present(r.values)), ...(target === undefined ? [] : [target])];
      const base = v.scaleY(Math.min(...all), Math.max(...all), height);
      const drawn = revs.slice(-SHOWN);
      const total = band.top + height + band.bottom;
      const y = (val) => band.top + base.y(val);
      const labels = new Map();
      const dated = drawn.map((r) => ({ made: r.made, at: x(r.to), end: y(r.values[r.to]), under: under(measured, r), beside: beside.has(r.made) }));
      const placed = dated.filter((d) => d.beside);
      // as the plain chart places its names
      v.spread(placed.map((d) => d.end), GAP, PAD, total - PAD).forEach((at, i) => { placed[i].y = at; });
      for (const side of [true, false]) {
        const ends = dated.filter((d) => !d.beside && d.under === side);
        const out = side ? 1 : -1;
        // a date clears every line that ends near it, then steps away from the ends past any date already there
        for (const d of ends) d.y = out * Math.max(...dated.filter((e) => e.under === side && Math.abs(e.at - d.at) < 30).map((e) => out * e.end)) + out * 14;
        for (const d of ends.sort((a, b) => out * (a.y - b.y))) {
          // one pass over the dates already there, in the direction of travel, so none can be left underneath
          const free = (step) => placed
            .filter((p) => !p.beside || Math.abs(p.at - d.at) < 45)
            .sort((a, b) => step * (a.y - b.y))
            .reduce((at, p) => (Math.abs(p.y - at) < GAP ? p.y + step * GAP : at), d.y);
          const onward = free(out);
          d.y = onward < PAD || onward > total - PAD ? free(-out) : onward;
          placed.push(d);
        }
      }
      for (const d of dated) labels.set(d.made, d);
      return { ticks: base.ticks, y, total, drawn, labels };
    };

    const fig = v.figure('line-chart line-chart--revisions', `${title || name}: ${times[0]} to ${times.at(-1)}`, title);
    const say = () => v.forecastShift(state.measured, state.revs, { times, target, every, format: fmt });
    const shift = v.html('p', { class: 'line-chart__shift' }, fig, say());
    const key = v.html('ul', { class: 'viz__key line-chart__legend', 'aria-hidden': 'true' }, fig);
    for (const [cls, text] of [['measured', name], ['newest', 'Newest forecast'], ['older', 'Earlier forecasts']])
      v.html('span', { class: `line-chart__swatch line-chart__swatch--${cls}` }, v.html('li', {}, key)).after(text);
    const frame = v.timeFrame(fig, { times, scale: { ticks: [], y: () => 0 }, height, fmt });
    const axis = frame.svg.previousSibling;
    const sizer = axis.firstChild;
    const layer = v.svg('g', {}, frame.svg);
    const dates = v.html('div', { class: 'line-chart__dates', 'aria-hidden': 'true' }, frame.svg.parentNode);
    frame.xAxis();
    const margin = v.html('div', { class: 'line-chart__margin', 'aria-hidden': 'true' }, frame.svg.parentNode);
    const numbers = v.html('ol', { class: 'viz__key line-chart__key', 'aria-hidden': 'true' }, fig);

    const longest = times.reduce((a, t) => (String(t).length > a.length ? String(t) : a), '');

    /* u: null while the old forecast holds, else 0..1 of the move from `prev` */
    const draw = (prev = state, u = 1) => {
      const hold = u === null;
      const now = hold ? prev : state;
      const L = layout(now), P = layout(prev);
      frame.svg.setAttribute('height', L.total);
      for (const node of [axis, dates]) node.style.height = `${L.total}px`;
      sizer.replaceChildren();
      axis.replaceChildren(sizer);
      layer.replaceChildren();
      dates.replaceChildren();
      margin.replaceChildren();
      numbers.replaceChildren();
      for (const t of L.ticks) {
        v.html('div', {}, sizer, fmt(t));
        v.html('span', { style: `top:${L.y(t)}px` }, axis, fmt(t));
        v.svg('line', { class: 'line-chart__grid', x1: 0, x2: '100%', y1: L.y(t), y2: L.y(t) }, layer);
      }
      const lines = v.stretch(v.svg('svg', { width: '100%', height: L.total }, layer), 1000, L.total);
      const d = (points) => v.path(points.map(([i, val]) => [x(i) * 10, val === null ? null : L.y(val)]));
      const whole = (r) => v.forecastMorph(now.measured, r, r, 1);
      const newest = L.drawn.at(-1);
      const head = !hold && u < 1 ? v.forecastMorph(now.measured, prev.revs.at(-1), newest, u) : whole(newest);
      const forecast = (level, points) => v.svg('path', { class: `line-chart__forecast line-chart__forecast--${level}`, d: d(points) }, lines);
      L.drawn.slice(0, -1).forEach((r, i) => forecast(L.drawn.length - 1 - i, whole(r)));
      if (hold) forecast(1, head); // the copy left in place, still hidden under the newest
      forecast(0, head);
      const end = !hold && u < 1 ? lerp(lastAt(prev.measured), lastAt(now.measured), u) : lastAt(now.measured);
      const seen = now.measured.slice(0, Math.floor(end) + 1).map((val, i) => [i, val]);
      if (end % 1) seen.push([end, read(now.measured, end)]);
      v.svg('path', { class: 'line-chart__measured', d: d(seen) }, lines);
      for (const [cls, [i, val]] of [['start', head[0]], ['end', head.at(-1)]])
        v.svg('circle', { class: `line-chart__dot line-chart__dot--${cls}`, cx: `${x(i)}%`, cy: L.y(val), r: 3.5 }, layer);

      // numbered from the top, for widths where the dates move to the key below
      const order = L.drawn.filter((r) => L.labels.get(r.made).beside).sort((a, b) => L.labels.get(a.made).y - L.labels.get(b.made).y);
      const room = order.length ? v.html('div', { class: 'line-chart__sizer' }, margin) : null;
      // dates beside the ends run on into the margin column on purpose; a test holds them inside the figure
      dates.toggleAttribute('data-qa-overflow', order.length > 0);
      L.drawn.forEach((r, i) => {
        const level = L.drawn.length - 1 - i;
        const to = L.labels.get(r.made), from = P.labels.get(r.made);
        const top = from && !hold && u < 1 ? lerp(from.y, to.y, u) : to.y;
        const fade = !from && u < 1 ? `;opacity:${u}` : '';
        const text = `made ${r.made}`, cls = `line-chart__made line-chart__made--${level}`;
        if (to.beside) {
          const n = order.indexOf(r) + 1;
          if (!fade)
            v.svg('path', { class: `line-chart__leader${level ? '' : ' line-chart__leader--on'}`, d: `M0 ${to.end}H3L11 ${top}H${REACH}` }, v.svg('svg', { x: `${to.at}%`, overflow: 'visible' }, layer));
          v.html('span', { class: 'line-chart__name' }, v.html('span', { class: cls, 'data-n': n, style: `left:calc(${to.at}% + ${REACH}px);top:${top}px;translate:0 -50%${fade}` }, dates), text);
          v.html('span', { class: 'line-chart__name' }, v.html('div', { 'data-n': n }, room), text);
          return;
        }
        // forecasts ending at one time are told apart by their order; ties there would run through each other's dates
        if (Math.abs(to.y - to.end) > 18 && !fade && [...L.labels.values()].filter((o) => o.at === to.at).length === 1)
          v.svg('line', { class: `line-chart__tie line-chart__tie--${level}`, x1: `${to.at}%`, x2: `${to.at}%`, y1: to.end + Math.sign(top - to.end) * 5, y2: top - Math.sign(top - to.end) * 7 }, layer);
        // anchored by the same fraction as its position, so it never leaves the plot at any width
        v.html('span', { class: cls, style: `left:${to.at}%;top:${top}px;translate:${-to.at}% -50%${fade}` }, dates, text);
      });
      // every slot the key can ever need is filled, used or not, so a later forecast adds no line under the plot
      for (let i = 0; i < SHOWN; i++) {
        const slot = v.html('li', i < order.length ? {} : { style: 'visibility:hidden' }, numbers);
        v.html('span', {}, slot, `${i + 1}. made ${order[i]?.made ?? longest}`);
        v.html('span', { class: 'line-chart__widest' }, slot, `${i + 1}. made ${longest}`);
      }
    };
    draw();

    const readout = (i) => [times[i], `${name}: ${state.measured[i] === null ? 'not yet' : fmt(state.measured[i])}`,
      ...state.revs.slice(-SHOWN).reverse().filter((r) => i > r.from && i <= r.to).map((r) => `made ${r.made}: ${fmt(r.values[i])}`)].join('\n');
    v.scrub(fig, [{ node: frame.svg, label: `${title || name} over time`, text: readout }], times.length, frame.x);

    const cell = (val) => (val === null ? '' : fmt(val));
    const table = (parent) => v.table(parent, ['Time', name, ...state.revs.map((r) => `made ${r.made}`)],
      times.map((t, i) => [t, cell(state.measured[i]), ...state.revs.map((r) => (i > r.from ? cell(r.values[i]) : ''))]));
    table(fig);
    const status = v.html('p', { class: 'viz__sr', role: 'status' }, fig);

    let anim = null, frameId = 0;
    const settle = () => {
      if (!anim) return;
      cancelAnimationFrame(frameId);
      anim.cancel();
      anim = null;
      draw();
    };

    /* a new forecast arrives: {made, values}, and the measured series if it has grown since */
    fig.revise = (revision, measured = state.measured) => {
      if (state.measured.some((val, i) => val !== null && val !== measured?.[i]))
        throw new RangeError('lineChart: a revision may add to the measured line, not change measured history');
      const next = v.revisionData([{ name, values: measured }], { ...options, times, revisions: [...state.revs, revision] });
      settle();
      const prev = state;
      state = next;
      fit(state);
      shift.textContent = say();
      status.textContent = `New forecast made ${revision.made}. ${shift.textContent}`;
      const fresh = v.html('figure', { 'aria-label': fig.getAttribute('aria-label') });
      table(fresh);
      fig.querySelector('.viz__data table').replaceWith(fresh.querySelector('table'));
      const reading = readout(+frame.svg.getAttribute('aria-valuenow'));
      // only when it differs, so a focused slider has nothing new to announce otherwise
      if (frame.svg.getAttribute('aria-valuetext') !== reading) frame.svg.setAttribute('aria-valuetext', reading);
      const tip = fig.querySelector('.viz__tip');
      if (!tip.hidden) tip.textContent = reading;

      const css = getComputedStyle(fig);
      const token = css.getPropertyValue('--dur-4').trim() || '900ms';
      const duration = parseFloat(token) * (token.endsWith('ms') ? 1 : 1000);
      if (!duration || !fig.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return draw();
      // an empty animation gives the theme's easing and a clock, without solving the curve here
      anim = fig.animate([], { duration, delay: HOLD, easing: css.getPropertyValue('--ease-in-out').trim() || 'ease-in-out' });
      draw(prev, null);
      const step = () => {
        if (anim.playState === 'finished' || !fig.isConnected) return settle();
        const u = anim.effect.getComputedTiming().progress;
        if (u !== null) draw(prev, u);
        frameId = requestAnimationFrame(step);
      };
      frameId = requestAnimationFrame(step);
    };
    return fig;
  };

  v.lineChart = (series, options = {}) => {
    if (options.revisions) return revisionChart(series, options);
    const { times, highlight = [], title, unit, digits, format, height = 260, breaks = [], provisionalFrom, provisionalAs = 'provisional' } = options;
    if (!series?.length || series.length > 12) throw new RangeError('lineChart: 1 to 12 series');
    if (!times?.length || series.some((s) => s.values.length !== times.length)) throw new TypeError('lineChart: `times` needs one label per value in every series');
    for (const name of highlight) if (!series.some((s) => s.name === name)) throw new RangeError(`lineChart: no series called ${name}`);
    const index = (at) => {
      const i = times.indexOf(at);
      if (i < 0) throw new RangeError(`lineChart: no time called ${at}`);
      return i;
    };
    const cuts = breaks.map(({ at, reason }) => {
      const i = index(at);
      if (i === 0) throw new RangeError(`lineChart: a break at the first time, ${at}, parts nothing`);
      if (!reason) throw new TypeError(`lineChart: the break at ${at} needs a reason`);
      return { i, at, reason };
    });
    if (!WORDS.includes(provisionalAs)) throw new RangeError(`lineChart: provisionalAs is one of ${WORDS.join(', ')}, got ${provisionalAs}`);
    const tail = provisionalFrom === undefined ? Infinity : index(provisionalFrom); // first point that may still change
    const when = (i) => `${times[i]}${i >= tail ? ` (${provisionalAs})` : ''}${cuts.filter((c) => c.i === i).map((c) => `, break before: ${c.reason}`).join('')}`;
    const said = [...cuts.map((c) => `Break at ${c.at}: ${c.reason}`), ...(tail < times.length ? [`${provisionalAs} from ${provisionalFrom}`] : [])];
    const fmt = v.formatter({ unit, digits, format });
    const layout = v.lineLayout(series, height);
    const fig = v.figure('line-chart', [`${title || `${series.length} series`}: ${times[0]} to ${times.at(-1)}`, ...said].join('. '), title);
    const frame = v.timeFrame(fig, { times, scale: layout, height: layout.height, fmt });

    const cutAt = (i) => cuts.some((c) => c.i === i);
    const between = (i) => frame.x(i - 0.5);
    // the dashed tail starts at the last final point, unless a break stands between them
    const from = tail === Infinity ? times.length : tail === 0 || cutAt(tail) ? tail : tail - 1;
    if (from < times.length) {
      const start = tail === 0 ? 0 : between(tail); // no final value sits on the edge
      v.svg('rect', { class: 'line-chart__tail', x: `${start}%`, y: 0, width: `${100 - start}%`, height: layout.height }, frame.svg);
    }
    for (const c of cuts) v.svg('line', { class: 'line-chart__break', x1: `${between(c.i)}%`, x2: `${between(c.i)}%`, y1: 0, y2: layout.height }, frame.svg);

    const lines = v.stretch(v.svg('svg', { width: '100%', height: layout.height }, frame.svg), 1000, layout.height);
    let neutral = 0;
    // the highlighted series is drawn last, on top
    [...series.keys()].sort((a, b) => highlight.includes(series[a].name) - highlight.includes(series[b].name)).forEach((i) => {
      const s = series[i];
      const on = highlight.includes(s.name);
      const look = `line-chart__line ${on ? 'line-chart__line--on' : `line-chart__line--${neutral++ % 3}`}`;
      // a null y lifts the pen, which is how a break stays unjoined
      const draw = (cls, lo, hi) => {
        const points = s.values.slice(lo, hi).flatMap((val, j) => {
          const k = lo + j, point = [frame.x(k) * 10, val === null ? null : layout.y(val)];
          return j && cutAt(k) ? [[0, null], point] : [point];
        });
        if (points.length) v.svg('path', { class: cls, d: v.path(points) }, lines);
      };
      draw(look, 0, tail);
      if (from < times.length) draw(`${look} line-chart__line--tail`, from, times.length);
    });
    frame.ends(series.map((s, i) => ({ name: s.name, ...layout.ends[i], on: highlight.includes(s.name), value: fmt(s.values.at(-1)) })));
    if (said.length) {
      // under the time axis, each reason against the x of its rule
      const notes = v.html('div', { class: 'line-chart__notes' }, frame.svg.parentNode);
      for (const c of cuts) {
        const at = between(c.i);
        v.html('div', { class: 'line-chart__note', style: at > 50 ? `margin-right:${100 - at}%;text-align:right` : `margin-left:${at}%` }, notes, c.reason);
      }
      if (from < times.length) v.html('div', { class: 'line-chart__note line-chart__note--tail' }, notes, `Shaded: ${provisionalAs} from ${provisionalFrom}`);
    }

    v.scrub(fig, [{ node: frame.svg, label: `${title || 'Values'} over time`, text: (i) => [when(i), ...series.map((s) => `${s.name}: ${fmt(s.values[i])}`)].join('\n') }], times.length, frame.x);
    v.table(fig, ['Time', ...series.map((s) => s.name)], times.map((t, i) => [when(i), ...series.map((s) => fmt(s.values[i]))]));

    /* what chart-notes attaches to */
    fig.chartFrame = {
      svg: frame.svg,
      x: (at) => frame.x(index(at)),
      y: layout.y,
      value: (name, at) => {
        const s = series.find((d) => d.name === name);
        if (!s || s.values[index(at)] === null) throw new RangeError(`lineChart: no value for ${name} at ${at}`);
        return s.values[index(at)];
      },
      format: fmt,
    };
    return fig;
  };
})(globalThis);
