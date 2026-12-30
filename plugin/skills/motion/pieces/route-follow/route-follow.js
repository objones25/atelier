/* <route-follow progress="0.62" trail><svg><path data-route d="..."/><g data-subject>...</g></svg></route-follow>
   Puts the subject on the route by arc length, turned to the direction of travel. Draw the subject around 0,0,
   pointing right (+x), in the same coordinates as the route.
   progress (0..1) is data: a change eases there over --dur-4.
   duration (seconds for the whole route) is time: constant speed, settling after 5 s unless endless or pause-button.
   run, plan (JSON [[time, share], ...]), interval, time-unit, now: replays timed runs, a mark every interval.
   routeFollow.timeline({ run, plan, interval, now }) -> { now, interval, actual, plan, late }
   routeFollow.lateness(run, plan, now) -> time behind plan, negative ahead, null past where the plan ends
   routeFollow.describeRun(timeline, places, unit) -> the text twin
   routeFollow.table(points) -> { points, along, length }
   routeFollow.locate(table, distance) -> { x, y, heading_deg }
   routeFollow.lean(table, distance, { speed_mps, metres_per_unit, max_deg }) -> degrees, + turning clockwise
   routeFollow.describe(progress, [{ at, name }]) -> "62% of the way, between Reading and Newbury" */
