/* <strip-chart label="Fridge 2" unit="°C" min="0" max="10" seconds="60">. el.push(4.2) records, el.mark('door open') annotates.
   expires="seconds" says how old a sample may get before the source counts as silent.
   Needs ../../assets/instrument.js and strip-chart.css. */
(function () {
  const SAMPLES_MAX = 3000, MARKS_MAX = 40;
  // without `expires`: silent after this many median intervals, never sooner than the floor (timer jitter, throttled tabs)
  const INTERVALS_MISSED = 5, INTERVALS_SEEN = 20, SILENT_MIN_ms = 5000, MID_ROOM_px = 48, TIMEOUT_MAX_ms = 2 ** 31 - 1;
  const SYSTEM = { '--ink-2': 'CanvasText', '--ink-3': 'CanvasText', '--bg': 'Canvas', '--surface': 'Canvas', '--strip-chart-paper': 'Canvas', '--accent': 'Highlight', '--strip-chart-ink': 'Highlight' };
  const add = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; parent.append(n); return n; };

  class StripChart extends HTMLElement {
    connectedCallback() {
      if (!this.canvas) {
        this.classList.add('strip-chart');
        const head = add('div', 'strip-chart__head', this);
        add('span', 'strip-chart__label', head).textContent = this.getAttribute('label') || 'Signal';
        this.latest = add('output', 'strip-chart__value', head);
        this.latest.setAttribute('aria-live', 'off'); // the rate-limited twin speaks instead
        this.latest.textContent = 'no signal';
        const button = add('button', 'strip-chart__pause', head);
        button.type = 'button';
        button.textContent = 'Pause paper';
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-label', `Pause paper, ${this.getAttribute('label') || 'Signal'}`);
        button.onclick = () => {
          this.held = this.held === null ? performance.now() : null;
          button.setAttribute('aria-pressed', String(this.held !== null));
          if (this.held === null) this.show();
          this.run();
          this.draw();
        };
        this.canvas = add('canvas', 'strip-chart__paper', this);
        this.canvas.setAttribute('aria-hidden', 'true');
        this.details = add('details', 'strip-chart__data', this);
        add('summary', '', this.details).textContent = `Readings, ${this.getAttribute('label') || 'Signal'}`;
        this.table = add('div', '', this.details);
        this.details.ontoggle = () => this.tabulate();
        this.twin = instrument.twin(this, 10000);
        this.samples = [];
        this.marks = [];
        this.held = null;
      }
      this.visible = true;
      this.observer = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.run(); });
      this.observer.observe(this);
      this.resizer = new ResizeObserver(() => this.draw());
      this.resizer.observe(this.canvas);
      this.onVisibility = () => this.run();
      document.addEventListener('visibilitychange', this.onVisibility);
      this.offTheme = window.atelier?.onTheme(() => { this.run(); this.draw(); });
      this.run();
      this.show();
    }
    disconnectedCallback() {
      this.stop();
      clearTimeout(this.expiry);
      this.observer.disconnect();
      this.resizer.disconnect();
      document.removeEventListener('visibilitychange', this.onVisibility);
      this.offTheme?.();
    }
    span_ms() { return (Number(this.getAttribute('seconds')) || 60) * 1000; }
    // how long after a sample the source counts as silent; unknown (Infinity) until there is an interval to judge by
    expires_ms() {
      const given = this.getAttribute('expires');
      if (given !== null) {
        if (!(Number(given) > 0)) throw new RangeError(`strip-chart: expires is a number of seconds above 0, got "${given}"`);
        return Number(given) * 1000;
      }
      const recent = this.samples.slice(-INTERVALS_SEEN - 1);
      if (recent.length < 2) return Infinity;
      const gaps = recent.slice(1).map(([t], i) => t - recent[i][0]).sort((a, b) => a - b);
      return Math.max(SILENT_MIN_ms, INTERVALS_MISSED * gaps[gaps.length >> 1]);
    }
    push(value, at_ms = performance.now()) {
      if (!Number.isFinite(value)) throw new RangeError(`strip-chart: ${value} is not a number`);
      this.samples.push([at_ms, value]);
      if (this.samples.length > SAMPLES_MAX) this.samples.shift();
      if (this.held !== null) return; // still recording, but the reading stays put
      this.show();
    }
    show() {
      clearTimeout(this.expiry);
      const last = this.samples[this.samples.length - 1];
      if (!last || this.held !== null) return; // paused: the reading stays as it was
      const limit_ms = this.expires_ms(), age_ms = performance.now() - last[0], silent = age_ms > limit_ms;
      const value = +last[1].toFixed(2), unit = this.getAttribute('unit') || '';
      const text = silent
        ? `no signal since ${new Date(Date.now() - age_ms).toTimeString().slice(0, 8)}, last\u00a0${value}${unit && `\u00a0${unit}`}`
        : `${value} ${unit}`;
      if (!silent && limit_ms < Infinity) this.expiry = setTimeout(() => this.show(), Math.min(TIMEOUT_MAX_ms, limit_ms - age_ms + 1));
      if (silent !== this.silent) { this.silent = silent; this.tabled_ms = 0; }
      this.latest.classList.toggle('strip-chart__value--silent', silent);
      if (text !== this.latest.textContent) {
        this.latest.textContent = text;
        this.twin.say(`${this.getAttribute('label') || 'Signal'} ${text}`);
      }
      if (this.details.open && performance.now() - (this.tabled_ms || 0) > 1000) this.tabulate();
    }
    // the visible window in twelve slices, oldest first, with the marks that fall in each
    tabulate() {
      if (!this.details.open) return;
      const now = this.tabled_ms = this.held ?? performance.now(), slice = this.span_ms() / 12;
      const table = document.createElement('table');
      const row = (cells, tag = 'td') => { const tr = add('tr', '', table); cells.forEach((c) => { add(tag, '', tr).textContent = c; }); };
      row(['Seconds ago', 'Low', 'High', 'Marks'], 'th');
      for (let i = 11; i >= 0; i--) {
        const from = now - (i + 1) * slice, to = now - i * slice;
        const inside = ([t]) => t > from && t <= to;
        const values = this.samples.filter(inside).map((s) => s[1]);
        const marks = this.marks.filter(inside).map((m) => m[1]).join(', ');
        if (!values.length && !marks) continue;
        const range = values.length ? [Math.min(...values), Math.max(...values)].map((v) => +v.toFixed(2)) : ['', ''];
        row([`${Math.round((i + 1) * slice / 1000)} to ${Math.round(i * slice / 1000)}`, ...range, marks]);
      }
      if (this.silent) table.createCaption().textContent = this.latest.textContent;
      this.table.replaceChildren(table);
    }
    mark(text, at_ms = performance.now()) {
      this.marks.push([at_ms, String(text)]);
      if (this.marks.length > MARKS_MAX) this.marks.shift();
      if (this.held !== null) return;
      this.twin.say(`Marked: ${text}`);
    }
    stop() { cancelAnimationFrame(this.frame); clearInterval(this.timer); this.frame = this.timer = 0; }
    run() {
      this.stop();
      if (!this.visible || document.hidden || this.held !== null) return;
      if (instrument.still(this)) { this.draw(); this.timer = setInterval(() => this.draw(), 1000); return; }
      const loop = () => { this.draw(); this.frame = requestAnimationFrame(loop); };
      this.frame = requestAnimationFrame(loop);
    }
    draw() {
      const c = this.canvas, w = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      if (!w || !h) return;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const g = c.getContext('2d'), css = getComputedStyle(this);
      // a canvas is not repainted by forced colours, so ask for the system colours by name
      const forced = matchMedia('(forced-colors: active)').matches;
      const token = (n) => (forced && SYSTEM[n]) || css.getPropertyValue(n).trim();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      let now = this.held ?? performance.now();
      if (instrument.stepped(this)) now = Math.floor(now / 250) * 250; // the paper ticks forward
      const span = this.span_ms(), margin = 18, nib = w - 14;
      const min = Number(this.getAttribute('min') ?? 0), max = Number(this.getAttribute('max') ?? 100);
      const x = (t) => nib - (now - t) / span * nib;
      const y = (v) => margin + (1 - Math.min(1, Math.max(0, (v - min) / (max - min)))) * (h - margin * 2);
      const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      g.font = `11px ${token('--font-mono')}`;
      // printed grid travels with the paper
      g.lineWidth = 1;
      g.strokeStyle = token('--ink-3');
      const step = span / 12;
      for (let t = Math.ceil((now - span) / step) * step; t <= now; t += step) {
        g.globalAlpha = Math.round(t / step) % 4 ? 0.12 : 0.28;
        line(x(t), margin, x(t), h - margin);
      }
      for (let i = 0; i <= 8; i++) { g.globalAlpha = i % 2 ? 0.12 : 0.28; line(0, y(min + (max - min) * i / 8), w, y(min + (max - min) * i / 8)); }
      g.globalAlpha = 1;
      // sprocket holes
      g.fillStyle = token('--bg');
      for (let t = Math.ceil((now - span) / step) * step; t <= now + step; t += step) {
        for (const cy of [margin / 2 - 1, h - margin / 2 + 1]) { g.beginPath(); g.arc(x(t), cy, 3, 0, 7); g.fill(); g.stroke(); }
      }
      g.textAlign = 'left';
      // the holes own the top and bottom margins: the top number hangs under its line, the others sit on theirs
      const numbers = [[max, 'top', 3], [min, 'alphabetic', -3]];
      if (h - margin * 2 >= MID_ROOM_px) numbers.push([(min + max) / 2, 'alphabetic', -3]);
      // where a mark's text may start without running into a number
      const clear_px = Math.max(30, ...numbers.map(([v]) => g.measureText(+v.toFixed(2)).width + 10));
      // drawn over the trace, each on a slip of bare paper, so no line strikes a number through
      const scale = () => {
        for (const [v, baseline, dy] of numbers) {
          g.textBaseline = baseline;
          const m = g.measureText(+v.toFixed(2));
          g.fillStyle = token('--strip-chart-paper') || token('--surface');
          g.fillRect(0, y(v) + dy - m.actualBoundingBoxAscent - 1, m.width + 6, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2);
          g.fillStyle = token('--ink-3');
          g.fillText(+v.toFixed(2), 4, y(v) + dy);
        }
        g.textBaseline = 'alphabetic';
      };
      g.strokeStyle = g.fillStyle = token('--ink-2');
      g.setLineDash([3, 3]);
      for (const [t, text] of this.marks) {
        if (t < now - span || t > now) continue;
        line(x(t), margin, x(t), h - margin);
        const tw = g.measureText(text).width;
        g.fillText(text, Math.max(clear_px, Math.min(x(t) + 4, nib - tw)), margin + 11);
      }
      g.setLineDash([]);
      const seen = this.samples.filter(([t]) => t <= now);
      if (!seen.length) return scale();
      g.strokeStyle = g.fillStyle = token('--strip-chart-ink') || token('--accent');
      g.lineWidth = 1.8;
      g.lineJoin = 'round';
      g.beginPath();
      const limit_ms = this.expires_ms();
      seen.forEach(([t, v], i) => {
        if (i && t - seen[i - 1][0] <= limit_ms) return g.lineTo(x(t), y(v));
        g.moveTo(x(t) - 1, y(v)); g.lineTo(x(t), y(v)); // a tick, so a lone sample still shows
      });
      const [last_ms, last_value] = seen[seen.length - 1], last = y(last_value);
      // the pen runs on only while the source is known to be alive
      const live = limit_ms < Infinity && now - last_ms <= limit_ms;
      if (live) g.lineTo(nib, last);
      g.stroke();
      if (!live) return scale();
      // pen arm and nib
      g.beginPath(); g.moveTo(nib, last); g.lineTo(w, last - 5); g.lineTo(w, last + 5); g.fill();
      scale();
    }
  }
  customElements.define('strip-chart', StripChart);
})();
