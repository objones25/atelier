/* <interchange-plan volumes='{"westbound":{"through":2300,"left":400,"right":400},"southbound":{...},"eastbound":{...},"northbound":{...}}' seed="1" label="Junction 7">
   Where is the queue forming? A full cloverleaf in plan: SVG roads, canvas traffic. Volumes are vehicles per hour, also el.volumes.
   Load ../../assets/facade.js and interchange-sim.js first. el.describe() is the sentence under the plate. */
(function (g) {
  const { node: svg, html } = g.structuresFacade;
  const APPROACHES = ['westbound', 'southbound', 'eastbound', 'northbound'];
  const HALF = 450, RATE = 4, WARM_S = 300, STILL_S = 600, BUDGET_MS = 2, STEPS_MAX = 4, SAY_MS = 4000, GLYPH_PX = 140, DECK = 15.6;
  // below CROP_PX a car would be under 3 px, so the plan is cut to the crossing; below KEY_PX a label would cover road
  const CROP_PX = 380, CROP_HALF = 110, KEY_PX = 700;
  const metres = (m) => `${Math.round(m / 5) * 5}\u00a0m`;
  // text is written only when it changes: draw() runs every frame
  const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* one queue in words: "weave, westbound: 140 m, growing, 25 waiting to enter" */
  function words(q) {
    const where = `${q.place}, ${APPROACHES[q.a]}`;
    const road = q.length_m ? `${metres(q.length_m)}${q.trend ? `, ${q.trend}` : ''}` : '';
    const waiting = q.waiting ? `${q.waiting}\u00a0waiting to enter` : '';
    return `${where}: ${[road, waiting].filter(Boolean).join(', ')}`;
  }

  function describe({ queues, missed, capped, pending }) {
    // until the run-up ends, an empty list of queues is not yet a finding
    const parts = [pending ? `The model ${pending}.` : queues.length ? `Longest queue at the ${words(queues[0])}.` : 'No queue anywhere.'];
    if (missed) parts.push(`${missed}\u00a0driver${missed === 1 ? '' : 's'} gave up and missed an exit.`);
    if (capped) parts.push(`${capped}\u00a0arrivals were turned away: an entry queue is full.`);
    return parts.join(' ');
  }

  /* volumes scaled by the two sliders, each movement clamped to what the model accepts */
  function scaled(volumes, all, left, max) {
    return Object.fromEntries(APPROACHES.map((name) => [name, Object.fromEntries(['through', 'left', 'right'].map((move) => {
      const q = volumes?.[name]?.[move];
      if (!(q >= 0 && q <= max)) throw new RangeError(`<interchange-plan>: ${name}.${move} is ${q}; give vehicles per hour, 0 to ${max}`);
      return [move, Math.min(max, Math.round((q * all * (move === 'left' ? left : 1)) / 100 ** (move === 'left' ? 2 : 1)))];
    }))]));
  }

  class InterchangePlan extends HTMLElement {
    static observedAttributes = ['volumes', 'seed', 'label'];

    get volumes() { return JSON.parse(this.getAttribute('volumes')); }
    set volumes(v) { this.setAttribute('volumes', JSON.stringify(v)); }
    get motionless() { return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0; }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.stage) this.build();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.reset(), { signal });
      matchMedia('(forced-colors: active)').addEventListener('change', () => this.restyle(), { signal });
      document.addEventListener('visibilitychange', () => this.sync(), { signal });
      // a theme that stops or starts motion changes what is run, not only how it is painted
      this.offTheme = g.atelier?.onTheme(() => (this.motionless === this.still ? this.restyle() : this.reset()));
      this.io = new IntersectionObserver((e) => { this.visible = e.at(-1).isIntersecting; this.sync(); });
      this.io.observe(this);
      this.ro = new ResizeObserver(() => { if (this.stage.clientWidth !== this.W) this.restyle(); });
      this.ro.observe(this.stage);
      this.reset();
    }

    disconnectedCallback() {
      this.stop();
      this.abort?.abort();
      this.abort = null;
      this.io?.disconnect();
      this.ro?.disconnect();
      this.offTheme?.();
      this.hush();
    }

    attributeChangedCallback() { if (this.abort) this.reset(); }

    build() {
      this.stage = html('div', { className: 'interchange__stage' });
      this.drawing = roads(this.stage);
      this.roadDiscs = paved();
      this.canvas = html('canvas', {}, this.stage);
      this.canvas.setAttribute('aria-hidden', 'true');
      this.tags = html('div', { className: 'interchange__tags' }, this.stage);
      this.tags.setAttribute('aria-hidden', 'true');
      for (const name of APPROACHES) html('span', { className: `interchange__road interchange__road--${name}`, textContent: name }, this.tags);
      this.badges = Array.from({ length: 3 }, (_, i) => html('span', { className: 'interchange__badge', textContent: String(i + 1), hidden: true }, this.tags));
      this.labels = Array.from({ length: 3 }, () => html('span', { className: 'interchange__queue', hidden: true }, this.tags));
      this.key = html('div', { className: 'interchange__key' });
      this.key.setAttribute('aria-hidden', 'true');

      const controls = html('div', { className: 'interchange__controls' });
      const slider = (text, min, max, step) => {
        const label = html('label', { textContent: `${text} ` }, controls);
        const input = html('input', { type: 'range', min, max, step, value: 100 }, label);
        const out = html('output', { textContent: '100%' }, label);
        input.addEventListener('input', () => { out.textContent = `${input.value}%`; input.setAttribute('aria-valuetext', `${input.value}% of the given volumes`); this.reset(); });
        return input;
      };
      this.all = slider('All traffic', 50, 150, 5);
      this.left = slider('Left turns (loops)', 0, 200, 10);
      this.button = html('button', { type: 'button', className: 'interchange__pause' }, controls);
      this.button.addEventListener('click', () => { this.paused = !this.paused; this.sync(); });

      // the sentence on screen keeps pace with the plate; a second copy, out of sight, is what gets read, no oftener than SAY_MS
      this.said = html('p', { className: 'interchange__said' });
      this.said.setAttribute('aria-hidden', 'true');
      this.heard = html('p', { className: 'interchange__heard' });
      this.heard.setAttribute('aria-live', 'polite');
      this.saidAt = -Infinity;
      this.note = html('p', { className: 'interchange__note' });
      const details = html('details', { className: 'interchange__data' });
      html('summary', { textContent: 'Volumes and queues' }, details);
      const table = (caption, heads) => {
        const t = html('table', {}, details);
        html('caption', { textContent: caption }, t);
        const row = html('tr', {}, html('thead', {}, t));
        for (const h of heads) html('th', { scope: 'col', textContent: h }, row);
        const body = html('tbody', {}, t);
        return APPROACHES.map((name) => { const tr = html('tr', {}, body); html('th', { scope: 'row', textContent: name }, tr); return heads.slice(1).map(() => html('td', {}, tr)); });
      };
      this.volumeCells = table('Vehicles per hour', ['approach', 'through', 'left', 'right']);
      this.queueCells = table('Longest queue on each approach', ['approach', 'queue', 'waiting', 'km/h', 'missed']);
      this.append(this.stage, this.key, controls, this.said, this.heard, this.note, details);
    }

    reset() {
      this.stop();
      const seed = Number(this.getAttribute('seed') ?? 1);
      if (!Number.isInteger(seed)) throw new TypeError(`<interchange-plan>: seed="${this.getAttribute('seed')}" is not a whole number`);
      if (!this.hasAttribute('volumes')) throw new TypeError('<interchange-plan> needs volumes');
      const volumes = scaled(this.volumes, Number(this.all.value), Number(this.left.value), g.interchangeSim.VOLUME_MAX);
      this.sim = g.interchangeSim.create({ volumes, seed });
      APPROACHES.forEach((name, a) => ['through', 'left', 'right'].forEach((move, i) => { this.volumeCells[a][i].textContent = volumes[name][move].toLocaleString('en-US'); }));
      this.stage.setAttribute('role', 'img');
      this.hush();
      this.said.textContent = '';
      this.heard.textContent = '';
      this.stage.setAttribute('aria-label', `${this.getAttribute('label') || 'Cloverleaf interchange'}, plan`);
      this.still = this.motionless;
      this.warm = Math.round((this.still ? STILL_S : WARM_S) / g.interchangeSim.DT);
      this.warmFrom = this.warm;
      this.queues = [];
      this.history = new Map();
      this.lag = 0;
      this.restyle();
      this.sync();
    }

    restyle() {
      const W = this.stage.clientWidth;
      if (!W || !this.sim) return;
      this.W = W;
      this.glyph = W < GLYPH_PX;
      this.classList.toggle('interchange--glyph', this.glyph);
      const ratio = Math.min(2, devicePixelRatio || 1);
      this.half = !this.glyph && W < CROP_PX ? CROP_HALF : HALF;
      this.classList.toggle('interchange--crop', this.half < HALF);
      this.classList.toggle('interchange--key', W < KEY_PX);
      (W < KEY_PX ? this.key : this.tags).append(...this.labels);
      this.drawing.setAttribute('viewBox', `${-this.half} ${-this.half} ${2 * this.half} ${2 * this.half}`);
      this.scale = W / (2 * this.half);
      this.ratio = ratio;
      this.canvas.width = this.canvas.height = Math.round(W * ratio);
      this.drawing.style.setProperty('--interchange-px', String(1 / this.scale));
      const style = getComputedStyle(this), forced = matchMedia('(forced-colors: active)').matches;
      const read = (knob, token, system) => (forced ? system : style.getPropertyValue(knob).trim() || style.getPropertyValue(token).trim());
      this.ink = read('--interchange-car', '--ink', 'CanvasText');
      this.accent = read('--interchange-worst', '--accent', 'Highlight');
      this.draw();
    }

    step(n) {
      for (let i = 0; i < n; i++) this.sim.step();
    }

    /* queues are read twice a model second; the trend compares with 30 s before */
    measure() {
      const slot = Math.floor(this.sim.t * 2);
      if (slot === this.slot && this.queues.length) return;
      this.slot = slot;
      this.queues = this.sim.queues();
      this.speeds = APPROACHES.map((_, a) => Math.round(this.sim.speed(a) * 3.6));
      for (const q of this.queues) {
        const past = this.history.get(q.link) ?? [];
        past.push([this.sim.t, q.vehicles]);
        while (past.length > 1 && past[0][0] < this.sim.t - 30) past.shift();
        this.history.set(q.link, past);
        const change = q.vehicles - past[0][1];
        q.trend = past.length < 2 ? '' : change > 3 ? 'growing' : change < -3 ? 'shrinking' : 'steady';
      }
    }

    state() {
      const { missed, capped } = this.sim.totals;
      return { queues: this.queues, missed: missed.reduce((a, b) => a + b, 0), capped, pending: this.pending() };
    }

    pending() { return this.warm > 0 && !this.queues.length ? (this.sim.t ? 'is still running ahead' : 'has not run yet') : ''; }

    describe() { return describe(this.state()); }

    /* the sentence and the table, from the measurement the key was just written from */
    tell() {
      write(this.said, this.describe());
      const pending = this.pending();
      APPROACHES.forEach((_, a) => {
        const cells = this.queueCells[a];
        if (pending) return cells.forEach((cell) => write(cell, this.sim.t ? '\u2026' : 'not run yet'));
        const worst = this.queues.find((x) => x.a === a);
        write(cells[0], worst?.length_m ? `${metres(worst.length_m)}, ${worst.place}` : 'none');
        write(cells[1], String(this.sim.waiting(a)));
        write(cells[2], String(this.speeds[a]));
        write(cells[3], String(this.sim.totals.missed[a]));
      });
    }

    /* one announcement per SAY_MS at most; one that comes too soon is kept for when it is allowed, paused or not */
    announce() {
      if (this.heard.textContent === this.said.textContent) return;
      const wait_ms = this.saidAt + SAY_MS - performance.now();
      if (wait_ms > 0) { this.due ??= setTimeout(() => { this.due = undefined; this.announce(); }, wait_ms); return; }
      this.saidAt = performance.now();
      this.heard.textContent = this.said.textContent;
    }

    hush() {
      clearTimeout(this.due);
      this.due = undefined;
    }

    draw() {
      if (!this.sim || !this.W) return;
      const warming = this.warm > 0, motionless = this.motionless;
      write(this.note, warming
        ? `Running the model ahead: ${clock((this.warmFrom - this.warm) * g.interchangeSim.DT)} of ${clock(this.warmFrom * g.interchangeSim.DT)}.`
        : `Illustrative model of an older, tight cloverleaf, not a forecast. Its loops carry up to 1,720\u00a0veh/h, above the 800 to 1,200 a state manual expects. ${motionless ? `A still after ${STILL_S / 60} minutes of traffic.` : `${RATE}× real time.`}${this.half < HALF ? ` Showing the crossing and its four weaving lanes, ${2 * CROP_HALF}\u00a0m across; the sentence and table cover the whole plan.` : ''}`);
      const ctx = this.canvas.getContext('2d');
      ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
      ctx.clearRect(0, 0, this.W, this.W);
      // a reduced-motion reader gets one still at the end, not a film of the catching up
      if (this.glyph || (warming && motionless)) {
        if (!this.glyph) this.tell();
        for (const l of [...this.labels, ...this.badges]) l.hidden = true;
        return;
      }
      this.measure();
      this.traffic(ctx);
      this.marks(ctx);
      this.tell();
      if (!warming) this.announce();
    }

    px(x, y) { return [(x + this.half) * this.scale, (this.half - y) * this.scale]; }

    traffic(ctx) {
      const { point, LEN } = g.interchangeSim, worst = this.queues[0], lead = this.lag;
      const body = [new Path2D(), new Path2D()], nose = [new Path2D(), new Path2D()];
      for (const l of this.sim.links) {
        const under = l.kind === 'main' && l.a % 2 === 0;
        l.lanes.forEach((lane, li) => {
          for (const veh of lane) {
            const [x, y, h] = point(l.id, li, veh.x + veh.v * lead);
            // nose or tail under the deck hides the car
            if (Math.abs(x) > this.half || Math.abs(y) > this.half || (under && (Math.abs(x) < DECK || Math.abs(x - Math.cos(h) * LEN) < DECK))) continue;
            const hot = worst && l.id === worst.link && veh.v < 5 && veh.x <= worst.head + 1 && veh.x >= worst.tail - 1 ? 1 : 0;
            const [px, py] = this.px(x, y), dx = Math.cos(h) * this.scale, dy = -Math.sin(h) * this.scale;
            body[hot].moveTo(px, py); body[hot].lineTo(px - dx * LEN, py - dy * LEN);
            nose[hot].moveTo(px, py); nose[hot].lineTo(px - dx * 1.6, py - dy * 1.6);
          }
        });
      }
      const wide = Math.max(1.1, 2.2 * this.scale);
      [this.ink, this.accent].forEach((colour, i) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = wide; ctx.stroke(body[i]);
        ctx.lineWidth = wide * 1.5; ctx.stroke(nose[i]);
      });
    }

    /* a bracket along the outer shoulder of each of the three longest queues, numbered to match its label: no leader lines */
    marks(ctx) {
      const { point, LEN } = g.interchangeSim, drawn = [];
      const shown = this.queues.filter((q) => q.length_m || q.waiting).slice(0, 3);
      this.labels.forEach((label, i) => {
        const q = shown[i], badge = this.badges[i];
        label.hidden = !q;
        badge.hidden = true;
        if (!q) return;
        const main = q.link.startsWith('main'), off = main ? 12 : 10;
        const beside = (s) => { const [x, y, h] = point(q.link, main ? 1 : 0, s); return [x + Math.sin(h) * off, y - Math.cos(h) * off, h]; };
        const inside = ([x, y]) => Math.abs(x) <= this.half - 4 && Math.abs(y) <= this.half - 4;
        // a queue wholly beyond the plate, or waiting to enter, is marked where the road enters it
        // s is the nose: the last car reaches a car length further back
        const from = q.length_m ? q.tail - LEN : 450, to = q.length_m ? Math.max(q.head, from + 12) : 520;
        let pts = [];
        for (let s = from; s < to; s += 4) pts.push(beside(s));
        pts.push(beside(to));
        const visible = pts.filter(inside);
        pts = visible.length > 1 ? visible : [beside(450), beside(520)].filter(inside);
        const colour = i ? this.ink : this.accent, width = i ? 1.25 : 2.25;
        const line = (points, dashed, lineWidth) => {
          ctx.strokeStyle = colour;
          ctx.lineWidth = lineWidth;
          ctx.setLineDash(dashed ? [2, 3] : []);
          ctx.beginPath();
          points.forEach(([x, y], k) => { const [px, py] = this.px(x, y); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
          ctx.stroke();
        };
        // the lower road's queue carries on under the deck: hidden lines in its lanes, the drafting way, and no cars
        const under = main && q.a % 2 === 0 && q.length_m > 0;
        const [left, right] = [-DECK, DECK];
        const span = [point(q.link, 1, from)[0], point(q.link, 1, q.head)[0]];
        if (under && Math.min(...span) < left && Math.max(...span) > right) {
          for (const lane of [1, 2]) {
            const y = point(q.link, lane, 0)[1];
            line([[left, y], [right, y]], true, 1);
          }
        }
        if (!pts.length) return;
        line(pts, false, width);
        for (const [x, y, h] of [pts[0], pts[pts.length - 1]]) line([[x, y], [x - Math.sin(h) * 6, y + Math.cos(h) * 6]], false, width);
        drawn.push({ badge, pts, i });
      });
      const taken = [...this.tags.querySelectorAll('.interchange__road'), this.drawing.querySelector('.interchange__locator-paper')];
      for (const { badge, pts, i } of drawn) {
        badge.classList.toggle('interchange__badge--worst', !i);
        this.pin(badge, pts, drawn.filter((d) => d.i !== i).flatMap((d) => d.pts), taken);
        taken.push(badge);
      }
      const corners = new Map();
      shown.forEach((q, i) => {
        const label = this.labels[i];
        write(label, `${i + 1}. ${i ? '' : 'Longest: '}${words(q)}`);
        label.classList.toggle('interchange__queue--worst', !i);
        if (this.W < KEY_PX) return;
        // a wide plate has room in its corners, outside the outer ramps: each label takes the one nearest its queue
        const main = q.link.startsWith('main');
        const [x0, y0] = point(q.link, main ? 1 : 0, (q.head + q.tail) / 2);
        const right = x0 > 0, low = y0 < 0;
        // measured at the left edge: near the right one an absolute box would wrap narrower than it ends up
        label.style.left = '0';
        const key = `${right} ${low}`;
        corners.set(key, [...(corners.get(key) ?? []), { label, right, low, w: label.offsetWidth, h: label.offsetHeight }]);
      });
      // one column per corner, number 1 on top; a top column hangs from a fixed foot so that it clears the ramps
      for (const column of corners.values()) {
        const { low, h } = column[0];
        let y = this.W * (low ? 0.68 : 0.27);
        if (!low) y = Math.max(2, y + h - column.reduce((sum, c) => sum + c.h + 4, -4));
        for (const c of column) {
          c.label.style.left = `${((c.right ? this.W - c.w - 4 : 4) / this.W) * 100}%`;
          c.label.style.top = `${(y / this.W) * 100}%`;
          y += c.h + 4;
        }
      }
    }

    /* puts a badge against its own bracket, an end first: inside the plate, off every road, name, badge and locator,
       and nearer its own bracket than any other. Left hidden if the queue's surroundings have no such spot. */
    pin(badge, own, others, taken) {
      badge.hidden = false;
      const stage = this.stage.getBoundingClientRect(), k = this.W / stage.width;
      const size = badge.offsetWidth, r = size / 2 / this.scale, px = 1 / this.scale, reach = r + px;
      // back to plan metres, so a scaled ancestor changes nothing
      const boxes = taken.filter((el) => el.getClientRects().length).map((el) => {
        const b = el.getBoundingClientRect(), left = ((b.left - stage.left) * k) / this.scale - this.half, top = this.half - ((b.top - stage.top) * k) / this.scale;
        return [left, left + (b.width * k) / this.scale, top - (b.height * k) / this.scale, top];
      });
      const free = (x, y) => Math.abs(x) <= this.half - r - px && Math.abs(y) <= this.half - r - px
        && this.roadDiscs.clear(x, y, r + px)
        && boxes.every(([x0, x1, y0, y1]) => Math.hypot(x - Math.max(x0, Math.min(x1, x)), y - Math.max(y0, Math.min(y1, y))) > r)
        && others.every(([ox, oy]) => Math.hypot(x - ox, y - oy) > reach + 2 * px);
      for (const [ax, ay] of [own[0], own[own.length - 1], ...own]) {
        for (let turn = 0; turn < 16; turn++) {
          const x = ax + reach * Math.cos((turn * Math.PI) / 8), y = ay + reach * Math.sin((turn * Math.PI) / 8);
          if (!free(x, y)) continue;
          const [bx, by] = this.px(x, y);
          badge.style.left = `${(bx / this.W) * 100}%`;
          badge.style.top = `${(by / this.W) * 100}%`;
          return;
        }
      }
      badge.hidden = true;
    }

    sync() {
      if (!this.abort) return;
      const moving = !this.motionless;
      this.button.hidden = !moving;
      this.button.textContent = this.paused ? 'Play' : 'Pause';
      // the catching up runs even when paused, so a changed volume always shows its result
      if (!this.visible || document.hidden || (!this.warm && (this.paused || !moving))) { this.draw(); return this.stop(); }
      if (this.raf) return;
      let last_ms;
      const frame = (now_ms) => {
        this.raf = requestAnimationFrame(frame);
        if (this.glyph) return;
        const elapsed_s = Math.min(0.1, (now_ms - (last_ms ?? now_ms)) / 1000);
        last_ms = now_ms;
        if (this.warm > 0) {
          const t0 = performance.now();
          do { this.step(1); this.warm--; } while (this.warm > 0 && performance.now() - t0 < BUDGET_MS);
          // restyle, not draw: the theme's stylesheet may have arrived during the run-up
          if (!this.warm) { this.restyle(); return this.sync(); }
        } else {
          const { DT } = g.interchangeSim;
          this.lag = Math.min(this.lag + elapsed_s * RATE, STEPS_MAX * DT);
          while (this.lag >= DT) { this.step(1); this.lag -= DT; }
        }
        this.draw();
      };
      this.raf = requestAnimationFrame(frame);
    }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  /* a tree in plan: a scalloped crown, two branch strokes, and shade on the side away from the sun (south-east, y up) */
  function tree(x, y, r, spin) {
    const at = (a, k = 1) => `${(x + k * r * Math.cos(a)).toFixed(1)} ${(y + k * r * Math.sin(a)).toFixed(1)}`;
    const lobes = r > 9 ? 8 : 7, step = (2 * Math.PI) / lobes, a0 = spin * step, bump = (r * Math.sin(step / 2) * 1.1).toFixed(1);
    const crown = Array.from({ length: lobes }, (_, i) => `A${bump} ${bump} 0 0 1 ${at(a0 + (i + 1) * step)}`).join('');
    const shade = [0.68, 0.46].map((k) => `M${at(-1.7, k)}A${(k * r).toFixed(1)} ${(k * r).toFixed(1)} 0 0 1 ${at(0.15, k)}`).join('');
    return `M${at(a0)}${crown}Z${shade}M${at(2.3, 0.35)}L${at(0, 0)}L${at(1.3, 0.3)}`;
  }

  /* every road's pavement as discs in a 25 m grid, so a badge can ask whether a circle is clear of them */
  function paved() {
    const { point, CFG } = g.interchangeSim, CELL = 25, grid = new Map();
    const run = (id, lane, from, to, half) => {
      for (let s = from; s <= to; s += 2) {
        const [x, y] = point(id, lane, s), key = `${Math.floor(x / CELL)} ${Math.floor(y / CELL)}`;
        grid.set(key, [...(grid.get(key) ?? []), [x, y, half]]);
      }
    };
    for (let a = 0; a < 4; a++) {
      for (const lane of [0, 1]) run(`main${a}`, lane, 0, CFG.main_m, 1.8);
      for (const [lane, from, to] of [[2, CFG.decel.start, CFG.decel.end], [3, CFG.weave.start, CFG.weave.end], [4, CFG.accel.start, CFG.accel.end + CFG.taper_m]]) run(`main${a}`, lane, from, to, 1.8);
      run(`loop${a}`, 0, 0, CFG.loop_m, 2.7);
      run(`outer${a}`, 0, 0, CFG.outer_m, 2.7);
    }
    return {
      clear(x, y, r) {
        for (let i = Math.floor((x - r - 3) / CELL); i <= Math.floor((x + r + 3) / CELL); i++) {
          for (let j = Math.floor((y - r - 3) / CELL); j <= Math.floor((y + r + 3) / CELL); j++) {
            if ((grid.get(`${i} ${j}`) ?? []).some(([px, py, half]) => Math.hypot(px - x, py - y) < r + half)) return false;
          }
        }
        return true;
      },
    };
  }

  /* the plate's line work: drawn once, in metres with y up */
  function roads(parent) {
    const { point, CFG } = g.interchangeSim, { random } = g.structuresFacade;
    const root = svg('svg', { viewBox: `${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`, 'aria-hidden': 'true', focusable: 'false' }, parent);
    const plate = svg('g', { class: 'interchange__plate', transform: 'scale(1 -1)' }, root);
    const d = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
    const turn = ([x, y], k) => { for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [x, y]; };
    const along = (id, lane, from, to, off = 0) => {
      const pts = [];
      for (let s = from; s < to + 8; s += 8) { const [x, y, h] = point(id, lane, Math.min(s, to)); pts.push([x - Math.sin(h) * off, y + Math.cos(h) * off]); }
      return pts;
    };

    // ground: planting drawn in plan, and hachures down the embankment of the upper road
    const ground = svg('g', { class: 'interchange__ground' }, plate);
    for (let q = 0; q < 4; q++) {
      for (const [cx, cy, n, spread] of [[96, 96, 9, 40], [215, 66, 3, 16], [66, 215, 3, 16], [318, 318, 14, 70]]) {
        for (let i = 0; i < n; i++) {
          const a = random(q, cx, i, 1) * 2 * Math.PI, r = Math.sqrt(random(q, cx, i, 2)) * spread;
          const [x, y] = turn([cx + r * Math.cos(a), cy + r * Math.sin(a)], q);
          svg('path', { d: tree(x, y, 6 + 6 * random(q, cx, i, 3), random(q, cx, i, 4)), class: 'interchange__tree' }, ground);
        }
      }
    }
    for (const side of [-1, 1]) for (const end of [-1, 1]) for (let y = 22, i = 0; y < 150; y += 9, i++) {
      const len = 9 * (1 - y / 190) * (i % 2 ? 0.65 : 1);
      svg('path', { d: d([[side * 17, end * y], [side * (17 + len), end * y]]), class: 'interchange__hachure' }, ground);
    }

    const pieces = []; // { d, width, layer }
    for (let a = 0; a < 4; a++) {
      const layer = a % 2;
      pieces.push({ d: d(along(`main${a}`, 1, 420, 1360, 1.8)), width: 7.2, layer: 0 });
      pieces.push({ d: d(along(`main${a}`, 3, CFG.weave.start, CFG.weave.end)), width: 3.6, layer: 0 });
      pieces.push({ d: d([...along(`main${a}`, 1, 421.8, 471.8), ...along(`main${a}`, 2, 471.8, CFG.decel.end)]), width: 3.6, layer: 0 });
      pieces.push({ d: d(along(`main${a}`, 4, CFG.accel.start, 1360)), width: 3.6, layer: 0 });
      pieces.push({ d: d(along(`loop${a}`, 0, 0, CFG.loop_m)), width: 5.4, layer: 0 });
      pieces.push({ d: d(along(`outer${a}`, 0, 0, CFG.outer_m)), width: 5.4, layer: 0 });
      if (layer) pieces.push({ d: d([turn([-28, 5.4], a), turn([28, 5.4], a)]), width: 7.2, layer: 1 }, { d: d([turn([-28, 10.8], a), turn([28, 10.8], a)]), width: 3.6, layer: 1 });
    }
    for (const layer of [0, 1]) {
      for (const pass of ['casing', 'pave']) {
        for (const p of pieces) if (p.layer === layer) svg('path', { d: p.d, class: `interchange__${pass}${layer ? ' interchange__deck' : ''}`, style: `--w:${p.width}` }, plate);
      }
      for (let a = 0; a < 4; a++) if (a % 2 === layer || !layer) {
        const ends = layer ? [[turn([-28, 5.4], a), turn([28, 5.4], a)]] : [along(`main${a}`, 1, 420, 1360, 1.8)];
        for (const pts of ends) svg('path', { d: d(pts), class: 'interchange__lane' }, plate);
      }
    }

    // direction arrows and a 100 m scale bar
    for (let a = 0; a < 4; a++) for (const s of [640, 1190]) {
      const [x, y, h] = point(`main${a}`, 0, s), c = Math.cos(h), n = Math.sin(h);
      svg('path', { class: 'interchange__arrow', d: `${d([[x + c * 9, y + n * 9], [x - c * 3 - n * 3, y - n * 3 + c * 3], [x - c * 3 + n * 3, y - n * 3 - c * 3]])}Z` }, plate);
    }
    svg('path', { class: 'interchange__scale', d: 'M300 -420h100M300 -427v14M350 -424v8M400 -427v14' }, plate);
    svg('text', { x: 350, y: 404, class: 'interchange__scaletext' }, root).textContent = '100\u00a0m';

    // on a cropped plate, a locator: the whole plan in line, the crop outlined, in the empty bottom-left corner
    const locator = svg('g', { class: 'interchange__locator', transform: `translate(${-CROP_HALF + 26} ${CROP_HALF - 26}) scale(${48 / (2 * HALF)})` }, root);
    svg('rect', { class: 'interchange__locator-paper', x: -HALF, y: -HALF, width: 2 * HALF, height: 2 * HALF }, locator);
    const lines = svg('g', { transform: 'scale(1 -1)' }, locator);
    for (const id of ['main0', 'main1', 'loop0', 'loop1', 'loop2', 'loop3', 'outer0', 'outer1', 'outer2', 'outer3']) {
      const pts = id.startsWith('main') ? [turn([-HALF, 0], Number(id.slice(-1))), turn([HALF, 0], Number(id.slice(-1)))] : along(id, 0, 0, id.startsWith('loop') ? CFG.loop_m : CFG.outer_m);
      svg('path', { class: 'interchange__locator-road', d: d(pts) }, lines);
    }
    svg('rect', { class: 'interchange__locator-crop', x: -CROP_HALF, y: -CROP_HALF, width: 2 * CROP_HALF, height: 2 * CROP_HALF }, locator);

    // at icon size: two double roads and four leaf loops
    const glyph = svg('g', { class: 'interchange__mark' }, root);
    for (let q = 0; q < 4; q++) svg('path', { d: 'M62 62H235A165 165 0 1 1 62 235Z', transform: `rotate(${q * 90})` }, glyph);
    for (const o of [-40, 40]) svg('path', { d: `M-430 ${o}H430M${o} -430V430` }, glyph);
    return root;
  }

  customElements.define('interchange-plan', InterchangePlan);
  g.interchangePlan = { describe, words, scaled };
})(globalThis);
