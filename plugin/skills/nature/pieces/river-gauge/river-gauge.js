/* <river-gauge>: a river cut across at one gauge, with the water at its stage, a staff gauge, flood levels,
   past crests and the forecast. SVG with HTML labels; it takes values and never fetches.
   Needs ../../assets/nature-plate.js, then this; river-gauge.css.
   Stage is height above the gauge's datum, not depth, and may be negative. Sources: see README.md.
   Sizes, timings and the schematic channel are design values. */
(function () {
  const N = (globalThis.atelierNature ??= {});
  const LEVELS = ['action', 'minor', 'moderate', 'major'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ABSENT = -9999, CRESTS_MAX = 12, BED_MAX = 500;
  const LABEL_GAP = 24, TILE_PX = 240, PAD_TOP = 12;
  const RISE_MS = 1200, HOLD_MS = 2500;
  const DASHES_MAX = 700;

  const fail = (what) => { throw new RangeError(`<river-gauge> ${what}`); };
  const given = (v) => v !== undefined && v !== null && v !== '';

  /* one value: missing or -9999 is absent, anything else must be a finite number */
  function num(name, v) {
    if (!given(v)) return null;
    const n = Number(v);
    if (!Number.isFinite(n)) fail(`${name} must be a number, not "${v}"`);
    return n === ABSENT ? null : n;
  }
  /* a number inside a JSON value: strings and nulls are mistakes there, since Number(null) is 0 */
  const item = (name, v) => (typeof v === 'number' ? num(name, v) : fail(`${name} holds ${JSON.stringify(v)}, not a number`));
  function json(name, v, empty) {
    if (!given(v)) return empty;
    let out = v;
    if (typeof v === 'string') try { out = JSON.parse(v); } catch { fail(`${name} is not JSON: ${v}`); }
    if (Array.isArray(out) !== Array.isArray(empty) || typeof out !== 'object' || out === null) fail(`${name} has the wrong shape: ${v}`);
    return out;
  }
  function flowValue(name, v) {
    if (v !== null && v < 0) fail(`${name} cannot be negative`);
    return v || null; // 0 is how the service writes a flow nobody recorded
  }

  function model(input = {}) {
    const stage = num('stage', input.stage), forecast = num('forecast', input.forecast), bankfull = num('bankfull', input.bankfull);
    const flow = flowValue('flow', num('flow', input.flow));

    const raw = json('levels', input.levels, {});
    const stray = Object.keys(raw).find((k) => !LEVELS.includes(k));
    if (stray) fail(`levels takes ${LEVELS.join(', ')}, not "${stray}"`);
    const levels = LEVELS.filter((k) => given(raw[k])).map((k) => [k, item('levels', raw[k])]).filter((l) => l[1] !== null);
    levels.forEach(([k, v], i) => { if (i && v < levels[i - 1][1]) fail(`levels: ${k} (${v}) is below ${levels[i - 1][0]} (${levels[i - 1][1]})`); });

    const rows = json('crests', input.crests, []);
    if (rows.length > CRESTS_MAX) fail(`crests takes at most ${CRESTS_MAX}`);
    const crests = rows.map((row) => {
      const [date, s, f] = Array.isArray(row) ? row : [];
      if (!/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(date)) fail(`crests rows are [YYYY-MM, stage, flow], not ${JSON.stringify(row)}`);
      return { date, stage: item('crests', s), flow: given(f) ? flowValue('crests flow', item('crests', f)) : null };
    }).filter((c) => c.stage !== null);
    const lows = json('lows', input.lows, []).map((v) => item('lows', v)).filter((v) => v !== null);

    const pairs = json('bed', input.bed, []);
    if (pairs.length) {
      const sound = pairs.length >= 3 && pairs.length <= BED_MAX && pairs.every((p, i) =>
        Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && v !== ABSENT) && (!i || p[0] > pairs[i - 1][0]));
      if (!sound) fail(`bed is 3 to ${BED_MAX} [offset, elevation] pairs with rising offsets`);
    }

    const marks = [stage, forecast, bankfull, ...lows, ...levels.map((l) => l[1]), ...crests.map((c) => c.stage)].filter((v) => v !== null);
    const all = [...marks, ...pairs.map((p) => p[1])];
    const lo = all.length ? Math.min(...all) : 0, hi = all.length ? Math.max(...all) : 10;
    const pad = 0.1 * Math.max(hi - lo, 1);
    const min = num('datum-min', input['datum-min']) ?? lo - pad, max = num('datum-max', input['datum-max']) ?? hi + pad;
    if (marks.length && !(min < Math.min(...marks))) fail(`datum-min ${min} is not below the lowest stage, ${Math.min(...marks)}`);
    if (marks.length && !(max >= Math.max(...marks))) fail(`datum-max ${max} is below the highest mark, ${Math.max(...marks)}`);
    if (!(max > min)) fail(`datum-max ${max} is not above datum-min ${min}`);

    return { stage, forecast, flow, levels, crests, lows, bankfull, bed: pairs.length ? pairs : null, min, max, scaled: all.length > 0,
      name: input.name || 'River gauge', note: input.note || '' };
  }

  const yScale = ({ min, max }, top, bottom) => (z) => bottom - ((z - min) / (max - min)) * (bottom - top);

  /* [x across 0..1, elevation]. Without a survey: a thalweg left of centre, a steep cut bank on that side and
     a gentle bank on the other, each monotone, so a water line meets it twice */
  function section(m, seed = 1) {
    if (m.bed) {
      const x0 = m.bed[0][0], w = m.bed.at(-1)[0] - x0;
      return m.bed.map(([x, z]) => [(x - x0) / w, z]);
    }
    const R = m.max - m.min, el = (f) => m.min + f * R;
    const left = [[0, el(1)], [0.11, el(0.97)], [0.18, el(0.72)], [0.22, el(0.36)], [0.26, el(0.1)], [0.37, m.min]];
    let right = [[0.53, el(0.035)], [0.65, el(0.16)], [0.74, el(0.43)], [0.84, el(0.73)], [0.93, el(0.97)], [1, el(1)]];
    if (m.bankfull !== null && m.bankfull > el(0.04) && m.bankfull < el(0.9)) { // the floodplain shelf on the inner bank
      const i = right.findIndex(([, z]) => z >= m.bankfull);
      const [ax, az] = right[i - 1], [bx, bz] = right[i];
      const x = ax + ((bx - ax) * (m.bankfull - az)) / (bz - az);
      right = [...right.slice(0, i), [x, m.bankfull], [0.95, m.bankfull + 0.02 * R], [1, el(1)]];
    }
    const r = N.plate.random(seed), line = [...left, ...right], out = [];
    line.forEach(([x, z], i) => {
      if (i) { // a ragged edge: two points between, moved sideways only, so elevation stays monotone
        const [px, pz] = line[i - 1];
        for (const t of [0.35, 0.68]) out.push([px + (x - px) * (t + (r() - 0.5) * 0.2), pz + (z - pz) * t]);
      }
      out.push([x, z]);
    });
    return out;
  }

  /* the stretches of the section that lie under z, as [x0, x1] */
  function wetted(bed, z) {
    const spans = [];
    for (let i = 1; i < bed.length; i++) {
      const [x0, z0] = bed[i - 1], [x1, z1] = bed[i];
      if (z0 >= z && z1 >= z) continue;
      const cut = () => x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
      const a = z0 > z ? cut() : x0, b = z1 > z ? cut() : x1;
      if (spans.length && Math.abs(spans.at(-1)[1] - a) < 1e-9) spans.at(-1)[1] = b;
      else spans.push([a, b]);
    }
    return spans;
  }

  const category = (stage, levels) => levels.reduce((got, [k, v]) => (stage >= v ? k : got), null);
  const feet = (v) => `${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)}\u00a0ft`;
  const stageName = (k) => (k === 'action' ? 'action stage' : `${k} flood stage`);

  function status(stage, levels) {
    if (!levels.length) return '';
    const k = category(stage, levels);
    if (!k) {
      const [next, v] = levels[0];
      return v - stage < 0.05 ? `just below ${stageName(next)}` : `${feet(v - stage)} below ${stageName(next)}`;
    }
    const over = stage - levels.find((l) => l[0] === k)[1];
    const where = over < 0.05 ? `at ${stageName(k)}` : `${feet(over)} above ${stageName(k)}`;
    return k === 'action' ? where : `${k} flood, ${where}`;
  }

  const monthYear = (date, short) => `${short ? MONTHS[+date.slice(5, 7) - 1].slice(0, 3) : MONTHS[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}`;

  function describe(m, crest) {
    const at = (s) => [feet(s), status(s, m.levels)].filter(Boolean).join(', ');
    if (crest) return `${m.name}, past crest of ${monthYear(crest.date)}, ${at(crest.stage)}.`;
    const now = m.stage === null ? 'no reading' : at(m.stage);
    return `${m.name}, ${now}.${m.forecast === null ? '' : ` Forecast ${feet(m.forecast)}.`}`;
  }

  /* centres for labels wanted at `ys`: order kept, at least `gap` apart, inside [top, bottom] */
  function placeLabels(ys, gap, top, bottom) {
    if ((ys.length - 1) * gap > bottom - top + 1e-9) fail(`${ys.length} labels do not fit`);
    const order = ys.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const at = order.map((p) => p[0]);
    for (let i = 0; i < at.length; i++) at[i] = Math.max(at[i], i ? at[i - 1] + gap : top);
    for (let i = at.length - 1; i >= 0; i--) at[i] = Math.min(at[i], i === at.length - 1 ? bottom : at[i + 1] - gap);
    const out = [];
    order.forEach(([, i], k) => { out[i] = at[k]; });
    return out;
  }

  /* tall enough for the section to read, and for every label to have a line of its own */
  const plateHeight = (width, labels) => Math.max(Math.round(width * (width <= TILE_PX ? 0.78 : width < 520 ? 0.8 : 0.58)), labels * LABEL_GAP + 48);

  /* a crest rise, on whatever clock it is given. The button is pressed when chosen; the heading and the
     announcement wait until the water arrives, and go back only when it has returned. No frame at rest. */
  function riser(h) {
    let chosen = null, shown = null, falling = false, frame, timer;
    const stop = () => { h.cancelFrame(frame); h.cancelTimer(timer); };
    const self = { water: h.rest(), choose, reset };
    const paint = (z) => { self.water = z; h.paint(z); };

    function glide(to, done) {
      stop();
      if (h.still()) { paint(to); done(); return; }
      const from = self.water ?? h.floor, end = to ?? h.floor;
      let t0 = null;
      const tick = (now) => {
        t0 ??= now;
        const t = Math.min(1, (now - t0) / RISE_MS), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        if (t < 1) { paint(from + (end - from) * e); frame = h.frame(tick); } else { paint(to); done(); }
      };
      frame = h.frame(tick);
    }

    function choose(crest) {
      if (crest === chosen && !falling) return;
      chosen = crest;
      falling = false;
      h.press(crest);
      glide(crest.stage, () => {
        if (shown !== crest) { shown = crest; h.show(crest); h.announce(crest); }
        timer = h.timer(() => {
          falling = true;
          glide(h.rest(), () => { chosen = shown = null; falling = false; h.show(null); h.press(null); });
        }, HOLD_MS);
      });
    }

    function reset() {
      stop();
      chosen = shown = null;
      falling = false;
      paint(h.rest());
      h.press(null);
      h.show(null);
    }

    return self;
  }

  /* still dashes under the surface at y = 0: scattered, not ruled, and fewer the deeper they lie */
  function ripples(width, deep, seed) {
    const r = N.plate.random(seed + 101), out = [];
    const wanted = Math.min(DASHES_MAX, Math.round((width * deep) / 450));
    for (let i = 0; i < wanted * 3 && out.length < wanted; i++) {
      const down = r() ** 2.8, y = 3.5 + down * (deep - 18) + r() * 14; // the jitter keeps the crowded top from ruling a row
      const len = 3 + r() * r() * 30 * (1 - down * 0.6), x = r() * Math.max(width - len, 1);
      if (out.some((m) => Math.abs(m.y - y) < 3 && x < m.x + m.len + 5 && m.x < x + len + 5)) continue;
      out.push({ x, y, len, w: 0.7 + r() * (1.3 - down * 0.8) });
    }
    return out;
  }

  /* where the staff stands, across 0..1: by the cut bank of the schematic, at the deepest point of a survey */
  const staffAt = (bed, surveyed) => (surveyed ? bed.reduce((low, p) => (p[1] < low[1] ? p : low))[0] : 0.335);

  N.riverGauge = { riser, ripples, staffAt, model, yScale, section, wetted, category, status, describe, placeLabels, plateHeight };
  if (!globalThis.customElements) return;

  /* ---------- the element ---------- */

  const f1 = (v) => Math.round(v * 10) / 10;
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  /* the first round step, in feet, that is at least `px` tall on the plate */
  const step = (ppf, px) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => s * ppf >= px) ?? 1000;
  let uid = 0;

  /* ground cut through: a tint that thins outward to an uneven depth, patches of short strokes turned every
     which way, broken bedding and a few stones. All of it is clipped to the band, so nothing sticks out */
  function earth(bed, depth, seed, clip, tile) {
    const r = N.plate.random(seed + 7);
    const arc = [0];
    for (let i = 1; i < bed.length; i++) arc.push(arc[i - 1] + Math.hypot(bed[i][0] - bed[i - 1][0], bed[i][1] - bed[i - 1][1]));
    const total = arc.at(-1), every = Math.max(4, total / 400);
    const at = (s) => { // the point s along the bed, and the way into the ground there
      const i = Math.max(1, arc.findIndex((a) => a >= s)), [a, b] = [bed[i - 1], bed[i]];
      const t = (s - arc[i - 1]) / (arc[i] - arc[i - 1] || 1);
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const before = bed[Math.max(0, i - 3)], after = bed[Math.min(bed.length - 1, i + 2)]; // smoothed over corners
      const l = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
      return { p, n: [-(after[1] - before[1]) / l, (after[0] - before[0]) / l] };
    };
    const off = (s, d) => { const { p, n } = at(s); return [p[0] + n[0] * d, p[1] + n[1] * d]; };
    const uneven = (step) => { // smooth noise along the bed, 0 to 1
      const knots = Array.from({ length: Math.ceil(total / step) + 2 }, () => r());
      return (s) => { const i = Math.floor(s / step), t = s / step - i; return knots[i] + (knots[i + 1] - knots[i]) * t; };
    };
    const along = Array.from({ length: Math.ceil(total / every) + 1 }, (_, i) => Math.min(total, i * every));
    const band = (deep) => { const n = uneven(23); return `${path(bed)}L${[...along].reverse().map((s) => off(s, deep * (0.6 + n(s) * 0.65)).map(f1).join(' ')).join('L')}Z`; };
    const whole = band(depth);
    const tints = [whole, band(depth * 0.76), band(depth * 0.52), band(depth * 0.28)].map((d) => `<path class="river-gauge__soil" d="${d}"/>`).join('');

    /* strokes: close and heavy behind the edge, sparse and fine further in */
    const turn = uneven(14), pens = ['', '', ''];
    for (const [gap, from, reach, pen, k] of [[2.8, 0, 0.4, 2, 1], [4.2, 0.26, 0.34, 1, 2], [9, 0.58, 0.26, 0, 3]]) {
      for (const m of N.plate.hachures(bed, { depth: depth * reach, gap: tile ? gap * 0.9 : gap, seed: seed + k })) {
        const dx = m.x2 - m.x, dy = m.y2 - m.y, l = Math.hypot(dx, dy) || 1;
        const cx = m.x + dx / 2 + (dx / l) * depth * from, cy = m.y + dy / 2 + (dy / l) * depth * from;
        // each patch takes one of three leans, none of them square to the bed, which would read as fur
        const a = [0, 1.2, -0.55][Math.floor(turn((m.x + m.y + k * 37) % total) * 2.999)] + (r() - 0.5) * 0.35;
        const ex = (dx * Math.cos(a) - dy * Math.sin(a)) / 2, ey = (dx * Math.sin(a) + dy * Math.cos(a)) / 2;
        pens[m.w > 1.7 ? pen : Math.max(0, pen - 1)] += `M${f1(cx - ex)} ${f1(cy - ey)}L${f1(cx + ex)} ${f1(cy + ey)}`;
      }
    }

    let bedding = '', stones = '';
    for (let s = 20 + r() * 40, i = 0; !tile && s < total - 30 && i < 60; i++) {
      const len = 14 + r() * 34, deep = depth * (0.45 + r() * 0.4);
      bedding += path([0, 0.33, 0.66, 1].map((t) => off(Math.min(total, s + len * t), deep + (r() - 0.5) * 2.5)));
      s += len + 25 + r() * 70;
    }
    for (let s = 30 + r() * 50, i = 0; !tile && s < total - 20 && i < 60; i++) {
      const [x, y] = off(s, depth * (0.3 + r() * 0.4)), size = depth * (0.05 + r() * r() * 0.16);
      stones += `${path(Array.from({ length: 6 }, (_, k) => { const q = size * (0.65 + r() * 0.6); return [x + Math.cos(k * 1.05) * q * 1.5, y + Math.sin(k * 1.05) * q * 0.8]; }))}Z`;
      s += 70 + r() * 190;
    }

    return `<clipPath id="${clip}"><path d="${whole}"/></clipPath><g class="river-gauge__earth">${tints}<g clip-path="url(#${clip})">${
      pens.map((d, i) => `<path class="river-gauge__grain" stroke-width="${[0.7, 1.1, 1.7][i]}" d="${d}"/>`).join('')
    }<path class="river-gauge__bedding" d="${bedding}"/><path class="river-gauge__stone" d="${stones}"/></g></g>`;
  }

  const ATTRS = ['stage', 'forecast', 'flow', 'levels', 'crests', 'lows', 'datum-min', 'datum-max', 'bankfull', 'bed', 'name', 'note'];

  class RiverGauge extends HTMLElement {
    static observedAttributes = [...ATTRS, 'seed'];

    connectedCallback() {
      this.abort = new AbortController();
      const { signal } = this.abort;
      this.id_ = `river-gauge-${++uid}`;
      this.resize = new ResizeObserver(() => { if (this.plate?.clientWidth !== this.width) this.draw(); });
      this.seen = new IntersectionObserver((e) => this.sleep(!e.at(-1).isIntersecting));
      this.seen.observe(this);
      document.addEventListener('visibilitychange', () => this.sleep(document.hidden), { signal });
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.build(), { signal });
      document.fonts?.ready.then(() => !signal.aborted && this.draw());
      document.fonts?.addEventListener('loadingdone', () => this.draw(), { signal }); // labels are measured
      this.offTheme = globalThis.atelier?.onTheme(() => this.draw());
      this.build();
    }

    disconnectedCallback() {
      this.abort.abort();
      this.rise?.reset();
      this.resize.disconnect();
      this.seen.disconnect();
      this.offTheme?.();
    }

    attributeChangedCallback() {
      if (this.abort) this.build();
    }

    sleep(off) {
      if (off && this.pressed) this.rise.reset();
    }

    describe() { return this.m ? describe(this.m, this.shown) : ''; }

    get still() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-2')) === 0;
    }

    /* the parts that follow the data; bad data leaves the element empty, never showing an old reading */
    build() {
      const stop = this.querySelector('.river-gauge__crest:focus') ?? this.querySelector('.river-gauge__crest[tabindex="0"]');
      const focused = stop?.matches(':focus');
      this.rise?.reset();
      this.rise = this.m = this.shown = this.pressed = this.geo = null;
      this.replaceChildren();
      const m = model(Object.fromEntries(ATTRS.map((a) => [a, this.getAttribute(a)])));
      this.m = m;
      this.bed = section(m, +this.getAttribute('seed') || 1);
      this.rise = riser({
        rest: () => m.stage, floor: m.min, still: () => this.still,
        frame: (f) => requestAnimationFrame(f), cancelFrame: (id) => cancelAnimationFrame(id),
        timer: (f, ms) => setTimeout(f, ms), cancelTimer: (id) => clearTimeout(id),
        paint: (z) => this.flow(z),
        press: (crest) => { this.pressed = crest; for (const c of this.items ?? []) if (c.crest) c.el.setAttribute('aria-pressed', c.crest === crest); },
        show: (crest) => { this.shown = crest; this.say(); if (!crest) this.said.textContent = ''; },
        announce: (crest) => { this.said.textContent = describe(m, crest); },
      });

      const head = make('div', 'river-gauge__head');
      this.reading = make('p', 'river-gauge__reading');
      this.standing = make('p', 'river-gauge__status');
      const now = make('div', 'river-gauge__now'), room = make('div', 'river-gauge__now river-gauge__room');
      now.append(this.reading, this.standing);
      /* the longest heading a crest can bring, unseen, so that choosing one never moves the plate under the pointer */
      const longest = m.crests.map((c) => [c.stage, `Past crest, ${monthYear(c.date)}: ${status(c.stage, m.levels)}`]).sort((a, b) => b[1].length - a[1].length)[0];
      if (longest) room.append(make('p', 'river-gauge__reading', feet(longest[0])), make('p', 'river-gauge__status', longest[1]));
      room.setAttribute('aria-hidden', 'true');
      head.append(make('p', 'river-gauge__name', m.name), now, room);

      this.plate = make('div', 'river-gauge__plate');
      this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      this.svg.setAttribute('role', 'img');

      const bar = make('div', 'river-gauge__crests');
      if (m.crests.length) {
        bar.setAttribute('role', 'toolbar');
        bar.setAttribute('aria-label', 'Past crests: choose one to raise the water');
        bar.setAttribute('aria-orientation', 'vertical');
      }
      const crests = [...m.crests].sort((a, b) => b.stage - a.stage).map((c, i) => {
        const b = make('button', 'river-gauge__label river-gauge__crest', `${monthYear(c.date, true)}, ${feet(c.stage)}`);
        b.type = 'button';
        b.tabIndex = i ? -1 : 0;
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', `${b.textContent}: raise the water to this crest`); // starts with the visible text
        for (const type of ['click', 'focus', 'pointerenter']) b.addEventListener(type, () => this.refocusing || this.rise.choose(c));
        bar.append(b);
        return { el: b, z: c.stage, crest: c };
      });
      bar.addEventListener('keydown', (e) => {
        const i = crests.findIndex((c) => c.el === e.target);
        const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: crests.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const next = crests[(to + crests.length) % crests.length].el;
        crests.forEach((c) => { c.el.tabIndex = c.el === next ? 0 : -1; });
        next.focus();
      });

      const texts = [
        ...m.levels.map(([k, z]) => ({ z, key: k, text: `${k[0].toUpperCase()}${k.slice(1)} ${feet(z)}` })),
        ...(m.forecast === null ? [] : [{ z: m.forecast, key: 'forecast', text: `Forecast ${feet(m.forecast)}` }]),
        ...(m.bankfull === null ? [] : [{ z: m.bankfull, key: 'bankfull', text: `Bankfull ${feet(m.bankfull)}` }]),
      ].map((t) => {
        const el = make('span', 'river-gauge__label', t.text);
        el.dataset.key = t.key;
        el.setAttribute('aria-hidden', 'true'); // the table says it
        return { ...t, el };
      });
      this.items = [...crests, ...texts];
      this.plate.append(this.svg, ...texts.map((t) => t.el), bar);

      const foot = make('div', 'river-gauge__foot');
      const caption = make('p', 'river-gauge__caption', [
        'Stage is not depth.',
        m.bed ? 'Surveyed section.' : 'Schematic channel; levels to scale.',
        m.crests.length ? 'A crest rise is not at real speed.' : '',
        m.flow === null ? '' : `Flow ${Math.round(m.flow).toLocaleString('en-US')}\u00a0ft³/s.`,
        m.note,
      ].filter(Boolean).join(' '));
      foot.append(caption);
      this.said = make('p', 'river-gauge__said');
      this.said.setAttribute('role', 'status');

      this.append(head, this.plate, foot, this.table(m), this.said);
      this.say();
      this.width = undefined;
      this.resize.disconnect();
      this.resize.observe(this.plate);
      this.draw();
      /* new data keeps the keyboard where it was, and shows the new reading rather than raising the crest again */
      const same = stop && crests.find((c) => c.el.textContent === stop.textContent)?.el;
      if (!same) return;
      crests.forEach((c) => { c.el.tabIndex = c.el === same ? 0 : -1; });
      if (!focused) return;
      this.refocusing = true;
      same.focus({ preventScroll: true });
      this.refocusing = false;
    }

    table(m) {
      const t = make('table');
      const rows = [
        ...(m.stage === null ? [['Current stage', 'no reading']] : [['Current stage', feet(m.stage)]]),
        ...(m.forecast === null ? [] : [['Forecast stage', feet(m.forecast)]]),
        ...m.levels.map(([k, v]) => [`${stageName(k)[0].toUpperCase()}${stageName(k).slice(1)}`, feet(v)]),
        ...(m.bankfull === null ? [] : [['Bankfull stage', feet(m.bankfull)]]),
        ...m.crests.map((c) => [`Crest, ${monthYear(c.date)}`, `${feet(c.stage)}${c.flow ? `, ${c.flow.toLocaleString('en-US')}\u00a0ft³/s` : ''}`]),
        ...(m.lows.length ? [['Record low stage', feet(Math.min(...m.lows))]] : []),
      ];
      t.innerHTML = `<caption>${esc(m.name)}: levels and crests</caption><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody>`;
      const hidden = make('div', 'river-gauge__table'); // a table ignores a 1px width, its wrapper does not
      hidden.append(t);
      return hidden;
    }

    say() {
      const { m, shown } = this, z = shown ? shown.stage : m.stage;
      this.reading.textContent = z === null ? 'No reading' : feet(z);
      this.standing.textContent = [shown ? `Past crest, ${monthYear(shown.date)}` : '', z === null ? '' : status(z, m.levels)].filter(Boolean).join(': ');
      this.svg.setAttribute('aria-label', describe(m, shown));
      const reached = z === null ? null : category(z, m.levels);
      this.toggleAttribute('data-flood', reached !== null && reached !== 'action');
      for (const el of this.querySelectorAll('[data-key]')) el.toggleAttribute('data-reached', el.dataset.key === reached);
    }

    /* geometry at the plate's own CSS width, so a scaled ancestor changes nothing */
    draw() {
      const { m, plate, svg } = this;
      if (!m) return;
      const W = plate.clientWidth;
      this.width = W;
      if (!W) return;
      const tile = W <= TILE_PX;
      this.toggleAttribute('data-tile', tile);
      // room to spare, because a reached or pressed label turns bold
      const labelW = tile ? 0 : Math.ceil(1.1 * Math.max(0, ...this.items.map((i) => i.el.offsetWidth)));
      const H = plateHeight(W, tile ? 0 : this.items.length);
      const S = W - (labelW ? labelW + 16 : 0); // the section's width; leaders and labels take the rest
      const depth = tile ? 11 : Math.max(18, Math.min(34, W * 0.036));
      const y = yScale(m, PAD_TOP, H - depth * 1.45 - 2), seed = +this.getAttribute('seed') || 1;
      const bed = this.bed.map(([x, z]) => [x * S, y(z)]);
      const ppf = (H - depth * 1.45 - 2 - PAD_TOP) / (m.max - m.min);
      const edge = (z) => { const w = wetted(this.bed, z); return w.length ? [w[0][0] * S, w.at(-1)[1] * S] : [S * 0.37, S * 0.37]; };

      /* the staff stands on the bed, in the water */
      const bw = tile ? 10 : 18;
      const bx = Math.max(0, Math.min(S - bw, S * staffAt(this.bed, !!m.bed) - bw / 2));
      const k = this.bed.findIndex(([x]) => x * S >= bx + bw / 2);
      const [a, b] = [bed[Math.max(0, k - 1)], bed[Math.max(0, k)]];
      const foot = a[1] + ((b[1] - a[1]) * (bx + bw / 2 - a[0])) / (b[0] - a[0] || 1);
      const unit = step(ppf, tile ? 8 : 14), number = step(ppf, 34);
      let teeth = '', numbers = '';
      for (let i = 0, z = Math.floor(m.min / unit) * unit; z < m.max && i < 200; i++, z += unit) {
        const top = y(z + unit), h = y(z) - top, flip = Math.round(z / unit) % 2 === 0;
        const spine = flip ? bx : bx + bw - 3;
        teeth += `M${f1(spine)} ${f1(top)}h3v${f1(h * 0.86)}h-3z`;
        for (const t of [0, 0.34, 0.68]) teeth += `M${f1(flip ? bx : bx + bw / 2)} ${f1(top + h * t)}h${bw / 2}v${f1(h * 0.18)}h${-bw / 2}z`;
      }
      if (!tile && m.scaled) for (let i = 0, z = Math.ceil(m.min / number) * number; z <= m.max && i < 100; i++, z += number) {
        if (y(z) > foot - 6 || y(z) < PAD_TOP + 4) continue;
        numbers += `<text class="river-gauge__foot-mark" x="${f1(bx + bw + 5)}" y="${f1(y(z) + 4)}">${z}</text>`;
      }

      /* flood levels and the forecast, across the air from the staff to the far bank */
      const from = bx + bw + (tile ? 2 : 26);
      const rule = (z, cls) => `<line class="${cls}" x1="${f1(Math.min(from, edge(z)[1] - 4))}" x2="${f1(edge(z)[1])}" y1="${f1(y(z))}" y2="${f1(y(z))}"/>`;
      let rules = '';
      for (const [key, z] of m.levels) {
        rules += tile
          ? `<line class="river-gauge__level" data-key="${key}" x1="${f1(edge(z)[1] - 14)}" x2="${f1(edge(z)[1])}" y1="${f1(y(z))}" y2="${f1(y(z))}"/>`
          : rule(z, 'river-gauge__level').replace('<line', `<line data-key="${key}"`);
      }
      if (m.forecast !== null) rules += rule(m.forecast, 'river-gauge__forecast');

      let marks = '', leaders = '';
      if (!tile) {
        const at = placeLabels(this.items.map((i) => y(i.z)), LABEL_GAP, LABEL_GAP / 2, H - LABEL_GAP / 2);
        this.items.forEach((it, i) => {
          it.el.style.top = `${f1(at[i])}px`;
          it.el.style.left = `${f1(S + 16)}px`;
          const [, x] = edge(it.z);
          leaders += `M${f1(x + 2)} ${f1(y(it.z))}L${f1(S + 2)} ${f1(y(it.z))}L${f1(S + 13)} ${f1(at[i])}`;
          if (it.crest) marks += `M${f1(x - 22)} ${f1(y(it.z))}h22M${f1(x - 15)} ${f1(y(it.z) - 6)}h8l-4 6z`;
        });
      }

      const clip = `${this.id_}-wet`;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      const pens = ['', '', ''];
      for (const d of ripples(S, H, seed)) pens[d.w < 0.95 ? 0 : d.w < 1.3 ? 1 : 2] += `M${f1(d.x)} ${f1(d.y)}h${f1(d.len)}`;
      const water = pens.map((d, i) => `<path class="river-gauge__ripple" stroke-width="${[0.8, 1.15, 1.6][i]}" d="${d}"/>`).join('');
      svg.innerHTML = `<clipPath id="${clip}"><path class="river-gauge__clip"/></clipPath>
        <path class="river-gauge__wash"/>
        <g mask="url(#${this.id_}-clear)"><g clip-path="url(#${clip})"><svg width="${W}" height="${H}"><g class="river-gauge__ripples">${water}</g></svg></g></g>
        <path class="river-gauge__surface"/>
        ${earth(bed, depth, seed, `${this.id_}-earth`, tile)}
        <path class="river-gauge__bank" d="${path(bed)}"/>
        ${rules}
        <rect class="river-gauge__board" x="${f1(bx)}" y="${PAD_TOP}" width="${bw}" height="${f1(foot - PAD_TOP)}"/>
        <svg x="0" y="${PAD_TOP}" width="${W}" height="${f1(foot - PAD_TOP)}" viewBox="0 ${PAD_TOP} ${W} ${f1(foot - PAD_TOP)}"><path class="river-gauge__teeth" d="${teeth}"/></svg>
        ${numbers}
        <path class="river-gauge__mark" d="${marks}"/>
        <path class="river-gauge__leader" d="${leaders}"/>
        <path class="river-gauge__pointer"/>`;
      /* the dashes are held back from each number on the staff, at any height of the water */
      const holes = [...svg.querySelectorAll('.river-gauge__foot-mark')].map((t) => { const b = t.getBBox(); return `<rect x="${f1(b.x - 5)}" y="${f1(b.y - 2)}" width="${f1(b.width + 10)}" height="${f1(b.height + 4)}" fill="black"/>`; });
      svg.insertAdjacentHTML('beforeend', `<mask id="${this.id_}-clear" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="white"/>${holes.join('')}</mask>`);
      this.geo = { S, y, bx, bed };
      this.flow(this.rise.water);
      this.say();
    }

    /* only the water moves: the clip, the wash, the surface, where the dashes hang from and the pointer */
    flow(z) {
      if (!this.geo) return;
      const { S, y, bx, bed } = this.geo, q = (s) => this.svg.querySelector(s);
      let wash = '', top = '';
      const spans = z === null ? [] : wetted(this.bed, z);
      for (const [a, b] of spans) {
        const x0 = a * S, x1 = b * S, ys = y(z);
        wash += `${path([[x0, ys], ...bed.filter(([x]) => x > x0 && x < x1), [x1, ys]])}Z`;
        top += `M${f1(x0)} ${f1(ys)}H${f1(x1)}`;
      }
      q('.river-gauge__clip').setAttribute('d', wash);
      q('.river-gauge__wash').setAttribute('d', wash);
      q('.river-gauge__surface').setAttribute('d', top);
      q('.river-gauge__ripples').setAttribute('transform', `translate(0 ${z === null ? 0 : f1(y(z))})`);
      q('.river-gauge__pointer').setAttribute('d', z === null ? '' : `M${f1(bx - 11)} ${f1(y(z) - 6)}L${f1(bx - 1)} ${f1(y(z))}L${f1(bx - 11)} ${f1(y(z) + 6)}Z`);
    }

  }

  customElements.define('river-gauge', RiverGauge);
})();
