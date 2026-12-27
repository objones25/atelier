/* target path: from actual values to a target value and date, with the pace needed and the pace so far.
   Needs viz-core.js.
   atelierViz.targetPace({values: [{t, value}], target: {t, value}, milestones?}, {window?, path?, good?, expected?, unit?, digits?, format?}) -> {...}
   atelierViz.targetPath(data, {..., title?, height?}) -> <figure> */
(function (g) {
  const v = g.atelierViz;
  const INPUT_MAX = 5000, STEPS = 40;

  const ms = (y, mo, d) => new Date(0).setUTCFullYear(y, mo - 1, d); // Date.UTC would read year 99 as 1999
  const yearsAt = (date) => {
    const year = new Date(date).getUTCFullYear();
    return year + (date - ms(year, 1, 1)) / (ms(year + 1, 1, 1) - ms(year, 1, 1));
  };

  /* where the window from..to reaches when laid again from `start`: whole calendar months, then days; a month end stays a month end */
  const carry = (from, to, start) => {
    const [a, b, c] = [from, to, start].map((t) => t.split('-').map(Number)).map(([y, m = 1, d = 1]) => [y, m, d]);
    const lastDay = (y, m) => new Date(ms(y, m + 1, 0)).getUTCDate();
    const later = ([y, m, d], n) => ms(y, m + n, d === lastDay(y, m) ? lastDay(y, m + n) : Math.min(d, lastDay(y, m + n)));
    let months = (b[0] - a[0]) * 12 + b[1] - a[1];
    if (later(a, months) > ms(...b)) months--;
    return later(c, months) + (ms(...b) - later(a, months));
  };

  /* how a date is printed: the caller's t, or their words for it joined so they never split */
  const printed = (formatDate) => (formatDate ? (t) => String(formatDate(t)).replace(/ /g, '\u00a0') : (t) => t);
  /* axis labels stay as far apart as their words are long; 0.028 is a character's share of the narrowest plot */
  const room = (a, b, edge) => ((edge(a) ? 1 : 0.5) * a.label.length + (edge(b) ? 1 : 0.5) * b.label.length + 1) * 0.028;

  /* a time is a number, or 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD' read as years: the year plus the fraction of it gone by,
     leap years included. A missing month or day means the first one, so a whole year is exactly its number. */
  const when = (x, name) => {
    if (Number.isFinite(x)) return x;
    const m = /^(\d{4})(?:-(\d\d)(?:-(\d\d))?)?$/.exec(typeof x === 'string' ? x : '');
    if (!m) throw new TypeError(`${name}: expected a number, YYYY, YYYY-MM or YYYY-MM-DD, got ${x}`);
    const [year, month, day] = [+m[1], +(m[2] ?? 1), +(m[3] ?? 1)];
    const date = new Date(ms(year, month, day));
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new TypeError(`${name}: no such date ${x}`);
    return yearsAt(date);
  };

  v.targetPace = ({ values, target, milestones = [] } = {}, { window: span, path = 'linear', good, expected, per = 'year', unit, digits, format, formatDate } = {}) => {
    const day = printed(formatDate);
    if (path !== 'linear' && path !== 'compound') throw new RangeError(`targetPath: path is linear or compound, got ${path}`);
    if (good !== undefined && good !== 'up' && good !== 'down') throw new RangeError(`targetPath: good is up or down, got ${good}`);
    if (!values?.length || values.length > INPUT_MAX || milestones.length > INPUT_MAX) throw new RangeError(`targetPath: at least one actual, at most ${INPUT_MAX}`);
    if (!target) throw new TypeError('targetPath: needs a target {t, value}');
    const compound = path === 'compound';
    const check = (x, name) => {
      v.num(x, name);
      if (compound && x <= 0) throw new RangeError(`${name}: ${x}; a compound path needs every value above 0`);
      return x;
    };
    const deadline = { t: target.t, at: when(target.t, 'targetPath: target t'), value: check(target.value, 'targetPath: target value') };

    const seen = new Set();
    const points = values.map((r, i) => {
      const row = `targetPath: actual row ${i + 1}`;
      const at = when(r.t, `${row}: t`);
      if (seen.has(at)) throw new RangeError(`${row}: repeats ${r.t}`);
      seen.add(at);
      if (at > deadline.at) throw new RangeError(`${row}: ${r.t} is after the deadline ${target.t}`);
      return { t: r.t, at, value: r.value === null ? null : check(r.value, `${row}: value`) };
    }).sort((a, b) => a.at - b.at);
    const known = points.filter((p) => p.value !== null);
    if (!known.length) throw new RangeError('targetPath: at least one actual value');
    const first = known[0], latest = known.at(-1);

    const dir = good ? (good === 'up' ? 1 : -1) : Math.sign(deadline.value - first.value) || Math.sign(deadline.value - latest.value);
    if (!dir) throw new TypeError("targetPath: the target equals the actuals, so say which way is good: {good: 'up' | 'down'}");
    const eps = 1e-9 * Math.max(1, Math.abs(deadline.value));
    const snap = (x) => (Math.abs(x) < eps ? 0 : x);

    const pace = (a, b) => (compound ? (b.value / a.value) ** (1 / (b.at - a.at)) - 1 : (b.value - a.value) / (b.at - a.at));
    const left = deadline.at - latest.at;
    const required = left > 0 ? pace(latest, deadline) : null;

    let ends = null;
    if (span) {
      if (!Array.isArray(span) || span.length > 2 || span[0] == null) {
        throw new TypeError(`targetPath: window is [from, to], and to defaults to the newest actual; got ${JSON.stringify(span)}`);
      }
      const from = span[0], to = span[1] ?? latest.t;
      ends = [from, to].map((t) => {
        const found = known.find((p) => p.at === when(t, 'targetPath: window'));
        if (!found) throw new RangeError(`targetPath: window: no actual at ${t}`);
        return found;
      });
      if (!(ends[0].at < ends[1].at)) throw new RangeError(`targetPath: window: ${from} is not before ${to}`);
    } else if (known.length > 1) ends = [first, latest];
    const observed = ends ? pace(...ends) : null;

    /* the observed pace carried on from the latest actual, never further than the window is long */
    const at = (rate, years) => (compound ? latest.value * (1 + rate) ** years : latest.value + rate * years);
    let continued = null;
    if (observed !== null && left > 0) {
      // dates compare by calendar span, so a 29 February never decides whether two years carry two years
      const calendar = [ends[0].t, ends[1].t, latest.t, target.t].every((t) => typeof t === 'string');
      const carried = calendar ? carry(ends[0].t, ends[1].t, latest.t) : null;
      const reach = calendar ? yearsAt(carried) : latest.at + (ends[1].at - ends[0].at);
      const whole = reach >= deadline.at - 1e-9;
      const years = whole ? left : reach - latest.at;
      continued = { at: latest.at + years, t: whole ? deadline.t : +(latest.at + years).toFixed(2), value: at(observed, years), years, whole };
      // where a short line stops is not a t the caller passed: give their formatter one shaped like theirs
      continued.label = day(formatDate && !whole && calendar ? new Date(carried).toISOString().slice(0, latest.t.length) : continued.t);
    }

    const met = snap((latest.value - deadline.value) * dir) >= 0;
    let shortfall = null;
    if (left <= 0) shortfall = snap((deadline.value - latest.value) * dir);
    else if (!met && continued?.whole) shortfall = snap((deadline.value - continued.value) * dir);

    /* decimals enough to tell the values apart: from the smallest gap the reader has to see, never fewer than usual */
    const small = [deadline.value - latest.value, shortfall ?? 0, latest.value, deadline.value].map(Math.abs).filter((x) => x > eps);
    const need = v.places(small.length ? Math.min(...small) : 0);
    const fmt = v.formatter({ unit, format, digits: digits ?? (need > 2 ? need : undefined) });
    // a difference between two percentages is in points; one rounding, so the finding and the dimension agree
    const gap = (x) => v.changeText(+x.toPrecision(3), { unit, format, digits: digits ?? (need > 2 ? need : undefined) });
    // the end value is read against the gap, so it keeps one decimal more than the gap needs
    const ended = (x) => fmt(shortfall ? +x.toFixed(Math.min(20, v.places(shortfall) + 1)) : x);

    const stale = expected !== undefined && latest.at < when(expected, 'targetPath: expected');
    const slow = observed !== null && required !== null && (observed - required) * dir < -1e-9 * Math.max(1e-9, Math.abs(required));
    let state;
    if (stale) state = 'cannot-tell';
    else if (left <= 0) state = shortfall > 0 ? 'look' : 'quiet';
    else if (met) state = 'quiet';
    else if (observed === null) state = 'cannot-tell';
    else state = slow ? 'look' : 'quiet';

    /* paces read to about two figures; 'pts' for a change between percentages */
    const size = (x) => v.changeText(x, { unit, format, digits: digits ?? (Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 1 ? 1 : undefined) });
    const rate = (x) => (compound ? `${v.formatter({ digits: Math.abs(x) >= 0.01 ? 1 : undefined })(Math.abs(x) * 100)}%` : size(x));
    const tail = compound ? `a ${per}, compounding,` : `a ${per}`;
    const way = (x) => (x > 0 ? 'rise' : 'fall');
    const parts = [];
    if (stale) parts.push(`Newest actual is ${day(latest.t)}; ${day(expected)} was expected.`);
    if (left <= 0) {
      parts.push(shortfall > 0 ? `At ${day(latest.t)} the actual is ${fmt(latest.value)}, ${gap(shortfall)} short of the target ${fmt(deadline.value)}.`
        : `At ${day(latest.t)} the actual is ${fmt(latest.value)}: the target ${fmt(deadline.value)} was reached.`);
    } else if (met) {
      parts.push(`Target ${fmt(deadline.value)} by ${day(deadline.t)} is reached: ${fmt(latest.value)} in ${day(latest.t)}.`);
    } else {
      const needs = `Needs a ${way(required)} of ${rate(required)} ${tail} from ${day(latest.t)} to reach ${fmt(deadline.value)} by ${day(deadline.t)}`;
      if (observed === null) parts.push(`${needs}. One actual value gives no observed pace.`);
      else {
        const did = Math.abs(observed) < 1e-12 ? 'no change' : `${rate(observed)}${Math.sign(observed) === dir ? '' : ` a ${per} the other way`}`;
        parts.push(`${needs}; averaged ${did} over ${day(ends[0].t)} to ${day(ends[1].t)}.`);
        if (!continued.whole) parts.push(`That window is too short to carry to ${day(deadline.t)}, so no shortfall is given.`);
        else parts.push(`If that average continued, ${day(deadline.t)} would end at ${ended(continued.value)}, ${shortfall > 0 ? `${gap(shortfall)} short` : `${gap(shortfall)} to spare`}.`);
      }
    }

    const judged = milestones.map((m, i) => {
      const row = `targetPath: milestone row ${i + 1}`;
      const mAt = when(m.t, `${row}: t`);
      check(m.value, `${row}: value`);
      const actual = known.find((p) => p.at === mAt);
      const miss = actual && snap((m.value - actual.value) * dir);
      const status = mAt > latest.at ? 'not yet due' : !actual ? `no actual at ${day(m.t)}` : miss > 0 ? `missed by ${gap(miss)}` : 'met';
      return { ...m, at: mAt, status };
    });

    return { points, first, latest, target: deadline, dir, window: ends, required, observed, continued, shortfall, met, stale, milestones: judged, state, text: parts.join(' '), asOf: latest.t, day, curve: at, format: fmt, ended, gap };
  };

  /* a number and its unit never split across lines; the text itself is unchanged */
  const unbroken = (node, unit) => {
    if (!unit) return node;
    if (unit === '%') unit = 'pts';
    const found = new RegExp(`([+−]?\\d[\\d,.]* ${unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w]))`);
    for (const text of [...node.childNodes].filter((n) => n.nodeType === 3)) {
      text.replaceWith(...text.textContent.split(found).map((part, i) => (i % 2 ? v.html('span', { class: 'target-path__n' }, null, part) : part)));
    }
    return node;
  };

  v.targetPath = (data, { title, height = 260, ...options } = {}) => {
    const r = v.targetPace(data, options);
    const { points, latest, target, continued, shortfall, window: ends, format: fmt, gap, day } = r;
    const fig = v.figure('target-path', `${title || 'Progress to target'}: target ${fmt(target.value)} by ${day(target.t)}`, title);
    unbroken(v.finding(fig, { state: r.state, text: r.text, asOf: day(r.asOf) }), options.unit);

    const all = [...points.map((p) => p.value).filter((x) => x !== null), target.value, ...r.milestones.map((m) => m.value), ...(continued ? [continued.value] : [])];
    const wrap = v.html('div', { class: 'target-path__plot' }, fig);
    /* the axis names the dates that matter */
    const names = [[target.at, target.t], [latest.at, latest.t], [points[0].at, points[0].t], ...(ends ? [[ends[0].at, ends[0].t]] : [])];
    const ticks = [], narrow = []; // narrow: those that still fit when the figure is small
    const span = target.at - points[0].at || 1;
    const edge = (tick) => tick.at === points[0].at || tick.at === target.at;
    for (const [at, t] of names) {
      const tick = { at, label: String(day(t)) };
      const need = (other) => (options.formatDate ? room(tick, other, edge) : 0);
      const clear = (list, share) => list.every((other) => Math.abs(other.at - at) / span >= Math.max(share * need(other), list === ticks ? 0.14 : 0));
      // a wide plot is more than twice the narrowest, so words take under half the share there
      if (!clear(ticks, 0.45)) continue;
      if (clear(narrow, 1)) narrow.push(tick);
      ticks.push(tick);
    }
    const frame = v.frame(wrap, {
      x: { min: points[0].at, max: target.at, ticks: ticks.sort((a, b) => a.at - b.at) },
      y: { min: Math.min(...all), max: Math.max(...all), format: v.formatter({ unit: options.unit, format: options.format, digits: 10 }) }, height,
    });

    // ticks were sorted in place above, so they match the labels drawn
    [...frame.box.querySelector('.viz-frame__x').children].forEach((label, i) => { if (!narrow.includes(ticks[i])) label.classList.add('target-path__tight'); });

    const line = (cls, list) => v.svg('path', { class: cls, d: v.path(list.map(([at, val]) => [frame.x(at) * 10, val === null ? null : frame.y(val)])) }, frame.lines);
    const sampled = (from, to, value) => Array.from({ length: STEPS + 1 }, (_, i) => { const at = from + ((to - from) * i) / STEPS; return [at, value(at)]; });
    if (r.required !== null && !r.met) line('target-path__required', sampled(latest.at, target.at, (at) => r.curve(r.required, at - latest.at)));
    if (continued && !r.met) line('target-path__continued', sampled(latest.at, continued.at, (at) => r.curve(r.observed, at - latest.at)));
    line('target-path__actual', points.map((p) => [p.at, p.value]));

    const pin = (at, value) => v.svg('svg', { x: `${frame.x(at)}%`, y: frame.y(value), overflow: 'visible' }, frame.svg);
    for (const m of r.milestones) v.svg('path', { class: 'target-path__milestone', d: 'M0 -5L5 0L0 5L-5 0Z' }, pin(m.at, m.value));
    const flag = pin(target.at, target.value);
    const up = frame.y(target.value) > 40;
    v.svg('path', { class: 'target-path__flag', d: up ? 'M0 0V-18L-12 -14L0 -10' : 'M0 0V18L-12 14L0 10' }, flag);
    v.svg('circle', { class: 'target-path__goal', r: 4.5 }, flag);

    const marks = points.filter((p) => p.value !== null).map((p) => {
      const node = v.svg('circle', { class: `target-path__dot${p === latest ? ' is-latest' : ''}`, cx: `${frame.x(p.at)}%`, cy: frame.y(p.value), r: p === latest ? 4.5 : 3 }, frame.svg);
      return { node, text: `${day(p.t)}: ${fmt(p.value)}` };
    });
    v.marks(fig, [marks]);
    if (r.stale || (r.observed === null && !r.met && r.required !== null)) {
      v.svg('text', { class: 'target-path__unsure', x: 8, y: up ? -8 : 16 }, pin(latest.at, latest.value), r.stale ? `? nothing since ${day(latest.t)}` : '? one value: no pace');
    }

    /* the shortfall (or margin) at the deadline, dimensioned in the right-hand gutter */
    if (shortfall !== null && shortfall !== 0 && !r.met) {
      const from = continued ? continued.value : latest.value;
      const y0 = frame.y(target.value), y1 = frame.y(from), top = Math.min(y0, y1), bottom = Math.max(y0, y1);
      const dim = v.svg('svg', { class: 'target-path__dim', x: '100%', y: 0, overflow: 'visible' }, frame.svg);
      v.svg('path', { d: `M4 ${y0}H18M4 ${y1}H18` }, dim); // extension lines
      const x = 13, tight = bottom - top < 18;
      // drawing practice: when the arrows do not fit between the extension lines, they point in from outside
      v.svg('path', { d: tight ? `M${x} ${top - 12}V${bottom + 12}` : `M${x} ${top}V${bottom}` }, dim);
      const head = (y, down) => v.svg('path', { class: 'target-path__arrow', d: `M${x} ${y}l-3.5 ${down ? 9 : -9}h7Z` }, dim);
      head(top, !tight);
      head(bottom, tight);
      const mid = (top + bottom) / 2;
      const label = v.svg('text', { class: 'target-path__dim-text', x: 21, y: mid }, dim);
      const amount = gap(shortfall), word = shortfall > 0 ? 'short' : 'spare';
      v.svg('tspan', { x: 21, dy: '-0.15em' }, label, `${amount} `);
      v.svg('tspan', { x: 21, dy: '1.25em' }, label, word);
      wrap.style.setProperty('--target-path-chars', Math.max(amount.length, word.length)); // sizes the gutter to the label
    }

    /* no shortfall because the window is too short: say so where the dimension would be */
    if (continued && !continued.whole && !r.met) {
      const lines = ['window ', 'too short ', `for ${day(target.t)}`];
      const y = Math.max(16, Math.min(height - 40, (frame.y(target.value) + frame.y(continued.value)) / 2));
      const why = v.svg('text', { class: 'target-path__why', x: 8, y }, v.svg('svg', { x: '100%', y: 0, overflow: 'visible' }, frame.svg));
      lines.forEach((words, i) => v.svg('tspan', { x: 8, dy: i ? '1.25em' : 0 }, why, words));
      // the gutter is counted in the dimension's larger characters; these are about 0.8 of one
      wrap.style.setProperty('--target-path-chars', Math.ceil(Math.max(...lines.map((l) => l.length)) * 0.8));
    }

    const key = v.html('ul', { class: 'viz__key' }, fig);
    const entry = (cls, word) => {
      const li = v.html('li', {}, key);
      v.html('span', { class: `target-path__swatch target-path__swatch--${cls}`, 'aria-hidden': 'true' }, li);
      li.append(word);
    };
    entry('actual', 'Actual');
    entry('target', `Target ${fmt(target.value)} by ${day(target.t)}`);
    if (r.required !== null && !r.met) entry('required', `Needed (${options.path === 'compound' ? 'compound' : 'straight line'})`);
    if (continued && !r.met) entry('continued', `If the ${day(ends[0].t)} to ${day(ends[1].t)} average continued`);
    if (r.milestones.length) entry('milestone', 'Interim milestone');

    const rows = points.map((p) => [String(day(p.t)), p.value === null ? 'no data' : fmt(p.value), 'actual']);
    for (const m of r.milestones) rows.push([String(day(m.t)), fmt(m.value), `milestone${m.label ? ` ${m.label}` : ''}: ${m.status}`]);
    if (continued && !r.met) rows.push([String(continued.label), r.ended(continued.value), 'if the average continued']);
    rows.push([String(day(target.t)), fmt(target.value), 'target']);
    v.table(fig, ['Time', 'Value', 'What it is'], rows);
    return fig;
  };
})(globalThis);
