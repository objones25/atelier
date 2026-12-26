/* <city-skyline time="21:30" date="2026-12-21" lat="41.88" lon="-87.63" utc-offset="-6" seed="5" label="Chicago">
     <ul><li data-height="180" data-kind="office">Harbor House</li>...</ul>   (optional: your buildings instead of a sampled city)
   </city-skyline>
   Also: clock (follow the time now), play (1 h per 10 s, one day). Load ../../assets/facade.js first.
   Without lon and utc-offset the time is read as local solar time.
   citySkyline.sun(dayOfYear, solarHour, lat), .shadowRatio(elevation), .offShare(hour), .lit(window, when), .sampleHeight(band, u), .city({ seed }), .describe(state) */
(function (g) {
  const RAD = Math.PI / 180;
  const SHADOW_MAX = 4, WINDOWS_MAX = 10000, PLAY_HOURS_PER_S = 0.1, PLAY_FRAME_MS = 66, FLOOR_M = 3.8, LAT_DEFAULT = 41.88;
  // the lowest storey each glazing can be drawn at; the nearer low street is drawn at twice the towers' scale
  const ROW_MIN_PX = { curtain: 3.5, punched: 4.5, banded: 4.5 }, NEAR = 2;
  const { random, hatch, glazing } = g.structuresFacade;

  /* NOAA General Solar Position Calculations: hour is true solar time, angles in degrees, azimuth clockwise from north */
  function sun(day, hour, lat) {
    const y = ((2 * Math.PI) / 365) * (day - 1 + (hour - 12) / 24);
    const c = Math.cos, s = Math.sin;
    const eqtime_min = 229.18 * (0.000075 + 0.001868 * c(y) - 0.032077 * s(y) - 0.014615 * c(2 * y) - 0.040849 * s(2 * y));
    const decl = 0.006918 - 0.399912 * c(y) + 0.070257 * s(y) - 0.006758 * c(2 * y) + 0.000907 * s(2 * y) - 0.002697 * c(3 * y) + 0.00148 * s(3 * y);
    const ha = (hour * 15 - 180) * RAD, phi = lat * RAD;
    const cosZenith = s(phi) * s(decl) + c(phi) * c(decl) * c(ha);
    const azimuth = (Math.atan2(-s(ha) * c(decl), c(phi) * s(decl) - s(phi) * c(decl) * c(ha)) / RAD + 360) % 360;
    return { elevation: 90 - Math.acos(Math.min(1, Math.max(-1, cosZenith))) / RAD, azimuth, eqtime_min };
  }

  /* shadow length over height, drawn no longer than 4 times */
  const shadowRatio = (elevation) => (elevation <= 0 ? 0 : Math.min(SHADOW_MAX, 1 / Math.tan(elevation * RAD)));

  /* share of the evening's lights already off: estimated from Dobler et al., Urban Observatory, figure 8 */
  const OFF = [[21.5, 0], [22, 0.1], [23, 0.37], [24, 0.65], [25, 0.83], [26, 0.91], [29, 1]];
  function offShare(hour) {
    const h = hour < 12 ? hour + 24 : hour;
    if (h <= OFF[0][0]) return 0;
    for (let i = 1; i < OFF.length; i++) {
      const [a, va] = OFF[i - 1], [b, vb] = OFF[i];
      if (h <= b) return va + ((vb - va) * (h - a)) / (b - a);
    }
    return 1;
  }

  /* w: { kind: 'home' | 'office', building, floor, bay, floors }. The day reseeds which windows, not the curve. */
  function lit(w, { hour, elevation, day }) {
    const office = w.kind === 'office';
    const unit = office ? 0 : w.bay >> 1; // a flat is two bays; an office switches by the floor
    const r = (n) => random(day, w.building, w.floor, unit, n);
    const dark = elevation < -6 + 16 * r(1); // each has its own dusk, +10 to -6 degrees
    if (office) {
      if (hour >= 20 && hour < 23) return w.floor === Math.floor(((hour - 20) / 3) * w.floors); // the cleaners
      return dark && hour >= 7 && hour < 17.5 + 2.5 * r(2);
    }
    if (r(0) < 0.05) return true;
    if (!dark || r(3) >= 0.45) return false;
    if (hour >= 5 && hour < 12) return hour >= 6.5 && r(4) < 0.3;
    return offShare(hour) < r(5);
  }

  // [share of buildings, height in m]: NYC building footprints, and Chicago's 134 towers over 150 m
  const HEIGHTS = {
    low: [[0, 6], [0.1, 11], [0.25, 14], [0.5, 18], [0.75, 22], [0.9, 44], [0.99, 126], [0.999, 228], [1, 472]],
    tower: [[0, 150], [0.25, 159], [0.5, 175], [0.75, 204], [0.9, 251], [1, 442]],
  };
  function sampleHeight(band, u) {
    const q = HEIGHTS[band];
    for (let i = 1; i < q.length; i++) if (u <= q[i][0]) return q[i - 1][1] + ((q[i][1] - q[i - 1][1]) * (u - q[i - 1][0])) / (q[i][0] - q[i - 1][0]);
    return q.at(-1)[1];
  }

  /* x and w are shares of the width; tiers step back going up: { from, inset } as shares of height and width */
  function shape(i, seed, band, x, w, height_m, kind) {
    const r = (n) => random(seed, i, n);
    const tall = height_m > 90;
    const tiers = [{ from: 0, inset: 0 }];
    if (tall && r(1) < 0.75) tiers.push({ from: 0.45 + r(2) * 0.25, inset: 0.1 + r(3) * 0.1 });
    if (tall && tiers.length > 1 && r(4) < 0.45) tiers.push({ from: 0.8 + r(5) * 0.1, inset: 0.24 + r(6) * 0.1 });
    const roof = [[0.2, 'tank'], [0.36, 'gable'], [0.52, 'bulkhead'], [0.62, 'sawtooth'], [0.82, 'cornice'], [1, 'flat']];
    const crown = tall ? ['flat', 'step', 'spire', 'mast', 'slant'][Math.floor(r(7) * 5)] : roof.find(([upTo]) => r(7) < upTo)[1];
    const use = kind ?? (r(8) < (band === 'back' ? 0.6 : 0.2) ? 'office' : 'home');
    const glass = use === 'office' ? (r(9) < 0.6 ? 'curtain' : 'banded') : r(9) < 0.65 ? 'punched' : 'banded';
    return { id: i, band, x, w, height_m, floors: Math.max(1, Math.round(height_m / FLOOR_M)), kind: use, tiers, crown, glazing: glass };
  }

  function city({ seed = 1 } = {}) {
    const out = [];
    const r = (i, n) => random(seed, 1000 + i, n);
    // towers, most of them in one cluster off centre
    for (let i = 0; i < 14; i++) {
      const w = 0.026 + r(i, 1) * 0.028;
      const at = i < 10 ? 0.66 + (r(i, 2) + r(i, 3) - 1) * 0.17 : r(i, 2);
      out.push(shape(out.length, seed, 'back', Math.min(1 - w, Math.max(0, at - w / 2)), w, sampleHeight('tower', r(i, 4))));
    }
    for (let i = 0; i < 18; i++) {
      const w = 0.02 + r(i, 5) * 0.035;
      out.push(shape(out.length, seed, 'back', ((i + r(i, 6)) / 18) * (1 - w), w, sampleHeight('low', 0.82 + r(i, 7) * 0.16)));
    }
    for (let x = 0, i = 0; x < 0.999 && i < 80; i++) {
      const w = Math.min(1 - x, 0.022 + r(i, 8) ** 1.5 * 0.055);
      if (w < 0.008) break;
      out.push(shape(out.length, seed, 'front', x, w, sampleHeight('low', r(i, 9) * 0.92)));
      x += w + (r(i, 10) < 0.2 ? 0.006 : 0);
    }
    return out;
  }

  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const clockText = (hour) => { const m = Math.floor((((hour % 24) + 24) % 24) * 60 + 1e-6); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  function describe({ date, hour, elevation, share }) {
    const deg = Math.round(Math.abs(elevation));
    const lights = share < 0.05 ? 'almost no' : share < 0.15 ? 'a few' : share < 0.28 ? 'about a fifth of' : share < 0.4 ? 'about a third of' : share < 0.6 ? 'about half of' : 'most';
    return `${DAYS[date.getUTCDay()]} ${clockText(hour)}, sun ${deg} degrees ${elevation < 0 ? 'below the horizon' : 'up'}, ${lights} windows lit`;
  }

  const nightOf = (elevation) => Math.min(1, Math.max(0, (6 - elevation) / 12));

  /* what the cached layers read from the sky, so an unchanged key is an unchanged picture: the towers take the light
     and the hatched side; the sky and street under them also follow the sun and its shadows */
  function layerKeys({ elevation, azimuth }) {
    const night = nightOf(elevation), light = night === 0 ? 'day' : night === 1 ? 'night' : Math.round(elevation * 2);
    const up = elevation > 0;
    return { towers: `${light} ${up ? (azimuth < 180 ? 'east' : 'west') : ''}`, under: `${light} ${up ? `${Math.round(elevation * 2)} ${Math.round(azimuth / 3)}` : ''}` };
  }

  g.citySkyline = { sun, shadowRatio, offShare, lit, sampleHeight, city, describe, layerKeys };
  if (!g.customElements) return;

  const html = (tag, props, parent) => { const el = Object.assign(document.createElement(tag), props); parent?.append(el); return el; };
  const dayOfYear = (date) => Math.round((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5);

  class CitySkyline extends HTMLElement {
    static observedAttributes = ['time', 'date', 'lat', 'lon', 'utc-offset', 'seed', 'clock', 'play', 'label'];

    num(name, fallback) {
      const raw = this.getAttribute(name);
      const n = raw === null ? fallback : Number(raw);
      if (raw !== null && !Number.isFinite(n)) throw new TypeError(`<city-skyline> ${name}="${raw}" is not a number`);
      return n;
    }

    get motionless() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }

    /* local date (as a UTC midnight) and local hour */
    now() {
      const offset = this.num('utc-offset', -new Date().getTimezoneOffset() / 60);
      const local = new Date(Date.now() + offset * 36e5);
      return { date: new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())), hour: local.getUTCHours() + local.getUTCMinutes() / 60 };
    }

    readTime() {
      const now = this.now();
      const rawDate = this.getAttribute('date');
      this.date = rawDate ? new Date(`${rawDate}T00:00:00Z`) : now.date;
      if (Number.isNaN(+this.date)) throw new TypeError(`<city-skyline> date="${rawDate}" is not YYYY-MM-DD`);
      const raw = this.getAttribute('time');
      if (raw === null) this.hour = this.hasAttribute('play') ? 15 : now.hour;
      else {
        const m = /^(\d{1,2}):(\d{2})$/.exec(raw);
        if (!m || +m[1] > 23 || +m[2] > 59) throw new TypeError(`<city-skyline> time="${raw}" is not HH:MM`);
        this.hour = +m[1] + +m[2] / 60;
      }
      this.played_h = 0;
    }

    /* the sun where the data says we are */
    sky() {
      const lat = this.num('lat', LAT_DEFAULT), day = dayOfYear(this.date);
      let solar = this.hour;
      if (this.hasAttribute('lon') && (this.hasAttribute('utc-offset') || this.hasAttribute('clock'))) {
        const offset = this.num('utc-offset', -new Date().getTimezoneOffset() / 60);
        solar += (sun(day, this.hour, lat).eqtime_min + 4 * this.num('lon') - 60 * offset) / 60;
      }
      return { ...sun(day, solar, lat), day };
    }

    /* under reduced motion a played day is one dusk frame */
    dusk() {
      this.hour = 12;
      for (let i = 0; i < 720 && this.sky().elevation > -3; i++) this.hour += 1 / 60;
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.stage) this.build();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.reset(), { signal });
      matchMedia('(forced-colors: active)').addEventListener('change', () => this.restyle(), { signal });
      document.addEventListener('visibilitychange', () => this.sync(), { signal });
      this.offTheme = g.atelier?.onTheme(() => this.restyle());
      document.fonts?.ready.then(() => this.abort && this.restyle());
      this.io = new IntersectionObserver((e) => { this.visible = e.at(-1).isIntersecting; this.sync(); });
      this.io.observe(this);
      this.ro = new ResizeObserver(() => { if (this.stage.clientWidth !== this.W) this.restyle(); });
      this.ro.observe(this.stage);
      this.watchRatio(signal);
      this.reset();
    }

    /* a zoom or a move to another screen can change the pixel ratio and leave the width alone */
    watchRatio(signal) {
      matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { this.W = 0; this.restyle(); this.watchRatio(signal); }, { signal, once: true });
    }

    disconnectedCallback() {
      this.stop();
      clearTimeout(this.tock);
      this.abort?.abort();
      this.abort = null;
      this.io?.disconnect();
      this.ro?.disconnect();
      this.offTheme?.();
    }

    attributeChangedCallback() { if (this.abort) this.reset(); }

    build() {
      this.stage = html('div', { className: 'city-skyline__stage', tabIndex: 0 });
      this.stage.setAttribute('role', 'slider');
      this.canvas = html('canvas', {}, this.stage);
      this.canvas.setAttribute('aria-hidden', 'true');
      const controls = html('div', { className: 'city-skyline__controls' });
      const label = html('label', { textContent: 'Hour ' }, controls);
      this.input = html('input', { type: 'range', min: 0, max: 1439, step: 10 }, label);
      this.said = html('output', { className: 'city-skyline__said' }, controls);
      this.button = html('button', { type: 'button', className: 'city-skyline__pause' }, controls);
      this.readout = html('p', { className: 'city-skyline__building' });
      this.prepend(this.stage, controls, this.readout);
      this.input.addEventListener('input', () => { this.following = false; this.touched = true; this.paused = true; this.hour = this.input.value / 60; this.draw(); this.sync(); });
      this.button.addEventListener('click', () => { if (this.played_h >= 24) this.played_h = 0; this.paused = !this.paused; this.sync(); });
      this.stage.addEventListener('keydown', (e) => {
        const n = this.order.length;
        const to = { ArrowRight: this.sel + 1, ArrowUp: this.sel + 1, ArrowLeft: this.sel - 1, ArrowDown: this.sel - 1, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        this.choose(Math.min(n - 1, Math.max(0, to)), true);
      });
      this.stage.addEventListener('pointermove', (e) => {
        const r = this.canvas.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * this.W, y = ((e.clientY - r.top) / r.height) * this.H;
        const hit = this.boxes.findLast((b) => x >= b.x && x <= b.x + b.w && y >= b.top && y <= this.ground);
        if (hit) this.choose(this.order.indexOf(hit), true);
      });
      this.stage.addEventListener('pointerleave', () => this.choose(this.sel, false));
      this.stage.addEventListener('focus', () => this.choose(this.sel, true));
      this.stage.addEventListener('blur', () => this.choose(this.sel, false));
    }

    get named() {
      return [...this.querySelectorAll(':scope > ul > li')].map((li) => {
        const height_m = Number(li.dataset.height);
        if (!(height_m > 0)) throw new TypeError(`<city-skyline>: "${li.textContent.trim()}" needs data-height in metres`);
        return { name: li.textContent.trim(), height_m, kind: li.dataset.kind };
      });
    }

    reset() {
      this.stop();
      clearTimeout(this.tock);
      this.readTime();
      this.following = this.hasAttribute('clock');
      if (this.following) Object.assign(this, this.now());
      this.touched = false;
      this.paused = false;
      const seed = this.num('seed', 1), named = this.named;
      this.buildings = named.length
        ? named.map((b, i) => ({ ...shape(i, seed, 'front', (i + 0.12) / named.length, 0.76 / named.length, b.height_m, b.kind), name: b.name }))
        : city({ seed });
      this.stage.setAttribute('aria-label', `${this.getAttribute('label') || 'City'} skyline: arrow keys move between buildings`);
      this.sel = 0;
      this.restyle();
      if (this.following) this.tick();
      this.sync();
    }

    /* at real time it redraws once a minute */
    tick() {
      this.tock = setTimeout(() => {
        if (!this.abort) return;
        if (this.following && !document.hidden && this.visible) { Object.assign(this, this.now()); this.draw(); }
        this.tick();
      }, 60000 - (Date.now() % 60000));
    }

    restyle() {
      this.painted = { back: {}, front: {} };
      this.shown = '';
      // here, not in reset: a theme stylesheet may arrive after the element does
      if (this.hasAttribute('play') && !this.hasAttribute('time') && !this.following && !this.touched && this.motionless) this.dusk();
      const style = getComputedStyle(this);
      const forced = matchMedia('(forced-colors: active)').matches;
      const read = (knob, token, system) => (forced ? system : style.getPropertyValue(knob).trim() || style.getPropertyValue(token).trim());
      this.ink = read('--city-skyline-ink', '--ink', 'CanvasText');
      this.paper = read('--city-skyline-paper', '--surface', 'Canvas');
      this.accent = read('--city-skyline-accent', '--accent', 'Highlight');
      const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const lum = (colour) => { probe.fillStyle = colour; probe.fillRect(0, 0, 1, 1); const [r, gr, b] = probe.getImageData(0, 0, 1, 1).data; return 0.21 * r + 0.72 * gr + 0.07 * b; };
      this.darkPaper = lum(this.paper) < 110;
      // night is washed in the darkest colour the theme has: its ink, or in a dark theme its page
      const page = read('--city-skyline-paper', '--bg', 'Canvas');
      this.dark = !this.darkPaper ? this.ink : lum(page) < lum(this.paper) ? page : this.paper;
      this.draw();
    }

    layout() {
      const W = this.stage.clientWidth;
      const H = Math.round(Math.min(420, Math.max(220, W * 0.44)));
      const ratio = Math.min(2, devicePixelRatio || 1);
      this.W = W; this.H = H; this.ground = H - Math.round(H * 0.14);
      const layer = () => document.createElement('canvas');
      this.back ??= layer(); this.front ??= layer(); this.towers ??= { back: layer(), front: layer() };
      for (const c of [this.canvas, this.back, this.front, this.towers.back, this.towers.front]) { c.width = W * ratio; c.height = H * ratio; }
      this.ratio = ratio;
      const tallest = Math.max(...this.buildings.map((b) => b.height_m));
      const perMetre = (this.ground * 0.86) / Math.max(120, tallest);
      this.boxes = this.buildings.map((b) => {
        const h = b.height_m * perMetre * (b.band === 'front' && !b.name ? NEAR : 1);
        return { b, x: Math.round(b.x * W), w: Math.max(3, Math.round(b.w * W)), top: Math.round(this.ground - h), h };
      });
      // windows: one floor's panes by glazing type, repeated up the tower; thin floors are merged
      let count = 0;
      for (const box of this.boxes) {
        const { b } = box;
        box.windows = [];
        const rows = Math.max(1, Math.min(b.floors, Math.floor(box.h / ROW_MIN_PX[b.glazing])));
        const rowH = box.h / rows;
        for (let row = 0; row < rows; row++) {
          const y = this.ground - (row + 1) * rowH;
          const inset = Math.round(box.w * b.tiers.findLast((t) => row / rows >= t.from).inset);
          const inner = box.w - inset * 2 - 2;
          if (inner < 2 || count >= WINDOWS_MAX) continue;
          for (const [bay, p] of glazing(b.glazing, inner, rowH).entries()) {
            box.windows.push({ px: box.x + inset + 1 + p.x, py: y + p.y, pw: Math.max(1, p.w), ph: Math.max(1, p.h), kind: b.kind, building: b.id, floor: Math.floor((row * b.floors) / rows), bay, floors: b.floors });
            count++;
          }
        }
      }
      this.order = [...this.boxes].sort((p, q) => p.x + p.w / 2 - (q.x + q.w / 2));
    }

    outline(ctx, box) {
      const { b, x, w, h } = box, ground = this.ground;
      const left = [], right = [];
      b.tiers.forEach((t, i) => {
        const y0 = ground - h * t.from, y1 = ground - h * (b.tiers[i + 1]?.from ?? 1), inset = Math.round(w * t.inset);
        left.push([x + inset, y0], [x + inset, y1]);
        right.unshift([x + w - inset, y1], [x + w - inset, y0]);
      });
      const inset = Math.round(w * b.tiers.at(-1).inset), top = ground - h, l = x + inset, tw = w - inset * 2, mid = l + tw / 2;
      const crown = b.crown === 'step' ? [[l + tw * 0.2, top], [l + tw * 0.2, top - 4], [l + tw * 0.38, top - 4], [l + tw * 0.38, top - 9], [l + tw * 0.62, top - 9], [l + tw * 0.62, top - 4], [l + tw * 0.8, top - 4], [l + tw * 0.8, top]]
        : b.crown === 'spire' ? [[mid - tw * 0.22, top], [mid, top - tw * 0.9], [mid + tw * 0.22, top]]
        : b.crown === 'slant' ? [[l + tw, top - tw * 0.5]]
        : b.crown === 'gable' ? [[mid, top - tw * 0.25]]
        : b.crown === 'bulkhead' ? [[l + tw * 0.55, top], [l + tw * 0.55, top - 6], [l + tw * 0.82, top - 6], [l + tw * 0.82, top]]
        : b.crown === 'sawtooth' ? [0, 1, 2].flatMap((k) => [[l + (tw * k) / 3, top - 5], [l + (tw * (k + 1)) / 3, top]])
        : b.crown === 'cornice' ? [[l - 2, top], [l - 2, top - 3], [l + tw + 2, top - 3], [l + tw + 2, top]] : [];
      ctx.beginPath();
      [...left, ...crown, ...right].forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      // the roofline is everything above the two feet
      return { l, tw, mid, top, roof: [...left, ...crown, ...right].slice(1, -1) };
    }

    lines(ctx, segments) {
      ctx.beginPath();
      for (const [[a, b], [c, d]] of segments) { ctx.moveTo(a, b); ctx.lineTo(c, d); }
      ctx.stroke();
    }

    /* one band of buildings, all windows unlit */
    paintBand(ctx, band, { night, sky }) {
      const { ink, paper, ground, darkPaper } = this;
      const far = band === 'back' && !this.named.length;
      for (const box of this.boxes.filter((bx) => bx.b.band === band)) {
        const { b, x, w, h } = box;
        const { mid, top, tw, roof } = this.outline(ctx, box);
        const street = b.band === 'front' && !b.name; // a terrace: party walls faint, the roofline carries
        ctx.globalAlpha = 1; ctx.fillStyle = paper; ctx.fill();
        // by night the walls are all but solid in a light theme; in a dark one they stand just off the sky
        ctx.fillStyle = ink; ctx.globalAlpha = darkPaper ? 0.1 * (1 - night) + (far ? 0.05 : 0.02) : night * (far ? 0.9 : 0.96) + (far ? 0 : 0.03 * (1 - night));
        ctx.fill();
        const edge = darkPaper || night < 0.5;
        ctx.strokeStyle = edge ? ink : paper;
        const strength = (far ? 0.55 : 0.95) * (edge ? 1 - 0.4 * night : 0.55);
        ctx.globalAlpha = street ? strength * 0.35 : strength; ctx.lineWidth = far || street ? 0.75 : 1.25;
        ctx.stroke();
        if (street) {
          ctx.beginPath();
          roof.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
          ctx.globalAlpha = strength; ctx.lineWidth = 1.5; ctx.stroke();
        }
        // the face turned from the sun is hatched
        if (sky.elevation > 0 && night < 0.6) {
          ctx.save(); ctx.clip();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.globalAlpha = (far ? 0.35 : 0.6) * (1 - night);
          const side = sky.azimuth < 180 ? x + w * 0.64 : x;
          this.lines(ctx, hatch(side, top - 2, w * 0.36, h + 2, 45, 3));
          ctx.restore();
        }
        // masts and tanks stand against the sky, so they stay in ink; the base course is on the wall
        ctx.strokeStyle = ink; ctx.globalAlpha = 0.8; ctx.lineWidth = 1;
        if (b.crown === 'mast') this.lines(ctx, [[[mid, top], [mid, top - tw * 1.1]], [[mid - 3, top - tw * 0.4], [mid + 3, top - tw * 0.4]]]);
        if (b.crown === 'tank' && w > 9) {
          // no two tanks sit or size alike
          const tx = x + w * (0.12 + (b.id % 5) * 0.13), tw2 = 5 + (b.id % 3), th = 4 + (b.id % 4);
          this.lines(ctx, [[[tx, top], [tx + 1, top - 3]], [[tx + tw2, top], [tx + tw2 - 1, top - 3]], [[tx, top - 3 - th], [tx + tw2 / 2, top - 6 - th]], [[tx + tw2, top - 3 - th], [tx + tw2 / 2, top - 6 - th]]]);
          ctx.strokeRect(tx, top - 3 - th, tw2, th);
        }
        // unlit glass; a curtain wall also shows its mullions the whole height
        ctx.fillStyle = ctx.strokeStyle = edge ? ink : paper;
        ctx.globalAlpha = darkPaper ? 0.2 : edge ? (far ? 0.3 : 0.45) : 0.16;
        for (const p of box.windows) ctx.fillRect(p.px, p.py, p.pw, p.ph);
        if (b.glazing === 'curtain') {
          ctx.lineWidth = 0.5;
          this.lines(ctx, box.windows.filter((p) => p.floor === 0 && p.bay).map((p) => [[p.px - 0.5, ground], [p.px - 0.5, ground - h * (b.tiers[1]?.from ?? 1)]]));
        }
      }
      ctx.globalAlpha = 1;
    }

    /* one cached band: sky or street, then its towers, which are only repainted when their own key changes */
    paintStatic(sky, night, band) {
      const { W, H, ground, ink, paper, ratio, darkPaper } = this;
      const keys = layerKeys(sky), painted = this.painted[band];
      const begin = (canvas) => { const ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'miter'; return ctx; };
      if (painted.towers !== keys.towers) {
        const ctx = begin(this.towers[band]);
        this.paintBand(ctx, band, { night, sky });
        if (band === 'front') {
          ctx.strokeStyle = darkPaper || night < 0.5 ? ink : paper; ctx.lineWidth = 2.5; ctx.globalAlpha = darkPaper ? 1 : 1 - 0.5 * night;
          this.lines(ctx, [[[0, ground], [W, ground]]]);
        }
      }
      const ctx = begin(this[band]);
      if (band === 'back') this.paintSky(ctx, sky, night); else this.paintStreet(ctx, sky, night);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(this.towers[band], 0, 0);
      this.painted[band] = keys;
    }

    paintSky(ctx, sky, night) {
      const { W, H, ground, ink, paper, darkPaper } = this;
      ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
      // night: a wash over the sky, so the lit windows carry the picture
      ctx.fillStyle = this.dark; ctx.globalAlpha = night * (darkPaper ? 1 : 0.8); ctx.fillRect(0, 0, W, ground); ctx.globalAlpha = 1;
      // sky: rules that thin upward; by night they close up, and in a dark theme they die away
      ctx.strokeStyle = darkPaper && night > 0.5 ? this.dark : ink; ctx.lineWidth = 0.5;
      ctx.globalAlpha = darkPaper ? 0.24 * (1 - night * 0.5) : 0.2 + 0.25 * night;
      const rules = [];
      for (let y = ground - 3, gap = 9 - 5.5 * night, i = 0; y > 2 && i < 200; i++, y -= gap, gap *= 1.07 - 0.062 * night) rules.push([[0, Math.round(y) + 0.5], [W, Math.round(y) + 0.5]]);
      this.lines(ctx, rules);
      ctx.globalAlpha = 1;
      if (sky.elevation > 0) {
        // facing south: east on the left
        const sx = Math.min(W - 16, Math.max(16, ((sky.azimuth - 60) / 240) * W)), sy = ground - (sky.elevation / 90) * (ground - 16);
        ctx.fillStyle = paper; ctx.strokeStyle = ink; ctx.lineWidth = 1.25;
        for (const r of [10, 6]) { ctx.beginPath(); ctx.arc(sx, sy, r, 0, 2 * Math.PI); if (r === 10) ctx.fill(); ctx.stroke(); }
      }
    }

    paintStreet(ctx, sky, night) {
      const { W, H, ground, ink, darkPaper } = this;
      // the street darkens with the town
      ctx.fillStyle = darkPaper ? this.dark : ink; ctx.globalAlpha = darkPaper ? night : 0.88 * night; ctx.fillRect(0, ground, W, H - ground); ctx.globalAlpha = 1;
      // ground shadows fall away from the sun, clipped to the strip of street in view
      const k = shadowRatio(sky.elevation), az = sky.azimuth * RAD;
      if (!k) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, ground, W, H - ground); ctx.clip();
      ctx.beginPath();
      for (const box of this.boxes.filter((bx) => bx.b.band === 'front')) {
        const dx = Math.sin(az) * k * box.h * 0.5, dy = Math.max(Math.min((H - ground) * 0.4, k * box.h * 0.2), -Math.cos(az) * k * box.h * 0.2);
        ctx.moveTo(box.x, ground); ctx.lineTo(box.x + box.w, ground); ctx.lineTo(box.x + box.w + dx, ground + dy); ctx.lineTo(box.x + dx, ground + dy); ctx.closePath();
      }
      ctx.clip();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.75;
      this.lines(ctx, hatch(0, ground, W, H - ground, 135, 3.5));
      ctx.restore();
    }

    /* the whole frame: cached line work, then the lit windows of each band over it */
    draw() {
      if (!this.buildings) return;
      // the width is read only after a restyle or resize: reading it every frame would force a layout
      if (!this.shown || this.laidFor !== this.buildings) {
        const width = this.stage.clientWidth;
        if (!width) return;
        if (this.W !== width || this.laidFor !== this.buildings) { this.layout(); this.laidFor = this.buildings; this.painted = { back: {}, front: {} }; }
      }
      const sky = this.sky();
      const night = nightOf(sky.elevation);
      const keys = layerKeys(sky);
      const stale = ['back', 'front'].filter((band) => this.painted[band].towers !== keys.towers || this.painted[band].under !== keys.under);
      // while the day plays, the bands take turns, one a frame, to keep every frame short
      const turns = this.raf && this.painted.back.towers && this.painted.front.towers ? 1 : 2;
      for (const band of stale.slice(0, turns)) this.paintStatic(sky, night, band);
      const when = { hour: ((this.hour % 24) + 24) % 24, elevation: sky.elevation, day: sky.day };
      // by day a lit window in a light theme would vanish into the paper, so it waits for dusk
      const glazed = night > 0.3 || this.darkPaper;
      const panes = { back: [], front: [] };
      let on = 0, all = 0, seen = 0;
      for (const box of this.boxes) {
        box.lit = 0;
        for (const w of box.windows) {
          all++;
          if (!lit(w, when)) continue;
          box.lit++; on++;
          if (glazed) { panes[box.b.band].push(w); seen = Math.imul(seen ^ all, 16777619); }
        }
      }
      // a frame that would come out the same is not drawn: most of a day is
      const shown = [...Object.values(this.painted.back), ...Object.values(this.painted.front), panes.back.length, panes.front.length, seen, this.marked?.b.id].join();
      if (shown !== this.shown) { this.shown = shown; this.composite(panes); }
      this.state = { date: this.date, hour: this.hour, elevation: sky.elevation, share: all ? on / all : 0 };
      this.input.value = Math.floor((((this.hour % 24) + 24) % 24) * 60);
      this.input.setAttribute('aria-valuetext', clockText(this.hour));
      this.said.textContent = describe(this.state);
      this.tell();
    }

    composite(panes) {
      const ctx = this.canvas.getContext('2d');
      const glass = this.darkPaper ? this.ink : this.paper; // lit is the lighter of the two
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const band of ['back', 'front']) {
        ctx.drawImage(this[band], 0, 0);
        ctx.save();
        ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
        ctx.fillStyle = glass;
        ctx.beginPath();
        for (const w of panes[band]) ctx.rect(w.px, w.py, w.pw, w.ph);
        ctx.fill();
        ctx.restore();
      }
      if (this.marked) {
        ctx.save();
        ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
        this.outline(ctx, this.marked);
        ctx.lineWidth = 2.5; ctx.strokeStyle = this.accent; ctx.stroke();
        ctx.restore();
      }
    }

    buildingText(i) {
      const box = this.order[i];
      const name = box.b.name ?? `Building ${i + 1} of ${this.order.length}`;
      const percent = box.windows.length ? Math.round((100 * box.lit) / box.windows.length) : 0;
      return `${name}: ${Math.round(box.b.height_m)}\u00a0m, ${box.b.floors}\u00a0floors, ${percent}% of windows lit`;
    }

    tell() {
      if (!this.order) return;
      const text = this.buildingText(this.sel);
      this.stage.setAttribute('aria-valuemin', 1);
      this.stage.setAttribute('aria-valuemax', this.order.length);
      this.stage.setAttribute('aria-valuenow', this.sel + 1);
      this.stage.setAttribute('aria-valuetext', text);
      this.readout.textContent = this.marked ? text : 'Point at a building, or focus the drawing and use the arrow keys.';
    }

    choose(i, on) {
      this.sel = i;
      this.marked = on ? this.order[i] : null;
      this.draw();
    }

    sync() {
      if (!this.abort) return;
      const plays = this.hasAttribute('play') && !this.motionless;
      this.button.hidden = !plays;
      this.button.textContent = this.paused || this.played_h >= 24 ? 'Play the day' : 'Pause';
      if (!plays || this.paused || this.played_h >= 24 || !this.visible || document.hidden) return this.stop();
      if (this.raf) return;
      let last_ms;
      const frame = (now_ms) => {
        this.raf = requestAnimationFrame(frame);
        last_ms ??= now_ms;
        if (now_ms - last_ms < PLAY_FRAME_MS) return;
        const step_h = Math.min((now_ms - last_ms) / 1000, 0.2) * PLAY_HOURS_PER_S; // 1 h every 10 s
        last_ms = now_ms;
        this.hour = (this.hour + step_h) % 24;
        this.played_h += step_h;
        this.draw();
        if (this.played_h >= 24) this.sync();
      };
      this.raf = requestAnimationFrame(frame);
    }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  customElements.define('city-skyline', CitySkyline);
})(globalThis);
