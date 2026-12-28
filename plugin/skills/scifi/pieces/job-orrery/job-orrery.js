/* <job-orrery>: scheduled jobs as a clockwork orrery. One turn of an arm is one period of its job, and the job
   fires when its ball passes the striker at the front of the dial. A job that fires while another still runs is a
   collision: the only meeting that counts is the one at the striker.
   Needs atelier.js, creature-geom.js, machine-geom.js and creature-base.js (../../../creatures/assets/), loaded first.
   Every dimension and timing here is a design value.

     el.data = { as_of: '2026-12-27T01:00:00Z', jobs: [{ id, label, period_s, next_at, duration_s, last: 'ok'|'failed'|'late'|'never' }] };
     attributes: time-zone (IANA), stale-after (seconds, 180), now (ISO: run the clock from this instant)

   atelierCreature.orrery holds the pure parts: read, angle, armAngle, runs, collisions, windPlan, gearPairs, ... */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, cross, norm } = C.v;

  const WINDOW_s = 86400, JOBS_MAX = 8, RUN_MIN_s = 1, STALE_s = 180, STOPS_MAX = 3;
  const DIP_s = 0.3, RUN_s = 6.7, STOP_s = 1, BACK_s = 1, LATE_deg = 14;
  const STATES = ['ok', 'failed', 'late', 'never'];
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* ---- time and data ---- */

  const ISO = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/;
  /* an offset is required: a bare local time happens twice, or not at all, when the clocks change */
  function parseTime(text, what = 'a time') {
    const m = typeof text === 'string' && ISO.exec(text);
    const [y, mo, d, h, mi, s] = m ? m.slice(1).map((n) => Number(n ?? 0)) : [];
    const ms = m ? Date.parse(text) : NaN;
    if (Number.isNaN(ms) || d < 1 || d > new Date(Date.UTC(y, mo, 0)).getUTCDate() || h > 23 || mi > 59 || s > 59) {
      throw new RangeError(`${what} is an ISO 8601 time with Z or an offset, not ${JSON.stringify(text)}`);
    }
    return ms;
  }

  /* checks { as_of, jobs } and returns it in milliseconds; null when there is nothing to show */
  function read(data) {
    if (data === null || data === undefined) return null;
    const { as_of, jobs } = data;
    if (!Array.isArray(jobs)) throw new RangeError('job-orrery: data.jobs is an array');
    if (!jobs.length) return null;
    if (jobs.length > JOBS_MAX) throw new RangeError(`job-orrery: at most ${JOBS_MAX} jobs, not ${jobs.length}: past that the balls stop being separable`);
    const ids = new Set();
    return {
      as_of_ms: parseTime(as_of, 'job-orrery: as_of'),
      jobs: jobs.map((job, i) => {
        const { id, label, period_s, next_at, duration_s, last } = job ?? {};
        const bad = (what) => { throw new RangeError(`job-orrery: job ${typeof id === 'string' && id ? `"${id}"` : i}: ${what}`); };
        if (typeof id !== 'string' || !id) bad('id is a non-empty string');
        if (ids.has(id)) bad('this id is used twice');
        ids.add(id);
        if (typeof label !== 'string' || !label) bad('label is a non-empty string');
        if (!(Number.isFinite(period_s) && period_s > 0)) bad(`period_s is a number above 0, not ${period_s}`);
        if (!(Number.isFinite(duration_s) && duration_s >= 0)) bad(`duration_s is a number of 0 or more, not ${duration_s}`);
        if (!STATES.includes(last)) bad(`last is one of ${STATES.join(', ')}, not ${last}`);
        return { id, label, period_s, duration_s, last, next_ms: parseTime(next_at, `job-orrery: job "${id}": next_at`), ring: period_s < WINDOW_s / RUN_s };
      }),
    };
  }

  /* degrees clockwise from the striker */
  const angle = (next_ms, now_ms, period_s) => mod(360 * (1 - (next_ms - now_ms) / 1000 / period_s), 360);
  /* overdue: held, and left out of every forecast */
  const overdue = (job, now_ms) => job.last === 'late' && job.next_ms <= now_ms;
  /* an overdue job is pinned just past the striker: its arm says nothing about time */
  const armAngle = (job, at_ms, now_ms = at_ms) => (overdue(job, now_ms) ? LATE_deg : angle(job.next_ms, at_ms, job.period_s));

  const nextFiring = (job, now_ms) => (job.next_ms >= now_ms ? job.next_ms
    : job.next_ms + Math.ceil((now_ms - job.next_ms) / (job.period_s * 1000)) * job.period_s * 1000);

  /* the runs of one ball job that touch [from, from + window), the one still going included */
  function runs(job, from_ms, window_s = WINDOW_s) {
    if (job.ring || overdue(job, from_ms)) return [];
    const period = job.period_s * 1000, long = Math.max(job.duration_s, RUN_MIN_s) * 1000, end = from_ms + window_s * 1000;
    const first = nextFiring(job, from_ms), out = [];
    let at = first - period < job.next_ms && job.last === 'never' ? first : first - period;
    for (let i = 0; at < end && i < 100; i++, at += period) if (at + long > from_ms) out.push({ from_ms: at, to_ms: at + long });
    return out;
  }

  /* every stretch in the window where two runs cross, earliest first */
  function crossings(jobs, now_ms) {
    const all = jobs.flatMap((job) => runs(job, now_ms).map((r) => ({ ...r, id: job.id })));
    const pairs = [];
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
      const from_ms = Math.max(a.from_ms, b.from_ms), to_ms = Math.min(a.to_ms, b.to_ms);
      if (a.id !== b.id && to_ms > from_ms && to_ms > now_ms) pairs.push({ from_ms, to_ms, ids: [a.id, b.id] });
    }));
    return pairs.sort((a, b) => a.from_ms - b.from_ms);
  }

  /* spells in the window during which two or more jobs run: each begins with one firing under another's run */
  function collisions(jobs, now_ms) {
    const out = [];
    for (const p of crossings(jobs, now_ms)) {
      const last = out.at(-1);
      if (last && p.from_ms < last.to_ms) { last.to_ms = Math.max(last.to_ms, p.to_ms); last.ids.push(...p.ids); } else out.push(p);
    }
    for (const s of out) s.ids = jobs.map((j) => j.id).filter((id) => s.ids.includes(id));
    return out;
  }

  const stale = (as_of_ms, now_ms, after_s = STALE_s) => (now_ms - as_of_ms) / 1000 > after_s;

  /* ---- the wind forward ---- */

  /* the crank dips, then time runs the window at one steady rate, resting STOP_s under the striker at each
     collision, then the arms run back. A rest is added to the length, so the rate never rises */
  function windPlan(stops_s) {
    const stops = stops_s.filter((s) => s >= 0 && s <= WINDOW_s).sort((a, b) => a - b).slice(0, STOPS_MAX);
    const rate = WINDOW_s / RUN_s, run_end = DIP_s + RUN_s + stops.length * STOP_s, total_s = run_end + BACK_s;
    return {
      total_s, stops,
      at(t_s) {
        if (t_s < DIP_s) return { phase: 'dip', offset_s: 0, u: Math.max(0, t_s) / DIP_s };
        if (t_s >= total_s - 1e-9) return { phase: 'done', offset_s: 0 };
        if (t_s >= run_end - 1e-9) return { phase: 'back', offset_s: WINDOW_s, u: clamp((t_s - run_end) / BACK_s, 0, 1) };
        let run = t_s - DIP_s;
        for (const [i, at] of stops.entries()) {
          const reached = at / rate + i * STOP_s;
          if (run < reached) return { phase: 'run', offset_s: (run - i * STOP_s) * rate };
          if (run < reached + STOP_s) return { phase: 'run', offset_s: at, stop: i, u: (run - reached) / STOP_s };
        }
        return { phase: 'run', offset_s: Math.min(WINDOW_s, (run - stops.length * STOP_s) * rate) };
      },
    };
  }

  /* ---- gears ---- */

  const TEETH = { wheel: 16, pinion: 8, sum: 72, layers: 3 };
  /* Each arm's sleeve can carry a wheel under the dial, driven by a pinion on one arbor that turns once in
     arbor_s: wheel / pinion = period / arbor_s. An arm whose ratio has no whole teeth within 1% gets no gear */
  function gearPairs(periods) {
    if (!periods.length) return { arbor_s: WINDOW_s, pairs: [] };
    const arbor_s = Math.sqrt(Math.min(...periods) * Math.max(...periods)), fits = [];
    periods.forEach((period, arm) => {
      const ratio = period / arbor_s;
      let best = null;
      for (let pinion = TEETH.pinion; pinion <= TEETH.sum - TEETH.wheel; pinion++) {
        const wheel = Math.round(ratio * pinion), off = Math.abs(wheel / pinion / ratio - 1);
        if (wheel >= TEETH.wheel && wheel + pinion <= TEETH.sum && off < 0.01 && (!best || off < best.off)) best = { arm, wheel, pinion, off };
      }
      if (best) fits.push(best);
    });
    const n = Math.min(TEETH.layers, fits.length);
    return { arbor_s, pairs: Array.from({ length: n }, (_, k) => fits[Math.round(k * (fits.length - 1) / Math.max(1, n - 1))]) };
  }

  /* the pinion's turn that puts a gap where the wheel has a tooth; phi is the azimuth from wheel to pinion */
  const meshAngle = (wheel_rad, wheel, pinion, phi) => phi + Math.PI - Math.PI / pinion + (phi - wheel_rad) * wheel / pinion;

  /* ---- letter tags ---- */

  /* centres for square tags of side `size` near `points` in a W x H box, none on another */
  function placeTags(points, size, W, H) {
    const half = size / 2, taken = [];
    const free = (x, y) => taken.every(([a, b]) => Math.abs(x - a) >= size || Math.abs(y - b) >= size);
    return points.map(([px, py]) => {
      let spot = [clamp(px, half, W - half), clamp(py, half, H - half)];
      search: for (let ring = 0; ring <= JOBS_MAX; ring++) {
        for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
          const x = clamp(px + dx * ring * size, half, W - half), y = clamp(py + dy * ring * size, half, H - half);
          if (free(x, y)) { spot = [x, y]; break search; }
        }
      }
      taken.push(spot);
      return spot;
    });
  }

  /* ---- words ---- */

  function span(s) {
    if (s < 60) return `${Math.round(s)} s`;
    let m = Math.round(s / 60);
    const parts = [];
    for (const [unit, size] of [['d', 1440], ['h', 60], ['min', 1]]) {
      const n = Math.floor(m / size);
      if (n) parts.push(`${n} ${unit}`);
      m -= n * size;
    }
    return parts.slice(0, 2).join(' ');
  }

  const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const formats = new Map();
  /* the time alone today, with the weekday within a week, with the date too from there on */
  function clockText(ms, time_zone, near_ms = ms) {
    const key = time_zone ?? '';
    if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat('en-GB', { timeZone: time_zone, weekday: 'short', year: 'numeric', month: '2-digit', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' }));
    const parts = (t) => Object.fromEntries(formats.get(key).formatToParts(t).map((p) => [p.type, p.value]));
    const day = (p) => Date.UTC(p.year, p.month - 1, p.day) / 864e5, wall = (p) => `${day(p)} ${p.hour}:${p.minute}`;
    const a = parts(ms), days = Math.abs(day(a) - day(parts(near_ms)));
    let time = `${a.hour}:${a.minute}`;
    /* a wall time that happens twice as the clocks go back says which one it is */
    if ([-3600e3, -1800e3, 1800e3, 3600e3].some((d) => wall(parts(ms + d)) === wall(a))) time += ` ${a.timeZoneName}`;
    if (!days) return time;
    return days < 7 ? `${a.weekday} ${time}` : `${a.weekday} ${Number(a.day)}\u00a0${MONTHS[a.month - 1]} ${time}`;
  }

  const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
  function describe(data, now_ms, { time_zone, stale: old = false } = {}) {
    if (!data) return 'No data.';
    const { jobs, as_of_ms } = data, at = old ? as_of_ms : now_ms, clock = (ms) => clockText(ms, time_zone, at);
    const out = [`${jobs.length} scheduled ${jobs.length > 1 ? 'jobs' : 'job'}.`];
    if (old) out.unshift(`Stale: last reading ${clockText(as_of_ms, time_zone, now_ms)}.`);
    const next = jobs.filter((j) => !overdue(j, at)).map((j) => [nextFiring(j, at) - at, j]).sort((a, b) => a[0] - b[0])[0];
    /* a countdown from an old reading would read as one from now */
    if (next) out.push(old ? `Then next: ${next[1].label} at ${clock(at + next[0])}.` : `Next: ${next[1].label} ${next[0] < 60e3 ? 'due now' : `in ${span(next[0] / 1000)}`}.`);
    const hits = collisions(jobs, at), label = (id) => jobs.find((j) => j.id === id).label;
    if (hits.length) {
      const [h] = hits, more = hits.length > 1 ? `, then ${hits.length - 1} more` : '';
      const names = list(h.ids.map(label)), long = span((h.to_ms - h.from_ms) / 1000);
      /* three or more may only be a chain, never all running together */
      out.push(h.ids.length > 2 ? `Two or more of ${names} run at once for ${long} from ${clock(h.from_ms)}${more}.` : `${names} overlap at ${clock(h.from_ms)} for ${long}${more}.`);
    } else out.push('No overlaps in the next 24 h.');
    for (const j of jobs) {
      if (j.last === 'failed') out.push(`${j.label} failed on its last run.`);
      if (j.last === 'late') out.push(overdue(j, at) ? `${j.label} is late, due ${clock(j.next_ms)}.` : `${j.label} ran late.`);
      if (j.last === 'never') out.push(`${j.label} has never run.`);
    }
    const rings = jobs.filter((j) => j.ring).map((j) => j.label);
    if (rings.length) out.push(`${list(rings)} ${rings.length > 1 ? 'run' : 'runs'} too often for an arm and ${rings.length > 1 ? 'are' : 'is'} not checked for overlaps.`);
    out.push('Only a meeting at the striker is a collision.');
    return out.join(' ');
  }

  /* ---- the instrument ---- */

  const STRIKER = 25 * RAD; /* azimuth of the striker, from the viewer toward screen right */
  const HAMMER = STRIKER + 11 * RAD; /* runs lie clockwise of the striker, so a hammer standing this side hides none */
  const DIAL_y = 0.56, SUN_y = 1.74, HUB_y = 0.7, RISE = 0.16, ARBOR_r = 0.4, ARBOR_at = -48 * RAD;
  const VIEW = { yaw: 0, pitch: 20, at: [0, 0.87, 0], span: [2.34, 2.1], radius: 1.25 };
  const polar = (r, az, y) => [r * Math.sin(az), y, r * Math.cos(az)];

  /* copies a part into the frame, turned `az` about the vertical and moved to `at`: parts are built once */
  function stamp(mesh, part, az = 0, at = [0, 0, 0]) {
    const base = mesh.v.length / 10, v = part.v, c = Math.cos(az), s = Math.sin(az), out = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      out.push(v[i] * c + v[i + 2] * s + at[0], v[i + 1] + at[1], v[i + 2] * c - v[i] * s + at[2],
        v[i + 3] * c + v[i + 5] * s, v[i + 4], v[i + 5] * c - v[i + 3] * s, v[i + 6], v[i + 7], v[i + 8], v[i + 9]);
    }
    for (const n of part.i) mesh.i.push(n + base);
  }

  const CACHE = new Map();
  function part(key, build) {
    let p = CACHE.get(key);
    if (!p) {
      if (CACHE.size > 300) CACHE.clear();
      p = C.createMesh();
      build(p);
      CACHE.set(key, p);
    }
    return p;
  }

  const drum = (mesh, r, y0, y1, material, segments = 20, at) => C.lathe(mesh, [[0, y0], [r, y0, 1], [r, y1, 1], [0, y1]], { segments, material, at });
  const chain = (mesh, points, r, material) => points.slice(1).forEach((p, i) => C.bar(mesh, points[i], p, r, material));

  /* a turned ball, its strokes on lines of latitude about a tilted axis so that turning shows */
  function sphere(mesh, at, r, { tilt = 0.45, around = 18, down = 12, material = C.METAL } = {}) {
    const base = mesh.v.length / 10, c = Math.cos(tilt), s = Math.sin(tilt);
    for (let j = 0; j <= down; j++) {
      const lat = j / down * Math.PI - Math.PI / 2;
      for (let k = 0; k <= around; k++) {
        const lon = k / around * TAU, x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
        const n = [x, y * c - z * s, z * c + y * s];
        mesh.v.push(at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r, n[0], n[1], n[2], lon * r, lat * r, r, material);
      }
    }
    const row = around + 1;
    for (let j = 0; j < down; j++) for (let k = 0; k < around; k++) {
      const a = base + j * row + k;
      mesh.i.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }

  /* a failed job: the ball is an open wire cage */
  function cage(mesh, at, r) {
    const N = 14, w = Math.max(0.006, r * 0.09);
    const hoop = (point) => chain(mesh, Array.from({ length: N + 1 }, (_, i) => add(at, scale(point(i / N * TAU), r))), w, C.METAL);
    for (const turn of [0, 60, 120]) hoop((t) => [Math.cos(t) * Math.sin(turn * RAD), Math.sin(t), Math.cos(t) * Math.cos(turn * RAD)]);
    hoop((t) => [Math.sin(t), 0, Math.cos(t)]);
  }

  /* a ball not yet turned true: flat facets, hatched each its own way, and the stub the lathe held it by */
  function rough(mesh, at, r) {
    const around = 9, down = 5, lean = C.row(around * down, { jitter: 0.9, seed: 5 });
    const point = (j, k) => {
      const lat = j / down * Math.PI - Math.PI / 2, lon = (k + (j % 2) / 2) / around * TAU, out = j % down ? 1.04 : 1;
      return add(at, scale([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)], r * out));
    };
    for (let j = 0; j < down; j++) for (let k = 0; k < around; k++) {
      const corners = [point(j, k), point(j, k + 1), point(j + 1, k + 1), point(j + 1, k)], base = mesh.v.length / 10;
      const n = norm(cross(sub(corners[2], corners[0]), sub(corners[3], corners[1]))), turn = ((lean[j * around + k] * around * down) % 1) * Math.PI;
      const e = norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), f = cross(n, e);
      for (const q of corners) {
        const d = sub(q, corners[0]), u = C.v.dot(d, e), v = C.v.dot(d, f);
        mesh.v.push(...q, ...n, u * Math.cos(turn) + v * Math.sin(turn), v * Math.cos(turn) - u * Math.sin(turn), r, C.METAL);
      }
      mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    drum(mesh, r * 0.26, r * 0.9, r * 1.5, C.METAL, 8, at);
  }

  /* a flat sector of the dial, from azimuth a0 round to a1 */
  function sector(mesh, r0, r1, y, a0, a1, material) {
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.12)), base = mesh.v.length / 10;
    for (let k = 0; k <= n; k++) {
      const a = a0 + (a1 - a0) * k / n;
      for (const r of [r0, r1]) mesh.v.push(...polar(r, a, y), 0, 1, 0, a * r, r, 0.03, material);
    }
    for (let k = 0; k < n; k++) {
      const a = base + k * 2;
      mesh.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }

  /* A fixed wheel facing the viewer. Its state is its outline: failed is snapped, with the piece fallen;
     never run is a blank with no teeth cut and no bore; late has a cotter through it */
  function fixedRing(mesh, at, R, teeth, last, picked) {
    const thick = picked ? 0.034 : 0.022, depth = 0.03;
    const on = (r, a, dx = 0, dy = 0) => add(at, [Math.sin(a) * r + dx, Math.cos(a) * r + dy, 0]);
    const band = (a0, a1, dx = 0, dy = 0) => {
      const n = Math.max(2, Math.ceil((a1 - a0) / 0.3)), steps = Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n);
      const flat = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
      C.prism(mesh, [...steps.map((a) => flat(R, a)), ...steps.reverse().map((a) => flat(R - thick, a))], depth, { at: add(at, [dx, dy, 0]) });
    };
    if (last === 'never') C.lathe(mesh, [[0, -depth / 2], [R, -depth / 2, 1], [R, depth / 2, 1], [0, depth / 2]], { axis: 'z', at, segments: 24 });
    else {
      const gone = last === 'failed' ? [1.6, 3.5] : null;
      if (gone) { band(gone[1], gone[0] + TAU); band(gone[0] + 0.3, gone[1] - 0.3, 0.05, -0.05); }
      else { band(0, Math.PI); band(Math.PI, TAU); }
      for (let t = 0; t < teeth; t++) {
        const a = t / teeth * TAU;
        if (!gone || a < gone[0] || a > gone[1]) C.bar(mesh, on(R - 0.004, a), on(R + 0.026, a), Math.min(0.012, R * 1.4 / teeth));
      }
    }
    if (last === 'late') { /* a cotter right through the wheel, a head at each end */
      const left = on(R + 0.03, -Math.PI / 2), right = on(R + 0.03, Math.PI / 2);
      C.bar(mesh, left, right, 0.011);
      for (const end of [left, right]) C.lathe(mesh, [[0, -0.01], [0.028, -0.01, 1], [0.028, 0.01, 1], [0, 0.01]], { axis: 'x', at: end, segments: 10 });
    }
    const foot = [at[0], 0.015, at[2]];
    C.bar(mesh, foot, [at[0], at[1] - R, at[2]], 0.012);
    C.bar(mesh, [0, 0.08, 0], foot, 0.01);
  }

  /* a gear flat in the x-z plane, a tooth at azimuth 0, its teeth unevenly worn */
  function gear(mesh, teeth, module_, thick) {
    const R = module_ * teeth / 2, wear = C.row(teeth, { jitter: 0.6, seed: teeth }), outline = [];
    for (let k = 0; k < teeth; k++) {
      const a = k / teeth * TAU, tip = R + module_ * (0.8 + 0.25 * ((wear[k] * teeth) % 1)), step = TAU / teeth;
      for (const [r, da] of [[R - module_, -0.34], [tip, -0.17], [tip, 0.17], [R - module_, 0.34]]) outline.push([r * Math.sin(a + da * step), r * Math.cos(a + da * step)]);
    }
    C.prism(mesh, outline, thick, { axis: 'y', material: C.METAL });
    drum(mesh, Math.max(0.02, R * 0.22), thick / 2, thick / 2 + 0.014, C.METAL, 12);
    for (let k = 0; k < 3; k++) C.bar(mesh, polar(R * 0.3, k * TAU / 3, thick / 2 + 0.004), polar(R * 0.72, k * TAU / 3, thick / 2 + 0.004), 0.007);
  }

  function frame(mesh) {
    for (let k = 0; k < 3; k++) {
      const az = k * TAU / 3 + 60 * RAD, foot = polar(0.56, az, 0.03);
      chain(mesh, [polar(0.05, az, 0.14), polar(0.3, az, 0.075), foot], 0.034, C.METAL);
      drum(mesh, 0.07, 0, 0.04, C.METAL, 12, [foot[0], 0, foot[2]]);
    }
    drum(mesh, 0.13, 0.07, 0.15, C.METAL);
    C.lathe(mesh, [[0.062, 0.14], [0.055, 1.3], [0.03, 1.38], [0.022, SUN_y - 0.12]], { segments: 14 });
    sphere(mesh, [0, SUN_y, 0], 0.16, { around: 28, down: 18 });
    drum(mesh, 0.05, SUN_y - 0.19, SUN_y - 0.14, C.METAL, 14);
    /* the dial: a flat ring on three stays, graduated in 24ths of a turn from the striker */
    C.lathe(mesh, [[0.6, DIAL_y - 0.03, 1], [0.84, DIAL_y - 0.03, 1], [0.84, DIAL_y, 1], [0.6, DIAL_y, 1], [0.6, DIAL_y - 0.03, 1]], { segments: 72 });
    for (let k = 0; k < 3; k++) C.bar(mesh, polar(0.05, k * TAU / 3, 0.49), polar(0.61, k * TAU / 3, DIAL_y - 0.03), 0.012);
    for (let k = 0; k < 48; k++) {
      const long = k % 12 === 0 ? 0.035 : k % 2 ? 0.015 : 0.022, a = STRIKER - k / 48 * TAU;
      C.bar(mesh, polar(0.835, a, DIAL_y + 0.003), polar(0.835 - long, a, DIAL_y + 0.003), k % 12 === 0 ? 0.006 : 0.0035, C.HAIR);
    }
    /* the striker's line across the dial, where every run begins, and its bell */
    C.bar(mesh, polar(0.6, STRIKER, DIAL_y + 0.008), polar(0.86, STRIKER, DIAL_y + 0.008), 0.0025, C.HAIR);
    chain(mesh, [polar(0.83, HAMMER, DIAL_y - 0.02), polar(1.04, HAMMER, DIAL_y - 0.02), polar(1.04, HAMMER, DIAL_y + 0.04)], 0.018, C.METAL);
    C.lathe(mesh, [[0.055, 0], [0.04, 0.035], [0, 0.045]], { at: polar(0.83, HAMMER, DIAL_y), segments: 12 });
  }

  /* the arm along +z, hub at the origin: out, up at a knee, and a seat for the ball */
  function arm(mesh, long, r) {
    drum(mesh, 0.085, -0.028, 0.028, C.METAL, 16);
    chain(mesh, [[0, 0, 0.06], [0, 0, long]], r);
    sphere(mesh, [0, 0, long], r * 1.5, { around: 8, down: 6 });
    C.bar(mesh, [0, 0, long], [0, RISE, long], r * 0.85);
  }

  /* state: { data, now_ms, offset_s, wind: { plan, t_s }, tick_s, selected } */
  function model(mesh, state) {
    const { data, now_ms, tick_s = 0, selected, wind } = state;
    const jobs = data?.jobs ?? [], arms = jobs.filter((j) => !j.ring).sort((a, b) => a.period_s - b.period_s), rings = jobs.filter((j) => j.ring);
    const n = arms.length, balls = [];
    stamp(mesh, part('frame', frame));

    const phaseAt = (lag_s) => (wind ? wind.plan.at(wind.t_s - lag_s) : { phase: 'done', offset_s: state.offset_s ?? 0 });
    const head = phaseAt(0);
    /* radians clockwise from the striker; on the way back every arm takes its shortest way home */
    const turned = (job, long) => {
      const p = phaseAt(0.12 * long);
      if (p.phase !== 'back') return armAngle(job, now_ms + p.offset_s * 1000, now_ms) * RAD;
      const from = armAngle(job, now_ms + WINDOW_s * 1000, now_ms), by = mod(armAngle(job, now_ms) - from + 180, 360) - 180;
      const over = long > 0.6 && by ? Math.sign(by) * 2 : 0;
      const at = p.u < 0.75 ? from + (by + over) * (1 - (1 - p.u / 0.75) ** 3) : from + by + over * (1 - (p.u - 0.75) / 0.25);
      return at * RAD;
    };

    let tap = 0;
    const lane = 0.19 / Math.max(1, n);
    arms.forEach((job, rank) => {
      const long = n === 1 ? 0.68 : 0.34 + rank * 0.66 / (n - 1);
      const y = HUB_y + (n === 1 ? 0.28 : (n - 1 - rank) * Math.min(0.14, 0.56 / (n - 1)));
      const rad = turned(job, long), az = STRIKER - rad, picked = job.id === selected;
      const d = 0.13 + 0.09 * clamp(Math.log(Math.max(job.duration_s, 2) / 2) / Math.log(3600), 0, 1), r = d / 2;
      const thick = picked ? 0.032 : 0.021;
      stamp(mesh, part(`arm ${long} ${thick}`, (m) => arm(m, long, thick)), az, [0, y, 0]);
      const top = [0, RISE, long];
      const key = `ball ${job.last} ${long} ${d.toFixed(3)}`;
      stamp(mesh, part(key, (m) => {
        if (job.last === 'failed') cage(m, top, r);
        else if (job.last === 'never') rough(m, top, r);
        else sphere(m, top, r);
        if (job.last === 'late') { /* the holding pin: a cotter through the arm */
          const z = long * 0.72;
          C.bar(m, [0, 0.05, z], [0, -0.14, z], 0.012);
          /* hung below the arm, where the ball cannot hide it */
          C.lathe(m, [[0.03, -0.012], [0.058, -0.012, 1], [0.058, 0.012, 1], [0.03, 0.012, 1], [0.03, -0.012]], { axis: 'z', at: [0, -0.19, z], segments: 16 });
        }
      }), az, [0, y, 0]);
      /* the pointer, a slim rod: out along the arm's bearing to this job's lane, then down to it */
      const mid = 0.62 + lane * (rank + 0.5), drop = DIAL_y + 0.04 - y;
      const due = runs(job, now_ms).length > 0;
      if (due) stamp(mesh, part(`pointer ${long} ${mid} ${y} ${picked}`, (m) => {
        const w = picked ? 0.016 : 0.0085;
        if (Math.abs(mid - long) > 0.01) C.bar(m, [0, 0, long], [0, 0, mid], w);
        C.bar(m, [0, 0, mid], [0, drop + 0.045, mid], w);
        C.lathe(m, [[0, drop], [w * 2.2, drop + 0.05, 1], [0, drop + 0.05]], { at: [0, 0, mid], segments: 10 });
      }), az, [0, y, 0]);
      /* a tag clears the top of what it names: a blank still has its stub */
      balls.push({ id: job.id, at: polar(long, az, y + RISE), foot: due ? polar(mid, az, DIAL_y + 0.04) : undefined, r: job.last === 'never' ? r * 1.5 : r, ring: false });

      /* the run, engraved on this job's lane of the dial */
      if (due) {
        const half = Math.min(0.038, lane * 0.44) * (picked ? 1.4 : 1);
        const share = clamp(Math.max(job.duration_s, RUN_MIN_s) / job.period_s, 0.006, 1);
        sector(mesh, mid - half, mid + half, DIAL_y + (picked ? 0.036 : 0.016), STRIKER, STRIKER - share * TAU, C.HAIR);
      }
      if (!overdue(job, now_ms) && rad < 0.16) tap = Math.max(tap, 1 - rad / 0.16);
    });

    /* too often to time: each a small fixed wheel on its own stem beside the base, a tooth to each firing in 24 h up to 24 */
    rings.forEach((job, k) => {
      const side = k % 2 ? 1 : -1, x = side * (Math.floor(k / 2) % 2 ? 0.74 : 1.02), z = rings.length > 4 ? (k < 4 ? 0.42 : -0.42) : 0, y = 0.22, R = 0.1;
      const teeth = Math.min(24, Math.max(3, Math.round(WINDOW_s / job.period_s))), picked = job.id === selected;
      stamp(mesh, part(`ring ${teeth} ${job.last} ${picked} ${x} ${z}`, (m) => fixedRing(m, [x, y, z], R, teeth, job.last, picked)));
      balls.push({ id: job.id, at: [x, y, z], r: R + 0.025, ring: true });
    });

    /* nothing to show: bare arms parked, each with an empty seat */
    if (!data) [0.45, 0.72, 0.98].forEach((long, i) => stamp(mesh, part(`parked ${long}`, (m) => {
      arm(m, long, 0.016);
      drum(m, 0.035, RISE, RISE + 0.012, C.METAL, 10, [0, 0, long]);
    }), STRIKER - (i + 1) * TAU / 3.4, [0, 1.1 - i * 0.2, 0]));

    /* the gears under the dial, each pair in mesh and turning with its arm */
    const { pairs } = gearPairs(arms.map((j) => j.period_s));
    const post = [ARBOR_r * Math.sin(ARBOR_at), 0, ARBOR_r * Math.cos(ARBOR_at)];
    const shown = pairs.length ? pairs : [{ wheel: 36, pinion: 14 }];
    shown.forEach((g, k) => {
      const job = arms[g.arm], module_ = 2 * ARBOR_r / (g.wheel + g.pinion), y = 0.2 + k * 0.095;
      let turn = 0;
      if (job && !overdue(job, now_ms)) {
        turn = -armAngle(job, now_ms) * RAD;
        /* teeth alias near 30 a second: the pair is drawn slower than its arm when it must be, and still in mesh */
        const rps = WINDOW_s / job.period_s / RUN_s, k_shown = C.displayRate(rps, g.wheel) / rps;
        const gone = -TAU * k_shown * head.offset_s / job.period_s, pitch = TAU / g.wheel;
        turn += head.phase === 'back' ? gone + (mod(-gone + pitch / 2, pitch) - pitch / 2) * head.u : gone;
      }
      stamp(mesh, part(`wheel ${g.wheel} ${g.pinion}`, (m) => gear(m, g.wheel, module_, 0.042)), turn, [0, y, 0]);
      stamp(mesh, part(`pinion ${g.wheel} ${g.pinion}`, (m) => gear(m, g.pinion, module_, 0.056)), meshAngle(turn, g.wheel, g.pinion, ARBOR_at), [post[0], y, post[2]]);
    });
    stamp(mesh, part('arbor', (m) => {
      C.bar(m, [post[0], 0.06, post[2]], [post[0], 0.52, post[2]], 0.017);
      C.bar(m, [post[0], 0.08, post[2]], [0, 0.1, 0], 0.02);
      C.bar(m, [post[0], 0.51, post[2]], polar(0.62, ARBOR_at, DIAL_y - 0.03), 0.012);
    }));

    /* the escapement: its wheel steps and its anchor rocks once a second while the reading is live */
    const beat = Math.floor(tick_s), rock = (beat % 2 ? 1 : -1) * Math.min(1, (tick_s - beat) / 0.08);
    const esc = [0.1, 0.17, 0.4];
    const spun = beat * TAU / 24;
    for (let k = 0; k < 12; k++) {
      const a = spun + k / 12 * TAU;
      C.bar(mesh, add(esc, [Math.sin(a) * 0.045, Math.cos(a) * 0.045, 0]), add(esc, [Math.sin(a + 0.3) * 0.082, Math.cos(a + 0.3) * 0.082, 0]), 0.007);
    }
    C.lathe(mesh, [[0.05, -0.008, 1], [0.05, 0.008, 1], [0, 0.008]], { axis: 'z', at: esc, segments: 14 });
    const lean = (tick_s ? rock : 1) * 0.22, anchor = add(esc, [0, 0.12, 0.012]);
    for (const side of [-1, 1]) {
      const a = lean + side * 0.75;
      C.bar(mesh, anchor, add(anchor, [Math.sin(a) * 0.075, -Math.cos(a) * 0.075, 0]), 0.009, 8);
    }
    C.bar(mesh, add(esc, [0, 0, -0.06]), [0.05, 0.14, 0], 0.014);

    /* the crank: it dips first, then turns while time runs */
    const dip = head.phase === 'dip' ? Math.sin(Math.PI * head.u) * -0.45 : 0;
    const crank = 2.3 + dip + (head.phase === 'back' ? (1 - head.u) : 1) * head.offset_s / WINDOW_s * TAU * 5;
    const hub = [0.42, 0.14, 0.16], knob = add(hub, [0, Math.sin(crank) * 0.11, Math.cos(crank) * 0.11]);
    C.bar(mesh, [0.08, 0.12, 0.03], hub, 0.022);
    C.bar(mesh, hub, knob, 0.02);
    C.bar(mesh, knob, add(knob, [0.05, 0, 0]), 0.014);
    stamp(mesh, part('knob', (m) => C.lathe(m, [[0, 0], [0.026, 0, 1], [0.038, 0.06], [0.026, 0.12, 1], [0, 0.12]], { axis: 'x', segments: 12 })), 0, add(knob, [0.04, 0, 0]));

    /* the hammer: the one accent. It falls as a ball reaches the striker, and twice at a collision */
    if (head.stop !== undefined) tap = Math.abs(Math.sin(TAU * head.u));
    const pivot = polar(1.04, HAMMER, DIAL_y + 0.04), lift = 1.45 - tap * 1.4; /* nearly upright at rest, flat on the bell */
    const tip = add(pivot, add(scale(polar(1, HAMMER, 0), -0.21 * Math.cos(lift)), [0, 0.21 * Math.sin(lift), 0]));
    C.bar(mesh, pivot, tip, 0.013, 8);
    const across = norm(cross([0, 1, 0], polar(1, HAMMER, 0)));
    stamp(mesh, part('hammer', (m) => C.lathe(m, [[0, -0.068], [0.05, -0.068, 1], [0.05, 0.068, 1], [0, 0.068]], { axis: 'x', segments: 16, material: 4 })), Math.atan2(across[0], across[2]) - Math.PI / 2, tip);
    return { mesh, balls };
  }

  /* the runs that make one spell, on a time scale of their own: the dial's 24 h is too coarse to read minutes */
  function zoom(jobs, spell, now_ms) {
    const rows = spell.ids.map((id) => ({ id, runs: runs(jobs.find((j) => j.id === id), now_ms).filter((r) => r.from_ms < spell.to_ms && r.to_ms > spell.from_ms) }));
    const all = rows.flatMap((row) => row.runs);
    return { from_ms: Math.min(...all.map((r) => r.from_ms)), to_ms: Math.max(...all.map((r) => r.to_ms)), rows };
  }

  C.orrery = { zoom, WINDOW_s, VIEW, parseTime, read, angle, armAngle, nextFiring, runs, collisions, stale, windPlan, gearPairs, meshAngle, placeTags, span, clockText, describe, model };
  if (!C.AtelierCreature) return;

  /* ---- the element ---- */

  const style = document.createElement('style');
  style.textContent = `
    :where(job-orrery) { container-type: inline-size; }
    .job-orrery__tags { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
    .job-orrery__tag { position: absolute; width: 18px; height: 18px; translate: -50% -50%; display: grid; place-items: center; box-sizing: border-box;
      font: 700 11px/1 var(--font-mono); color: var(--ink); background: var(--surface); border: 1px solid var(--ink); border-radius: 50%; }
    .job-orrery__lens { container-type: inline-size; margin: 0 0 var(--space-3); padding: var(--space-2) var(--space-3) var(--space-1); border: var(--border-w) solid var(--line-strong);
      border-radius: var(--radius-surface); corner-shape: var(--corner-shape-surface); background: var(--surface); color: var(--ink); font: var(--text-xs)/1.4 var(--font-body); font-variant-numeric: tabular-nums; }
    .job-orrery__lens.is-struck { border-color: var(--ink); outline: 2px solid var(--ink); }
    .job-orrery__lens p { margin: 0 0 var(--space-2); font-size: var(--text-s); max-width: none; color: var(--ink); }
    @container (max-width: 30rem) { .job-orrery__lens p { min-height: 2lh; } } /* the heading takes two lines here */
    .job-orrery__plot { position: relative; margin-left: 26px; }
    .job-orrery__run { position: relative; height: 24px; }
    .job-orrery__run .job-orrery__tag { left: -26px; top: 3px; translate: none; }
    .job-orrery__run b { position: absolute; top: 6px; min-width: 2px; height: 0; border-top: 12px solid var(--ink); }
    .job-orrery__shared { position: absolute; top: 0; bottom: 0; box-sizing: border-box; min-width: 3px; background: var(--surface-2); border-inline: 2px dashed var(--ink); }
    .job-orrery__axis { display: flex; justify-content: space-between; margin-left: 26px; color: var(--ink-2); white-space: nowrap; }
    .job-orrery__tag.is-picked { color: var(--surface); background: var(--ink); }
    .job-orrery__stale { position: absolute; z-index: 2; top: 0; left: 6%; max-width: 46%; padding-top: 2.5rem; }
    .job-orrery__stale::before { content: ''; position: absolute; top: 0; left: 1.1rem; height: 2.5rem; border-left: 1px solid var(--ink); }
    .job-orrery__stale > span { display: block; rotate: -4deg; transform-origin: 1.1rem 0; padding: var(--space-2) var(--space-3); font: var(--text-s)/1.35 var(--font-body);
      color: var(--ink); background: var(--surface); border: var(--border-w) solid var(--ink); }
    .job-orrery__stale[hidden] { display: none; }
    .job-orrery__table { width: 100%; border-collapse: collapse; font: var(--text-s)/1.35 var(--font-body); color: var(--ink); font-variant-numeric: tabular-nums; text-align: left; }
    .job-orrery__table th, .job-orrery__table td { padding: var(--space-2) var(--space-2) var(--space-2) 0; border-top: var(--border-w) solid var(--line); vertical-align: top; text-align: left; font-weight: inherit; }
    .job-orrery__table thead th { color: var(--ink-3); font-size: var(--text-xs); border-top: 0; }
    .job-orrery__table tbody th button { display: inline-flex; gap: var(--space-2); align-items: baseline; min-height: 24px; padding: 0; font: inherit; color: inherit; background: none; border: 0; cursor: pointer; text-align: left; }
    .job-orrery__table tbody th button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .job-orrery__table b { font-family: var(--font-mono); }
    .job-orrery__table small { display: block; font-size: var(--text-xs); color: var(--ink-2); }
    .job-orrery__table tr.is-picked { background: var(--surface-2); }
    .job-orrery__nowrap { white-space: nowrap; }
    .job-orrery__table th span { min-width: 6ch; overflow-wrap: anywhere; }
    job-orrery .creature__caption { overflow-wrap: anywhere; }
    job-orrery .creature__caption:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    @media (forced-colors: active) { .job-orrery__tag.is-picked { forced-color-adjust: none; color: Canvas; background: CanvasText; } }`;
  document.head.append(style);

  const LETTERS = 'ABCDEFGH';
  /* a number never parts from its unit at a line end */
  const glue = (s) => s.replace(/(\d) (?=(?:s|min|h|d)\b)/g, '$1\u00a0');
  const WORDS = { ok: 'ok', failed: '✕ failed', late: '‖ late', never: '○ never run' };
  const el = (tag, cls, parent) => { const e = parent.appendChild(document.createElement(tag)); if (cls) e.className = cls; return e; };

  class JobOrrery extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'time-zone', 'stale-after', 'now'];
    get animal() { return 'Job orrery'; }
    get action() { return 'Wind forward 24 h'; }
    get view() { return VIEW; }

    get data() { return this.given ?? null; }
    set data(value) {
      const data = read(value); /* throws before anything changes */
      /* a source polled again with the same jobs must not restart a wind */
      if (JSON.stringify(data?.jobs) !== JSON.stringify(this.parsed?.jobs)) this.wind = null;
      this.given = value;
      this.parsed = data;
      this.seen = this.offset_s = undefined;
      if (this.abort) this.refresh();
    }

    get stale_after_s() {
      const raw = this.getAttribute('stale-after');
      if (raw === null) return STALE_s;
      const s = Number(raw);
      if (!(s > 0)) throw new RangeError(`<job-orrery> stale-after: "${raw}" is not a number of seconds`);
      return s;
    }
    get now_ms() { return this.start === undefined ? Date.now() : this.start + performance.now() - this.started; }
    get old() { return !!this.parsed && stale(this.parsed.as_of_ms, this.now_ms, this.stale_after_s); }
    /* the instant the plate shows: a stale one stays where it was */
    get shown_ms() { return this.old ? this.parsed.as_of_ms : this.now_ms; }
    get motionless() { return super.motionless || this.old || !this.parsed; }

    readClock() {
      const now = this.getAttribute('now');
      this.start = now === null ? undefined : parseTime(now, '<job-orrery> now');
      this.started = performance.now();
    }

    connectedCallback() {
      if (Object.hasOwn(this, 'data')) { const early = this.data; delete this.data; this.data = early; } /* set before the upgrade */
      this.readClock();
      this.tick_s = 0;
      this.wind = null;
      this.was_held = this.blind = false;
      try { super.connectedCallback(); /* throws without WebGL2, and the throw stays loud */ } finally {
        this.blind = !this.gl;
        this.listen();
        if (this.blind) this.draw();
      }
    }

    listen() {
      const signal = this.abort.signal;
      this.act.addEventListener('click', () => this.startWind(), { signal });
      this.table.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.pick(undefined); }, { signal });
      /* a reading goes stale, and a still plate moves on, without any frame being drawn */
      this.timer = setInterval(() => {
        if (this.blind) return this.draw();
        if (document.hidden || !this.visible || this.raf) return;
        const old = this.old;
        if (old !== this.was_old) return this.refresh();
        if (!this.parsed || old) return;
        if (super.motionless) { this.pose(); this.draw(); } else if (this.paused) { this.tell(this.now_ms); this.magnify(this.now_ms); this.say(); }
      }, 5000);
    }

    disconnectedCallback() {
      clearInterval(this.timer);
      super.disconnectedCallback();
    }

    attributeChangedCallback(name) {
      if (!this.abort) return;
      if (name === 'now') this.readClock();
      this.seen = undefined;
      if (name === 'time-zone' || name === 'stale-after' || name === 'now') return this.refresh();
      super.attributeChangedCallback(name);
    }

    /* without WebGL2 there is no plate, and the words are written all the same */
    draw() {
      if (!this.blind) return super.draw();
      this.tell(this.shown_ms);
      this.magnify(this.shown_ms);
      this.say();
      this.sync();
    }

    refresh() {
      if (this.blind && this.abort) return this.draw();
      super.refresh();
    }

    markup() {
      super.markup();
      this.layer = el('div', 'job-orrery__tags', this.stage);
      this.layer.setAttribute('aria-hidden', 'true');
      this.hung = el('div', 'job-orrery__stale', this.stage);
      this.hung_text = el('span', '', this.hung);
      this.hung.hidden = true;
      this.table = el('table', 'job-orrery__table', this);
      /* the same figures are in the caption and table, so this is for the eye only */
      this.lens = document.createElement('div');
      this.lens.className = 'job-orrery__lens';
      this.lens.setAttribute('aria-hidden', 'true');
      this.stage.after(this.lens);
    }

    sync() {
      const focus = document.activeElement, hides = this.motionless && (focus === this.act || focus === this.pauser);
      super.sync();
      if (this.blind) this.act.hidden = this.pauser.hidden = true;
      if (hides) { this.caption.tabIndex = -1; this.caption.focus({ preventScroll: true }); }
      /* a still drawn ahead of time lasts only while nothing may move */
      if (this.offset_s && !this.motionless) { this.offset_s = 0; this.seen = undefined; this.draw(); }
    }

    reset() { this.wind = null; this.offset_s = 0; }

    /* the still: the next collision, or now */
    pose() {
      this.wind = null;
      this.tick_s = 0;
      const hit = this.parsed && !this.old ? collisions(this.parsed.jobs, this.now_ms)[0] : null;
      this.offset_s = hit ? Math.max(0, hit.from_ms - this.now_ms) / 1000 : 0;
      this.seen = undefined;
    }

    startWind() {
      if (this.motionless) return;
      const now = this.now_ms;
      const spells = collisions(this.parsed.jobs, now);
      this.wind = { spells, from_ms: now, plan: windPlan(spells.map((h) => Math.max(0, h.from_ms - now) / 1000)), t_s: 0 };
    }

    step(dt_s, held) {
      if (this.old) return this.refresh(); /* gone stale while running: stop where the reading was */
      this.offset_s = 0;
      this.tick_s += dt_s;
      if (held && !this.was_held && !this.wind) this.startWind();
      this.was_held = held;
      if (this.wind && (this.wind.t_s += dt_s) >= this.wind.plan.total_s) this.wind = null;
    }

    pick(id) {
      if (this.selected === id) return;
      this.selected = id;
      this.seen = undefined;
      this.draw();
    }

    build(mesh) {
      this.was_old = this.old;
      const now_ms = this.shown_ms;
      const { balls } = model(mesh, {
        data: this.parsed ?? null, now_ms, offset_s: this.offset_s, wind: this.wind, tick_s: this.tick_s, selected: this.selected,
      });
      this.label_balls(balls);
      this.tell(now_ms);
      this.magnify(now_ms);
      return {};
    }

    /* letters over the balls, placed as shares of the stage so that a scaled page keeps them in place */
    label_balls(balls) {
      const jobs = this.parsed?.jobs ?? [];
      while (this.layer.children.length > jobs.length) this.layer.lastChild.remove();
      while (this.layer.children.length < jobs.length) el('span', 'job-orrery__tag', this.layer);
      if (!jobs.length) return;
      const W = this.w, H = this.h, a = (VIEW.yaw + this.turn) * RAD, p = VIEW.pitch * RAD;
      const toward = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], right = [Math.cos(a), 0, -Math.sin(a)], up = cross(toward, right);
      const unit = Math.min(W / VIEW.span[0], H / VIEW.span[1]) * this.knobs.scale;
      const points = jobs.map((job) => {
        const b = balls.find((x) => x.id === job.id), d = sub(b.at, VIEW.at);
        return [W / 2 + C.v.dot(d, right) * unit, H / 2 - C.v.dot(d, up) * unit - b.r * unit - 9];
      });
      placeTags(points, 19, W, H).forEach(([x, y], i) => {
        const tag = this.layer.children[i];
        if (tag.textContent !== LETTERS[i]) tag.textContent = LETTERS[i];
        tag.classList.toggle('is-picked', jobs[i].id === this.selected);
        tag.style.left = `${(x / W * 100).toFixed(2)}%`;
        tag.style.top = `${(y / H * 100).toFixed(2)}%`;
      });
    }

    /* the runs behind one overlap, enlarged to where minutes can be seen: the next one, or the one the wind rests on */
    magnify(now_ms) {
      const jobs = this.parsed?.jobs ?? [];
      const spells = this.wind?.spells ?? (jobs.length ? collisions(jobs, now_ms) : []);
      const phase = this.wind?.plan.at(this.wind.t_s);
      this.lens.style.visibility = jobs.length ? '' : 'hidden'; /* the caption says No data; this only keeps its room */
      /* the latest collision the wind has reached */
      const spell = spells[phase ? Math.max(0, this.wind.plan.stops.filter((at) => at <= phase.offset_s + 1e-6).length - 1) : 0];
      this.lens.classList.toggle('is-struck', phase?.stop !== undefined);
      /* as tall with nothing to show as with its busiest overlap, so nothing below it moves */
      const tall = Math.max(2, ...spells.map((s) => s.ids.length));
      const zone = this.getAttribute('time-zone') ?? undefined, clock = (ms) => clockText(ms, zone, now_ms);
      if (!spell) {
        const said = 'No overlaps in the next 24 h';
        if (this.lensed === said) return;
        this.lensed = said;
        this.lens.textContent = '';
        el('p', '', this.lens).textContent = glue(said);
        const plot = el('div', 'job-orrery__plot', this.lens);
        for (let i = 0; i < tall; i++) el('div', 'job-orrery__run', plot);
        el('div', 'job-orrery__axis', this.lens).textContent = '\u00a0';
        return;
      }
      const view = zoom(jobs, spell, this.wind?.from_ms ?? now_ms);
      const at = (ms) => `${((ms - view.from_ms) / (view.to_ms - view.from_ms) * 100).toFixed(2)}%`;
      const sign = JSON.stringify([view, spell, zone, tall]);
      if (sign === this.lensed) return;
      this.lensed = sign;
      this.lens.textContent = '';
      const who = view.rows.length > 2 ? 'two or more' : 'both';
      el('p', '', this.lens).textContent = glue(`Enlarged at the striker: ${who} running for ${span((spell.to_ms - spell.from_ms) / 1000)} from ${clock(spell.from_ms)}`);
      const plot = el('div', 'job-orrery__plot', this.lens);
      const shared = el('i', 'job-orrery__shared', plot);
      shared.style.left = at(spell.from_ms);
      shared.style.width = `calc(${at(spell.to_ms)} - ${at(spell.from_ms)})`;
      for (const row of view.rows) {
        const line = el('div', 'job-orrery__run', plot);
        el('span', 'job-orrery__tag', line).textContent = LETTERS[jobs.findIndex((j) => j.id === row.id)];
        for (const run of row.runs) {
          const bar = el('b', '', line);
          bar.style.left = at(run.from_ms);
          bar.style.width = `calc(${at(run.to_ms)} - ${at(run.from_ms)})`;
        }
      }
      for (let i = view.rows.length; i < tall; i++) el('div', 'job-orrery__run', plot);
      const axis = el('div', 'job-orrery__axis', this.lens);
      el('span', '', axis).textContent = clock(view.from_ms);
      el('span', '', axis).textContent = clock(view.to_ms);
    }

    /* the stale tag and the table, rewritten at most once a second */
    tell(now_ms) {
      const second = `${Math.floor(now_ms / 1000)} ${this.old}`;
      if (this.seen === second) return;
      this.seen = second;
      const zone = this.getAttribute('time-zone') ?? undefined, data = this.parsed, old = this.old;
      this.line = glue(describe(data, this.now_ms, { time_zone: zone, stale: old }));
      /* a still drawn ahead of time must not pass for now */
      if (this.offset_s) this.line += ` Drawn as it will stand at ${clockText(now_ms + this.offset_s * 1000, zone, now_ms)}, the next overlap.`;
      this.hung.hidden = !old;
      if (old) this.hung_text.textContent = `Stale. Last reading ${clockText(data.as_of_ms, zone, this.now_ms)}`;
      const jobs = data?.jobs ?? [];
      const hits = data ? collisions(jobs, now_ms) : [], pairs = data ? crossings(jobs, now_ms) : [];
      const letter = (id) => LETTERS[jobs.findIndex((j) => j.id === id)];
      const rows = jobs.map((job, i) => {
        const clock = (ms) => clockText(ms, zone, now_ms);
        const next = overdue(job, now_ms) ? `due ${clock(job.next_ms)}` : clock(nextFiring(job, now_ms));
        const hit = hits.find((h) => h.ids.includes(job.id));
        /* this job's own overlaps in its first spell, partners that share a time and length together */
        const own = new Map();
        for (const p of pairs) {
          if (!hit || !p.ids.includes(job.id) || p.from_ms < hit.from_ms || p.from_ms >= hit.to_ms) continue;
          const when = `${clock(p.from_ms)}, ${span((p.to_ms - p.from_ms) / 1000)}`;
          own.set(when, [...(own.get(when) ?? []), letter(p.ids.find((id) => id !== job.id))]);
        }
        const meets = job.ring ? 'not counted' : [...own].map(([when, who]) => `${who.join(', ')} at ${when}`).join('; ') || 'none';
        return { id: job.id, letter: LETTERS[i], cells: [job.label, WORDS[job.last], next, glue(`every ${span(job.period_s)}`), glue(`runs ${span(job.duration_s)}`), glue(meets)] };
      });
      /* a pick only moves a class: a rebuilt button would be read out again */
      for (const tr of this.table.tBodies[0]?.rows ?? []) tr.classList.toggle('is-picked', tr.querySelector('button').dataset.id === this.selected);
      const sign = JSON.stringify(rows);
      if (sign === this.written) return;
      this.written = sign;
      const focused = this.table.contains(document.activeElement) ? document.activeElement.dataset.id : null;
      this.table.textContent = '';
      this.table.hidden = !rows.length; /* the caption above already says No data */
      if (!rows.length) return;
      const head = this.table.createTHead().insertRow();
      for (const name of ['Job', 'Next', 'Overlaps']) Object.assign(el('th', '', head), { textContent: name, scope: 'col' });
      const body = this.table.createTBody();
      for (const { id, letter, cells: [label, state, next, every, lasts, meets] } of rows) {
        const tr = body.insertRow();
        tr.classList.toggle('is-picked', id === this.selected);
        const th = el('th', '', tr);
        th.scope = 'row';
        const button = el('button', '', th);
        button.type = 'button';
        button.dataset.id = id;
        el('b', '', button).textContent = letter;
        const name = el('span', '', button);
        name.textContent = label;
        el('small', '', name).textContent = state;
        button.addEventListener('pointerenter', () => this.pick(id));
        button.addEventListener('focus', () => { if (!this.restoring) this.pick(id); });
        const when = el('td', '', tr);
        el('span', 'job-orrery__nowrap', when).textContent = next;
        el('small', '', when).textContent = `${every}, ${lasts}`;
        el('td', '', tr).textContent = meets;
        /* giving focus back to a rebuilt button is not a new pick */
        if (id === focused) { this.restoring = true; button.focus({ preventScroll: true }); this.restoring = false; }
      }
    }

    describe() {
      const line = this.line ?? 'No data.';
      return this.blind ? `${line} The drawing needs WebGL2, which this browser does not offer.` : line;
    }
  }
  C.AtelierCreature.define('job-orrery', JobOrrery);
})();
