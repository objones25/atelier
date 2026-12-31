/* <daylight-year>: a year of night, twilight and day for one place, months across and clock hours down, with the
   caller's shifts and launches laid on top. SVG; it computes the sun and never fetches.
   Needs ../../assets/solar.js, then this; daylight-year.css. atelier.js redraws it on a theme change.
   Sun height: NOAA, https://gml.noaa.gov/grad/solcalc/main.js. Twilight limits of 6, 12 and 18 degrees and
   the 0.833 degrees for sunrise: https://aa.usno.navy.mil/faq/RST_defs. A level horizon is assumed. */
(function () {
  const N = (globalThis.atelierNature ??= {});
  const KINDS = ['day', 'civil', 'nautical', 'astronomical'];
  const LIMITS = { day: -0.833, civil: -6, nautical: -12, astronomical: -18 };
  const WORDS = { day: 'daylight', civil: 'civil twilight', nautical: 'nautical twilight', astronomical: 'astronomical twilight', night: 'night' };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const STEP_H = 1 / 6, EVENTS_MAX = 6, DAY_MS = 864e5;

  const fail = (what) => { throw new RangeError(`<daylight-year> ${what}`); };
  const given = (v) => v !== undefined && v !== null && v !== '';

  function degrees(name, v, max) {
    const n = typeof v === 'number' || /^\s*[+-]?(\d+(\.\d*)?|\.\d+)\s*$/.test(v ?? '') ? Number(v) : NaN;
    if (!(Math.abs(n) <= max)) fail(`${name} is a number from -${max} to ${max}, not "${v ?? ''}"`);
    return n;
  }
  function isoDay(what, v) {
    const ms = /^\d{4}-\d\d-\d\d$/.test(v) ? Date.parse(`${v}T00:00:00Z`) : NaN;
    if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== v) fail(`${what} is a real day as YYYY-MM-DD, not "${v}"`);
    return ms;
  }
  const clock = (what, v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? +v.slice(0, 2) + +v.slice(3) / 60 : fail(`${what} is HH:MM, not ${JSON.stringify(v)}`));

  function formatter(zone) {
    if (!given(zone)) fail('zone is an IANA time zone such as "Europe/Oslo" or "UTC"');
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', timeZoneName: 'longOffset' }); }
    catch { return fail(`zone "${zone}" is not a time zone this browser knows`); }
  }
  const zoned = (fmt, date) => Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  /* "GMT+05:30" -> 5.5, "GMT" -> 0 */
  const offsetHours = (name) => { const m = /([+-])(\d\d):(\d\d)/.exec(name); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] + +m[3] / 60) : 0; };

  const elevation = (m, i, offset_h, clock_h) => N.solar.elevationAt(m.latitude, m.longitude, Date.UTC(m.year, 0, 1 + i) + (clock_h - offset_h) * 36e5);

  /* [clock hour, sun height] every ten minutes, and at each high and low between them: near a pole the sun can set
     and rise again, or rise and set, inside one step */
  function sampled(height) {
    const count = Math.round(24 / STEP_H);
    const v = Array.from({ length: count + 3 }, (_, j) => height((j - 1) * STEP_H)); // one step past each end
    const out = [];
    for (let j = 1; j <= count + 1; j++) {
      out.push([(j - 1) * STEP_H, v[j]]);
      const side = Math.sign(v[j] - v[j - 1]);
      if (!side || Math.sign(v[j] - v[j + 1]) !== side) continue;
      let lo = (j - 2) * STEP_H, hi = j * STEP_H;
      for (let k = 0; k < 24; k++) {
        const third = (hi - lo) / 3;
        if (side * height(lo + third) < side * height(hi - third)) lo += third; else hi -= third;
      }
      if (lo > 0 && lo < 24) out.push([lo, height(lo)]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }

  /* the stretches of the clock day, hours, with the sun above each limit */
  function spans(samples, height) {
    return Object.fromEntries(KINDS.map((k) => {
      const lim = LIMITS[k], out = [];
      let from = samples[0][1] > lim ? 0 : null;
      for (let j = 1; j < samples.length; j++) {
        const [p, a] = samples[j - 1], [q, b] = samples[j];
        if ((a > lim) === (b > lim)) continue;
        let lo = p, hi = q; // halved to the second: a straight line between samples is minutes out next to a high or low
        for (let n = 0; n < 10; n++) { const mid = (lo + hi) / 2; if ((height(mid) > lim) === (a > lim)) lo = mid; else hi = mid; }
        const h = (lo + hi) / 2;
        if (b > lim) from = h;
        else { out.push([from, h]); from = null; }
      }
      if (from !== null) out.push([from, 24]);
      return [k, out.filter(([a, b]) => b > a)];
    }));
  }

  function events(input, year) {
    let rows = input;
    if (!given(rows)) return [];
    if (typeof rows === 'string') try { rows = JSON.parse(rows); } catch { fail(`events is not JSON: ${input}`); }
    if (!Array.isArray(rows) || rows.length > EVENTS_MAX) fail(`events is a list of at most ${EVENTS_MAX}`);
    const inYear = (what, v) => { const ms = isoDay(what, v); if (!v.startsWith(`${year}-`)) fail(`${what} ${v} is not in ${year}`); return Math.round((ms - Date.UTC(year, 0, 1)) / DAY_MS); };
    const last = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS) - 1;
    return rows.map((e) => {
      if (!e?.label || typeof e.label !== 'string') fail(`events: each needs a label, got ${JSON.stringify(e)}`);
      const known = given(e.date) ? ['label', 'date', 'at'] : ['label', 'from', 'to', 'start', 'end'];
      const stray = Object.keys(e).find((k) => !known.includes(k));
      if (stray !== undefined) fail(`events: ${e.label} has no key "${stray}" here; it takes ${known.join(', ')}`);
      if (given(e.date)) {
        const day = inYear('events date', e.date);
        return { label: e.label, once: true, first: day, last: day, at: clock('events at', e.at), to: null };
      }
      const first = given(e.start) ? inYear('events start', e.start) : 0;
      const end = given(e.end) ? inYear('events end', e.end) : last;
      if (end < first) fail(`events: ${e.label} ends before it starts`);
      return { label: e.label, once: false, first, last: end, at: clock('events from', e.from), to: given(e.to) ? clock('events to', e.to) : null };
    });
  }

  function model(input = {}, now = new Date()) {
    const latitude = degrees('latitude', input.latitude, 90), longitude = degrees('longitude', input.longitude, 180);
    const fmt = formatter(input.zone);
    let today;
    if (given(input.date)) { isoDay('date', input.date); today = input.date; }
    else { const p = zoned(fmt, now); today = `${p.year}-${p.month}-${p.day}`; }
    if (given(input.year) && !/^(19|2[01])\d\d$/.test(input.year)) fail(`year is a year from 1900 to 2199, not "${input.year}"`);
    const year = given(input.year) ? +input.year : +today.slice(0, 4);
    const m = { latitude, longitude, zone: input.zone, year, days: [], today: null, name: input.name || '', note: input.note || '' };
    for (let i = 0, ms = Date.UTC(year, 0, 1); new Date(ms).getUTCFullYear() === year && i < 366; i++, ms += DAY_MS) {
      const date = new Date(ms).toISOString().slice(0, 10);
      /* the zone's offset at midday; on the day the clocks change, the new one */
      const offset_h = offsetHours(zoned(fmt, new Date(ms + DAY_MS / 2)).timeZoneName);
      const height = (h) => elevation(m, i, offset_h, h);
      m.days.push({ date, offset_h, above: spans(sampled(height), height) });
      if (date === today) m.today = i;
    }
    m.events = events(input.events, year);
    return m;
  }

  function kindAt(m, i, clock_h) {
    const h = elevation(m, i, m.days[i].offset_h, clock_h);
    return KINDS.find((k) => h > LIMITS[k]) ?? 'night';
  }

  function sunTimes(day) {
    const edge = (list, side) => {
      const v = list.map((s) => s[side]).filter((h) => (side ? h < 24 : h > 0));
      return v.length ? v[side ? v.length - 1 : 0] : null;
    };
    const lit = day.above.day, civil = day.above.civil;
    const daylight_h = lit.reduce((t, [a, b]) => t + b - a, 0);
    return { rise: edge(lit, 0), set: edge(lit, 1), dawn: edge(civil, 0), dusk: edge(civil, 1), daylight_h,
      sun: daylight_h === 0 ? 'down' : daylight_h === 24 ? 'up' : null };
  }

  const hhmm = (h) => { const t = Math.round(h * 60) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  const span = (h) => { const t = Math.round(h * 60); return `${Math.floor(t / 60)}\u00a0h\u00a0${t % 60}\u00a0min`; };
  const dayName = (date) => `${+date.slice(8)}\u00a0${MONTHS[+date.slice(5, 7) - 1]}`;

  function sunSentence(day) {
    const t = sunTimes(day);
    if (t.sun === 'up') return 'the sun does not set';
    if (t.sun === 'down') return `the sun does not rise${t.dawn === null || t.dusk === null ? '' : `; civil twilight ${hhmm(t.dawn)} to ${hhmm(t.dusk)}`}`;
    return [t.rise === null ? '' : `sunrise ${hhmm(t.rise)}`, t.set === null ? '' : `sunset ${hhmm(t.set)}`, `${span(t.daylight_h)} of daylight`].filter(Boolean).join(', ');
  }

  const describe = (m, i) => `${m.name ? `${m.name}, ` : ''}${dayName(m.days[i].date)}: ${sunSentence(m.days[i])}.`;

  function eventSummaries(m) {
    return m.events.map((e) => {
      if (e.once) return { ...e, text: `${e.label}, ${dayName(m.days[e.first].date)} at ${hhmm(e.at)}: ${WORDS[kindAt(m, e.first, e.at)]}.` };
      const counts = { day: 0, twilight: 0, night: 0 };
      for (let i = e.first; i <= e.last; i++) {
        const k = kindAt(m, i, e.at);
        counts[k === 'day' || k === 'night' ? k : 'twilight']++;
      }
      const total = e.last - e.first + 1;
      const said = [['day', 'in daylight'], ['twilight', 'in twilight'], ['night', 'in the dark']].filter(([k]) => counts[k]);
      const list = said.length === 1 ? [`${said[0][1]} on all ${total} days`] : said.map(([k, w], j) => `${w} on ${counts[k]}${j ? '' : ' days'}`);
      return { ...e, counts, text: `${e.label}, ${hhmm(e.at)}: ${list.join(', ')}.` };
    });
  }

  /* [day, from, to] where a stretch of light, or the dark between two, begins or ends from one day to the next
     (the tip of a polar summer), so its two edges can be closed with an upright. The clock is a circle here:
     a dusk that moves past midnight starts and ends nothing. */
  function tips(days, kind) {
    const round = (list) => (list.length > 1 && list[0][0] === 0 && list.at(-1)[1] === 24
      ? [...list.slice(1, -1), [list.at(-1)[0], list[0][1] + 24]] : list);
    const gaps = (list) => (list.length && !(list[0][0] === 0 && list[0][1] === 24)
      ? list.map(([, b], i) => { const next = list[(i + 1) % list.length][0]; return [b % 24, next > b % 24 ? next : next + 24]; }) : []);
    const meet = ([a, b], [c, e]) => [-24, 0, 24].some((k) => c + k < b && e + k > a);
    const out = [];
    for (const of of [(list) => list, gaps]) {
      const rows = days.map((day) => of(round(day.above[kind])));
      rows.forEach((row, i) => {
        for (const s of row) {
          const lone = [rows[i - 1], rows[i + 1]].some((next) => next && !next.some((o) => meet(s, o)));
          // a stretch that stops at 0 or 24 goes on at the other end of the clock
          if (lone && s[1] - s[0] < 6 && s[0] > 0 && s[1] !== 24) out.push([i, s[0], s[1]]);
        }
      });
    }
    return out;
  }

  /* the edges of one limit's spans, joined from day to day into runs of [day, hour]; a clock change shows as a step */
  function chains(days, kind) {
    const out = [];
    for (const side of [0, 1]) {
      let open = [];
      days.forEach((day, i) => {
        const next = [];
        for (const s of day.above[kind]) {
          const h = s[side];
          if (h <= 0 || h >= 24) continue;
          const j = open.findIndex((o) => Math.abs(o.at(-1)[1] - h) < 1.5);
          const chain = j < 0 ? [] : open.splice(j, 1)[0];
          if (j < 0) out.push(chain);
          chain.push([i, h]);
          next.push(chain);
        }
        open = next;
      });
    }
    return out;
  }

  const clockChanges = (m) => m.days.flatMap((d, i) => {
    const delta_h = i ? d.offset_h - m.days[i - 1].offset_h : 0;
    return delta_h ? [{ day: i, delta_h }] : [];
  });
  const changeText = (h) => `Clocks ${h > 0 ? '+' : '\u2212'}${Math.abs(h) < 1 ? `${Math.abs(h) * 60}\u00a0min` : `${Math.abs(h)}\u00a0h`}`;

  /* clock changes are named under the plot, at their date; one that would run into the last goes a row down */
  function clockLabels(m, g, fs, measure) {
    const ends = []; // each row's right edge
    return clockChanges(m).map((c) => {
      const text = changeText(c.delta_h), half = measure(text, 'clock') / 2;
      const x = Math.max(g.left + half, Math.min(g.left + g.span - half, g.left + (c.day / m.days.length) * g.span));
      let row = ends.findIndex((end) => end + 6 <= x - half);
      if (row < 0) row = ends.length;
      ends[row] = x + half;
      return { text, day: c.day, row, x, y: g.bottom + fs + 3 + row * (fs + 3) };
    });
  }

  /* Where every label on the plot goes, for one chosen day. g is the plot {left, span, top, bottom}, fs the font
     size, measure(text, kind) a width. Each label has places in order of preference and takes the first that is
     clear, or else the least bad. Events' names go first and prefer the same places on every day, so they move only
     when the chosen day's line reaches them; then the day's times fit round them. g.dark asks for each label's
     tone: whether the bands behind it are pale (day, civil), dark, or both. Boxes are [x0, y0, x1, y1]. */
  function layout(m, day, g, fs, measure) {
    const n = m.days.length;
    const X = (i) => g.left + (i / n) * g.span, Y = (h) => g.top + (h / 24) * (g.bottom - g.top);
    const hard = [], soft = []; // what a label must not cover, and what it had better not
    const block = (list, x0, y0, x1, y1) => list.push([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)]);

    for (const kind of KINDS) {
      const list = kind === 'day' ? hard : soft;
      for (const chain of chains(m.days, kind)) {
        chain.forEach(([i, h], k) => {
          const [pi, ph] = chain[k - 1] ?? [i, h];
          block(list, X(pi + 0.5), Y(ph) - 1, X(i + 0.5), Y(h) + 1);
        });
      }
      for (const [i, a, b] of tips(m.days, kind)) block(list, X(i + 0.5) - 1, Y(a), X(i + 0.5) + 1, Y(Math.min(b, 24)));
    }
    const chosen = X(day + 0.5), times = sunTimes(m.days[day]);
    block(hard, chosen - 3, g.top, chosen + 3, g.bottom);
    for (const h of [times.rise, times.set]) if (h !== null) block(hard, chosen - 4, Y(h) - 4, chosen + 4, Y(h) + 4);
    for (const e of m.events) {
      if (e.once) { block(hard, X(e.first + 0.5) - 6, Y(e.at) - 6, X(e.first + 0.5) + 6, Y(e.at) + 6); continue; }
      for (const h of [e.at, e.to]) if (h !== null) block(soft, X(e.first), Y(h) - 2, X(e.last + 1), Y(h) + 2);
    }

    const out = [];
    const tone = ([x0, y0, x1, y1]) => {
      const dayAt = (x) => Math.max(0, Math.min(n - 1, Math.floor(((x - g.left) / g.span) * n)));
      const hourAt = (y) => ((y - g.top) / (g.bottom - g.top)) * 24;
      const a = hourAt(y0 + 2), b = hourAt(y1 - 2);
      let inside = true, touches = false;
      for (let i = dayAt(x0 + 2), last = dayAt(x1 - 2); i <= last; i++) {
        inside &&= m.days[i].above.civil.some(([p, q]) => p <= a && q >= b);
        touches ||= m.days[i].above.civil.some(([p, q]) => p < b && q > a);
      }
      return inside ? 'pale' : touches ? 'mixed' : 'dark';
    };
    /* a place beside the chosen line moves with it, so it is worse than a fixed place that merely crosses an edge */
    const follows = ([x]) => (Math.abs(x - chosen) === 6 ? 20 : 0);
    const boxAt = (text, kind, [x, y, anchor]) => {
      const w = measure(text, kind), x0 = x - { start: 0, middle: w / 2, end: w }[anchor];
      return [x0 - 2, y - 0.8 * fs - 1, x0 + w + 2, y + 0.25 * fs + 1];
    };
    const hits = (list, b) => list.some((o) => b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]);
    function put(kind, text, places, extra = () => 0, farther = null) {
      let best, least = Infinity;
      const search = (list) => {
        for (let [x, y, anchor] of list) {
          const moving = kind === 'event' ? follows([x]) : 0;
          let box = boxAt(text, kind, [x, y, anchor]);
          const push = Math.max(0, g.left - box[0]) - Math.max(0, box[2] - g.left - g.span); // slid back inside the sides
          if (push) { x += push; box = boxAt(text, kind, [x, y, anchor]); }
          const outside = box[1] < g.top || box[3] > g.bottom;
          const behind = g.dark ? tone(box) : undefined;
          const cost = (outside ? 1000 : 0) + (hits(hard, box) ? 200 : 0) + (behind === 'mixed' ? 50 : 0) + (hits(soft, box) ? 10 : 0) + moving + extra(box);
          if (cost < least) { least = cost; best = { kind, text, x, y, anchor, box, tone: behind }; }
          if (!cost) break;
        }
      };
      search(places);
      /* the long list is made and searched only when every short place collides, needs a plate or is far off */
      if (farther && least >= 50) search(farther());
      hard.push(best.box);
      out.push(best);
    }
    /* a long name is cut to fit; the sentence under the plot has it whole */
    const fit = (text) => {
      if (measure(text, 'event') <= 0.45 * g.span) return text;
      let lo = 0, hi = text.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (measure(`${text.slice(0, mid).trimEnd()}\u2026`, 'event') <= 0.45 * g.span) lo = mid;
        else hi = mid - 1;
      }
      return `${text.slice(0, lo).trimEnd()}\u2026`;
    };
    for (const e of [...m.events].sort((a, b) => b.once - a.once)) {
      const y = Y(e.at), text = fit(e.label);
      if (!e.once) {
        const x0 = X(e.first), x1 = X(e.last + 1);
        const along = [[x0 + 8, 'start'], ...[0.25, 0.5, 0.75, 0.125, 0.375, 0.625, 0.875].map((t) => [x0 + (x1 - x0) * t, 'middle']),
          [x1 - 8, 'end'], [x0, 'end'], [x1, 'start'], [chosen - 6, 'end'], [chosen + 6, 'start']];
        put('event', text, [1.25, -0.5, 2.5, -1.8, 3.8, -3.1, 5.1, -4.4].flatMap((dy) => along.map(([x, a]) => [x, y + dy * fs, a])));
        continue;
      }
      const x = X(e.first + 0.5), near = x > g.left + g.span / 2 ? -1 : 1;
      /* a chosen line that runs through the diamond is where its tie starts, so the tie never crosses it */
      const tie = Math.abs(x - chosen) < 6 ? chosen : x;
      const nearest = ([x0, y0, x1, y1]) => [Math.max(x0, Math.min(x1, x)), Math.max(y0, Math.min(y1, y))];
      const gap = (box) => { const [px, py] = nearest(box); return Math.hypot(px - x, py - y); };
      const rows = [-1.2, 1.9, -2.2, 2.9, -3.2, 3.9];
      const places = [...[0, -0.7, 0.7, -1.4, 1.4, -2, 2, -2.6, 2.6, -3.2, 3.8].flatMap((dy) => [10, 24].flatMap((dx) => [near, -near].map((s) => [x + dx * s, y + (dy + 0.35) * fs, s > 0 ? 'start' : 'end']))),
        ...rows.map((dy) => [x, y + dy * fs, 'middle'])].sort((p, q) => gap(boxAt(text, 'event', p)) - gap(boxAt(text, 'event', q)));
      places.push(...[0.35, ...rows].flatMap((dy) => [[chosen - 6, y + dy * fs, 'end'], [chosen + 6, y + dy * fs, 'start']]));
      /* every spot within reach, the nearest first, for when none of those will do */
      const reach = () => {
        const all = [];
        for (let dx = -12; dx <= 12; dx += 0.5) for (let dy = -5; dy <= 7; dy += 0.25) all.push([x + dx * fs, y + dy * fs, 'middle']);
        return all.sort((p, q) => gap(boxAt(text, 'event', p)) - gap(boxAt(text, 'event', q)));
      };
      /* close to the diamond. Across the chosen day's line only when its own side has no room, and then with no tie */
      const across = (box) => (tie - chosen) * (nearest(box)[0] - chosen) < 0;
      put('event', text, places, (box) => {
        const far = gap(box) / fs;
        return (far > 4.4 ? 60 : 0) + (far > 1.8 && across(box) ? 40 : 0) + Math.max(0, far - 2) * 6;
      }, reach);
      const l = out.at(-1);
      if (gap(l.box) > 1.8 * fs && !across(l.box)) l.leader = [[tie, y], nearest(l.box)]; // a name away from its diamond is tied back to it
    }
    const lean = chosen > g.left + g.span - 48 ? -1 : 1;
    for (const [h, inward] of [[times.rise, 1], [times.set, -1]]) {
      if (h === null) continue;
      const places = [0.9, 0, 1.8, 2.8, -0.9, 4, -2, 5.4, -3.4].flatMap((dy) =>
        [lean, -lean].map((side) => [chosen + 8 * side, Y(h) + (dy * inward + 0.3) * fs, side > 0 ? 'start' : 'end']));
      /* a polar day of two hours has no room for both beside the line: farther along, where the day is wider */
      places.push(...[28, 56].flatMap((dx) => [0.9, -0.9, 0, 1.8, -2].flatMap((dy) =>
        [lean, -lean].map((side) => [chosen + dx * side, Y(h) + (dy * inward + 0.3) * fs, side > 0 ? 'start' : 'end']))));
      put('time', hhmm(h), places);
    }

    return out;
  }

  N.daylightYear = { model, kindAt, sunTimes, eventSummaries, describe, tips, clockChanges, clockLabels, layout };
  if (!globalThis.customElements) return;

  /* ---------- the element ---------- */

  const f1 = (v) => Math.round(v * 10) / 10;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* the room of the tallest of the texts this element will ever hold, at its width and font now */
  function reserve(el, texts) {
    el.style.minHeight = '';
    const probes = [...new Set(texts)].map((text) => { const p = el.cloneNode(false); p.textContent = text; return p; });
    el.after(...probes);
    const tallest = Math.max(...probes.map((p) => parseFloat(getComputedStyle(p).height))); // unrounded, and blind to a scaled ancestor
    for (const p of probes) p.remove();
    el.style.minHeight = `${Math.ceil(tallest)}px`;
  }
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const LABELS = { day: 'Day', civil: 'Civil twilight', nautical: 'Nautical', astronomical: 'Astronomical', night: 'Night' };
  const ATTRS = ['latitude', 'longitude', 'zone', 'year', 'date', 'events', 'name', 'note'];
  let uid = 0;

  class DaylightYear extends HTMLElement {
    static observedAttributes = ATTRS;

    connectedCallback() {
      this.abort = new AbortController();
      const { signal } = this.abort;
      this.id_ = `daylight-year-${++uid}`;
      this.resize = new ResizeObserver(() => { if (this.plot?.clientWidth !== this.width) this.draw(); });
      document.fonts?.ready.then(() => !signal.aborted && this.draw());
      document.fonts?.addEventListener('loadingdone', () => this.draw(), { signal }); // labels are measured
      this.offTheme = globalThis.atelier?.onTheme(() => this.draw());
      this.build();
    }

    disconnectedCallback() {
      this.abort.abort();
      this.resize.disconnect();
      this.offTheme?.();
    }

    attributeChangedCallback() {
      if (this.abort && this.isConnected) this.build(); // a detached one is built when it comes back
    }

    describe() { return this.m ? describe(this.m, this.day) : ''; }

    /* bad data leaves the element empty, never showing an old year */
    build() {
      const focused = this.plot?.matches(':focus');
      this.m = null;
      this.replaceChildren();
      const m = model(Object.fromEntries(ATTRS.map((a) => [a, this.getAttribute(a)])));
      this.m = m;
      this.rest = m.today ?? 0;
      const kept = m.days.findIndex((d) => d.date === this.chosen); // a day the reader chose outlives a rebuild
      this.day = kept < 0 ? this.rest : kept;
      this.summaries = eventSummaries(m);

      const head = make('div', 'daylight-year__head');
      this.when = make('p', 'daylight-year__when');
      this.sunline = make('p', 'daylight-year__sun');
      head.append(make('p', 'daylight-year__name', `${m.name ? `${m.name}, ` : ''}${m.year}`), this.when, this.sunline);

      const plot = this.plot = make('div', 'daylight-year__plot');
      plot.tabIndex = 0;
      plot.setAttribute('role', 'slider');
      plot.setAttribute('aria-label', `${m.name || 'Daylight'}, ${m.year}: choose a day`);
      plot.setAttribute('aria-valuemin', 1);
      plot.setAttribute('aria-valuemax', m.days.length);
      this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      this.svg.setAttribute('aria-hidden', 'true');
      plot.append(this.svg);
      plot.addEventListener('keydown', (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return; // the browser's own, such as Alt+Left for Back
        const to = { ArrowRight: this.day + 1, ArrowUp: this.day + 1, ArrowLeft: this.day - 1, ArrowDown: this.day - 1,
          PageUp: this.day + 30, PageDown: this.day - 30, Home: 0, End: m.days.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        this.choose(to);
      });
      const point = (e) => {
        const box = this.svg.getBoundingClientRect(); // screen pixels, so a scaled ancestor cancels out
        const x = ((e.clientX - box.left) / box.width) * this.width;
        this.choose(Math.floor(((x - this.left) / this.span) * m.days.length));
      };
      plot.addEventListener('pointermove', point);
      plot.addEventListener('pointerdown', point);
      plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && document.activeElement !== plot) this.choose(this.rest); });

      const key = make('ul', 'daylight-year__key');
      for (const k of ['day', ...KINDS.slice(1), 'night']) {
        const li = make('li'), swatch = make('span', `daylight-year__swatch daylight-year__swatch--${k}`);
        swatch.setAttribute('aria-hidden', 'true');
        li.append(swatch, LABELS[k]);
        key.append(li);
      }
      const list = make('ul', 'daylight-year__events');
      this.items = [];
      this.thens = this.summaries.map((e) => {
        const li = make('li', '', e.text), then = make('span');
        this.items.push(li);
        li.append(then);
        list.append(li);
        return then;
      });

      const caption = make('p', 'daylight-year__caption', [
        `Clock time in ${m.zone}${new Set(m.days.map((d) => d.offset_h)).size > 1 ? ', clock changes included' : ''}.`,
        'Level horizon; hills and cloud are not counted.', m.note,
      ].filter(Boolean).join(' '));

      this.append(head, plot, key, ...(this.summaries.length ? [list] : []), caption, this.table(m));
      this.width = undefined;
      this.resize.disconnect();
      this.resize.observe(plot);
      /* every text a chosen day can put in each place, so draw() can hold room for the tallest */
      this.texts = {
        when: m.days.map((_, i) => this.heading(i)),
        sun: m.days.map((_, i) => this.sentence(i)),
        items: this.summaries.map((e, j) => m.days.map((_, i) => e.text + this.then(j, i))),
      };
      this.draw();
      if (focused) plot.focus({ preventScroll: true });
    }

    heading(i) { return `${dayName(this.m.days[i].date)}${i === this.m.today ? ', today' : ''}`; }
    sentence(i) { const s = sunSentence(this.m.days[i]); return `${s[0].toUpperCase()}${s.slice(1)}.`; }
    /* each event's sentence ends with its light on the chosen day */
    then(j, i) {
      const e = this.m.events[j];
      return !e.once && i >= e.first && i <= e.last ? ` On ${dayName(this.m.days[i].date)}: ${WORDS[kindAt(this.m, i, e.at)]}.` : '';
    }

    table(m) {
      const cell = (h) => (h === null ? 'none' : hhmm(h));
      const rows = MONTHS.map((name, i) => {
        const t = sunTimes(m.days.find((d) => d.date === `${m.year}-${String(i + 1).padStart(2, '0')}-15`));
        const cells = [cell(t.dawn), cell(t.rise), cell(t.set), cell(t.dusk), span(t.daylight_h)];
        return `<tr><th scope="row">15 ${name}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
      });
      const hidden = make('div', 'daylight-year__table'); // a table ignores a 1px width, its wrapper does not
      hidden.innerHTML = `<table><caption>${esc(m.name || 'Daylight')}, ${m.year}: the middle of each month</caption>
        <thead><tr>${['Day', 'First light', 'Sunrise', 'Sunset', 'Last light', 'Daylight'].map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody></table>`;
      return hidden;
    }

    choose(i) {
      const to = Math.max(0, Math.min(this.m.days.length - 1, i));
      if (to === this.day) return;
      this.day = to;
      this.chosen = to === this.rest ? null : this.m.days[to].date;
      this.cursor();
    }

    /* the heading, the slider's value, the line on the plot and its labels, from one day */
    cursor() {
      const { m, day } = this, d = m.days[day];
      this.when.textContent = this.heading(day);
      this.sunline.textContent = this.sentence(day);
      let then = '';
      m.events.forEach((e, i) => {
        this.thens[i].textContent = this.then(i, day);
        if (day >= e.first && day <= e.last) then += ` ${e.label} at ${hhmm(e.at)}: ${WORDS[kindAt(m, day, e.at)]}.`;
      });
      this.plot.setAttribute('aria-valuenow', day + 1);
      this.plot.setAttribute('aria-valuetext', `${describe(m, day)}${then}`);
      const g = this.svg.querySelector('.daylight-year__cursor');
      if (!g) return;
      const x = this.X(day + 0.5), t = sunTimes(d);
      g.innerHTML = `<path class="daylight-year__halo" d="M${f1(x)} ${this.Y(0)}V${this.Y(24)}"/><path class="daylight-year__line" d="M${f1(x)} ${this.Y(0)}V${this.Y(24)}"/>${
        [t.rise, t.set].filter((h) => h !== null).map((h) => `<circle class="daylight-year__dot" cx="${f1(x)}" cy="${f1(this.Y(h))}" r="3.5"/>`).join('')}`;

      const tags = this.svg.querySelector('.daylight-year__tags');
      const CLASS = { time: 'daylight-year__time', event: 'daylight-year__label' };
      const measure = (text, kind) => {
        const key = `${kind} ${text}`;
        if (!this.widths.has(key)) {
          tags.innerHTML = `<text class="${CLASS[kind]}">${esc(text)}</text>`;
          this.widths.set(key, tags.firstChild.getComputedTextLength());
        }
        return this.widths.get(key);
      };
      const labels = layout(m, day, { ...this.plotBox, dark: this.hasAttribute('data-dark') }, this.fs, measure);
      if (m.today !== null) { // today's line stops short of any label on it
        const at = this.X(m.today + 0.5);
        let from = this.plotBox.top - 6, d = '';
        for (const [x0, y0, x1, y1] of labels.map((l) => l.box).sort((a, b) => a[1] - b[1])) {
          if (at <= x0 || at >= x1) continue;
          d += `M${f1(at)} ${f1(from)}V${f1(y0)}`;
          from = y1;
        }
        this.svg.querySelector('.daylight-year__today').setAttribute('d', `${d}M${f1(at)} ${f1(from)}V${this.plotBox.bottom}`);
      }
      tags.innerHTML = labels.map((l) => `${l.leader ? `<path class="daylight-year__halo" d="M${l.leader.map((p) => p.map(f1).join(' ')).join('L')}"/><path class="daylight-year__leader" d="M${l.leader.map((p) => p.map(f1).join(' ')).join('L')}"/>` : ''}${l.tone === 'mixed' ? `<rect class="daylight-year__chip" x="${f1(l.box[0])}" y="${f1(l.box[1])}" width="${f1(l.box[2] - l.box[0])}" height="${f1(l.box[3] - l.box[1])}"/>` : ''}<text class="${CLASS[l.kind]}"${l.tone ? ` data-tone="${l.tone}"` : ''} x="${f1(l.x)}" y="${f1(l.y)}" text-anchor="${l.anchor}">${esc(l.text)}</text>`).join('');
    }

    /* geometry at the plot's own CSS width, so a scaled ancestor changes nothing */
    draw() {
      const { m, plot, svg } = this;
      if (!m) return;
      const W = plot.clientWidth;
      this.width = W;
      if (!W) return;
      reserve(this.when, this.texts.when);
      reserve(this.sunline, this.texts.sun);
      this.items.forEach((li, i) => reserve(li, this.texts.items[i]));
      this.widths = new Map(); // text widths, good until the fonts or theme change
      /* night is always the darker end: on a dark theme that means the least ink, not the most */
      const rgb = globalThis.atelier && ((n) => globalThis.atelier.rgb(this, n).slice(0, 3).reduce((s, c, i) => s + c * [0.21, 0.72, 0.07][i], 0));
      this.toggleAttribute('data-dark', !!rgb && rgb('--ink') > rgb('--bg'));

      const narrow = W < 560;
      const H = Math.round(Math.max(300, Math.min(500, W * (narrow ? 0.95 : 0.5))));
      const top = 22, bottom = H - 24, left = 42;
      svg.innerHTML = Object.values(LABELS).map((t) => `<text class="daylight-year__axis">${t}</text>`).join('');
      const right = narrow ? 4 : Math.ceil(Math.max(...[...svg.children].map((t) => t.getComputedTextLength()))) + 18;
      const span = W - left - right, n = m.days.length;
      this.fs = parseFloat(getComputedStyle(svg.querySelector('.daylight-year__axis')).fontSize);
      const X = (i) => left + (i / n) * span, Y = (h) => top + (h / 24) * (bottom - top);
      Object.assign(this, { X, Y, left, span, plotBox: { left, span, top, bottom } });
      const changes = clockLabels(m, this.plotBox, this.fs, (text) => {
        svg.innerHTML = `<text class="daylight-year__clock">${esc(text)}</text>`;
        return svg.firstChild.getComputedTextLength();
      });
      const row = 16 * changes.reduce((rows, l) => Math.max(rows, l.row + 1), 0); // for the clock changes, under the frame

      const bands = KINDS.slice().reverse().map((k) => {
        let d = '';
        m.days.forEach((day, i) => {
          for (const [a, b] of day.above[k]) d += `M${f1(X(i))} ${f1(Y(a))}h${f1(Math.min(span / n + 0.5, left + span - X(i)))}V${f1(Y(b))}H${f1(X(i))}z`;
        });
        return `<path class="daylight-year__band daylight-year__band--${k}" d="${d}"/>`;
      }).join('');

      const lines = KINDS.map((k) => `<path class="daylight-year__edge daylight-year__edge--${k}" d="${
        chains(m.days, k).map((chain) => chain.map(([i, h], n) => `${n ? 'L' : 'M'}${f1(X(i + 0.5))} ${f1(Y(h))}`).join('')).join('')}${tips(m.days, k).flatMap(([i, a, b]) => (b > 24 ? [[i, a, 24], [i, 0, b - 24]] : [[i, a, b]]))
        .map(([i, a, b]) => `M${f1(X(i + 0.5))} ${f1(Y(a))}V${f1(Y(b))}`).join('')}"/>`).join('');

      const starts = MONTHS.map((_, i) => Math.round((Date.UTC(m.year, i, 1) - Date.UTC(m.year, 0, 1)) / DAY_MS));
      let grid = '', months = '';
      starts.forEach((s, i) => {
        if (i) grid += `M${f1(X(s))} ${bottom}v5`;
        const mid = (s + (starts[i + 1] ?? n)) / 2;
        months += `<text class="daylight-year__axis" x="${f1(X(mid))}" y="${H - 6 + row}" text-anchor="middle">${MONTHS[i].slice(0, span < 400 ? 1 : 3)}</text>`;
      });
      let hours = '';
      for (let h = 0; h <= 24; h += 3) {
        grid += `M${left - 5} ${f1(Y(h))}h5`;
        hours += `<text class="daylight-year__axis" x="${left - 8}" y="${f1(Y(h) + 4)}" text-anchor="end">${String(h).padStart(2, '0')}:00</text>`;
      }

      /* events: the start solid, the end dashed and hatched between; a one-off is a diamond */
      let marks = '';
      for (const e of m.events) {
        const x0 = X(e.first), x1 = X(e.last + 1), y = Y(e.at);
        if (e.once) {
          marks += `<path class="daylight-year__diamond" d="M${f1(X(e.first + 0.5))} ${f1(y - 6)}l6 6 -6 6 -6 -6z"/>`;
          continue;
        }
        if (e.to !== null) {
          const parts = e.to > e.at ? [[e.at, e.to]] : [[e.at, 24], [0, e.to]];
          for (const [a, b] of parts) marks += `<rect fill="url(#${this.id_}-hatch)" x="${f1(x0)}" y="${f1(Y(a))}" width="${f1(x1 - x0)}" height="${f1(Y(b) - Y(a))}"/>`;
          const end = `M${f1(x0)} ${f1(Y(e.to))}H${f1(x1)}`;
          marks += `<path class="daylight-year__halo" d="${end}"/><path class="daylight-year__event daylight-year__event--end" d="${end}"/>`;
        }
        const start = `M${f1(x0)} ${f1(y)}H${f1(x1)}`;
        marks += `<path class="daylight-year__halo" d="${start}"/><path class="daylight-year__event" d="${start}"/>`;
      }

      /* each band named beside the last day, on the evening side */
      let labels = '', named = 0;
      if (!narrow) {
        const last = m.days.at(-1).above, seen = [];
        const ends = KINDS.map((k) => last[k].length === 1 && last[k][0][1] < 24 ? last[k][0][1] : null);
        if (ends.every((h) => h !== null)) {
          const mids = [(last.day[0][0] + ends[0]) / 2, (ends[0] + ends[1]) / 2, (ends[1] + ends[2]) / 2, (ends[2] + ends[3]) / 2, (ends[3] + 24) / 2];
          ['day', ...KINDS.slice(1), 'night'].forEach((k, i) => {
            const want = Y(mids[i]), y = Math.max(want, (seen.at(-1) ?? -99) + 17);
            seen.push(y);
            labels += `<path class="daylight-year__leader" d="M${f1(left + span - 3)} ${f1(want)}H${f1(left + span + 4)}L${f1(left + span + 12)} ${f1(y)}"/>
              <text class="daylight-year__axis" x="${f1(left + span + 15)}" y="${f1(y + 4)}">${LABELS[k]}</text>`;
            named++;
          });
        }
      }
      this.toggleAttribute('data-named', named > 0);

      const today = m.today === null ? '' : `<path class="daylight-year__today" d="M${f1(X(m.today + 0.5))} ${top - 6}V${bottom}"/>
        <text class="daylight-year__axis" x="${f1(X(m.today + 0.5))}" y="${top - 7}" text-anchor="${m.today > n * 0.9 ? 'end' : m.today < n * 0.1 ? 'start' : 'middle'}">Today</text>`;

      svg.setAttribute('viewBox', `0 0 ${W} ${H + row}`);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H + row);
      svg.innerHTML = `<pattern id="${this.id_}-hatch" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><path class="daylight-year__hatch" d="M0 0V9"/></pattern>
        <rect class="daylight-year__band daylight-year__band--night" x="${left}" y="${top}" width="${f1(span)}" height="${bottom - top}"/>
        ${bands}${lines}${today}${marks}
        <rect class="daylight-year__frame" x="${left}" y="${top}" width="${f1(span)}" height="${bottom - top}"/>
        <path class="daylight-year__tick" d="${grid}"/>${hours}${months}${labels}
        <g class="daylight-year__clocks"></g><g class="daylight-year__cursor"></g><g class="daylight-year__tags"></g>`;
      const clock = svg.querySelector('.daylight-year__clocks');
      clock.innerHTML = changes.map((l) => `<path class="daylight-year__tick" d="M${f1(X(l.day))} ${bottom}v5"/><text class="daylight-year__clock" x="${f1(l.x)}" y="${f1(l.y)}" text-anchor="middle">${esc(l.text)}</text>`).join('');
      this.cursor();
    }
  }

  customElements.define('daylight-year', DaylightYear);
})();