(function (g) {
  const POINTS_MAX = 2000;
  const SETTLE_S = 5;
  const FRAME_STEP_MAX_S = 0.1;
  const LEAN_MAX_DEG = 35;
  const LEAN_SMOOTHING_S = 0.15;
  const GRAVITY_MPS2 = 9.81;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function table(points) {
    if (points.length < 2) throw new RangeError('route-follow: a route needs at least two points');
    const along = [0];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new RangeError(`route-follow: point ${i} is not finite`);
      if (i) along.push(along[i - 1] + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y));
    }
    const length = along[along.length - 1];
    if (!(length > 0)) throw new RangeError('route-follow: the route has no length');
    return { points, along, length };
  }

  function point({ points, along, length }, distance) {
    const d = clamp(distance, 0, length);
    let lo = 0, hi = along.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (along[mid] <= d) lo = mid; else hi = mid;
    }
    const step = along[hi] - along[lo];
    const k = step ? (d - along[lo]) / step : 1;
    return { x: points[lo].x + (points[hi].x - points[lo].x) * k, y: points[lo].y + (points[hi].y - points[lo].y) * k };
  }

  function locate(t, distance) {
    if (!Number.isFinite(distance)) throw new RangeError(`route-follow: distance ${distance} is not a number`);
    const d = clamp(distance, 0, t.length);
    const h = Math.min(2, t.length / 200);
    const a = point(t, d - h), b = point(t, d + h);
    return { ...point(t, d), heading_deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  }

  function lean(t, distance, { speed_mps, metres_per_unit, max_deg = LEAN_MAX_DEG }) {
    const h = t.length / 100;
    const d = clamp(distance, h, t.length - h);
    const a = point(t, d - h), b = point(t, d), c = point(t, d + h);
    const turn = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    const curvature_per_m = Math.atan2(Math.sin(turn), Math.cos(turn)) / (h * metres_per_unit);
    return clamp((Math.atan((speed_mps * speed_mps * curvature_per_m) / GRAVITY_MPS2) * 180) / Math.PI, -max_deg, max_deg);
  }

  function describe(progress, places) {
    const percent = Math.round(progress * 100);
    const here = places.find((p) => Math.abs(p.at - progress) < 0.005);
    const behind = places.filter((p) => p.at < progress).pop(), ahead = places.find((p) => p.at > progress);
    if (progress <= 0) return here ? `At the start, ${here.name}` : 'At the start';
    if (progress >= 1) return here ? `Arrived at ${here.name}` : 'Arrived';
    const where = here ? `, at ${here.name}` : behind && ahead ? `, between ${behind.name} and ${ahead.name}` : '';
    return `${percent}% of the way${where}`;
  }

  /* timed runs: a series is [[time, share of route], ...] */
  const CHECKPOINTS_MAX = 2000;
  const MARKS_MAX = 100;
  const EPS = 1e-9;
  const HOLD_LABELS_MAX = 4;
  const NBSP = '\u00a0';

  /* shares are read to 1e-9, so float error can't split a stop, miss the end or need a tolerance anywhere else */
  const round = (share) => Math.round(share * 1e9) / 1e9;

  function series(k, name) {
    const bad = (why) => { throw new RangeError(`route-follow: ${name} ${why}`); };
    if (!Array.isArray(k) || k.length < 2 || k.length > CHECKPOINTS_MAX) bad(`needs 2 to ${CHECKPOINTS_MAX} checkpoints [[time, share], ...]`);
    k.forEach((c, i) => {
      if (!Array.isArray(c) || c.length !== 2 || !c.every(Number.isFinite)) bad(`checkpoint ${i} is not [time, share]`);
      if (c[1] < 0 || c[1] > 1) bad(`share ${c[1]} is outside 0 to 1`);
      if (i && !(c[0] > k[i - 1][0])) bad(`times must strictly increase at checkpoint ${i}`);
      if (i && c[1] < k[i - 1][1]) bad(`shares must not go backwards at checkpoint ${i}`);
    });
    const read = k.map(([time, share]) => [time, round(share)]);
    if (read[0][1] !== 0) bad('must begin at share 0');
    return read;
  }

  function shareAt(k, time) {
    if (time <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (time < k[i][0]) return round(k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (time - k[i - 1][0])) / (k[i][0] - k[i - 1][0]));
    }
    return k[k.length - 1][1];
  }

  /* when the series first got to a share; everyone is at 0 to begin with, so there it is when it left */
  function reachedAt(k, share) {
    if (share <= 0) return k.findLast((c) => c[1] <= 0)[0];
    const i = k.findIndex((c) => c[1] >= share);
    const [t0, s0] = k[i - 1], [t1, s1] = k[i];
    return t0 + (t1 - t0) * clamp((share - s0) / (s1 - s0 || 1), 0, 1);
  }

  const finishes = (k) => k[k.length - 1][1] >= 1;

  /* the last moment the series is at a share */
  function leftAt(k, share) {
    const i = k.findLastIndex((c) => c[1] <= share);
    const [t0, s0] = k[i], [t1, s1] = k[i + 1] ?? k[i];
    return t0 + (t1 - t0) * clamp((share - s0) / (s1 - s0 || 1), 0, 1);
  }

  /* time units behind plan at `now`; negative is ahead. The plan is where the run is for a span of time, one moment
     while it moves and longer across a planned wait: past the span is behind, short of it ahead, inside it on plan.
     Reaching the plan's end share is arriving: the run is judged when it got there. Everyone is at 0 until they leave */
  function lateness(run, plan, now) {
    run = series(run, 'run');
    plan = series(plan, 'plan');
    if (!Number.isFinite(now)) throw new RangeError(`route-follow: now ${now} is not a time`);
    const share = shareAt(run, now), end = plan[plan.length - 1][1];
    if (share > end || !end) return null; // the plan says nothing about getting past its end, or a plan that never leaves
    const arrived = share >= end;
    const at = arrived ? reachedAt(run, end) : now;
    const first = share > 0 ? reachedAt(plan, share) : -Infinity;
    const last = arrived ? first : leftAt(plan, share);
    return at > last ? at - last : at < first ? at - first : 0;
  }

  function side(k, { t0, now, interval }) {
    const stops = [];
    for (let i = 1; i < k.length; i++) {
      const [from, share] = k[i - 1], to = Math.min(k[i][0], now);
      if (k[i][1] !== share || share >= 1 || from >= now) continue;
      const last = stops[stops.length - 1];
      if (last && last.share === share) last.to = to; else stops.push({ share, from, to });
    }
    const end = Math.min(now, finishes(k) ? reachedAt(k, 1) : k[k.length - 1][0]); // no marks after a plan that stops short
    const dots = [];
    for (let i = 0; i < MARKS_MAX; i++) {
      const time = t0 + i * interval;
      if (time > end + EPS) break;
      // a stop is one grown mark, not a pile of these
      if (time < k[0][0] || stops.some((s) => time >= s.from - EPS && time <= s.to + EPS)) continue;
      dots.push({ time, share: shareAt(k, time) });
    }
    return { k, share: shareAt(k, now), dots, stops };
  }

  function timeline({ run, plan, interval: asked, now }) {
    run = series(run, 'run');
    plan &&= series(plan, 'plan');
    if (!(Number.isFinite(asked) && asked > 0)) throw new RangeError(`route-follow: interval ${asked} must be a positive number`);
    const t0 = Math.min(run[0][0], plan ? plan[0][0] : Infinity);
    const at = now ?? run[run.length - 1][0];
    if (!(Number.isFinite(at) && at >= t0)) throw new RangeError(`route-follow: now ${at} is not a time at or after ${t0}`);
    // past its last checkpoint a run is only known if it has arrived; a plan may simply end short of the route
    if (at > run[run.length - 1][0] && !finishes(run)) throw new RangeError(`route-follow: run stops at ${run[run.length - 1][0]}, before now (${at}) and before the end`);
    const marks = Math.floor((at - t0) / asked + EPS) + 1;
    const interval = marks > MARKS_MAX ? asked * Math.ceil((at - t0) / ((MARKS_MAX - 1) * asked)) : asked;
    const when = { t0, now: at, interval };
    return { t0, now: at, asked, interval, actual: side(run, when), plan: plan ? side(plan, when) : null, late: plan ? lateness(run, plan, at) : null };
  }

  /* whole numbers stay whole; the rest keep three significant figures, so no small amount rounds to nothing */
  function figures(n) {
    if (!n) return '0';
    return n.toFixed(clamp(2 - Math.floor(Math.log10(Math.abs(n))), 1, 12)).replace(/\.?0+$/, '');
  }
  const amount = (n, unit) => `${figures(n)}${unit ? NBSP + unit : ''}`;
  /* "on plan" only for arithmetic noise, never for a difference the data holds */
  const lateWords = (late, unit, interval) => (Math.abs(late) <= interval * 1e-6 ? 'on plan' : `${amount(Math.abs(late), unit)} ${late > 0 ? 'behind' : 'ahead of'} plan`);
  const sentence = (s) => s[0].toUpperCase() + s.slice(1);
  const notArrived = (share) => (share < 1 ? Math.min(share, 0.99) : share);
  const longestFirst = (stops) => [...stops].sort((a, b) => b.to - b.from - (a.to - a.from));
  const more = (n) => `${n} more ${n === 1 ? 'stop' : 'stops'}`;

  function describeRun(m, places, unit) {
    const where = (share) => places.find((p) => Math.abs(p.at - share) < 0.005)?.name ?? `${Math.round(notArrived(share) * 100)}% of the way`;
    const long = (stop) => amount(stop.to - stop.from, unit);
    const list = (ranked) => {
      const named = ranked.slice(0, HOLD_LABELS_MAX).map((s) => `${long(s)} at ${where(s.share)}`);
      return (ranked.length > HOLD_LABELS_MAX ? [...named, `and ${more(ranked.length - HOLD_LABELS_MAX)}`] : named).join(', ');
    };
    const ranked = longestFirst(m.actual.stops);
    let stops = 'No stops';
    if (ranked.length === 1) stops = `Longest stop ${long(ranked[0])}, at ${where(ranked[0].share)}`;
    if (ranked.length > 1) stops = `Longest stops: ${list(ranked)}`;
    // where the drawing counts some of the plan's stops, the words name the others it has
    const planned = m.plan?.stops ?? [];
    const planStops = planned.length > HOLD_LABELS_MAX ? `Plan stops: ${list(longestFirst(planned))}` : '';
    const every = `Marks every ${amount(m.interval, unit)}${m.interval === m.asked ? '' : `, not ${amount(m.asked, unit)}, to keep to ${MARKS_MAX} a run`}`;
    let late = '';
    if (m.late !== null) late = sentence(lateWords(m.late, unit, m.interval));
    else if (m.plan) late = `The plan ends at ${where(m.plan.k.at(-1)[1])}, so lateness isn't known here`;
    return [`At ${amount(m.now, unit)}: ${describe(notArrived(m.actual.share), places)}`, late, stops, planStops, every]
      .filter(Boolean).join('. ') + '.';
  }

  /* CSS px, turned into the drawing's units so marks stay legible however small it is shown */
  const LANE_PX = 10;
  const DOT_PX = 3;
  const HOLD_PX = 8;
  const HOLD_LENGTH_PX = 34; // well past a waiting marker and its ring from the first moment
  const HOLD_GROW_PX = 4;
  const HOLD_GROW_MAX = 5;
  const HOLD_DONE_PX = 12; // a finished hold, at its shortest: still twice an interval mark
  const HOLD_DONE_GROW_PX = 6;
  const MARKER_PX = 7;
  const HALO_PX = 3.5;
  const BRACKET_PX = 14;
  const FONT_PX = 12;
  /* a label this close to its mark needs no leader; farther ones are tried with one */
  const NEAR_PX = 10;
  const NEAR_GAPS_PX = [3, 6, 9];
  const LEADER_GAPS_PX = [16, 26, 40, 56];
  const ANGLES_DEG = [0, 30, -30, 60, -60, 85, -85];
  const PLACE_GAP_PX = 6;
  const LEADER_SAMPLES = 24;
  const LANE_POINTS_MAX = 300;

  /* long while the marker sits on it, shrinking as the marker moves `away`, so it never jumps. A finished hold is no
     longer than its share of the run's time, so the bars together never claim more stopping than there was */
  function holdLength(stop, held, away, interval, u) {
    const steps = clamp(held / interval, 0, HOLD_GROW_MAX);
    const done = Math.max(HOLD_DONE_PX * u, Math.min((HOLD_DONE_PX + HOLD_DONE_GROW_PX * steps) * u, held * stop.per));
    return Math.max(done, (HOLD_LENGTH_PX + HOLD_GROW_PX * steps) * u - away);
  }

  /* rectangles are { x, y, width, height } */
  const around = (p, hw, hh = hw) => ({ x: p.x - hw, y: p.y - hh, width: 2 * hw, height: 2 * hh });
  const hits = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const apart = (a, b) => Math.hypot(Math.max(0, b.x - a.x - a.width, a.x - b.x - b.width), Math.max(0, b.y - a.y - a.height, a.y - b.y - b.height));
  const nearest = (r, p) => ({ x: clamp(p.x, r.x, r.x + r.width), y: clamp(p.y, r.y, r.y + r.height) });
  const centre = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

  /* a spot for a w by h label beside `mark`, on the side (nx, ny) points to (or either, with `both`). Right next to the
     mark if it can be, otherwise farther off with a leader back to it; null if neither */
  function placeLabel({ mark, w, h, nx, ny, both, leader = true }, taken, bounds, u) {
    const c = centre(mark);
    for (const withLeader of leader ? [false, true] : [false]) {
      for (const gap of withLeader ? [...NEAR_GAPS_PX, ...LEADER_GAPS_PX] : NEAR_GAPS_PX) {
        for (const side of both ? [1, -1] : [1]) for (const deg of ANGLES_DEG) {
          const a = (deg * Math.PI) / 180;
          const dx = side * (nx * Math.cos(a) - ny * Math.sin(a)), dy = side * (nx * Math.sin(a) + ny * Math.cos(a));
          const x = clamp(c.x + dx * (mark.width / 2 + w / 2 + gap * u), bounds.x + w / 2, bounds.x + bounds.width - w / 2);
          const y = clamp(c.y + dy * (mark.height / 2 + h / 2 + gap * u), bounds.y + h / 2, bounds.y + bounds.height - h / 2);
          const box = around({ x, y }, w / 2, h / 2);
          if (taken.some((t) => hits(box, t))) continue;
          const own = apart(box, mark);
          // far off, or with another mark closer than its own, it needs a line saying whose it is
          const unclear = leader && (own > NEAR_PX * u || taken.some((t) => t.kind === 'mark' && t !== mark && apart(box, t) < own));
          if (!unclear) return { x, y, box, leader: null };
          if (!withLeader) continue;
          const to = nearest(box, c), from = nearest(mark, to);
          const crosses = Array.from({ length: LEADER_SAMPLES - 1 }, (_, i) => (i + 1) / LEADER_SAMPLES)
            .some((k) => taken.some((t) => t !== mark && t.kind !== 'lane' && hits(around({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }, u / 2), t)));
          if (!crosses) return { x, y, box, leader: { x1: from.x, y1: from.y, x2: to.x, y2: to.y } };
        }
      }
    }
    return null;
  }

  /* everything a timed run draws, in the route's units: u of them to a CSS px, `measure` gives a label's width */
  function layoutRuns(t, m, { u, box, places, unit, measure }) {
    const at = (share, off) => {
      const p = locate(t, share * t.length), r = (p.heading_deg * Math.PI) / 180;
      return { x: p.x - Math.sin(r) * off, y: p.y + Math.cos(r) * off, nx: -Math.sin(r), ny: Math.cos(r), heading_deg: p.heading_deg };
    };
    const line = (from, to, off) => {
      const n = clamp(Math.ceil((Math.abs(to - from) * t.length) / (4 * u)), 1, LANE_POINTS_MAX);
      return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, off));
    };
    const taken = [];
    const occupy = (rect, kind) => { const r = { ...rect, kind }; taken.push(r); return r; };

    // left of travel is the plan's lane, right the actual run's; alone, it runs on the route
    const sides = (m.plan ? ['plan', 'actual'] : ['actual']).map((name) => ({ name, data: m[name], off: m.plan ? (name === 'plan' ? -1 : 1) * LANE_PX * u : 0, outward: name === 'plan' ? -1 : 1 }));
    for (const s of sides) {
      s.lane = line(0, 1, s.off);
      s.lane.forEach((p) => occupy(around(p, u), 'lane'));
    }
    for (const s of sides) {
      s.dots = s.data.dots.map(({ time, share }) => {
        const p = at(share, s.off);
        occupy(around(p, DOT_PX * u), 'mark');
        return { time, x: p.x, y: p.y };
      });
      // a hold is a lozenge along the lane, so it can't be read as a second marker
      const { k } = s.data, trip = (finishes(k) ? Math.min(m.now, reachedAt(k, 1)) : m.now) - k[0][0];
      s.stops = s.data.stops.map((stop) => {
        const p = at(stop.share, s.off), r = (p.heading_deg * Math.PI) / 180;
        const per = t.length / trip, away = Math.abs(s.data.share - stop.share) * t.length;
        const length = holdLength({ per }, stop.to - stop.from, away, m.interval, u), height = HOLD_PX * u;
        const mark = occupy(around(p, (Math.abs(Math.cos(r)) * length + Math.abs(Math.sin(r)) * height) / 2, (Math.abs(Math.sin(r)) * length + Math.abs(Math.cos(r)) * height) / 2), 'mark');
        return { ...stop, p, length, height, mark, per, lane: t.length };
      });
      s.marker = at(s.data.share, s.off);
      s.markerMark = occupy(around(s.marker, MARKER_PX * u), 'mark');
    }
    const marks = taken.filter((r) => r.kind === 'mark');
    const gap = m.late !== null && Math.abs(m.plan.share - m.actual.share) * t.length > u;
    const off = -(LANE_PX + BRACKET_PX) * u;
    if (gap) line(m.plan.share, m.actual.share, off).forEach((p) => occupy(around(p, 2 * u), 'lane'));
    // padded, so a label never reads as part of a place name
    places.forEach((r) => occupy({ x: r.x - PLACE_GAP_PX * u, y: r.y, width: r.width + 2 * PLACE_GAP_PX * u, height: r.height }, 'text'));

    const notes = [];
    const place = (words, spot) => {
      const placed = placeLabel({ ...spot, w: measure(words) + 4 * u, h: FONT_PX * 1.3 * u }, taken, box, u);
      if (!placed) return null;
      occupy(placed.box, 'text');
      return { words, ...placed };
    };
    // with two lanes a label keeps to its own lane's side, or it would read as the other run's
    const beside = (s, p) => ({ nx: p.nx * s.outward, ny: p.ny * s.outward, both: !m.plan });
    // the actual run's holds first: they are what the reader came for
    for (const s of [...sides].reverse()) {
      // the longest few are labelled and the rest counted, or many stops bury the drawing in words
      const ranked = longestFirst(s.stops);
      for (const stop of ranked.slice(0, HOLD_LABELS_MAX)) {
        const words = `held ${amount(stop.to - stop.from, unit)}`;
        stop.label = place(words, { mark: stop.mark, ...beside(s, stop.p) });
        if (!stop.label) notes.push(m.plan ? `${s.name} ${words}` : words);
      }
      if (ranked.length > HOLD_LABELS_MAX) notes.push(`${m.plan ? `${s.name}: ` : ''}and ${more(ranked.length - HOLD_LABELS_MAX)}`);
    }
    let late = null;
    if (m.late !== null) {
      // anywhere along the bracket will do, the middle first; the bracket says what it measures, so no leader
      for (const k of [0.5, 0.25, 0.75, 0, 1]) {
        const p = at(m.plan.share + (m.actual.share - m.plan.share) * k, gap ? off : -LANE_PX * u);
        late = place(lateWords(m.late, unit, m.interval), { mark: around(p, 0), nx: -p.nx, ny: -p.ny, both: true, leader: false });
        if (late) break;
      }
      if (!late) notes.push(lateWords(m.late, unit, m.interval));
    }
    // a name without room is simply not drawn: the key under the drawing has it
    for (const s of [...sides].reverse()) s.nameLabel = m.plan ? place(s.name, { mark: s.markerMark, ...beside(s, s.marker), leader: false }) : null;

    return { at, line, sides, gap, off, late, marks, notes, places };
  }

  g.routeFollow = { table, locate, lean, describe, lateness, timeline, describeRun, layoutRuns };
  if (!g.customElements) return;

  /* our design values: the runs move for MOVE_S, then the gap is drawn */
  const MOVE_S = 3.5;
  const BRACKET_S = 0.3;
  const PLAY_S = MOVE_S + BRACKET_S;
  const RIDE_PX = 17; // a name this far from its marker while it moves

  // seven significant figures: a viewBox may be a few units wide
  const exact = (n) => Number(n.toPrecision(7));

  const svgEl = (parent, tag, cls, attrs = {}) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    el.setAttribute('class', `route-follow__${cls}`);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  };

  /* points evenly along a shape, `count(length)` steps of them; asking for the length is slow, so once */
  function sample(route, count) {
    const length = route.getTotalLength(), n = clamp(Math.ceil(count(length)), 2, POINTS_MAX);
    return Array.from({ length: n + 1 }, (_, i) => route.getPointAtLength((length * i) / n));
  }

  class RouteFollow extends HTMLElement {
    static observedAttributes = ['progress', 'duration', 'paused', 'pause-button', 'endless', 'run', 'plan', 'interval', 'time-unit', 'now'];

    num(name, fallback) {
      const raw = this.getAttribute(name);
      if (raw === null) return fallback;
      const n = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(n)) throw new TypeError(`<route-follow> ${name}="${raw}" is not a number`);
      return n;
    }

    get progress() { return this.at ?? 0; }
    set progress(p) { this.setAttribute('progress', p); }
    get paused() { return this.hasAttribute('paused'); }
    set paused(on) { this.toggleAttribute('paused', !!on); }
    get timed() { return this.hasAttribute('duration'); }
    get motionless() {
      // a theme with no motion zeroes its durations
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      this.release();
      // a copy of a drawn element arrives with the original's drawing in it
      const own = [this.words, this.button, this.trail];
      for (const el of this.querySelectorAll('.route-follow__runs, .route-follow__row, .route-follow__sr, .route-follow__pause, .route-follow__trail')) if (!own.includes(el)) el.remove();
      this.route = this.querySelector('svg [data-route]');
      if (!this.route) throw new TypeError('<route-follow> needs an <svg> with a [data-route] shape');
      this.subject = this.querySelector('[data-subject]');
      this.table = table(sample(this.route, (length) => length / 2));
      if (this.hasAttribute('trail') && !this.trail) {
        this.trail = this.route.cloneNode(false);
        this.trail.removeAttribute('id');
        this.trail.removeAttribute('data-route');
        this.trail.setAttribute('class', 'route-follow__trail');
        this.route.after(this.trail);
      }
      this.fine = null;
      this.addWords();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      motion.addEventListener('change', () => this.reset(), { signal });
      document.addEventListener('visibilitychange', () => this.sync(), { signal });
      for (const type of ['pointerenter', 'pointermove']) this.addEventListener(type, () => { this.ran_s = 0; this.sync(); }, { signal });
      this.offTheme = g.atelier?.onTheme(() => this.reset());
      this.io = new IntersectionObserver((entries) => { this.visible = entries.at(-1).isIntersecting; this.sync(); });
      this.io.observe(this);
      this.ran_s = 0;
      this.reset();
    }

    /* inside a hidden drawing the page already says where things are */
    addWords() {
      if (this.words || this.closest('[aria-hidden="true"]')) return;
      this.words = Object.assign(document.createElement('span'), { className: 'route-follow__sr' });
      this.append(this.words);
    }

    disconnectedCallback() { this.release(); }

    release() {
      this.stop();
      this.abort?.abort();
      this.io?.disconnect();
      this.offTheme?.();
      this.ro?.disconnect();
      this.ro = null;
      this.hidden_watch?.disconnect();
      this.clearRuns();
      this.abort = null;
      this.visible = false;
    }

    attributeChangedCallback(name) {
      if (!this.abort) return;
      if (name === 'progress' && !this.timed) return this.ease();
      if (name === 'paused') {
        this.ran_s = 0;
        if (!this.paused && this.at >= 1) this.place(0); // play after arriving starts again
        return this.sync();
      }
      this.reset();
    }

    /* the state at rest: where the data says, or for a timed run where it had got to, or its end if it may not move */
    reset() {
      this.stop();
      if (this.hasAttribute('run')) {
        if (!this.ro) this.watchRuns(this.abort.signal);
        this.drawRuns();
        return this.sync();
      }
      if (this.row) this.clearRuns(); // `run` was taken away
      const here = this.at ?? 0;
      if (!this.timed) this.place(this.num('progress', here));
      else this.place(this.motionless ? this.num('progress', 1) : this.at ?? this.num('progress', 0));
      this.sync();
    }

    /* moves there now, without easing */
    place(progress, dt_s) {
      this.at = clamp(progress, 0, 1);
      if (!this.table) return;
      const d = this.at * this.table.length;
      const { x, y, heading_deg } = locate(this.table, d);
      this.subject?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${heading_deg.toFixed(2)})`);
      if (this.hasAttribute('bank') && this.subject) {
        const target = lean(this.table, d, { speed_mps: this.num('bank', 0), metres_per_unit: this.num('metres-per-unit', 1), max_deg: this.num('bank-max', LEAN_MAX_DEG) });
        this.lean_deg = dt_s ? this.lean_deg + (target - this.lean_deg) * (1 - Math.exp(-dt_s / LEAN_SMOOTHING_S)) : target;
        this.subject.style.setProperty('--route-follow-bank', `${this.lean_deg.toFixed(1)}deg`);
      }
      if (this.trail) {
        const length = this.route.getTotalLength();
        this.trail.style.strokeDasharray = `${this.at * length} ${length + 1}`;
        this.trail.style.visibility = this.at ? '' : 'hidden'; // a round cap would leave a dot
      }
      if (this.words) this.words.textContent = this.describe();
    }

    places() {
      return [...this.querySelectorAll('[data-at][data-place]')].map((el) => ({ at: Number(el.dataset.at), name: el.dataset.place })).sort((a, b) => a.at - b.at);
    }

    describe() {
      return this.hasAttribute('run') ? describeRun(this.model(), this.places(), this.unit) : describe(this.progress, this.places());
    }

    get unit() { return this.getAttribute('time-unit') ?? ''; }

    model() {
      const read = (name) => {
        const raw = this.getAttribute(name);
        if (raw === null) return undefined;
        try { return JSON.parse(raw); } catch (e) { throw new RangeError(`<route-follow> ${name} is not JSON: ${e.message}`); }
      };
      return timeline({ run: read('run'), plan: read('plan'), interval: this.num('interval', undefined), now: this.num('now', undefined) });
    }

    watchRuns(signal) {
      const clash = ['progress', 'duration', 'trail', 'bank'].filter((a) => this.hasAttribute(a));
      if (clash.length || this.subject) throw new TypeError(`<route-follow run> draws its own markers: remove ${[...clash, this.subject && '[data-subject]'].filter(Boolean).join(', ')}`);
      if ((this.route.getAttribute('d')?.match(/m/gi)?.length ?? 0) > 1) throw new RangeError('<route-follow run> needs one unbroken path: marks would land in the gaps between subpaths');
      const svg = this.rootSvg();
      if (!svg.viewBox.baseVal?.width) throw new TypeError('<route-follow run> needs a viewBox on the <svg>');
      this.played_s ??= 0;
      let width;
      this.ro = new ResizeObserver(() => { if (this.clientWidth !== width) { width = this.clientWidth; this.reset(); } });
      this.ro.observe(this);
      // the button and the words come and go with aria-hidden on the element or around it
      this.hidden_watch = new MutationObserver(() => { this.addWords(); this.reset(); });
      for (let n = this; n; n = n.parentElement) this.hidden_watch.observe(n, { attributeFilter: ['aria-hidden'] });
      // labels are measured, so measure again once the theme's font has arrived
      document.fonts.addEventListener('loadingdone', () => this.reset(), { signal });
      // paper gets the finished picture, also if printing's own resize redraws it
      addEventListener('beforeprint', () => { this.printing = true; this.frame(PLAY_S); }, { signal });
      addEventListener('afterprint', () => { this.printing = false; this.frame(this.motionless ? PLAY_S : this.played_s); }, { signal });
    }

    rootSvg() {
      let svg = this.route.ownerSVGElement;
      while (svg.ownerSVGElement) svg = svg.ownerSVGElement;
      return svg;
    }

    clearRuns() {
      this.eraseRuns();
      if (!this.row) return;
      this.row.remove();
      this.row = this.button = null;
    }

    /* takes the drawing away but leaves the row and its button, so a redraw doesn't drop keyboard focus */
    eraseRuns() {
      this.layer?.remove();
      this.layer = this.shown = null;
      this.row?.firstChild.replaceChildren();
      const was = this.route?.getAttribute('data-route-follow-hid');
      if (was == null) return;
      this.route.style.visibility = was;
      this.route.removeAttribute('data-route-follow-hid');
    }

    /* builds everything at its final place, so labels are laid out once and only revealed by frame() */
    drawRuns() {
      this.eraseRuns();
      if (this.words) this.words.textContent = '';
      let m;
      try { m = this.model(); } catch (e) { this.clearRuns(); throw e; } // no button over nothing
      if (this.words) this.words.textContent = describeRun(m, this.places(), this.unit);
      const svg = this.rootSvg(), view = svg.viewBox.baseVal;
      const css = getComputedStyle(svg), width_px = parseFloat(css.width), height_px = parseFloat(css.height);
      if (!(this.clientWidth > 0 && width_px > 0 && height_px > 0)) return; // not shown yet; the ResizeObserver calls again
      const layer = this.layer = svgEl(svg, 'g', 'runs', { 'aria-hidden': 'true' });
      // getCTM holds the drawing's own transforms and viewBox, never the page's, so a scale(0) ancestor changes nothing
      const here = layer.getCTM();
      if (!here) return this.eraseRuns(); // allowed for a drawing that isn't rendered
      const size = Math.sqrt(Math.abs(here.a * here.d - here.b * here.c)); // px per unit
      const u = 1 / size;
      // everything is drawn in the outer svg's units, so a transform on or around the route changes no size
      // getCTM stops at the parent of a nested svg, so carry on from there
      const toView = (el) => (el === svg || el.ownerSVGElement === svg ? el.getCTM() : toView(el.ownerSVGElement.parentNode).multiply(el.getCTM()));
      const toRoot = (el) => here.inverse().multiply(toView(el));
      const moved = (matrix, x, y) => new DOMPoint(x, y).matrixTransform(matrix);
      // labels stay in what is shown: under preserveAspectRatio slice that is less than the viewBox
      const low = moved(here.inverse(), 0, 0), high = moved(here.inverse(), width_px, height_px);
      const x = Math.max(view.x, low.x), y = Math.max(view.y, low.y);
      const box = { x, y, width: Math.min(view.x + view.width, high.x) - x, height: Math.min(view.y + view.height, high.y) - y };
      const routeToRoot = toRoot(this.route);
      // as fine as it is drawn: a route's own units say nothing about how long that is
      const px = Math.max(Math.hypot(routeToRoot.a, routeToRoot.b), Math.hypot(routeToRoot.c, routeToRoot.d)) * size;
      const want = clamp(Math.ceil((this.table.length * px) / 2), 2, POINTS_MAX);
      if (!(this.fine?.length > want)) this.fine = this.table.points.length > want ? this.table.points : sample(this.route, () => want);
      const route = table(this.fine.map((p) => moved(routeToRoot, p.x, p.y)));
      if (!this.route.hasAttribute('data-route-follow-hid')) this.route.setAttribute('data-route-follow-hid', this.route.style.visibility);
      this.route.style.visibility = 'hidden';
      const d = (points) => points.map((p, i) => `${i ? 'L' : 'M'}${exact(p.x)} ${exact(p.y)}`).join('');
      const text = (words) => {
        const el = svgEl(layer, 'text', 'label', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'stroke-width': 3 * u });
        el.style.fontSize = `${FONT_PX * u}px`;
        el.textContent = words;
        return el;
      };
      const probe = text('');
      const measure = (words) => { probe.textContent = words; return probe.getComputedTextLength(); };
      const places = [...svg.querySelectorAll('[data-at]')].filter((el) => el.getBBox).map((el) => {
        const b = el.getBBox(), matrix = toRoot(el);
        const corners = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => moved(matrix, x, y));
        const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
        return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
      });
      const plot = layoutRuns(route, m, { u, box, places, unit: this.unit, measure });
      probe.remove();

      const { sides, at, line, off } = plot;
      for (const s of sides) svgEl(layer, 'path', 'lane', { d: d(s.lane), 'stroke-width': u });
      for (const s of sides) {
        s.dots = s.dots.map((dot) => ({ ...dot, el: svgEl(layer, 'circle', `dot route-follow__${s.name}`, { cx: dot.x, cy: dot.y, r: DOT_PX * u, 'stroke-width': 1.25 * u }) }));
        for (const stop of s.stops) {
          stop.el = svgEl(layer, 'rect', `stop route-follow__${s.name}`, { y: stop.p.y - stop.height / 2, height: stop.height, rx: stop.height / 4, 'stroke-width': 1.5 * u, transform: `rotate(${exact(stop.p.heading_deg)} ${exact(stop.p.x)} ${exact(stop.p.y)})` });
        }
      }
      const bracket = plot.gap ? svgEl(layer, 'path', 'bracket', { 'stroke-width': 1.5 * u }) : null;
      // a ring of the background, so a marker waiting on its hold doesn't merge into it
      for (const s of sides) s.halo = svgEl(layer, 'circle', 'halo', { r: (MARKER_PX + HALO_PX) * u });
      for (const s of sides) s.circle = svgEl(layer, 'circle', `marker route-follow__${s.name}`, { r: MARKER_PX * u, 'stroke-width': 2 * u });
      /* a label and its leader are shown and hidden together */
      const draw = (label) => {
        if (!label) return null;
        const g = svgEl(layer, 'g', 'callout');
        if (label.leader) svgEl(g, 'path', 'leader', { d: `M${label.leader.x1} ${label.leader.y1}L${label.leader.x2} ${label.leader.y2}`, 'stroke-width': u });
        const el = text(label.words);
        el.setAttribute('x', exact(label.x));
        el.setAttribute('y', exact(label.y));
        g.append(el);
        return { g, el, x: label.x, y: label.y, width: label.box.width, height: label.box.height };
      };
      for (const s of sides) {
        for (const stop of s.stops) stop.text = draw(stop.label);
        s.tag = draw(s.nameLabel);
      }
      const late = draw(plot.late);

      if (!this.row) {
        this.row = Object.assign(document.createElement('p'), { className: 'route-follow__row' });
        this.row.append(Object.assign(document.createElement('span'), { className: 'route-follow__key' }));
        this.append(this.row);
      }
      const key = this.row.firstChild;
      key.setAttribute('aria-hidden', 'true');
      if (m.plan) for (const s of [...sides].reverse()) key.append(Object.assign(document.createElement('span'), { className: `route-follow__swatch route-follow__swatch--${s.name}`, textContent: s.name }));
      const clock = document.createElement('span');
      key.append(clock);
      if (plot.notes.length) key.append(Object.assign(document.createElement('span'), { textContent: plot.notes.join(' · ') }));
      this.shown = { m, sides, places, clock, late, bracket, bracketAt: (k) => line(m.plan.share, m.plan.share + (m.actual.share - m.plan.share) * k, off), at, d, u };
      this.frame(this.motionless ? PLAY_S : this.played_s);
    }

    /* the picture `s` seconds into the play: data time advances linearly, never eased */
    frame(s) {
      if (!this.shown) return;
      const { m, sides, places, clock, late, bracket, bracketAt, at, d, u } = this.shown;
      if (this.printing) s = PLAY_S;
      const done = s >= MOVE_S;
      const time = done ? m.now : m.t0 + ((m.now - m.t0) * s) / MOVE_S;
      const shown = (el, on) => { if (el) el.style.visibility = on ? '' : 'hidden'; };
      // while it counts, coarse enough that digits don't flicker: whole numbers unless the whole run is only a few
      const step = Math.min(1, 10 ** Math.floor(Math.log10((m.now - m.t0) / 50 || 1)));
      const count = (n) => amount(done ? n : Math.floor(n / step) * step, this.unit);
      clock.textContent = `at ${count(time)}`;
      // what a name riding beside its marker must not cross
      const solid = [...places, ...sides.flatMap((side) => side.stops).filter((stop) => stop.text && time > stop.from).map((stop) => around(stop.text, stop.text.width / 2, stop.text.height / 2))];
      for (const side of sides) {
        const p = at(shareAt(side.data.k, time), side.off);
        for (const el of [side.halo, side.circle]) {
          el.setAttribute('cx', exact(p.x));
          el.setAttribute('cy', exact(p.y));
        }
        for (const dot of side.dots) shown(dot.el, dot.time <= time + EPS);
        let waiting = false;
        for (const stop of side.stops) {
          const held = Math.min(time, stop.to) - stop.from;
          shown(stop.el, held > 0);
          shown(stop.text?.g, held > 0);
          const away = Math.abs(shareAt(side.data.k, time) - stop.share) * stop.lane;
          const length = holdLength(stop, Math.max(0, held), away, m.interval, u);
          stop.el.setAttribute('x', stop.p.x - length / 2);
          stop.el.setAttribute('width', length);
          if (stop.text) stop.text.el.textContent = `held ${count(Math.max(0, held))}`;
          waiting ||= !!stop.text && held > 0 && time <= stop.to;
        }
        // names ride beside their marker, then move to the spot found for them; at a hold its label is there instead
        if (!side.tag) continue;
        const { g: tag, x, y, width, height } = side.tag;
        const ride = { x: p.x + p.nx * side.outward * RIDE_PX * u, y: p.y + p.ny * side.outward * RIDE_PX * u };
        shown(tag, done || (!waiting && !solid.some((r) => hits(around(ride, width / 2, height / 2), r))));
        tag.style.translate = done ? '' : `${ride.x - x}px ${ride.y - y}px`;
      }
      const k = clamp((s - MOVE_S) / BRACKET_S, 0, 1);
      if (late) late.g.style.opacity = k;
      shown(late?.g, k > 0);
      if (bracket) {
        const points = bracketAt(k);
        const tick = (p) => `M${p.x - p.nx * 5 * u} ${p.y - p.ny * 5 * u}L${p.x + p.nx * 5 * u} ${p.y + p.ny * 5 * u}`;
        bracket.setAttribute('d', d(points) + tick(points[0]) + tick(points[points.length - 1]));
        shown(bracket, k > 0);
      }
    }

    syncRuns() {
      const playing = () => this.visible && !document.hidden && !this.paused && !this.motionless && this.played_s < PLAY_S && this.shown;
      const label = () => {
        if (this.motionless || !this.row || this.closest('[aria-hidden="true"]')) { this.button?.remove(); this.button = null; return; }
        if (!this.button) {
          this.button = Object.assign(document.createElement('button'), { type: 'button', className: 'route-follow__pause' });
          this.button.addEventListener('click', () => {
            if (this.hasAttribute('pause-button') && this.played_s < PLAY_S) { this.paused = !this.paused; return; }
            this.played_s = 0;
            this.paused = false;
            this.frame(0);
            this.sync();
          });
          this.row.append(this.button);
        }
        const words = !this.hasAttribute('pause-button') || this.played_s >= PLAY_S ? 'Replay' : this.paused ? 'Play motion' : 'Pause motion';
        if (this.button.textContent !== words) this.button.textContent = words;
      };
      label();
      if (this.motionless) this.frame(PLAY_S);
      if (!playing()) return this.stop();
      if (this.raf) return;
      let last_ms;
      const tick = (now_ms) => {
        this.played_s += Math.min((now_ms - (last_ms ?? now_ms)) / 1000, FRAME_STEP_MAX_S);
        last_ms = now_ms;
        this.frame(this.played_s);
        this.raf = playing() ? requestAnimationFrame(tick) : 0;
        if (!this.raf) label();
      };
      this.raf = requestAnimationFrame(tick);
    }

    ease() {
      this.stop();
      const to = clamp(this.num('progress', 0), 0, 1), from = this.at;
      const raw = getComputedStyle(this).getPropertyValue('--dur-4');
      const duration_ms = this.motionless ? 0 : parseFloat(raw) * (/ms\s*$/.test(raw) ? 1 : 1000) || 0;
      if (!duration_ms || !this.visible || document.hidden) return this.place(to);
      let start_ms, last_ms;
      const tick = (now_ms) => {
        start_ms ??= now_ms;
        const k = Math.min(1, (now_ms - start_ms) / duration_ms);
        this.place(from + (to - from) * k * k * (3 - 2 * k), (now_ms - (last_ms ?? now_ms)) / 1000);
        last_ms = now_ms;
        this.raf = k < 1 ? requestAnimationFrame(tick) : 0;
      };
      this.raf = requestAnimationFrame(tick);
    }

    control() {
      const wanted = this.abort && this.timed && this.hasAttribute('pause-button') && !this.motionless;
      if (!wanted) { this.button?.remove(); this.button = null; return; }
      if (!this.button) {
        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.className = 'route-follow__pause';
        this.button.addEventListener('click', () => {
          if (this.ran_out) { this.ran_out = false; this.place(0); this.paused = false; this.sync(); }
          else this.paused = !this.paused;
        });
        this.append(this.button);
      }
      const label = this.paused || this.ran_out ? 'Play motion' : 'Pause motion';
      if (this.button.textContent !== label) this.button.textContent = label;
    }

    sync() {
      if (!this.abort) return;
      if (this.hasAttribute('run')) return this.syncRuns();
      if (!this.timed) return this.control();
      this.ran_out = this.at >= 1 && !this.hasAttribute('loop') && !this.motionless;
      this.control();
      const endless = this.hasAttribute('endless') || this.hasAttribute('pause-button');
      const run = this.visible && !document.hidden && !this.paused && !this.ran_out && !this.motionless && (endless || this.ran_s < SETTLE_S);
      if (!run) return this.stop();
      if (this.raf) return;
      const duration_s = this.num('duration');
      if (!(duration_s > 0)) throw new RangeError(`<route-follow> duration="${this.getAttribute('duration')}" must be a positive number of seconds`);
      let last_ms;
      const tick = (now_ms) => {
        const dt_s = Math.min((now_ms - (last_ms ?? now_ms)) / 1000, FRAME_STEP_MAX_S);
        last_ms = now_ms;
        this.ran_s += dt_s;
        let next = this.at + dt_s / duration_s;
        if (this.hasAttribute('loop') && next >= 1) next %= 1;
        this.place(next, dt_s);
        this.raf = requestAnimationFrame(tick);
        if ((this.at >= 1 && !this.hasAttribute('loop')) || (!endless && this.ran_s >= SETTLE_S)) this.sync();
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  customElements.define('route-follow', RouteFollow);
})(globalThis);
