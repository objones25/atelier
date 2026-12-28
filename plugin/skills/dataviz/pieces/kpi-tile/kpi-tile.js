/* kpi tile: current value, delta against a named period, and a sparkline that says whether it is normal.
   atelierViz.kpiTile({label, values, previous?, period?, good?, range?, times?, unit?, digits?, format?, asOf?, expires?}) -> <figure>
   asOf says when the last value was read; past asOf + expires (seconds) the tile is stale and judges nothing. */
(function (g) {
  const v = g.atelierViz;

  v.delta = (now, base, good = 'up') => {
    const diff = +(now - base).toPrecision(12);
    return {
      diff,
      pct: base === 0 ? null : +((diff / Math.abs(base)) * 100).toPrecision(12),
      verdict: diff === 0 ? 'flat' : (diff > 0) === (good === 'up') ? 'better' : 'worse',
    };
  };

  /* direction only; better or worse is the word and the color */
  v.arrow = (diff) => (diff > 0 ? '▲' : diff < 0 ? '▼' : '■');

  const TIMEOUT_MAX_ms = 2 ** 31 - 1;
  /* a timestamp is shortened for the eye; any other string is the caller's own wording */
  const readAt = (asOf) => (typeof asOf === 'string' && !/^\d{4}-\d\d-\d\dT/.test(asOf) ? asOf
    : new Date(asOf).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));

  v.kpiTile = ({ label, values, previous, period, good = 'up', range, times, unit, digits, format, asOf, expires }) => {
    let due_ms = Infinity;
    if (expires !== undefined) {
      if (!(v.num(expires, `${label} expires`) > 0)) throw new RangeError(`${label}: expires is seconds above 0, got ${expires}`);
      due_ms = new Date(asOf ?? NaN).getTime() + expires * 1000;
      if (Number.isNaN(due_ms)) throw new TypeError(`${label}: expires needs asOf as a date it can read (ISO 8601), got ${asOf}`);
    }
    v.series(values, label);
    const fmt = v.formatter({ unit, digits, format });
    const last = values.findLastIndex((x) => x !== null);
    const now = values[last];
    const base = previous === undefined ? v.present(values)[0] : v.num(previous, 'previous');
    const span = period || (previous === undefined ? 'start of window' : 'previous period');
    const when = (i) => times?.[i] ?? `point ${i + 1} of ${values.length}`;

    const d = v.delta(now, base, good);
    const sign = d.diff > 0 ? '+' : d.diff < 0 ? '−' : '±';
    const relative = unit === '%' || d.pct === null ? '' : ` (${sign}${Math.abs(d.pct).toFixed(1)}%)`;
    const change = `${sign}${v.changeText(d.diff, { unit, digits, format })}${relative}`;
    const judged = `${change}, ${d.verdict === 'flat' ? 'no change' : d.verdict} vs ${span}`;
    let deltaText = judged;

    let status = '';
    if (range) status = now > v.num(range[1], 'range[1]') ? 'above normal' : now < v.num(range[0], 'range[0]') ? 'below normal' : 'normal';

    const present = v.present(values);
    const min = Math.min(...present), max = Math.max(...present);
    const fig = v.figure('kpi', label);
    const head = v.html('div', { class: 'kpi__head' }, fig);
    v.html('div', { class: 'kpi__label' }, head, label);
    const value = v.html('div', { class: 'kpi__value' }, fig, fmt(now));
    const read_line = asOf === undefined ? null : v.html('div', { class: 'kpi__asof' }, fig);
    const delta = v.html('div', { class: 'kpi__delta' }, fig);
    const arrow = v.html('span', { 'aria-hidden': 'true' }, delta, `${v.arrow(d.diff)} `);
    const words = v.html('span', {}, delta);
    let flag;
    /* stale overrides level: the value stays, and nothing about it reads as good, bad or normal */
    const paint = () => {
      const left_ms = due_ms - Date.now(), stale = left_ms <= 0;
      deltaText = stale ? `${change} vs ${span}, at the last reading` : judged;
      fig.classList.toggle('kpi--stale', stale);
      delta.className = `kpi__delta${stale ? '' : ` kpi__delta--${d.verdict}`}`;
      if (!arrow.hidden) words.textContent = deltaText; // hidden while scrubbing, when this line holds a time
      const mark = stale ? '? stale' : status && status !== 'normal' ? `! ${status}` : '';
      flag?.remove();
      flag = mark ? v.html('div', { class: 'kpi__flag' }, head, mark) : null;
      const read = asOf === undefined ? '' : `${stale ? 'stale, ' : ''}as of ${readAt(asOf)}`;
      if (read_line) read_line.textContent = read;
      // for v.headline; not printed, the tile already says it
      fig.finding = {
        state: stale ? 'cannot-tell' : !status ? 'info' : status === 'normal' ? 'quiet' : 'look',
        text: `${label}: ${fmt(now)}${stale ? ', stale' : status && `, ${status}`}`,
        ...(asOf !== undefined && { asOf: readAt(asOf) }),
      };
      fig.setAttribute('aria-label', `${label}: ${fmt(now)}${read && `, ${read}`}${!stale && status ? `, ${status}` : ''}; ${deltaText}`);
      if (!stale && left_ms <= TIMEOUT_MAX_ms) setTimeout(paint, left_ms + 1);
    };
    paint();

    const H = 44, PAD = 5;
    const lo = Math.min(min, range?.[0] ?? min), hi = Math.max(max, range?.[1] ?? max);
    const yPx = (x) => PAD + (H - 2 * PAD) * (1 - (x - lo) / (hi - lo || 1));
    const at = (i) => (values.length === 1 ? 50 : (i / (values.length - 1)) * 100);
    const plot = v.plot(v.html('div', { class: 'kpi__spark' }, fig), H);
    if (range) v.svg('rect', { class: 'kpi__band', x: 0, width: '100%', y: yPx(range[1]), height: yPx(range[0]) - yPx(range[1]) }, plot);
    const inner = v.stretch(plot, 100, H);
    v.svg('path', { class: 'kpi__line', d: v.path(values.map((y, i) => [at(i), y === null ? null : yPx(y)])) }, inner);
    const dot = (i, cls) => v.svg('circle', { class: cls, cx: `${at(i)}%`, cy: yPx(values[i]), r: 3.5 }, plot);
    dot(values.indexOf(min), 'kpi__extreme');
    dot(values.indexOf(max), 'kpi__extreme');
    dot(last, 'kpi__now');

    const foot = v.html('div', { class: 'kpi__foot viz__num' }, fig);
    v.html('span', {}, foot, `○ low ${fmt(min)}`);
    v.html('span', {}, foot, `○ high ${fmt(max)}`);
    if (range) v.html('span', { class: 'kpi__legend' }, foot, `normal ${fmt(range[0])} to ${fmt(range[1])}`);

    /* scrubbing reads the past value in the headline and its date where the delta was, so no
       floating tip has to cover either; the delta keeps its height so the plot does not move */
    const read = (i) => {
      const past = i !== null;
      delta.style.minHeight = past ? `${delta.getBoundingClientRect().height}px` : '';
      value.textContent = fmt(past ? values[i] : now);
      arrow.hidden = past;
      words.textContent = past ? when(i) : deltaText;
    };
    v.scrub(fig, [{ node: plot, label: `${label} history`, text: (i) => `${when(i)}: ${fmt(values[i])}` }], values.length, at, read);
    v.table(fig, ['When', label], values.map((x, i) => [when(i), fmt(x)]));
    return fig;
  };
})(globalThis);
