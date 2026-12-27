/* survival steps: Kaplan-Meier curves for 1 to 4 groups, with a 50% rule down to each median and the
   at-risk, censored and events table in the axis's own columns. Needs viz-core.js.
   atelierViz.kaplanMeier([[time, happened]], name?) -> {n, steps, median, counts(t), at(t), thinFrom(k)}
   atelierViz.survivalSteps([{name, rows, interval?: {method, points: [[t, lo, hi]]}}],
     {unit?, title?, direction?, thinBelow?, height?, event?, still?}) -> <figure> */
(function (g) {
  const v = g.atelierViz;
  const ROWS_MAX = 5000;
  const HALF = 0.5 + 1e-9; // five events in ten multiply out to 0.5000000000000001
  const LABEL_STEP = 16; // px between stacked labels
  /* whole words only: a symbol such as ms or h has no singular to take */
  const PLURAL = /\b(second|minute|hour|day|week|month|quarter|year|cycle|mile)s$/i;
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  v.kaplanMeier = (rows, name = 'rows') => {
    if (!Array.isArray(rows) || !rows.length || rows.length > ROWS_MAX) throw new RangeError(`${name}: 1 to ${ROWS_MAX} rows of [time, happened]`);
    rows.forEach((row, i) => {
      const [t, happened] = Array.isArray(row) ? row : [];
      if (!Number.isFinite(t) || t < 0) throw new TypeError(`${name} row ${i + 1}: time is a number of 0 or more, got ${t}`);
      if (typeof happened !== 'boolean') throw new TypeError(`${name} row ${i + 1}: happened is true or false, got ${happened}`);
    });
    const sorted = [...rows].sort((a, b) => a[0] - b[0]);
    const n = sorted.length;
    const steps = [];
    let s = 1;
    for (let i = 0; i < n;) {
      const t = sorted[i][0], atRisk = n - i;
      let events = 0, censored = 0;
      for (; i < n && sorted[i][0] === t; i++) sorted[i][1] ? events++ : censored++;
      // those censored at t are still in atRisk: events come first at a tie
      s *= 1 - events / atRisk;
      steps.push({ t, atRisk, events, censored, s });
    }
    return {
      n,
      steps,
      median: steps.find((p) => p.s <= HALF)?.t ?? null,
      events: steps.reduce((a, p) => a + p.events, 0),
      /* the table's columns: everyone is either still at risk at t, or left before it */
      counts(t) {
        const c = { atRisk: 0, censored: 0, events: 0 };
        for (const [time, happened] of sorted) c[time >= t ? 'atRisk' : happened ? 'events' : 'censored']++;
        return c;
      },
      at: (t) => steps.findLast((p) => p.t <= t)?.s ?? 1,
      /* the time after which fewer than k are still at risk */
      thinFrom(k) {
        if (!(k > 0)) return null;
        if (n < k) return 0;
        return steps.find((p) => p.atRisk - p.events - p.censored < k).t;
      },
    };
  };

  const checkInterval = (name, interval) => {
    if (!interval) return null;
    if (!interval.method) throw new TypeError(`${name} interval: name its method, e.g. {method: '95% CI, log-log', points}`);
    let last = -Infinity;
    if (!interval.points?.length || interval.points.length > ROWS_MAX) throw new RangeError(`${name} interval: 1 to ${ROWS_MAX} points [t, lo, hi]`);
    interval.points.forEach(([t, lo, hi], i) => {
      if (!(Number.isFinite(t) && t > last && lo >= 0 && lo <= hi && hi <= 1))
        throw new RangeError(`${name} interval row ${i + 1}: expected rising t and 0 <= lo <= hi <= 1, got ${t}, ${lo}, ${hi}`);
      last = t;
    });
    return interval;
  };

  v.survivalSteps = (groups, { unit = '', title, direction = 'survival', thinBelow = 10, height = 280, event, still } = {}) => {
    if (!groups?.length || groups.length > 4) throw new RangeError('survivalSteps: 1 to 4 groups');
    if (!['survival', 'incidence'].includes(direction)) throw new RangeError(`survivalSteps: direction is 'survival' or 'incidence', got ${direction}`);
    if (!Number.isInteger(thinBelow) || thinBelow < 0) throw new RangeError(`survivalSteps: thinBelow is a whole number of 0 or more, got ${thinBelow}`);
    if (new Set(groups.map((d) => d.name)).size !== groups.length || groups.some((d) => !d.name)) throw new TypeError('survivalSteps: each group needs its own name');
    const up = direction === 'incidence';
    // `event` turns on everyday words; without it the labels are the statistical ones
    const lay = Boolean(event);
    if (still && !lay) throw new TypeError("survivalSteps: still is the opposite of event, so give event too, e.g. {event: 'cancelled', still: 'still subscribed'}");
    const staying = still || (lay ? `not ${event}` : '');
    const fewest = Math.max(thinBelow, 2);
    const data = groups.map((d, i) => {
      const km = v.kaplanMeier(d.rows, d.name);
      return { i, name: d.name, km, interval: checkInterval(d.name, d.interval), few: km.n < fewest, last: km.steps.at(-1).t, thin: km.thinFrom(thinBelow) };
    });
    const tMax = Math.max(...data.map((d) => d.last));
    if (!(tMax > 0)) throw new RangeError('survivalSteps: every time is 0, there is no follow-up to draw');
    const shown = (s) => (up ? 1 - s : s);
    // enough decimals that two different times never print alike; the floor on gaps ignores float noise
    const marks = [...new Set([0, ...data.flatMap((d) => d.km.steps.map((p) => p.t))])].sort((a, b) => a - b);
    const gap = Math.min(...marks.slice(1).map((t, i) => t - marks[i]).filter((g2) => g2 > tMax * 1e-9));
    const num = v.formatter({ digits: Math.min(12, Math.max(2, v.places(gap))) });
    const time = (t) => {
      const n = num(t);
      return unit ? `${n}\u00a0${n === '1' ? unit.replace(PLURAL, '$1') : unit}` : n;
    };
    /* 0% and 100% are claims about everyone, so a share that only rounds to one of them says so */
    const pct = (x) => (x > 0 && x < 0.005 ? '<1%' : x < 1 && x >= 0.995 ? '>99%' : `${Math.round(x * 100)}%`);
    const curve = up ? '1 − Kaplan-Meier' : 'Kaplan-Meier';

    const heading = title || (lay ? `Estimated share ${staying} over time` : 'Time to event');
    const fig = v.figure('survival-steps', `${heading}: ${curve} curve${groups.length > 1 ? 's' : ''}`, title);
    const few = data.filter((d) => d.few);
    const read50 = data.filter((d) => !d.few);
    const tooFew = (d) => `${d.name} starts with ${d.km.n}, fewer than the ${fewest} this figure reads a ${lay ? 'halfway point' : 'median'} from.`;
    const halfway = (d) => {
      // the curve's half is an estimate: with early leavers the seen count can be far from half
      const by = d.km.median === null ? `an estimated fewer than half had ${event} by ${time(d.last)}` : `an estimated half had ${event} by ${time(d.km.median)}`;
      const ended = d.km.n - d.km.events;
      return `${data.length > 1 ? `${d.name}: ${by}` : cap(by)} (${d.km.events} of ${d.km.n} seen to have ${event}${ended ? `; follow-up of ${ended} ended first` : ''}).`;
    };
    const medians = () => `Median time to event${up ? ', from 1 − Kaplan-Meier' : ''}: ${read50.map((d) => `${d.name} ${d.km.median === null ? 'not reached' : time(d.km.median)} (${d.km.events} of ${d.km.n} had the event)`).join('; ')}.`;
    const tied = [...few.map(tooFew), ...(lay ? read50.map(halfway) : read50.length ? [medians()] : [])].join(' ');
    // fig.finding keeps plain spaces; on screen a number must not split from its unit
    const said = tied.replaceAll('\u00a0', ' ');
    const p = v.finding(fig, { state: few.length ? 'cannot-tell' : 'info', text: said });
    [...p.childNodes].find((node) => node.textContent === said).textContent = tied;

    const f = v.frame(fig, {
      x: { min: 0, max: tMax, label: unit ? `Time, ${unit}` : 'Time', format: num },
      y: { min: 0, max: 1, format: pct, label: up
        ? (lay ? `Estimated share ${event} (1 − Kaplan-Meier)` : '1 − Kaplan-Meier: share with the event')
        : (lay ? `Estimated share ${staying}` : 'Share without the event yet') },
      height,
    });
    const line = (cls, x1, y1, x2, y2) => v.svg('line', { class: cls, x1: `${x1}%`, y1, x2: `${x2}%`, y2 }, f.svg);
    const group = (d) => `survival-steps__g${d.i}`;
    /* corners of a step function from t0, holding each value until the next time */
    const stairs = (t0, v0, points, end) => {
      const out = [[t0, v0]];
      for (const [t, value] of points) out.push([t, out.at(-1)[1]], [t, value]);
      out.push([end, out.at(-1)[1]]);
      return out;
    };
    const toPath = (corners) => v.path(corners.map(([t, s]) => [f.x(t) * 10, f.y(shown(s))]));

    for (const d of data) {
      if (!d.interval) continue;
      const pts = d.interval.points.filter(([t]) => t <= d.last);
      if (!pts.length) continue;
      const side = (k) => stairs(pts[0][0], pts[0][k], pts.slice(1).map((p) => [p[0], p[k]]), d.last);
      v.svg('path', { class: `survival-steps__band ${group(d)}`, d: `${toPath(side(2))}L${toPath(side(1).reverse()).slice(1).replaceAll('h0', '')}Z` }, f.lines);
    }
    const readable = data.filter((d) => !d.few);
    if (readable.length) line('survival-steps__rule', 0, f.y(0.5), Math.max(...readable.map((d) => f.x(d.km.median ?? d.last))), f.y(0.5));

    for (const d of data) {
      const events = d.km.steps.filter((p) => p.events).map((p) => [p.t, p.s]);
      const cut = d.thin ?? Infinity;
      const draw = (corners, thin) => v.svg('path', { class: `survival-steps__line ${group(d)}${thin ? ' survival-steps__line--thin' : ''}`, d: toPath(corners) }, f.lines);
      if (cut > 0) draw(stairs(0, 1, events.filter(([t]) => t <= cut), Math.min(cut, d.last)), false);
      if (cut < d.last) draw(stairs(cut, d.km.at(cut), events.filter(([t]) => t > cut), d.last), true);
      for (const p of d.km.steps) {
        if (!p.censored) continue;
        const y = f.y(shown(p.s));
        line(`survival-steps__censor ${group(d)}${p.t > cut ? ' survival-steps__line--thin' : ''}`, f.x(p.t), y - 4, f.x(p.t), y + 4);
      }
    }

    const label = (x, y, ...lines) => {
      const text = v.svg('text', { class: 'survival-steps__label', y, 'text-anchor': x > 55 ? 'end' : 'start' }, f.svg);
      lines.forEach((words, i) => v.svg('tspan', { x: `${x}%`, dx: x > 55 ? -7 : 7, dy: i ? LABEL_STEP : 0 }, text, words));
    };
    let low = 0, under = 0;
    for (const d of data) {
      const prefix = data.length > 1 ? `${d.name}: ` : '';
      // under the curve's end, where its own steps cannot cross the words
      if (d.few) label(f.x(d.last), f.y(shown(d.km.at(d.last))) + (up ? -10 : 17), `${prefix}too few to read`);
      else if (d.km.median === null) {
        line(`survival-steps__out ${group(d)}`, f.x(d.last), f.y(0.5) - 5, f.x(d.last), f.y(0.5) + 5);
        // its curve has stayed on the other side of the rule, so this side is clear of it
        // two lines when there is a name, so it stays narrow at phone width
        // a space between the lines for textContent, put on the side the anchor leaves loose
        const short = !lay ? ['not reached'] : f.x(d.last) > 55 ? ['est. under half', ` ${event}`] : ['est. under half ', event];
        const words = data.length > 1 ? [d.name, ...short] : short;
        const tall = LABEL_STEP * words.length;
        label(f.x(d.last), f.y(0.5) + (up ? 8 - tall - under : 17 + under), ...words);
        under += tall + 4;
      } else {
        const x = f.x(d.km.median);
        line(`survival-steps__drop ${group(d)}`, x, f.y(0.5), x, f.y(0));
        v.svg('circle', { class: `survival-steps__dot ${group(d)}`, cx: `${x}%`, cy: f.y(0.5), r: 4.5 }, f.svg);
        label(x, f.y(0) - 7 - LABEL_STEP * low++, `${prefix}${time(d.km.median)}`);
      }
    }

    /* the table: same grid column as the axis, same positions and narrow-screen hiding as its tick labels */
    const axis = [...f.box.querySelectorAll('.viz-frame__x span')];
    const rowsUnder = lay ? ['Followed to this time', 'Follow-up ended', cap(event)] : ['At risk', 'Censored', 'Events'];
    for (const d of data) {
      const head = v.html('div', { class: `survival-steps__name ${group(d)}`, 'aria-hidden': 'true' }, f.box);
      v.html('i', { class: 'survival-steps__swatch' }, head);
      head.append(d.name);
      for (const [k, key] of ['atRisk', 'censored', 'events'].entries()) {
        const word = rowsUnder[k];
        v.html('div', { class: 'survival-steps__row', 'aria-hidden': 'true' }, f.box, word);
        const cells = v.html('div', { class: 'viz-frame__x survival-steps__cells', 'aria-hidden': 'true' }, f.box);
        f.sx.ticks.forEach((t, k) => v.html('span', { style: axis[k].getAttribute('style'), class: axis[k].className }, cells, String(d.km.counts(t)[key])));
      }
    }

    const key = v.html('ul', { class: 'viz__key survival-steps__key' }, fig);
    const item = (cls, text) => { const li = v.html('li', {}, key); v.html('i', { class: cls, 'aria-hidden': 'true' }, li); li.append(text); };
    item('survival-steps__mark-censor', lay ? 'follow-up ended' : 'censored');
    if (data.some((d) => d.thin !== null && d.thin < d.last)) item('survival-steps__mark-thin', `thinner: fewer than ${thinBelow} ${lay ? 'followed to that time' : 'at risk'}`);
    for (const method of new Set(data.filter((d) => d.interval).map((d) => d.interval.method))) item('survival-steps__mark-band', `shaded: ${method}`);
    v.html('p', { class: 'viz__sub survival-steps__note' }, fig, lay
      ? `${curve} estimate. The table counts, at each time, who had been followed to it, whose follow-up had ended before it and who had ${event} before it.`
      : `${curve}. The table counts who is still at risk at each time, and who was censored or had the event before it.`);

    const times = [...new Set([0, ...data.flatMap((d) => d.km.steps.map((p) => p.t))])].sort((a, b) => a - b);
    const read = (d, t) => (t > d.last ? `${d.name}: follow-up ended` : `${d.name}: ${lay ? 'estimated ' : ''}${pct(shown(d.km.at(t)))}${lay ? ` ${up ? event : staying}` : ''}, ${d.km.counts(t).atRisk} ${lay ? 'followed to this time' : 'at risk'}`);
    v.scrub(fig, [{ node: f.svg, label: `${title || (lay ? heading : curve)} by time`, text: (i) => [time(times[i]), ...data.map((d) => read(d, times[i]))].join('\n') }],
      times.length, (i) => f.x(times[i]));

    const rows = data.flatMap((d) => [...new Set([...f.sx.ticks, ...d.km.steps.map((p) => p.t)])].filter((t) => t <= d.last).sort((a, b) => a - b).map((t) => {
      const c = d.km.counts(t), here = d.km.steps.find((p) => p.t === t);
      return [d.name, time(t), String(c.atRisk), String(here?.events ?? 0), String(here?.censored ?? 0), String(c.events), String(c.censored), pct(shown(d.km.at(t)))];
    }));
    v.table(fig, lay
      ? ['Group', 'Time', 'Followed to this time', `${cap(event)} at this time`, 'Follow-up ended at this time', `${cap(event)} before`, 'Follow-up ended before', up ? `Estimated share ${event} (1 − KM)` : `Estimated share ${staying}`]
      : ['Group', 'Time', 'At risk', 'Events at this time', 'Censored at this time', 'Events before', 'Censored before', up ? '1 − KM' : 'Without the event'], rows);
    return fig;
  };
})(globalThis);
