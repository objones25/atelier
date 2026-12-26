/* <crane-progress value="14" max="22" floors="22" bays="5" seed="1" label="Release 4.2">
     <ol><li data-done="14:02">Install dependencies</li>...</ol>   (optional floor names, first item is floor 1)
   </crane-progress>
   A tower crane sets a building floor by floor. Load ../../assets/facade.js first.
   el.value and el.max are live. A rise of up to 3 floors is lifted one at a time; anything further behind just appears.
   craneProgress.floorsDone(value, max, floors), .catchUp(shown, target), .lift(site), .pose(lift, t_s), .describe(value, max, floors) */
(function (g) {
  // Potain MCT 78 data sheet: hoist 0.57 m/s loaded and 1.37 m/s empty, trolley 1.05 m/s
  const HOIST_LOADED_MPS = 0.57, HOIST_EMPTY_MPS = 1.37, TROLLEY_MPS = 1.05;
  const TIME_SCALE = 10, SET_S = 0.6, QUEUE_MAX = 3, FLOORS_MAX = 40, FRAME_STEP_MAX_S = 0.1;

  function floorsDone(value, max, floors) {
    if (!Number.isFinite(value) || !(max > 0) || !Number.isFinite(max)) throw new RangeError(`crane-progress: value ${value} of ${max}`);
    return Math.min(floors, Math.max(0, Math.floor((value / max) * floors + 1e-9)));
  }

  const catchUp = (shown, target) => (shown > target ? target : Math.max(shown, target - QUEUE_MAX));

  function describe(value, max, floors) {
    const done = `floor ${floorsDone(value, max, floors)} of ${floors} finished`;
    if (max === floors) return done[0].toUpperCase() + done.slice(1);
    return `${Math.min(100, Math.max(0, Math.floor((value / max) * 100 + 1e-9)))}% done: ${done}`;
  }

  /* one lift in the drawing's metres: up from the pile, across, down onto the floor, and back for the next */
  function lift({ pickupX_m, pickupY_m, setX_m, setY_m, clearY_m = setY_m + 3 }) {
    const from = { x: pickupX_m, y: pickupY_m }, up = { x: pickupX_m, y: clearY_m }, over = { x: setX_m, y: clearY_m }, down = { x: setX_m, y: setY_m };
    const leg = (name, a, b, speed_mps, loaded) => ({ name, from: a, to: b, loaded, duration_s: Math.hypot(b.x - a.x, b.y - a.y) / speed_mps / TIME_SCALE });
    const phases = [
      leg('raise', from, up, HOIST_LOADED_MPS, true), leg('carry', up, over, TROLLEY_MPS, true), leg('lower', over, down, HOIST_LOADED_MPS, true),
      { name: 'set', from: down, to: down, loaded: true, duration_s: SET_S },
      leg('return-up', down, over, HOIST_EMPTY_MPS, false), leg('return', over, up, TROLLEY_MPS, false), leg('return-down', up, from, HOIST_EMPTY_MPS, false),
    ];
    return { phases, duration_s: phases.reduce((s, p) => s + p.duration_s, 0) };
  }

  function pose({ phases }, t_s) {
    let t = Math.max(0, t_s);
    let p = phases[0];
    for (p of phases) { if (t <= p.duration_s) break; t -= p.duration_s; }
    let k = p.duration_s ? Math.min(1, t / p.duration_s) : 1;
    if (k > 1 - 1e-9) k = 1; // summed durations carry float noise
    return { x: p.from.x * (1 - k) + p.to.x * k, y: p.from.y * (1 - k) + p.to.y * k, loaded: p.loaded };
  }

  g.craneProgress = { floorsDone, catchUp, lift, pose, describe };
  if (!g.customElements) return;

  const SVG = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs, parent) => {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent?.append(el);
    return el;
  };
  const html = (tag, props, parent) => { const el = Object.assign(document.createElement(tag), props); parent?.append(el); return el; };

  // where things stand, in metres: mast at 0, counter-jib 13.7 to the left, the building and the pile under the jib
  const MAST_W = 1.6, COUNTER_M = 13.7, JIB_M = 31, BUILDING_X = 5, PICKUP_X = 25.5, SLAB_H = 0.45;
  const PILE_PITCH_M = 0.55, PILE_W = 4;
  // slab i of the pile, bottom up: two columns, so twenty rows at most
  const slabAt = (i) => ({ x: PICKUP_X + (i % 2 ? 2.3 : -2.3), y: Math.floor(i / 2) * PILE_PITCH_M });
  const LEFT_M = -15, RIGHT_M = 32.5, HEIGHT_PX_MAX = 540, TIE_ABOVE_M = 51;

  class CraneProgress extends HTMLElement {
    static observedAttributes = ['value', 'max', 'floors', 'bays', 'seed', 'label'];

    num(name, fallback) {
      const raw = this.getAttribute(name);
      const n = raw === null ? fallback : Number(raw);
      if (!Number.isFinite(n)) throw new TypeError(`<crane-progress> ${name}="${raw}" is not a number`);
      return n;
    }

    get value() { return this.num('value', 0); }
    set value(v) { this.setAttribute('value', v); }
    get max() { return this.num('max', 100); }
    set max(v) { this.setAttribute('max', v); }
    get floors() {
      const m = this.max;
      const n = this.num('floors', Number.isInteger(m) && m <= FLOORS_MAX ? m : 20);
      if (!Number.isInteger(n) || n < 1 || n > FLOORS_MAX) throw new RangeError(`<crane-progress> floors ${n}; use 1 to ${FLOORS_MAX}`);
      return n;
    }
    get motionless() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }
    get names() {
      return [...this.querySelectorAll(':scope > ol > li')].map((li) => ({ name: li.textContent.trim(), done: li.dataset.done }));
    }

    floorText(n) {
      const step = this.names[n - 1];
      const state = n <= floorsDone(this.value, this.max, this.floors) ? (step?.done ? `finished ${step.done}` : 'finished') : 'not finished';
      return `Floor ${n}${step ? `, ${step.name}` : ''}: ${state}`;
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.drawing) this.build();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.update(), { signal });
      document.addEventListener('visibilitychange', () => this.sync(), { signal });
      this.offTheme = g.atelier?.onTheme(() => this.update());
      this.io = new IntersectionObserver((e) => { this.visible = e.at(-1).isIntersecting; this.sync(); });
      this.io.observe(this);
      this.ro = new ResizeObserver(() => { if (this.drawing.clientWidth !== this.width_px) this.render(); });
      this.ro.observe(this.drawing);
      this.shown = floorsDone(this.value, this.max, this.floors); // nothing is lifted on load
      this.sel = Math.max(1, this.shown);
      this.update();
    }

    disconnectedCallback() {
      this.stop();
      this.abort?.abort();
      this.abort = null;
      this.io?.disconnect();
      this.ro?.disconnect();
      this.offTheme?.();
    }

    attributeChangedCallback() { if (this.abort) { this.width_px = -1; this.update(); } }

    build() {
      const head = html('div', { className: 'crane-progress__head' });
      this.heading = html('span', { className: 'crane-progress__title' }, head);
      this.bar = html('span', { className: 'crane-progress__count' }, head);
      this.bar.setAttribute('role', 'progressbar');
      this.drawing = html('div', { className: 'crane-progress__drawing', tabIndex: 0 });
      this.drawing.setAttribute('role', 'slider');
      this.drawing.setAttribute('aria-label', 'Floor shown');
      this.drawing.setAttribute('aria-orientation', 'vertical');
      this.svg = node('svg', { 'aria-hidden': 'true' }, this.drawing);
      const foot = html('div', { className: 'crane-progress__foot' });
      this.readout = html('span', { className: 'crane-progress__floor' }, foot);
      this.button = html('button', { type: 'button', className: 'crane-progress__pause' }, foot);
      this.button.addEventListener('click', () => { this.paused = !this.paused; this.sync(); });
      this.note = html('p', { className: 'crane-progress__note', textContent: `Lifts shown at ${TIME_SCALE}\u00a0times the speed of the crane.` });
      this.prepend(head, this.drawing, foot, this.note);
      this.drawing.addEventListener('keydown', (e) => {
        const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -FLOORS_MAX, End: FLOORS_MAX }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        this.choose(this.sel + step);
      });
      for (const type of ['pointermove', 'pointerdown']) this.drawing.addEventListener(type, (e) => { const n = e.target.dataset?.floor; if (n) this.choose(Number(n)); });
    }

    choose(n) {
      this.sel = Math.min(this.floors, Math.max(1, n));
      for (const el of this.svg.querySelectorAll('[data-floor]')) el.toggleAttribute('data-active', Number(el.dataset.floor) === this.sel);
      const text = this.floorText(this.sel);
      this.readout.textContent = text;
      this.drawing.setAttribute('aria-valuemin', 1);
      this.drawing.setAttribute('aria-valuemax', this.floors);
      this.drawing.setAttribute('aria-valuenow', this.sel);
      this.drawing.setAttribute('aria-valuetext', text);
    }

    /* data changed: state it at once, then let the drawing catch up */
    update() {
      const target = floorsDone(this.value, this.max, this.floors);
      const text = describe(this.value, this.max, this.floors);
      const label = this.getAttribute('label') || 'Progress';
      this.heading.textContent = label;
      this.bar.textContent = text.replace(/ (?=of \d|\d+ finished)/g, '\u00a0');
      for (const [k, v] of Object.entries({ 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': this.max, 'aria-valuenow': Math.min(this.max, Math.max(0, this.value)), 'aria-valuetext': text })) this.bar.setAttribute(k, v);
      const before = this.shown;
      this.shown = this.motionless ? target : catchUp(this.shown ?? target, target);
      if (this.shown !== before || this.shown === target) this.cycle = null;
      if (before !== target) this.sel = Math.max(1, target);
      this.render();
      this.sync();
    }

    render() {
      const W = this.drawing.clientWidth;
      this.width_px = W;
      if (!W) return;
      const floors = this.floors;
      const bays = this.num('bays', 5);
      const f = g.structuresFacade.facade({ plan: 'site', floors, bays, seed: this.num('seed', 1) });
      this.plan = f;
      const jibY = Math.max(38, f.height + 9);
      const s = Math.min(W / (RIGHT_M - LEFT_M), HEIGHT_PX_MAX / (jibY + 6));
      const H = Math.ceil((jibY + 6) * s), ox = (W - (RIGHT_M - LEFT_M) * s) / 2;
      const X = (x) => ox + (x - LEFT_M) * s, Y = (y) => H - (y + 1.5) * s;
      Object.assign(this, { X, Y, scale: s, jibY, setX: BUILDING_X + f.width / 2 });
      const svg = this.svg;
      svg.replaceChildren();
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      const line = (weight, ...segments) => node('path', { class: `crane-progress__${weight}`, d: segments.map((pts) => `M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}`).join('') }, svg);
      const rect = (cls, x, y, w, h, parent = svg) => node('rect', { class: cls, x: X(x), y: Y(y + h), width: w * s, height: h * s }, parent);
      const { hatch } = g.structuresFacade;

      line('ground', [[LEFT_M, 0], [RIGHT_M, 0]]);
      line('detail', ...hatch(LEFT_M + 0.5, -1.1, RIGHT_M - LEFT_M - 1, 1, 45, 0.9));

      // mast: two chords and a zigzag, one bay per 2 m
      const half = MAST_W / 2, zig = [];
      for (let i = 0, y = 0; y < jibY && i < 80; i++, y += 2) zig.push([i % 2 ? half : -half, y]);
      zig.push([zig.length % 2 ? half : -half, jibY]);
      line('member', [[-half, 0], [-half, jibY]], [[half, 0], [half, jibY]]);
      line('detail', zig, ...zig.map(([, y]) => [[-half, y], [half, y]]));
      rect('crane-progress__solid', -2, 0, 4, 0.7);
      // past the sheet's freestanding height the mast is tied to the building
      if (jibY > TIE_ABOVE_M) for (let n = 5; n <= this.shown; n += 6) { const y = f.floors[n - 1].y + 2.9; line('member', [[half, y], [BUILDING_X, y]], [[half, y - 1.2], [BUILDING_X, y]]); }

      // jib and counter-jib, flat-top, as real diagonals; the jib tapers to the tip
      const top = (x) => jibY + 1.8 - (x > 0 ? (x / JIB_M) * 1.2 : (-x / COUNTER_M) * 0.8);
      const lattice = [];
      for (let i = 0, x = half; x <= JIB_M; i++, x += 1.9) lattice.push([x, i % 2 ? top(x) : jibY]);
      line('member', [[-COUNTER_M, jibY], [JIB_M, jibY]], [[-half, top(0)], [JIB_M, top(JIB_M)]], [[-half, top(0)], [-COUNTER_M, top(-COUNTER_M)], [-COUNTER_M, jibY]], [[JIB_M, jibY], [JIB_M, top(JIB_M)]], [[-half, jibY], [-half, top(0)]], [[half, jibY], [half, top(half)]]);
      line('detail', lattice, ...Array.from({ length: 7 }, (_, i) => [[-half - i * 1.7, jibY], [-half - i * 1.7 - 1.7, top(-i * 1.7 - 1.7)]]));
      // counterweight blocks of two sizes, and the cab at the mast head
      for (const [x, w, h] of [[-13.5, 1, 2.6], [-12.4, 1, 2.6], [-11.3, 1, 2.6], [-10.2, 0.7, 1.9]]) { rect('crane-progress__block', x, jibY - h, w, h); line('detail', ...hatch(x, jibY - h, w, h, 45, 0.4)); }
      rect('crane-progress__block', half, jibY - 2.4, 1.9, 2.2);
      line('detail', [[half + 0.9, jibY - 2.4], [half + 0.9, jibY - 1], [half + 1.9, jibY - 1]]);

      // the building: what is to come dashed, what is finished drawn and hatched
      for (const level of f.floors.slice(this.shown)) rect('crane-progress__ghost', BUILDING_X, level.y, f.width, level.h);
      const at = (x) => x + BUILDING_X;
      const place = (m) => ({ ...m, pts: m.pts.map(([x, y]) => [at(x), y]) });
      for (let n = 1; n <= floors; n++) {
        const level = f.floors[n - 1], done = n <= this.shown;
        const group = node('g', { class: 'crane-progress__level', 'data-floor': n }, svg);
        rect('crane-progress__face', BUILDING_X, level.y, f.width, level.h, group);
        if (!done) { group.firstChild.setAttribute('class', 'crane-progress__target'); continue; }
        const marks = f.marks.filter((m) => m.floor === level.index && m.part !== 'ground').map(place);
        for (const weight of ['profile', 'opening', 'detail']) {
          const d = g.structuresFacade.path(marks.filter((m) => m.weight === weight), X, Y);
          if (d) node('path', { class: `crane-progress__${weight === 'detail' ? 'detail' : weight === 'profile' ? 'profile' : 'member'}`, d }, group);
        }
      }

      // the pile beside the building: one slab for every floor still to set
      this.pile = Array.from({ length: floors - this.shown }, (_, i) => { const at = slabAt(i); return rect('crane-progress__block crane-progress__slab', at.x - PILE_W / 2 + (Math.floor(i / 2) % 3) * 0.12, at.y, PILE_W, SLAB_H); });
      this.slabW = PILE_W;

      this.ropes = node('path', { class: 'crane-progress__rope' }, svg);
      this.trolley = node('g', {}, svg);
      node('rect', { class: 'crane-progress__solid', x: -0.8 * s, y: Y(jibY), width: 1.6 * s, height: 0.6 * s }, this.trolley);
      this.hook = node('g', {}, svg);
      node('path', { class: 'crane-progress__member', d: `M${-0.45 * s} 0H${0.45 * s}V${0.7 * s}H${-0.45 * s}ZM0 ${0.7 * s}v${0.45 * s}a${0.3 * s} ${0.3 * s} 0 1 1 ${-0.5 * s} 0` }, this.hook);
      this.load = node('g', { class: 'crane-progress__load' }, this.hook);
      const slabY = 3 * s, hw = (this.slabW / 2) * s;
      node('path', { class: 'crane-progress__rope', d: `M${-hw} ${slabY}L0 ${1.2 * s}L${hw} ${slabY}` }, this.load);
      node('rect', { x: -hw, y: slabY, width: hw * 2, height: SLAB_H * s }, this.load);

      this.choose(Math.min(this.sel ?? 1, floors));
      this.place(this.cycle ? pose(this.cycle, this.t_s) : this.parked());
    }

    /* at rest: the hook over the next floor, or clear of the finished building */
    parked() {
      const next = this.plan.floors[Math.min(this.shown, this.plan.floors.length - 1)];
      return { x: this.setX, y: (this.shown < this.plan.floors.length ? next.y + next.h : this.plan.height) + 3, loaded: false };
    }

    /* pose.y is where the underside of a slab would be; the hook hangs 3 m above it */
    place({ x, y, loaded }) {
      if (!this.hook) return;
      const { X, Y, scale: s, jibY } = this;
      const hookY = Math.max(Y(y + 3 + SLAB_H), Y(jibY - 2)); // never up into the trolley
      this.trolley.setAttribute('transform', `translate(${X(x).toFixed(1)} 0)`);
      this.ropes.setAttribute('d', `M${(X(x) - 0.3 * s).toFixed(1)} ${Y(jibY - 0.6).toFixed(1)}V${hookY.toFixed(1)}M${(X(x) + 0.3 * s).toFixed(1)} ${Y(jibY - 0.6).toFixed(1)}V${hookY.toFixed(1)}`);
      this.hook.setAttribute('transform', `translate(${X(x).toFixed(1)} ${hookY.toFixed(1)})`);
      this.load.style.display = loaded ? '' : 'none';
      // the slab on the hook is off the pile until it lands
      const top = this.pile.at(-1);
      if (top) top.style.display = loaded && !this.cycle?.landed ? 'none' : '';
    }

    next() {
      const level = this.plan.floors[this.shown];
      const from = slabAt(this.plan.floors.length - this.shown - 1);
      const { phases } = lift({ pickupX_m: from.x, pickupY_m: from.y, setX_m: this.setX, setY_m: level.y + level.h - SLAB_H });
      // start where the hook waits, over the building: back to the pile first, then lift
      const order = [...phases.slice(5), ...phases.slice(0, 5)];
      order[0] = { ...order[0], from: this.parked() };
      this.cycle = { phases: order, duration_s: order.reduce((sum, p) => sum + p.duration_s, 0) };
      this.t_s = 0;
    }

    /* one animation frame's work */
    step(dt_s) {
      this.t_s += dt_s;
      const set = this.cycle.phases.findIndex((p) => p.name === 'set');
      const set_s = this.cycle.phases.slice(0, set + 1).reduce((sum, p) => sum + p.duration_s, 0);
      if (!this.cycle.landed && this.t_s >= set_s) {
        this.cycle.landed = true;
        this.shown++;
        const { cycle, t_s } = this;
        this.render();
        this.cycle = cycle;
        this.t_s = t_s;
      }
      this.place(pose(this.cycle, this.t_s));
      if (this.t_s >= this.cycle.duration_s) this.cycle = null;
    }

    sync() {
      if (!this.abort || !this.plan) return;
      const behind = this.shown < floorsDone(this.value, this.max, this.floors) || !!this.cycle;
      this.button.disabled = !behind;
      this.button.textContent = this.paused ? 'Play lifts' : 'Pause lifts';
      this.button.hidden = this.note.hidden = this.motionless;
      if (!behind || this.paused || !this.visible || document.hidden || this.motionless) return this.stop();
      if (this.raf) return;
      let last_ms;
      const tick = (now_ms) => {
        const dt_s = Math.min((now_ms - (last_ms ?? now_ms)) / 1000, FRAME_STEP_MAX_S);
        last_ms = now_ms;
        if (!this.cycle) {
          if (this.shown >= floorsDone(this.value, this.max, this.floors)) { this.raf = 0; this.place(this.parked()); return this.sync(); }
          this.next();
        }
        this.step(dt_s);
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  customElements.define('crane-progress', CraneProgress);
})(globalThis);
