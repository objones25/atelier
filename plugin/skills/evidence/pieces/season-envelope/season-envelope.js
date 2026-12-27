/* season envelope: where does this week (or day) sit among past years? Needs viz-core.js.
   atelierViz.seasonEnvelope([{date: 'YYYY-MM-DD', value}], {period?: 'week'|'day', stale?, asOf?, title?, unit?, digits?, format?, height?}) -> <figure>
   atelierViz.seasonStats(rows, options) is the calculation alone.
   The season has 52 ISO weeks, or 365 days. A past year's week 53 or 29 February is not used; in the
   current year it is drawn, and compared with past years' week 52 or 28 February. */
(function (g) {
  const v = g.atelierViz;
  const MIN = 10, DAY = 864e5;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayName = (ms) => `${new Date(ms).getUTCDate()} ${MONTHS[new Date(ms).getUTCMonth()]}`;

  const read = (rows, period) => {
    if (!Array.isArray(rows) || !rows.length || rows.length > 40000) throw new RangeError('seasonEnvelope: 1 to 40000 rows');
    const years = new Map();
    rows.forEach((r, i) => {
      const fail = (why) => { throw new TypeError(`seasonEnvelope: row ${i + 1}: ${why}`); };
      const ms = /^\d{4}-\d\d-\d\d$/.test(r.date) ? Date.parse(`${r.date}T00:00:00Z`) : NaN;
      if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== r.date) fail(`date is a real day as YYYY-MM-DD, got ${r.date}`);
      if (r.value !== null && !Number.isFinite(r.value)) fail(`value is a finite number or null, got ${r.value}`);
      let year, key;
      if (period === 'day') { year = +r.date.slice(0, 4); key = r.date.slice(5); }
      else {
        const thursday = new Date(ms + (3 - ((new Date(ms).getUTCDay() + 6) % 7)) * DAY);
        year = thursday.getUTCFullYear();
        key = 1 + Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * DAY));
      }
      if (!years.has(year)) years.set(year, new Map());
      if (years.get(year).has(key)) fail(`${year} ${period === 'day' ? key : `week ${key}`} appears twice`);
      years.get(year).set(key, { value: r.value, date: r.date });
    });
    return years;
  };

  const show = (options) => {
    const raw = v.formatter(options);
    return (x) => raw(x).replaceAll(' ', '\u00a0'); // a number never parts from its unit
  };

  const rankText = (x, past) => {
    const above = past.filter((p) => p > x).length, below = past.filter((p) => p < x).length;
    const [place, word] = above <= below ? [above + 1, 'highest'] : [below + 1, 'lowest'];
    const tens = place % 100, suffix = tens > 10 && tens < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][place % 10] || 'th';
    return `${past.includes(x) ? 'joint ' : ''}${place === 1 ? '' : `${place}${suffix} `}${word} of ${past.length + 1} years`;
  };

  v.seasonStats = (rows, { period = 'week', stale = false, unit, digits, format } = {}) => {
    if (period !== 'week' && period !== 'day') throw new RangeError(`seasonEnvelope: period is 'week' or 'day', got ${period}`);
    const fmt = show({ unit, digits, format });
    const years = read(rows, period);
    const year = Math.max(...years.keys());
    const now = years.get(year);
    const reference = [...years.keys()].filter((y) => y !== year).sort((a, b) => a - b);

    let keys = period === 'week' ? Array.from({ length: 52 }, (_, i) => i + 1) : Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2001, 0, 1) + i * DAY).toISOString().slice(5, 10));
    if (period === 'week' && now.has(53)) keys.push(53);
    if (period === 'day' && now.has('02-29')) keys.splice(59, 0, '02-29');

    const slots = keys.map((key) => {
      const from = key === 53 ? 52 : key === '02-29' ? '02-28' : key;
      const past = reference.flatMap((y) => {
        const value = years.get(y).get(from)?.value;
        return value === undefined || value === null ? [] : [{ year: y, value }];
      });
      const values = past.map((p) => p.value);
      const q = values.length < MIN ? null : Object.fromEntries([10, 25, 50, 75, 90].map((p) => [`p${p}`, v.quantile(values, p / 100)]));
      const label = period === 'week' ? `week ${key}` : dayName(Date.parse(`2000-${key}T00:00:00Z`));
      return { key, label, past, q, value: now.get(key)?.value ?? null, date: now.get(key)?.date };
    });

    const latest = slots.findLastIndex((s) => now.has(s.key));
    const slot = slots[latest];
    const span = reference.length ? `${reference[0]} to ${reference.at(-1)}` : '';
    const parts = [];
    if (stale) parts.push('The source is stale.');
    if (slot.value === null) parts.push(`No value for ${slot.label} of ${year}.`);
    else {
      const values = slot.past.map((p) => p.value);
      parts.push(`${slot.label[0].toUpperCase()}${slot.label.slice(1)}, ${year}: ${fmt(slot.value)}${values.length ? `, ${rankText(slot.value, values)}` : ''}.`);
    }
    let outside = false;
    if (!slot.q) parts.push(`Only ${slot.past.length} past ${slot.past.length === 1 ? 'year' : 'years'} here; bands need at least ${MIN}.`);
    else if (slot.value !== null) {
      const { p10, p25, p50, p75, p90 } = slot.q, x = slot.value;
      outside = x > p90 || x < p10;
      const where = x > p90 ? 'Above' : x < p10 ? 'Below' : x > p75 ? 'Upper part of' : x < p25 ? 'Lower part of' : 'Inside the middle half, within';
      parts.push(`${where} the middle 80% of ${span} (${fmt(p10)} to ${fmt(p90)}, median ${fmt(p50)}).`);
    }
    const state = stale || slot.value === null || !slot.q ? 'cannot-tell' : outside ? 'look' : 'quiet';
    return { year, reference: [reference[0], reference.at(-1)], period, slots, latest, state, text: parts.join(' ') };
  };

  v.seasonEnvelope = (rows, options = {}) => {
    const { period = 'week', title, unit, digits, format, asOf, height = 280 } = options;
    const r = v.seasonStats(rows, options);
    const { slots, latest, year } = r;
    const fmt = show({ unit, digits, format });
    const n = slots.length;
    const fig = v.figure('season-envelope', `${title || 'Season'}: ${year} against ${r.reference[0] ?? 'no'} to ${r.reference[1] ?? 'past years'}`);
    v.finding(fig, { state: r.state, text: r.text, asOf: asOf ?? slots.findLast((s) => s.value !== null)?.date });
    if (title) v.html('figcaption', { class: 'viz__title' }, fig, title);

    const all = slots.flatMap((s) => [...s.past.map((p) => p.value), s.value]).filter((x) => x !== null);
    if (!all.length) all.push(0, 1);
    // without x labels of its own: month names sit better than week numbers
    const f = v.frame(fig, { x: { min: -0.5, max: n - 0.5, format: () => '' }, y: { min: Math.min(...all), max: Math.max(...all), format: fmt }, height });
    const months = v.html('div', { class: 'viz-frame__x season-envelope__months', 'aria-hidden': 'true' }, f.box);
    MONTHS.forEach((m, i) => {
      const at = period === 'day' ? slots.findIndex((s) => s.label === `1 ${m}`) : (Date.UTC(2001, i, 1) - Date.UTC(2001, 0, 1)) / (7 * DAY);
      v.html('span', { style: `--at:${f.x(at - 0.5)}`, class: i ? (i % 3 ? 'is-minor' : '') : 'is-first' }, months, m);
    });

    const X = (i) => f.x(i) * 10;
    const band = (lo, hi, cls) => {
      let run = [];
      const flush = () => {
        if (run.length > 1) v.svg('path', { class: cls, d: `${v.path(run.map((i) => [X(i), f.y(slots[i].q[hi])]))}${v.path(run.toReversed().map((i) => [X(i), f.y(slots[i].q[lo])])).replace('M', 'L')}Z`.replaceAll('h0', '') }, f.lines);
        run = [];
      };
      slots.forEach((s, i) => (s.q ? run.push(i) : flush()));
      flush();
    };
    band('p10', 'p90', 'season-envelope__outer');
    band('p25', 'p75', 'season-envelope__inner');
    v.svg('path', { class: 'season-envelope__median', d: v.path(slots.map((s, i) => [X(i), s.q ? f.y(s.q.p50) : null])) }, f.lines);
    v.svg('path', { class: 'season-envelope__current', d: v.path(slots.map((s, i) => [X(i), s.value === null ? null : f.y(s.value)])) }, f.lines);
    if (slots[latest].value !== null) v.svg('circle', { class: 'season-envelope__now', cx: `${f.x(latest)}%`, cy: f.y(slots[latest].value), r: 4 }, f.svg);

    const staff = v.svg('svg', { class: 'season-envelope__staff', overflow: 'visible', 'aria-hidden': 'true' }, f.svg);
    const note = v.html('p', { class: 'season-envelope__staff-note viz__sub' }, fig);
    const draw = (i) => {
      const s = slots[i];
      staff.replaceChildren();
      staff.setAttribute('x', `${f.x(i)}%`);
      // to the right, where this year's line has not been; mirrored only in the last weeks of the season
      const side = f.x(i) > 90 ? -1 : 1;
      const past = [...s.past].sort((a, b) => b.value - a.value);
      // a beeswarm: every dot at its true height, moved sideways, clear of the diamond, until it touches no other
      const dots = [];
      for (const p of past) {
        const y = f.y(p.value);
        let x = 12;
        for (let k = 0; k < past.length && dots.some((o) => Math.hypot(o.x - x, o.y - y) < 6); k++) x += 6;
        dots.push({ x, y, year: p.year });
      }
      const yNow = s.value === null ? null : f.y(s.value);
      const ys = [...dots.map((o) => o.y), ...(yNow === null ? [] : [yNow])];
      const top = Math.min(...ys) - 8, end = Math.max(...ys) + 8;
      if (ys.length) v.svg('line', { class: 'season-envelope__spine', x1: 0, x2: 0, y1: top, y2: end }, staff);
      for (const o of dots) v.svg('circle', { class: 'season-envelope__dot', 'data-year': o.year, cx: side * o.x, cy: o.y, r: 2.5 }, staff);
      if (yNow !== null) v.svg('path', { class: 'season-envelope__mark', d: `M-8 ${yNow}l8 -6 8 6 -8 6Z` }, staff);
      // names keep their true height: past the dots beside them, and past any name already there
      const placed = [];
      const name = (kind, y, word) => {
        const x = Math.max(12, ...dots.filter((o) => Math.abs(o.y - y) < 9).map((o) => o.x + 8), ...placed.filter((o) => Math.abs(o.y - y) < 13).map((o) => o.x + 36));
        placed.push({ x, y });
        v.svg('text', { class: `season-envelope__${kind}`, x: side * x, y, 'text-anchor': side > 0 ? 'start' : 'end', 'dominant-baseline': 'central' }, staff, String(word));
      };
      if (yNow !== null) name('value', yNow, year);
      if (dots.length) name('year', dots[0].y, dots[0].year);
      if (dots.length > 1) name('year', dots.at(-1).y, dots.at(-1).year);
      if (ys.length && i < latest) {
        // an opaque gap behind dots and names in past weeks, where this year's line would run through them;
        // at the latest point there is no line beyond the staff, and the bands stay visible behind it
        const wide = Math.max(8, ...dots.map((o) => o.x + 5), ...placed.map((o) => o.x + 34));
        staff.prepend(v.svg('rect', { class: 'season-envelope__back', x: side > 0 ? -4 : -wide, y: top, width: wide + 4, height: end - top }));
      }
      note.textContent = `Staff at ${text(i).replaceAll('\n', '; ')}.${past.length ? ` Past years run from ${fmt(past.at(-1).value)} (${past.at(-1).year}) to ${fmt(past[0].value)} (${past[0].year}).` : ''}`;
    };

    const key = v.html('ul', { class: 'viz__key season-envelope__key' }, fig);
    for (const [cls, name] of [['current', String(year)], ['median', 'median of past years'], ['inner', 'middle half'], ['outer', 'middle 80%'], ['dot', 'one dot per past year']]) {
      const li = v.html('li', {}, key);
      v.html('span', { class: `season-envelope__swatch season-envelope__swatch--${cls}`, 'aria-hidden': 'true' }, li);
      li.append(name);
    }
    v.html('p', { class: 'season-envelope__rule viz__sub' }, fig, `Past years: ${r.reference[0] ?? 'none'}${r.reference[0] ? ` to ${r.reference[1]}` : ''}. ${period === 'week' ? "A past year's week 53 is not used; this year's is compared with week 52." : "A past year's 29 February is not used; this year's is compared with 28 February."}`);

    const text = (i) => {
      const s = slots[i];
      return [`${s.label}, ${year}: ${s.value === null ? 'no value' : fmt(s.value)}`,
        ...(s.value !== null && s.past.length ? [rankText(s.value, s.past.map((p) => p.value))] : []),
        s.q ? `median ${fmt(s.q.p50)}, middle 80% ${fmt(s.q.p10)} to ${fmt(s.q.p90)}` : `${s.past.length} past years, no bands`].join('\n');
    };
    fig.append(note); // last, so showing it moves nothing but the data toggle
    // idle, the finding already says what the staff shows, so the line appears only with the cursor
    v.scrub(fig, [{ node: f.svg, label: `${title || 'Season'} by ${period}`, text }], n, f.x, (i) => { note.hidden = i === null; draw(i ?? latest); });
    // shortcut: v.scrub always starts at the last index; walk it back to the latest point until it takes a start option
    f.svg.setAttribute('aria-valuenow', latest);
    f.svg.setAttribute('aria-valuetext', text(latest));
    f.svg.addEventListener('focus', () => {
      if (f.svg.getAttribute('data-started')) return;
      f.svg.setAttribute('data-started', '');
      for (let i = n - 1; i > latest; i--) f.svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    });
    draw(latest);
    note.hidden = true;

    v.table(fig, ['Time', String(year), '10%', '25%', 'Median', '75%', '90%', 'Past years'], slots.map((s) => [s.label, fmt(s.value), ...['p10', 'p25', 'p50', 'p75', 'p90'].map((k) => (s.q ? fmt(s.q[k]) : 'none')), String(s.past.length)]));
    return fig;
  };
})(globalThis);
