/* threshold-curve: one quantity over time against a limit, with the windows where it is met.
   Needs viz-core.js. <threshold-curve points='[["06:00", 0.6], ["12:00", 3.1]]' threshold="1.5" extremes></threshold-curve>
   from, to, now and scale read the same way as on lane-timeline, so the two stack on one axis. */
(function (g) {
  const v = g.atelierViz;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // 365 days, as on lane-timeline: 29 February sits with 1 March
  const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const STARTS = LENGTHS.map((_, i) => LENGTHS.slice(0, i).reduce((a, b) => a + b, 0));
  const YEAR = 365, DAY = 1440, POINTS_MAX = 2000;
  const fail = (why, Kind = RangeError) => { throw new Kind(`threshold-curve: ${why}`); };

  /* clock: minutes, "25:00" is 1 am the next day. elapsed: seconds. year: days from 1 January, "MM" or "MM-DD".
     `end`: a year time that closes a range includes its month or day */
  function time(text, scale, end = false) {
    if (!['clock', 'elapsed', 'year'].includes(scale)) fail(`scale is clock, elapsed or year, not ${scale}`);
    const bad = () => fail(`${JSON.stringify(text)} is not a ${scale} time`);
    if (typeof text !== 'string') bad();
    if (scale !== 'year') {
      const m = (scale === 'clock' ? /^(\d{1,2}):([0-5]\d)$/ : /^(\d{1,4}):([0-5]\d)$/).exec(text);
      if (!m || (scale === 'clock' && m[1] > 47)) bad();
      return Number(m[1]) * 60 + Number(m[2]);
    }
    const m = /^(\d\d)(?:-(\d\d))?$/.exec(text);
    if (!m) bad();
    const month = m[1] - 1, day = m[2] === undefined ? null : Number(m[2]);
    const leapDay = month === 1 && day === 29;
    if (!(month >= 0 && month < 12) || (day !== null && !(leapDay || (day >= 1 && day <= LENGTHS[month])))) bad();
    if (day === null) return STARTS[month] + (end ? LENGTHS[month] : 0);
    return STARTS[month] + day - (end && !leapDay ? 0 : 1);
  }

  const two = (n) => String(n).padStart(2, '0');
  function clock(t, scale) {
    if (scale === 'clock') return `${two(Math.floor(t / 60) % 24)}:${two(t % 60)}`;
    if (scale === 'elapsed') return `${Math.floor(t / 60)}:${two(t % 60)}`;
    const day = t % YEAR;
    const month = STARTS.findLastIndex((start) => start <= day);
    return `${day - STARTS[month] + 1} ${MONTHS[month]}`;
  }

  function valueAt(points, t, extremes) {
    const i = points.findIndex(([at]) => at >= t);
    if (i < 0 || (i === 0 && t < points[0][0])) fail(`no value at ${t}: outside the data`);
    const [t1, b] = points[i];
    if (t1 === t) return b;
    const [t0, a] = points[i - 1];
    const u = (t - t0) / (t1 - t0);
    return extremes ? (a + b) / 2 + ((a - b) / 2) * Math.cos(Math.PI * u) : a + (b - a) * u;
  }

  /* each segment rises or falls only, so it meets the limit once at most */
  function crossings(points, h, extremes) {
    const out = [];
    for (let i = 1; i < points.length; i++) {
      const [t0, a] = points[i - 1], [t1, b] = points[i];
      if ((a - h) * (b - h) >= 0) continue;
      const u = extremes ? Math.acos((h - (a + b) / 2) / ((a - b) / 2)) / Math.PI : (h - a) / (b - a);
      out.push(t0 + u * (t1 - t0));
    }
    return out;
  }

  /* where now falls on the axis, or null when it is off it or "off" */
  function place(text, scale, from, to) {
    if (text == null || text === 'off') return null;
    let t = time(text, scale);
    const wrap = scale === 'year' ? YEAR : scale === 'clock' ? DAY : 0;
    // a year axis ends where the day after its last one begins, so that end is not on it
    const inside = (x) => x >= from && (scale === 'year' ? x < to : x <= to);
    if (wrap && t < from && inside(t + wrap)) t += wrap;
    return inside(t) ? t : null;
  }

  /* the wall clock written the way `now` is */
  function wall(scale, date = new Date()) {
    // 29 February reads as the 28th, as on lane-timeline
    if (scale === 'year') return `${two(date.getMonth() + 1)}-${two(Math.min(date.getDate(), LENGTHS[date.getMonth()]))}`;
    return scale === 'clock' ? `${two(date.getHours())}:${two(date.getMinutes())}` : null;
  }

  function model({ points, scale = 'clock', threshold, side = 'above', from, to, now, extremes = false, unit = '', projectedFrom } = {}) {
    if (!Array.isArray(points) || points.length < 2 || points.length > POINTS_MAX) fail(`points: expected 2 to ${POINTS_MAX} [time, value] pairs`);
    if (!Number.isFinite(threshold)) fail(`threshold: expected a finite number, got ${threshold}`, TypeError);
    if (side !== 'above' && side !== 'below') fail(`side is above or below, not ${side}`);
    let wrap = 0, last = -Infinity;
    const pts = points.map(([text, value]) => {
      let t = time(text, scale) + wrap;
      // a season may run past December, once
      if (scale === 'year' && !wrap && t < last) { wrap = YEAR; t += YEAR; }
      if (t <= last) fail(`points are not in time order at ${JSON.stringify(text)}`);
      if (!Number.isFinite(value)) fail(`${text}: expected a finite value, got ${value}`, TypeError);
      last = t;
      return [t, value];
    });
    if (extremes) for (let i = 2; i < pts.length; i++) {
      if ((pts[i - 1][1] - pts[i - 2][1]) * (pts[i][1] - pts[i - 1][1]) >= 0) fail(`with extremes, highs and lows must alternate: see point ${i}`);
    }
    const first = pts[0][0], end = pts.at(-1)[0];
    const period = scale === 'year' ? YEAR : scale === 'clock' ? DAY : 0;
    const later = (t) => (t < first && t + period <= end ? t + period : t);
    const lo = from == null ? first : later(time(from, scale));
    let hi = to == null ? end + (scale === 'year' ? 1 : 0) : time(to, scale, true);
    // 29 February has no day of its own: from it and to it is one day, not a year round
    if (scale === 'year' && to === '02-29' && (from ?? points[0][0]) === '02-29') hi = lo + 1;
    if (scale === 'year' && hi <= lo) hi += YEAR;
    if (hi <= lo) fail('`to` must be after `from`');
    // a year-scale point is a date, so the last reading holds to the end of its day
    const curve = scale === 'year' && hi > end && hi <= end + 1 ? [...pts, [hi, pts.at(-1)[1]]] : pts;
    if (lo < first || hi > curve.at(-1)[0]) fail('points must cover the whole of `from` to `to`; the curve is not extended past the data');
    const at = place(now, scale, lo, hi);
    // points after this time are a projection, not readings
    const projected = projectedFrom == null ? null : later(time(projectedFrom, scale));

    const met = (x) => (side === 'above' ? x >= threshold : x <= threshold);
    const cuts = [lo, ...[...crossings(curve, threshold, extremes), ...curve.map((p) => p[0])].filter((t) => t > lo && t < hi), hi].sort((a, b) => a - b);
    const runs = [];
    for (let i = 1; i < cuts.length; i++) {
      if (!met(valueAt(curve, (cuts[i - 1] + cuts[i]) / 2, extremes))) continue;
      if (runs.at(-1)?.end === cuts[i - 1]) runs.at(-1).end = cuts[i];
      else runs.push({ start: cuts[i - 1], end: cuts[i] });
    }
    // a reading or an end of the axis can meet the limit for that instant alone
    for (const t of new Set([lo, ...curve.map((p) => p[0]).filter((p) => p > lo && p < hi), ...(scale === 'year' ? [] : [hi])])) {
      if (met(valueAt(curve, t, extremes)) && !runs.some((w) => w.start <= t && t <= w.end)) runs.push({ start: t, end: t });
    }
    runs.sort((a, b) => a.start - b.start);
    // rounded inward: a printed window is never wider than the computed one
    const windows = runs.map((w) => ({ start: Math.ceil(w.start - 1e-6) + 0, end: Math.floor(w.end + 1e-6) + 0 }))
      .filter((w) => w.end >= w.start && (scale !== 'year' || w.start < hi));
    return { scale, from: lo, to: hi, now: at, threshold, side, extremes, unit, points: pts, curve, windows, projected };
  }

  // a number and its unit never split across lines
  const amount = (unit, digits) => {
    const format = v.formatter({ unit, digits });
    return (x) => format(x).replace(' ', '\u00a0');
  };
  // a reading short of the limit takes as many decimals as it needs not to print as the limit
  const reading = (m, value, digits = 1) => {
    let d = digits;
    while (d < 10 && value !== m.threshold && amount(m.unit, d)(value) === amount(m.unit, d)(m.threshold)) d++;
    return amount(m.unit, d)(value);
  };
  const reach = (m) => `at or ${m.side} ${amount(m.unit)(m.threshold)}`;

  // a year axis ends after its last day, so that end is named for the day before
  const endName = (m, t) => clock(m.scale === 'year' && t === m.to ? t - 1 : t, m.scale);

  const ahead = (m, t) => m.projected !== null && t > m.projected;
  // an end that rests on the projection is never worded as a fact
  const stated = (m, t) => `${ahead(m, t) ? 'a projected ' : ''}${endName(m, t)}`;

  function sentence(m) {
    const at = (t) => stated(m, t);
    const words = reach(m);
    const Words = `At${words.slice(2)}`;
    const [w] = m.windows;
    if (!w) return `Not ${words} at any time from ${at(m.from)} to ${at(m.to)}.`;
    if (w.start === m.from && w.end === m.to) return `${Words} the whole time, ${at(m.from)} to ${at(m.to)}.`;
    const parts = m.windows.map(({ start, end }) =>
      start === end ? `${m.scale === 'year' ? 'on' : 'at'} ${at(start)}` : start === m.from ? `until ${at(end)}` : end === m.to ? `from ${at(start)}` : `from ${at(start)} to ${at(end)}`);
    return `${Words} ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]}.`;
  }

  v.thresholdCurve = { time, clock, valueAt, model, sentence };
  if (!g.customElements) return;

  const STEPS = {
    clock: [60, 120, 180, 240, 360, 720],
    elapsed: [1, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400],
  };
  function ticks({ from, to, scale }) {
    if (scale === 'year') {
      const starts = [...STARTS, ...STARTS.map((s) => s + YEAR)];
      return starts.filter((t) => t >= from && t < to);
    }
    const step = STEPS[scale].find((s) => (to - from) / s <= 8) ?? Math.ceil((to - from) / 8);
    const out = [];
    for (let t = Math.ceil(from / step) * step; t <= to; t += step) out.push(t);
    return out;
  }
  const pct = (x) => `${+x.toFixed(3)}%`;

  function draw(m, label, digits) {
    const fmt = amount(m.unit, digits);
    const at = (t) => clock(t, m.scale);
    const x = (t) => ((t - m.from) / (m.to - m.from)) * 100;
    const anchor = (p) => (p < 8 ? 'start' : p > 92 ? 'end' : 'middle');
    const samples = 240;
    // drawn samples, plus every high, low and data point in view so peaks are not shaved
    const times = [...Array.from({ length: samples + 1 }, (_, i) => m.from + ((m.to - m.from) * i) / samples),
      ...m.points.map((p) => p[0]).filter((t) => t > m.from && t < m.to),
      ...(ahead(m, m.to) && m.projected > m.from ? [m.projected] : [])].sort((a, b) => a - b);
    const values = times.map((t) => valueAt(m.curve, t, m.extremes));
    const low = Math.min(...values, m.threshold), high = Math.max(...values, m.threshold);
    const step = v.niceStep((high - low || 1) / 4);
    const bottom = Math.floor(low / step) * step;
    let top = Math.ceil(high / step) * step; // may rightly be 0
    if (top <= bottom) top = bottom + step;
    // the top eighth stays clear for the "now" label
    const y = (value) => 96 - ((value - bottom) / (top - bottom)) * 84;

    const name = label || 'Value';
    const fig = v.figure('threshold-curve', `${name} from ${at(m.from)} to ${endName(m, m.to)}: ${sentence(m)}`, name);
    v.html('p', { class: 'viz__sub threshold-curve__note' }, fig,
      `Shaded: ${reach(m)}, the dashed limit.${m.extremes ? ' Curve interpolated between highs and lows: approximate, not for navigation.' : ''}${ahead(m, m.to) ? ` Dashed curve after ${at(m.projected)}: projected, not readings.` : ''}`);

    // shading is never too thin to see: a window of one instant gets a sliver, kept on the axis
    const shade = (w) => {
      const width = Math.max(x(w.end) - x(w.start), 0.6);
      return [pct(Math.max(0, Math.min((x(w.start) + x(w.end) - width) / 2, 100 - width))), pct(width)];
    };

    const grid = v.html('div', { class: 'threshold-curve__grid' }, fig);
    const gutter = v.svg('svg', { class: 'threshold-curve__gutter', 'aria-hidden': 'true' }, grid);
    const svg = v.svg('svg', { class: 'threshold-curve__plot' }, grid);
    for (const w of m.windows) {
      const [left, width] = shade(w);
      v.svg('rect', { class: 'threshold-curve__window', x: left, width, y: 0, height: '100%' }, svg);
    }
    const ticked = [];
    for (let n = 0, val = bottom; val <= top + step / 2 && n < 20; n++, val = bottom + n * step) {
      v.svg('line', { class: 'threshold-curve__rule', x1: 0, x2: '100%', y1: pct(y(val)), y2: pct(y(val)) }, svg);
      if (Math.abs(y(val) - y(m.threshold)) > 8) ticked.push(v.svg('text', { x: '100%', dx: -8, y: pct(y(val)), dy: '0.35em', 'text-anchor': 'end' }, gutter, fmt(val)));
    }
    const limit = v.svg('text', { class: 'threshold-curve__limit-text', x: '100%', dx: -8, y: pct(y(m.threshold)), dy: '0.35em', 'text-anchor': 'end' }, gutter, fmt(m.threshold));
    // only layout knows whether a tick label touches the limit's: it depends on the height and the font
    const clear = () => {
      const a = limit.getBBox();
      for (const text of ticked) {
        const b = text.getBBox();
        text.setAttribute('visibility', b.y < a.y + a.height && a.y < b.y + b.height ? 'hidden' : 'visible');
      }
    };
    new ResizeObserver(clear).observe(gutter);
    document.fonts.ready.then(clear);
    const paint = v.stretch(svg, 1000, 100);
    const line = (keep) => v.path(times.flatMap((t, i) => (keep(t) ? [[x(t) * 10, y(values[i])]] : [])));
    v.svg('path', { class: 'threshold-curve__curve', d: line((t) => !ahead(m, t)) }, paint);
    if (ahead(m, m.to)) v.svg('path', { class: 'threshold-curve__curve threshold-curve__curve--projected', d: line((t) => t >= m.projected) }, paint);
    v.svg('line', { class: 'threshold-curve__limit', x1: 0, x2: '100%', y1: pct(y(m.threshold)), y2: pct(y(m.threshold)) }, svg);

    const axis = v.svg('svg', { class: 'threshold-curve__axis', 'aria-hidden': 'true' }, grid);
    ticks(m).forEach((t, i) => {
      // every other label drops out on a narrow chart
      const odd = i % 2 ? { class: 'threshold-curve__odd' } : {};
      v.svg('line', { class: 'threshold-curve__rule', x1: pct(x(t)), x2: pct(x(t)), y1: 0, y2: 4 }, axis);
      const text = m.scale === 'year' ? at(t).slice(2) : at(t);
      v.svg('text', { ...odd, x: pct(x(t)), y: 18, 'text-anchor': anchor(x(t)) }, axis, text);
    });

    v.html('span', { class: 'threshold-curve__side viz__sub', 'aria-hidden': 'true' }, grid, 'When');
    const strip = v.html('div', { class: 'threshold-curve__strip', 'aria-hidden': 'true' }, grid);
    for (const w of m.windows) {
      const [left, width] = shade(w);
      const block = v.html('div', { class: 'threshold-curve__on', style: `left:${left};width:${width}` }, strip);
      const times_ = v.html('span', { class: 'threshold-curve__times' }, block);
      v.html('span', {}, times_, `${ahead(m, w.start) ? 'projected ' : ''}${at(w.start)}`);
      v.html('span', { class: 'threshold-curve__dash' }, times_, '–');
      v.html('span', {}, times_, `${ahead(m, w.end) ? 'projected ' : ''}${endName(m, w.end)}`);
    }

    const met = (val) => (m.side === 'above' ? val >= m.threshold : val <= m.threshold);
    const state = (val) => (met(val) ? `at or ${m.side}` : m.side === 'above' ? 'below' : 'above');

    const says = v.html('p', { class: 'threshold-curve__says' }, fig, sentence(m));
    const nowWords = v.html('span', {}, says);
    const over = v.svg('svg', { class: 'threshold-curve__over' }, strip);
    const setNow = (t) => {
      for (const node of fig.querySelectorAll('.threshold-curve__now, .threshold-curve__now-text')) node.remove();
      nowWords.textContent = '';
      if (t === null) return;
      for (const node of [svg, over]) v.svg('line', { class: 'threshold-curve__now', x1: pct(x(t)), x2: pct(x(t)), y1: 0, y2: '100%' }, node);
      v.svg('text', { class: 'threshold-curve__now-text', x: pct(x(t)), dx: x(t) > 92 ? -4 : 4, y: 11, 'text-anchor': x(t) > 92 ? 'end' : 'start' }, svg, `now ${at(t)}`);
      const val = valueAt(m.curve, t, m.extremes);
      nowWords.textContent = ` At ${at(t)}: ${m.extremes ? 'about ' : ''}${reading(m, val, digits)}, ${state(val)} the limit.`;
    };
    setNow(m.now);
    fig.setNow = (text) => setNow(place(text, m.scale, m.from, m.to));

    const span = m.to - m.from;
    const stride = m.scale === 'year' ? 1 : m.scale === 'clock' ? 10 : STEPS.elapsed.find((s) => span / s <= 200) ?? Math.ceil(span / 200);
    // the last day of a year axis is the one before its end; the last stop of the others is the end itself
    const count = m.scale === 'year' ? span : Math.ceil(span / stride) + 1;
    const stop = (i) => Math.min(m.to, m.from + i * stride);
    v.scrub(fig, [{
      node: svg,
      label: `${name} over time${m.extremes ? ', interpolated' : ''}`,
      text: (i) => {
        const t = stop(i);
        const val = valueAt(m.curve, t, m.extremes);
        return `${at(t)}${ahead(m, t) ? ', projected' : ''}\n${name} ${m.extremes ? 'about ' : ''}${reading(m, val, digits)}\n${state(val)} the ${fmt(m.threshold)} limit`;
      },
    }], count, (i) => x(stop(i)));

    const head = ['Time', m.unit ? `${name} (${m.unit})` : name, ...(m.extremes ? ['Turn'] : [])];
    v.table(fig, head, m.points.map(([t, val], i) => {
      const other = m.points[i ? i - 1 : 1][1];
      return [`${at(t)}${ahead(m, t) ? ', projected' : ''}`, String(val), ...(m.extremes ? [val > other ? 'high' : 'low'] : [])];
    }));
    return fig;
  }

  const ATTRS = ['points', 'from', 'to', 'now', 'scale', 'threshold', 'side', 'extremes', 'unit', 'label', 'digits', 'projected-from'];

  class ThresholdCurve extends HTMLElement {
    static observedAttributes = ATTRS;
    #points = null;
    #queued = false;
    #fig = null;
    #stop = null;
    #redraw = false;

    get points() { return this.#points ?? JSON.parse(this.getAttribute('points')); }
    set points(value) { this.#points = value; this.attributeChangedCallback('points'); }

    connectedCallback() {
      // a property set before the element was defined would hide the accessor
      if (Object.hasOwn(this, 'points')) { const own = this.points; delete this.points; this.#points = own; }
      this.render();
      this.#follow();
    }

    disconnectedCallback() { this.#stop?.(); this.#stop = null; }

    /* without a now attribute the line follows the wall clock, once a minute, while it can be seen */
    #follow() {
      let seen = true;
      const tick = () => {
        if (seen && !document.hidden && !this.hasAttribute('now')) this.#fig?.setNow(wall(this.getAttribute('scale') ?? 'clock'));
      };
      const view = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; tick(); });
      view.observe(this);
      document.addEventListener('visibilitychange', tick);
      const timer = setInterval(tick, 60000);
      this.#stop = () => { view.disconnect(); clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
    }

    attributeChangedCallback(name) {
      if (name !== 'now') this.#redraw = true;
      if (this.#queued || !this.isConnected) return;
      this.#queued = true; // several attributes changed together are one redraw
      queueMicrotask(() => {
        this.#queued = false;
        if (this.#redraw || !this.#fig) this.render();
        else this.#moveNow(); // a redraw would drop focus from the slider
      });
    }

    #moveNow() {
      try { this.#fig.setNow(this.getAttribute('now') ?? wall(this.getAttribute('scale') ?? 'clock')); }
      catch (error) { this.#clear(); throw error; }
    }

    // bad input leaves nothing drawn, never the chart from before it
    #clear() {
      this.#fig = null;
      this.replaceChildren();
    }

    render() {
      this.#redraw = false;
      const drawn = this.#fig;
      if (drawn) this.#clear();
      const points = this.points;
      if (!points) return; // set later through the property
      const num = (name) => (this.hasAttribute(name) ? Number(this.getAttribute(name) || NaN) : undefined);
      const attr = (name) => this.getAttribute(name) ?? undefined;
      const m = model({
        points, scale: attr('scale'), threshold: num('threshold'), side: attr('side'),
        from: attr('from'), to: attr('to'), now: attr('now') ?? wall(attr('scale') ?? 'clock'), extremes: this.hasAttribute('extremes'), unit: attr('unit'), projectedFrom: attr('projected-from'),
      });
      this.#fig = draw(m, attr('label'), num('digits'));
      this.replaceChildren(this.#fig);
    }
  }
  customElements.define('threshold-curve', ThresholdCurve);
})(globalThis);
