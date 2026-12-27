/* string timetable: the graphical railway timetable. Stops are spaced by distance, x is time, one line per trip,
   both directions. Crossings and waits show as shapes. Load after viz-core.js.
   atelierViz.stringTimetable([{name, calls: [{stop, arrive?, depart?}]}], {stops: [{name, at}], now?, tick?, unit?, title?, height?}) -> <figure>
   Times are minutes after midnight. */
(function (g) {
  const v = (g.atelierViz = g.atelierViz || {});
  const TRIPS_MAX = 200;
  const STEPS_MIN = [5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440];
  const TICKS_MAX = 16;
  const AXIS_PX = 22;
  const LABEL_PX = 18;

  v.clock = (min) => {
    const m = ((Math.round(min) % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };

  /* minutes after midnight, or "H:MM"/"HH:MM" with hours to 47 as lane-timeline and threshold-curve take them */
  const minutes = (t, what) => {
    if (typeof t !== 'string') return t;
    const m = /^(\d\d?):([0-5]\d)$/.exec(t);
    if (!m || +m[1] > 47) throw new TypeError(`${what}: expected minutes or "HH:MM" (hours 0 to 47), got ${t}`);
    return +m[1] * 60 + +m[2];
  };

  v.timetableTrips = (trips, stops) => {
    if (!Array.isArray(stops) || stops.length < 2) throw new RangeError('stringTimetable: `stops` needs at least two stops');
    stops.forEach((s, i) => {
      v.num(s.at, `stop ${s.name} \`at\``);
      if (stops.findIndex((o) => o.name === s.name) !== i) throw new RangeError(`stringTimetable: stop ${s.name} is listed twice`);
      if (i && s.at <= stops[i - 1].at) throw new RangeError(`stringTimetable: stop distances must increase, ${s.name} does not`);
    });
    if (!Array.isArray(trips) || !trips.length || trips.length > TRIPS_MAX) throw new RangeError(`stringTimetable: 1 to ${TRIPS_MAX} trips`);
    return trips.map(({ name, calls }) => {
      if (!Array.isArray(calls) || calls.length < 2) throw new RangeError(`${name}: a trip needs at least two calls`);
      let previous = -Infinity;
      const out = calls.map((call, i) => {
        const stop = stops.findIndex((s) => s.name === call.stop);
        if (stop < 0) throw new RangeError(`${name}: no stop called ${call.stop}`);
        const last = i === calls.length - 1;
        let arrive = minutes(call.arrive, `${name} at ${call.stop}`), depart = minutes(call.depart, `${name} at ${call.stop}`);
        if (i === 0 && depart === undefined) throw new RangeError(`${name}: the first call needs \`depart\``);
        if (last && arrive === undefined) throw new RangeError(`${name}: the last call needs \`arrive\``);
        if (last && depart !== undefined) throw new RangeError(`${name}: the last call has \`arrive\` only`);
        // one time in mid-trip is a stop with no wait
        if (i && !last) { arrive ??= depart; depart ??= arrive; }
        for (const t of [arrive, depart]) {
          if (t === undefined) continue;
          v.num(t, `${name} at ${call.stop}`);
          if (t < previous) throw new RangeError(`${name}: ${call.stop} is out of time order`);
          previous = t;
        }
        return { stop, arrive, depart };
      });
      const dir = out[1].stop > out[0].stop ? 'out' : 'back';
      if (out.some((c, i) => i && (dir === 'out' ? c.stop <= out[i - 1].stop : c.stop >= out[i - 1].stop)))
        throw new RangeError(`${name}: calls must run in one direction; a turn back is another trip`);
      return { name, dir, calls: out };
    });
  };

  /* the soonest departures at or after `now`; more than one when they leave together */
  v.nextDepartures = (trips, now) => {
    const all = trips.flatMap((t) => t.calls.slice(0, -1).map((c, i) => ({ time: c.depart, trip: t.name, from: c.stop, to: t.calls[i + 1].stop })))
      .filter((d) => d.time >= now);
    const soonest = Math.min(...all.map((d) => d.time));
    return all.filter((d) => d.time === soonest);
  };

  v.stringTimetable = (items, { stops, now, tick = v.clock, unit, title, height } = {}) => {
    const trips = v.timetableTrips(items, stops);
    // a long line grows so every stop name has a row; `spread` has this much room plus the two hour scales
    const heightMin = LABEL_PX * (stops.length - 1) - (2 * AXIS_PX - LABEL_PX / 2);
    height ??= Math.max(240, stops.length * LABEL_PX);
    if (height < heightMin) throw new RangeError(`stringTimetable: ${stops.length} stops need a \`height\` of at least ${heightMin}px, got ${height}`);
    now = minutes(now, 'stringTimetable `now`');
    if (now !== undefined) v.num(now, 'stringTimetable `now`');
    const times = trips.flatMap((t) => [t.calls[0].depart, t.calls.at(-1).arrive]).concat(now ?? []);
    const first = Math.min(...times), last = Math.max(...times);
    const step = STEPS_MIN.find((s) => (last - first) / s <= TICKS_MAX - 2) ?? STEPS_MIN.at(-1);
    const t0 = Math.floor(first / step) * step;
    const t1 = Math.max(t0 + step, Math.ceil(last / step) * step);
    // t1 <= t0 only when times are too large for a step to change them
    if (!(t1 > t0 && (t1 - t0) / step <= TICKS_MAX))
      throw new RangeError(`stringTimetable: times span ${Math.ceil((last - first) / 1440)} days, ${(TICKS_MAX * STEPS_MIN.at(-1)) / 1440} at most. Times are minutes after midnight, the same for trips and \`now\``);
    const x = (t) => ((t - t0) / (t1 - t0)) * 100;
    const pct = (t) => `${+x(t).toFixed(3)}%`;
    const km = stops.at(-1).at - stops[0].at;
    // 6px clear at both ends so the outer stop lines are not under the hour labels
    const y = (i) => 6 + ((stops[i].at - stops[0].at) / km) * (height - 12);

    const towards = { out: stops.at(-1).name, back: stops[0].name };
    const dirs = ['out', 'back'].filter((d) => trips.some((t) => t.dir === d));
    let next = '';
    if (now !== undefined) {
      const due = v.nextDepartures(trips, now);
      next = due.length
        ? `Next departure: ${tick(due[0].time)} ${due.map((d) => `from ${stops[d.from].name} to ${stops[d.to].name} (${d.trip})`).join(' and ')}.`
        : `No departures after ${tick(now)}.`;
    }

    const name = title || `Timetable between ${stops[0].name} and ${stops.at(-1).name}`;
    const fig = v.figure('string-timetable', next ? `${name}. ${next}` : name, title);
    if (next) v.html('p', { class: 'string-timetable__next' }, fig, next);
    const key = v.html('ul', { class: 'viz__key' }, fig);
    for (const d of dirs) {
      const li = v.html('li', {}, key);
      const swatch = v.svg('svg', { width: 24, height: 8, 'aria-hidden': 'true' }, li);
      v.svg('line', { class: `string-timetable__key--${d}`, x1: 0, x2: 24, y1: 4, y2: 4 }, swatch);
      li.append(`to ${towards[d]}`);
    }

    const body = v.html('div', { class: 'string-timetable__body' }, fig);
    const names = v.html('div', { class: 'string-timetable__stops' }, body);
    // two close stops keep readable names: the labels move apart, the lines stay at true distance
    const tops = v.spread(stops.map((_, i) => AXIS_PX + y(i)), LABEL_PX, 0, height + 2 * AXIS_PX - LABEL_PX / 2);
    stops.forEach((s, i) => v.html('span', { class: 'string-timetable__stop', style: `margin-top:${+(tops[i] - LABEL_PX / 2).toFixed(1)}px` }, names, s.name));

    const scroll = v.html('div', { class: 'string-timetable__scroll', tabindex: 0, role: 'region', 'aria-label': `${name}: diagram` }, body);
    const sheet = v.html('div', { class: 'string-timetable__sheet', style: `--_width:${((t1 - t0) / step) * 3.75}rem` }, scroll);
    const plot = v.plot(sheet, height + 2 * AXIS_PX, { role: 'group', 'aria-label': next || name });
    for (let t = t0; t <= t1; t += step) {
      v.svg('line', { class: 'string-timetable__grid', x1: pct(t), x2: pct(t), y1: AXIS_PX, y2: AXIS_PX + height }, plot);
      const anchor = t === t0 ? 'start' : t + step > t1 ? 'end' : 'middle';
      // hours above and below, as on the printed sheets: the top stops are far from the bottom scale
      for (const at of [13, AXIS_PX + height + 16]) v.svg('text', { x: pct(t), y: at, 'text-anchor': anchor }, plot, tick(t));
    }
    stops.forEach((_, i) => v.svg('line', { class: 'string-timetable__stopline', x1: 0, x2: '100%', y1: AXIS_PX + y(i), y2: AXIS_PX + y(i) }, plot));
    const inner = v.stretch(plot, 100, height, { y: AXIS_PX, height });

    const rows = dirs.map((d) => trips.filter((t) => t.dir === d).sort((a, b) => a.calls[0].depart - b.calls[0].depart));
    const marks = rows.map((row) => row.map((trip) => {
      const node = v.svg('g', { class: `string-timetable__trip string-timetable__trip--${trip.dir}` }, inner);
      const points = [];
      for (const c of trip.calls) {
        if (c.arrive !== undefined) points.push([x(c.arrive), y(c.stop)]);
        if (c.depart !== undefined && c.depart !== c.arrive) points.push([x(c.depart), y(c.stop)]);
      }
      const d = v.path(points);
      v.svg('path', { class: 'string-timetable__hit', d }, node);
      v.svg('path', { class: 'string-timetable__line', d }, node);
      const lines = trip.calls.map((c) => `${stops[c.stop].name}: ${called(c)}`);
      return { node, text: `${trip.name}, to ${towards[trip.dir]}\n${lines.join('\n')}` };
    }));

    function called({ arrive, depart }) {
      if (arrive === undefined) return `dep ${tick(depart)}`;
      if (depart === undefined || depart === arrive) return tick(arrive);
      return `arr ${tick(arrive)}, dep ${tick(depart)}`;
    }

    if (now !== undefined) {
      v.svg('line', { class: 'string-timetable__now', x1: pct(now), x2: pct(now), y1: AXIS_PX, y2: AXIS_PX + height }, plot);
      const near = x(now) > 85;
      v.svg('text', { class: 'string-timetable__nowtext', x: pct(now), dx: near ? -5 : 5, y: AXIS_PX + height - 10, 'text-anchor': near ? 'end' : 'start' }, plot, `now ${tick(now)}`);
    }

    v.marks(fig, marks);
    rows.forEach((row, r) => {
      const d = dirs[r];
      const along = d === 'out' ? stops.map((_, i) => i) : stops.map((_, i) => stops.length - 1 - i);
      v.table(fig,
        ['Trip', ...along.map((i) => (unit ? `${stops[i].name} (${stops[i].at} ${unit})` : stops[i].name))],
        row.map((t) => [t.name, ...along.map((i) => { const c = t.calls.find((c) => c.stop === i); return c ? called(c) : 'no call'; })]));
      const box = fig.lastElementChild;
      box.querySelector('summary').textContent = `Times to ${towards[d]}`;
      box.querySelector('[role=region]').setAttribute('aria-label', `${name}: times to ${towards[d]}`);
    });

    // start a narrow scroller with `now` a third of the way in: right away when the figure is appended in
    // the same tick, else once it is first laid out
    if (now !== undefined) {
      const showNow = () => {
        if (!scroll.clientWidth) return false;
        scroll.scrollLeft = (x(now) / 100) * scroll.scrollWidth - scroll.clientWidth / 3;
        return true;
      };
      queueMicrotask(() => { if (!showNow()) new ResizeObserver((_, observer) => { if (showNow()) observer.disconnect(); }).observe(scroll); });
    }
    return fig;
  };
})(globalThis);
