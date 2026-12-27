/* signal stack: unlike signals on one time axis, and when each first left its normal range after an event.
   Needs viz-core.js.
   atelierViz.signalStack([{name, unit, times, values, normal?: [lo, hi], gapAfter?, log?}],
     {zone, gapAfter, events?: [{at, label}], pin?, from?, to?, now?, title?}) -> <figure>
   Times are "HH:MM", read as on lane-timeline: hours to 47, so "25:00" is 1 am the next day. */
(function (g) {
  const v = g.atelierViz;
  const ROWS_MAX = 8, LEADERS = 3, EVENTS_MAX = 12, BUCKETS = 300, TICKS_MAX = 7;
  const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720];
  const pad = (n) => String(n).padStart(2, '0');
  const clock = (t) => `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
  const fail = (why) => { throw new RangeError(`signalStack: ${why}`); };
  const time = (text, who) => {
    const m = typeof text === 'string' && /^(\d\d?):([0-5]\d)$/.exec(text);
    if (!m || m[1] > 47) fail(`${who}: ${JSON.stringify(text)} is not an HH:MM time`);
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const outside = (x, normal) => !!normal && (x < normal[0] || x > normal[1]);
  // a number and its unit never split across lines
  const amount = (x, unit) => v.formatter({ unit })(x).replace(' ', '\u00a0');
  const lagWords = (lag) => `+${lag}\u00a0min`;
  // after a silence the reading that shows the exit is only the latest it can have been
  const lagOf = ({ lag, gap }) => `${gap ? 'by ' : ''}${lagWords(lag)}`;

  /* the first exit from `normal` at or after `at`, looking no further than `end`. points: [[minute, value | null]].
     A stretch with no signal (a null, or more than gapAfter between readings) is reported with the answer,
     because an exit could hide in it. */
  v.signalExit = (points, { at, end, gapAfter, normal }) => {
    const before = points.filter(([t]) => t <= at);
    const last = before.findLast(([, x]) => x !== null);
    let broken = before.at(-1)?.[1] === null;
    if (!broken && last && at - last[0] <= gapAfter && outside(last[1], normal)) return { status: 'already', at: last[0], lag: null, value: last[1], gap: null };
    let seen = last ? last[0] : at, gap = null, read = !!last;
    for (const [t, value] of points) {
      if (t <= at || t > end) continue;
      if (value === null) { broken = true; continue; }
      if (broken || t - seen > gapAfter) gap ??= [seen, t];
      broken = false;
      seen = t;
      read = true;
      if (outside(value, normal)) return { status: 'exit', at: t, lag: t - at, value, gap };
    }
    // never read at all is no more "none" than a long silence
    if (!read || broken || end - seen > gapAfter) gap ??= [seen, end];
    return { status: gap ? 'unknown' : 'none', at: null, lag: null, value: null, gap };
  };

  /* the stretches of [from, end] with no signal */
  const gapsOf = (points, from, end, gapAfter) => {
    const gaps = [];
    let seen = null, broken = false;
    for (const [t, value] of points) {
      if (t > end) break;
      if (value === null) { broken = true; continue; }
      if (seen === null) { if (t - from > gapAfter) gaps.push([from, t]); }
      else if (broken || t - seen > gapAfter) gaps.push([seen, t]);
      seen = t;
      broken = false;
    }
    if (seen === null) return [[from, end]];
    if (broken || end - seen > gapAfter) gaps.push([seen, end]);
    return gaps.filter(([a, b]) => b > from && b > a).map(([a, b]) => [Math.max(a, from), b]);
  };

  /* at most four points a bucket: first, lowest, highest, last. A spike is never dropped. */
  v.signalThin = (points, from, to, buckets) => {
    const out = [];
    const of = (t) => Math.min(buckets - 1, Math.floor(((t - from) / (to - from || 1)) * buckets));
    for (let i = 0; i < points.length;) {
      const b = of(points[i][0]);
      let j = i, low = i, high = i;
      for (; j < points.length && of(points[j][0]) === b; j++) {
        if (points[j][1] < points[low][1]) low = j;
        if (points[j][1] > points[high][1]) high = j;
      }
      for (const k of [...new Set([i, low, high, j - 1])].sort((a, c) => a - c)) out.push(points[k]);
      i = j;
    }
    return out;
  };

  /* what each row reads at time t: the latest reading, if it is still current */
  const readAt = (row, t) => {
    const p = row.points.findLast(([at]) => at <= t);
    return p && p[1] !== null && t - p[0] <= row.gapAfter ? p : null;
  };

  const read = (signals, { zone, gapAfter, events = [], from, to, now } = {}) => {
    if (!Array.isArray(signals) || !signals.length || signals.length > ROWS_MAX) fail(`1 to ${ROWS_MAX} signals`);
    if (typeof zone !== 'string' || !zone) fail('say the time zone of the times, e.g. {zone: "UTC"}');
    if (events.length > EVENTS_MAX) fail(`${EVENTS_MAX} events at most`);
    const names = new Set();
    const rows = signals.map((s, i) => {
      const who = s.name || `signal ${i + 1}`;
      if (!s.name) fail(`${who}: needs a name`);
      if (names.has(s.name)) fail(`${who}: named twice`);
      names.add(s.name);
      if (typeof s.unit !== 'string') fail(`${who}: needs a unit ("" for a plain count)`);
      // a row with nothing read is drawn as silent; v.series would refuse it and take the other rows with it
      if (!Array.isArray(s.values) || s.values.length > 5000 || !s.values.every((x) => x === null || Number.isFinite(x))) fail(`${who}: values is up to 5000 finite numbers or null (gap)`);
      if (s.times?.length !== s.values.length) fail(`${who}: needs one time per value`);
      const every = s.gapAfter ?? gapAfter;
      if (!(every > 0)) fail(`${who}: needs gapAfter, the minutes of silence that count as no signal`);
      const { normal } = s;
      if (normal !== undefined && !(normal?.length === 2 && normal.every(Number.isFinite) && normal[0] <= normal[1])) fail(`${who}: normal is [lo, hi] with lo <= hi`);
      let prev = -1;
      const points = s.times.map((text, k) => {
        const t = time(text, who);
        if (t <= prev) fail(`${who}: times are not in order at ${text}`);
        prev = t;
        return [t, s.values[k]];
      });
      return { name: s.name, unit: s.unit, normal, log: !!s.log, gapAfter: every, points };
    });
    const nowAt = now === undefined ? null : time(now, 'now');
    const firsts = rows.filter((r) => r.points.length).map((r) => r.points[0][0]);
    if (!firsts.length && (from === undefined || to === undefined)) fail('no row has a time: give from and to');
    const start = from === undefined ? Math.min(...firsts) : time(from, 'from');
    const data = Math.max(start, ...rows.flatMap((r) => r.points.slice(-1).map((p) => p[0])));
    const stop = to === undefined ? Math.max(data, nowAt ?? data) : time(to, 'to');
    if (stop <= start) fail('`to` must be after `from`');
    // nothing after now has happened yet
    const end = Math.min(stop, nowAt ?? stop);
    if (end < start) fail('now is before the window');
    const marks = events.map((e) => {
      const t = time(e.at, e.label);
      if (t < start || t > end) fail(`${e.label}: ${e.at} is outside the window ${clock(start)} to ${clock(end)}`);
      return { label: e.label, at: t };
    });
    for (const r of rows) {
      r.gaps = gapsOf(r.points, start, end, r.gapAfter);
      r.silent = !r.points.some(([t, x]) => x !== null && t >= start && t <= end);
    }
    return { zone, rows, events: marks, from: start, to: stop, end, now: nowAt };
  };

  const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]);
  const silent = ([a, b]) => `no signal ${clock(a)} to ${clock(b)}`;

  /* exits and the finding for one pinned event, or from the start of the window when pin is null */
  const answer = (m, pin) => {
    const event = pin === null ? null : m.events[pin];
    const since = event ? event.at : m.from;
    const rows = m.rows.map((r) => ({ ...r, exit: r.normal ? v.signalExit(r.points, { at: since, end: m.end, gapAfter: r.gapAfter, normal: r.normal }) : null }));
    const asOf = `${clock(m.end)} ${m.zone}`;
    const say = (state, text) => ({ rows, since, finding: { state, text, asOf } });

    const heard = Math.max(...m.rows.map((r) => r.points.findLast(([t, x]) => x !== null && t <= m.end)?.[0] ?? m.from));
    if (m.now !== null && m.rows.every((r) => !readAt(r, m.now))) return say('cannot-tell', `No signal from any row since ${clock(heard)} ${m.zone}, so nothing after that can be read.`);
    const ranged = rows.filter((r) => r.exit);
    // a row with no range and nothing read has no exit to speak of, and is not fine either
    const dead = rows.filter((r) => !r.exit && r.silent).map((r) => `${r.name}: no signal from ${clock(m.from)} to ${clock(m.end)}.`);
    if (!ranged.length) return say(dead.length ? 'cannot-tell' : 'info', ['No row has a normal range, so no exits are marked.', ...dead].join(' '));

    const is = (status) => ranged.filter((r) => r.exit.status === status);
    const exits = is('exit').sort((a, b) => a.exit.lag - b.exit.lag);
    const already = is('already'), unknown = is('unknown'), none = is('none');
    const parts = [`From ${event ? `${event.label} (${clock(since)} ${m.zone})` : `${clock(since)} ${m.zone}`}:`];
    const stayed = none.length ? `${none.length} stayed in range` : '';
    const [first] = exits;
    if (first) {
      const more = exits.length - LEADERS;
      parts.push(`first out of normal range, ${exits.slice(0, LEADERS).map((r) => `${r.name} ${lagOf(r.exit)}`).join(', ')}${more > 0 ? ` and ${more} more` : ''}${stayed && `; ${stayed}`}.`);
    } else if (stayed) parts.push(`${stayed}.`);
    if (already.length) parts.push(`${list(already.map((r) => r.name))} ${already.length > 1 ? 'were' : 'was'} already outside.`);
    // a gap stays on its row unless it bears on who came first: the leader's own, or one that opens before the first exit
    if (!first) for (const r of unknown) parts.push(`${r.name}: no exit seen, but ${silent(r.exit.gap)}.`);
    else [...exits, ...unknown].forEach((r, i) => {
      const { gap } = r.exit;
      if (!gap) return;
      const doubt = i === 0 ? 'it may have left earlier' : gap[0] < since + first.exit.lag ? 'it may have left first and the order is uncertain' : '';
      if (doubt) parts.push(`${r.name} had ${silent(gap)}, so ${doubt}.`);
    });
    parts.push(...dead);
    return say(exits.length || already.length ? 'look' : unknown.length || dead.length ? 'cannot-tell' : 'quiet', parts.join(' '));
  };

  v.signalModel = (signals, options = {}) => {
    const m = read(signals, options);
    const pin = options.pin === undefined ? (m.events.length ? 0 : null) : options.pin;
    if (pin !== null && !m.events[pin]) fail(`pin: no event ${pin}`);
    return { ...m, pin, ...answer(m, pin) };
  };

  const rowWords = (r, m, since) => {
    const e = r.exit;
    if (r.silent) return ['? Unknown', `no signal ${clock(m.from)} to ${clock(m.end)}`];
    if (!e) return ['', 'no normal range'];
    if (e.status === 'exit') return ['', `out at ${clock(e.at)}, ${amount(e.value, r.unit)}${e.gap ? `. No signal ${clock(e.gap[0])} to ${clock(e.gap[1])}: may have left earlier` : ''}`];
    if (e.status === 'already') return ['', `already outside, ${amount(e.value, r.unit)} at ${clock(e.at)}`];
    if (e.status === 'unknown') return ['? Unknown', `no exit seen, ${silent(e.gap)}`];
    return ['', `in range ${clock(since)} to ${clock(m.end)}`];
  };

  v.signalStack = (signals, options = {}) => {
    const m = v.signalModel(signals, options);
    const x = (t) => ((t - m.from) / (m.to - m.from)) * 100;
    const pct = (p) => `${+p.toFixed(3)}%`;
    const title = options.title || `${m.rows.length} signals`;
    const fig = v.figure('signal-stack', `${title}, ${clock(m.from)} to ${clock(m.to)} ${m.zone}`, options.title);

    const live = v.html('div', { 'aria-live': 'polite' }, fig);
    const print = (finding) => live.replaceChildren(v.finding(fig, finding));

    const events = m.events.length ? v.html('div', { class: 'signal-stack__events', role: 'group', 'aria-label': 'Measure from' }, fig) : null;
    const buttons = m.events.map((e, i) => {
      const b = v.html('button', { type: 'button', class: 'signal-stack__event', 'aria-pressed': 'false' }, events);
      v.html('b', {}, b, String(i + 1));
      b.append(` ${e.label} `);
      v.html('span', { class: 'viz__num' }, b, clock(e.at));
      b.addEventListener('click', () => pinTo(m.pin === i ? null : i));
      return b;
    });

    const sheet = v.html('div', { class: 'signal-stack__sheet' }, fig);
    if (m.events.length) {
      const strip = v.html('div', { class: 'signal-stack__row signal-stack__row--tags', 'aria-hidden': 'true' }, sheet);
      v.html('span', {}, strip);
      const tags = v.html('span', { class: 'signal-stack__tags' }, strip);
      // numbers of events a few minutes apart are pushed apart
      const at = v.spread(m.events.map((e) => x(e.at)), Math.min(5, 100 / m.events.length), 0, 100);
      m.events.forEach((e, i) => v.html('span', { style: `left:${pct(at[i])}` }, tags, String(i + 1)));
    }

    const rows = m.rows.map((r) => {
      const row = v.html('div', { class: 'signal-stack__row' }, sheet);
      const head = v.html('div', { class: 'signal-stack__head' }, row);
      v.html('b', { class: 'signal-stack__name' }, head, r.name);
      v.html('span', { class: 'viz__sub' }, head, r.normal ? `normal ${amount(r.normal[0], '')} to ${amount(r.normal[1], r.unit)}` : r.unit);
      const exit = v.html('span', { class: 'signal-stack__exit' }, head);
      const reading = v.html('span', { class: 'signal-stack__reading viz__num' }, head);

      const inView = r.points.filter(([t]) => t >= m.from && t <= m.end);
      const values = [...inView.map((p) => p[1]).filter((n) => n !== null), ...(r.normal || [])];
      const scale = values.length ? v.scale(Math.min(...values), Math.max(...values), { log: r.log }) : v.scale(0, 1);
      const y = (value) => 92 - scale.at(value) * 57; // the top of the row is left for the lag

      const box = v.html('div', { class: 'signal-stack__box' }, row);
      const ends = v.html('div', { class: 'signal-stack__ends viz__num', 'aria-hidden': 'true' }, box);
      for (const end of values.length ? [scale.hi, scale.lo] : []) v.html('span', { style: `top:${y(end)}%` }, ends, amount(end, ''));
      const svg = v.plot(box, '100%', { class: 'viz__plot signal-stack__plot' });
      if (r.normal) v.svg('rect', { class: 'signal-stack__band', x: 0, width: '100%', y: pct(y(r.normal[1])), height: pct(Math.max(y(r.normal[0]) - y(r.normal[1]), 0.8)) }, svg);
      for (const [a, b] of r.gaps) v.svg('rect', { class: 'signal-stack__gap', x: pct(x(a)), width: pct(x(b) - x(a)), y: '35%', height: '57%', style: `fill:${v.texture(svg, 'hatch', 'var(--line-strong)')}` }, svg);

      // one path piece per stretch of signal, so no line crosses a silence
      const pieces = [[]];
      for (const [t, value] of inView) {
        if (value === null) { pieces.push([]); continue; }
        const prev = pieces.at(-1).at(-1);
        if (prev && t - prev[0] > r.gapAfter) pieces.push([]);
        pieces.at(-1).push([t, value]);
      }
      const d = v.path(pieces.filter((p) => p.length).flatMap((p) => [...v.signalThin(p, m.from, m.to, BUCKETS).map(([t, value]) => [x(t) * 10, y(value)]), [0, null]]));
      const paint = v.stretch(svg, 1000, 100);
      v.svg('path', { class: 'signal-stack__line', d }, paint);
      if (r.normal) {
        const id = v.uid('signal-stack-out');
        const clip = v.svg('clipPath', { id }, v.svg('defs', {}, paint));
        v.svg('rect', { x: -10, y: -10, width: 1020, height: y(r.normal[1]) + 10 }, clip);
        v.svg('rect', { x: -10, y: y(r.normal[0]), width: 1020, height: 110 - y(r.normal[0]) }, clip);
        v.svg('path', { class: 'signal-stack__line signal-stack__line--out', d, 'clip-path': `url(#${id})` }, paint);
      }
      // the words go inside the stretch they name, on two lines so they fit a short one; one that would run into the last is left to the hatching
      let clear = -100;
      for (const [a, b] of r.gaps) {
        const mid = Math.max(4, Math.min(96, (x(a) + x(b)) / 2));
        if (mid - clear < 12) continue;
        clear = mid;
        const words = v.svg('text', { class: 'signal-stack__gap-text', x: pct(mid), y: '63.5%', 'text-anchor': 'middle' }, svg);
        v.svg('tspan', { x: pct(mid), dy: '-0.15em' }, words, 'no ');
        v.svg('tspan', { x: pct(mid), dy: '1.1em' }, words, 'signal');
      }
      for (const [i, e] of m.events.entries()) v.svg('line', { class: 'signal-stack__rule', 'data-event': i, x1: pct(x(e.at)), x2: pct(x(e.at)), y1: 0, y2: '100%' }, svg);
      if (m.now !== null && m.now <= m.to) v.svg('line', { class: 'signal-stack__now', x1: pct(x(m.now)), x2: pct(x(m.now)), y1: 0, y2: '100%' }, svg);
      const marks = v.svg('g', {}, svg);
      return { ...r, svg, marks, y, exitNode: exit, reading };
    });

    const foot = v.html('div', { class: 'signal-stack__row' }, sheet);
    v.html('span', { class: 'signal-stack__zone viz__sub' }, foot, `Times in ${m.zone}`);
    const axis = v.html('div', { class: 'viz-frame__x', 'aria-hidden': 'true' }, v.html('div', { class: 'signal-stack__axis' }, foot));
    const step = STEPS.find((s) => (m.to - m.from) / s <= TICKS_MAX) ?? 1440;
    for (let t = Math.ceil(m.from / step) * step, n = 0; t <= m.to; t += step, n++) {
      v.html('span', { style: `--at:${x(t)}`, class: `${x(t) < 4 ? 'is-first' : x(t) > 96 ? 'is-last' : ''}${n % 2 ? ' is-minor' : ''}` }, axis, clock(t));
    }
    v.html('p', { class: 'viz__sub signal-stack__note' }, fig, 'Band: normal range. Lags show order in time only.');

    const draw = (result) => {
      print(result.finding);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m.pin)));
      for (const rule of fig.querySelectorAll('.signal-stack__rule')) rule.classList.toggle('signal-stack__rule--pin', Number(rule.dataset.event) === m.pin);
      rows.forEach((row, i) => {
        const r = result.rows[i];
        const [head, detail] = rowWords(r, m, result.since);
        row.exitNode.replaceChildren();
        if (head) v.html('b', {}, row.exitNode, head);
        // drawn on the plot, whose slider hides its contents from a screen reader
        if (r.exit?.status === 'exit') v.html('span', { class: 'viz__sr' }, row.exitNode, `${lagOf(r.exit)}, `);
        v.html('span', { class: 'viz__sub' }, row.exitNode, detail);
        row.marks.replaceChildren();
        const e = r.exit;
        if (!e || e.status === 'none') return;
        const from = x(result.since);
        const to = e.status === 'exit' ? x(e.at) : from;
        const label = (at, text) => {
          const flip = at > 72;
          v.svg('text', { class: 'signal-stack__lag', x: pct(at), dx: flip ? -7 : 7, y: '22%', 'text-anchor': flip ? 'end' : 'start' }, row.marks, text);
        };
        if (e.status === 'unknown') return label(from, '?');
        // a dimension line from the event to the exit, so the rows read as a staircase
        v.svg('line', { class: 'signal-stack__dim', x1: pct(from), x2: pct(to), y1: '16%', y2: '16%' }, row.marks);
        for (const at of [from, to]) v.svg('line', { class: 'signal-stack__dim', x1: pct(at), x2: pct(at), y1: '8%', y2: '24%' }, row.marks);
        if (e.status === 'exit') {
          v.svg('line', { class: 'signal-stack__exit-line', x1: pct(to), x2: pct(to), y1: '16%', y2: pct(row.y(e.value)) }, row.marks);
          v.svg('circle', { class: 'signal-stack__exit-dot', cx: pct(to), cy: pct(row.y(e.value)), r: 5 }, row.marks);
          label(to, lagOf(e));
        } else label(to, 'already out');
      });
    };
    const pinTo = (pin) => { m.pin = pin; draw(answer(m, pin)); };
    draw(m);

    /* one cursor over every row, stepping through the minutes anything was read */
    const stops = [...new Set([...m.rows.flatMap((r) => r.points.map((p) => p[0])), ...m.events.map((e) => e.at)])].filter((t) => t >= m.from && t <= m.end).sort((a, b) => a - b);
    if (!stops.length) stops.push(m.from, m.end);
    const words = (row, t) => {
      const p = readAt(row, t);
      return p ? `${amount(p[1], row.unit)}${p[0] === t ? '' : ` (read ${clock(p[0])})`}` : 'no signal';
    };
    const readout = (i) => {
      const t = i === null ? m.end : stops[i];
      for (const row of rows) row.reading.textContent = `${clock(t)}: ${words(row, t)}`;
    };
    v.scrub(fig, rows.map((row) => ({
      node: row.svg,
      label: `${row.name} over time`,
      text: (i) => [`${clock(stops[i])} ${m.zone}`, ...rows.map((r) => `${r.name}: ${words(r, stops[i])}`)].join('\n'),
    })), stops.length, (i) => x(stops[i]), readout);
    readout(null);

    const all = [...new Set(m.rows.flatMap((r) => r.points.map((p) => p[0])))].sort((a, b) => a - b);
    const maps = m.rows.map((r) => new Map(r.points));
    v.table(fig, [`Time (${m.zone})`, ...m.rows.map((r) => (r.unit ? `${r.name} (${r.unit})` : r.name))],
      all.map((t) => [clock(t), ...maps.map((map) => (map.has(t) ? v.formatter()(map.get(t)) : ''))]));
    return fig;
  };
})(globalThis);
