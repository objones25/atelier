/* <lift-span value="40" max="100" label="Deploy"></lift-span>   progress: the span rises value / max of its travel
   <lift-span label="Draw bridge"></lift-span>                   no value: a button raises the span for a boat
   A vertical-lift bridge. Load ../../assets/facade.js and ../../assets/truss.js first.
   el.value and el.max are live; el.describe() -> the state in words.
   liftSpan.rig(rise_ft), .riseFor(value, max), .drive(car, dt_s, open), .describe(value, max) */
(function (g) {
  const { node, html } = g.structuresFacade;
  // HAER WA-100, City Waterway Bridge, Tacoma, sheet 1; tower and truss depths estimated from the elevation
  const SPEC = { span_ft: 214.25, side_ft: 189, travel_ft: 75, clearance_ft: 60, tower_ft: 126, sideDepth_ft: 27, liftDepth_ft: 20 };
  // no published figure found for these; see the README
  const DESIGN = {
    SHEAVE_DIAMETER_FT: 15,
    LIFT_S: 9, RAMP_S: 2.5, // of those, how long it takes to reach full speed, and to stop
    GATE_S: 1.5, OPEN_S: 5, MAST_FT: 100,
    CAR_FPS: 37, WHEEL_FT: 2.3, STOP_FT: -80, GATE_X_FT: -66, GATE_ARM_FT: 40,
    WEIGHT_H_FT: 30, WEIGHT_GAP_FT: 12,
  };
  // Danziger Bridge, New Orleans: the same 75 ft of travel, at no more than 0.9 ft/s
  const DANZIGER_FPS_MAX = 0.9;
  const R_FT = DESIGN.SHEAVE_DIAMETER_FT / 2;
  const LIFT_FPS = SPEC.travel_ft / (DESIGN.LIFT_S - DESIGN.RAMP_S), LIFT_FPS2 = LIFT_FPS / DESIGN.RAMP_S;
  const CAR_FROM_FT = -215, CAR_TO_FT = 430, FRAME_STEP_MAX_S = 0.1, COMPACT_PX = 260, TINY_PX = 100, STILL_RISE_FT = 50;

  function riseFor(value, max) {
    if (!Number.isFinite(value) || !(max > 0) || !Number.isFinite(max)) throw new RangeError(`lift-span: value ${value} of ${max}`);
    return SPEC.travel_ft * Math.min(1, Math.max(0, value / max));
  }

  /* one rope each end: from the top of the lift span, over the sheave, down to the counterweight */
  function rig(rise_ft) {
    const ropeSpan_ft = SPEC.tower_ft - SPEC.liftDepth_ft - rise_ft, ropeWeight_ft = DESIGN.WEIGHT_GAP_FT + rise_ft;
    return {
      spanRise_ft: rise_ft, counterweightDrop_ft: rise_ft, ropeSpan_ft, ropeWeight_ft,
      rope_ft: ropeSpan_ft + Math.PI * R_FT + ropeWeight_ft,
      weightBottom_ft: SPEC.tower_ft - ropeWeight_ft - DESIGN.WEIGHT_H_FT,
      sheaveAngle_rad: rise_ft / R_FT,
    };
  }

  /* the car rolls right; a closed gate holds it at the stop line unless it is already past */
  function drive({ x_ft, wheel_rad }, dt_s, open) {
    let x = x_ft + DESIGN.CAR_FPS * dt_s;
    if (!open && x_ft <= DESIGN.STOP_FT) x = Math.min(x, DESIGN.STOP_FT);
    const turned = wheel_rad + (x - x_ft) / (DESIGN.WHEEL_FT / 2);
    return { x_ft: x > CAR_TO_FT ? CAR_FROM_FT : x, wheel_rad: turned };
  }

  // the boat lies in the open channel, its waterline just under the first rule of the water
  const BOAT_X_FT = SPEC.span_ft / 2 + 34, BOAT_Y_FT = -63;

  const ft = (n) => `${Math.round(n)}`;
  // short of the top, never round up to the full travel
  const short = (rise_ft) => Math.min(Math.round(rise_ft), SPEC.travel_ft - 1);
  // progress is a job that ends with the channel open; a status picture is about the road
  function state(rise_ft, progress) {
    const full = rise_ft >= SPEC.travel_ft;
    if (rise_ft <= 0) return progress ? 'span down, channel closed to boats' : 'span down, open to road traffic';
    const height = full ? `span fully raised, ${SPEC.travel_ft} ft` : `span raised ${short(rise_ft)} of ${SPEC.travel_ft} ft`;
    if (progress) return `${height}, channel ${full ? 'open to boats' : 'not yet open'}`;
    return `${height}, closed to road traffic${full ? ' and open to boats' : ''}`;
  }
  function describe(value, max) {
    const rise = riseFor(value, max);
    return `${Math.floor((rise / SPEC.travel_ft) * 100 + 1e-9)}% done: ${state(rise, true)}`;
  }

  g.liftSpan = { SPEC, DESIGN, rig, riseFor, drive, describe };
  if (!g.customElements) return;

  const L = SPEC.span_ft, T = SPEC.tower_ft, WATER = -SPEC.clearance_ft;
  const TOWERS = [{ x: -18, side: 1 }, { x: L + 18, side: -1 }]; // side: toward the lift span

  class LiftSpan extends HTMLElement {
    static observedAttributes = ['value', 'max', 'label'];

    num(name, fallback) {
      const raw = this.getAttribute(name);
      const n = raw === null ? fallback : Number(raw);
      if (!Number.isFinite(n)) throw new TypeError(`<lift-span> ${name}="${raw}" is not a number`);
      return n;
    }

    get value() { return this.num('value', 0); }
    set value(v) { this.setAttribute('value', v); }
    get max() { return this.num('max', 100); }
    set max(v) { this.setAttribute('max', v); }
    get progress() { return this.hasAttribute('value'); }
    get motionless() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }
    get words() { const s = state(this.rise_ft, this.progress); const t = !this.progress && this.rise_ft <= 0 && this.gate > 0 ? 'span down, gates closed to road traffic' : s; return t[0].toUpperCase() + t.slice(1); }
    describe() { return this.progress ? describe(this.value, this.max) : this.words; }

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
      this.speed_fps = 0;
      this.cycle = null;
      this.car = { x_ft: -110, wheel_rad: 0 };
      this.rise_ft = this.gate = 0; // somewhere to start from if the value is bad and a good one follows
      this.rise_ft = this.progress ? riseFor(this.value, this.max) : 0; // nothing is lifted on load
      this.gate = this.rise_ft > 0 ? 1 : 0;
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

    attributeChangedCallback() { if (this.abort) this.update(); }

    build() {
      const head = html('div', { className: 'lift-span__head' });
      this.heading = html('span', { className: 'lift-span__title' }, head);
      this.bar = html('span', { className: 'lift-span__state' }, head);
      this.drawing = html('div', { className: 'lift-span__drawing', tabIndex: 0 });
      this.drawing.setAttribute('role', 'img');
      this.svg = node('svg', { 'aria-hidden': 'true' }, this.drawing);
      const foot = html('div', { className: 'lift-span__foot' });
      this.scaleBar = html('span', { className: 'lift-span__scale', textContent: '50\u00a0ft' }, foot);
      const buttons = html('span', { className: 'lift-span__buttons' }, foot);
      this.open = html('button', { type: 'button', textContent: 'Open the channel' }, buttons);
      this.open.addEventListener('click', () => this.raise());
      this.halt = html('button', { type: 'button' }, buttons);
      // paused by hand, the span has nothing to move it, so from then on it goes straight to the value
      this.halt.addEventListener('click', () => { if (this.paused) this.play(); else this.pause(); });
      this.note = html('p', { className: 'lift-span__note' });
      this.prepend(head, this.drawing, foot, this.note);
    }

    raise() {
      if (this.cycle || this.progress || this.motionless) return;
      this.cycle = 'raise';
      this.paused = false;
      this.sync();
    }
    // paused, the span stands at the value, so the drawing and the words agree
    pause() { this.paused = true; this.sync(); if (this.abort) this.update(); }
    play() { this.paused = false; this.sync(); }

    update() {
      const progress = this.progress;
      this.heading.textContent = this.getAttribute('label') || (progress ? 'Progress' : 'Lift bridge');
      if (progress) {
        this.cycle = null;
        for (const [k, v] of Object.entries({ role: 'progressbar', 'aria-label': this.heading.textContent, 'aria-valuemin': 0, 'aria-valuemax': this.max, 'aria-valuenow': Math.min(this.max, Math.max(0, this.value)), 'aria-valuetext': describe(this.value, this.max) })) this.bar.setAttribute(k, v);
      } else {
        for (const k of ['aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext']) this.bar.removeAttribute(k);
        this.bar.setAttribute('role', 'status');
      }
      if (this.motionless) {
        this.speed_fps = 0;
        this.cycle = null;
        this.rise_ft = progress ? riseFor(this.value, this.max) : STILL_RISE_FT;
        this.gate = this.rise_ft > 0 ? 1 : 0;
      }
      else if (this.paused && progress) {
        this.speed_fps = 0;
        this.rise_ft = riseFor(this.value, this.max);
        this.gate = this.rise_ft > 0 ? 1 : 0;
      }
      this.open.hidden = progress || this.motionless;
      this.halt.hidden = this.motionless;
      this.note.textContent = this.motionless ? '' : `The span travels in ${DESIGN.LIFT_S}\u00a0s here, at least ${Math.floor(SPEC.travel_ft / DANZIGER_FPS_MAX / DESIGN.LIFT_S)}\u00a0times faster than the Danziger Bridge in New Orleans, which raises its span the same ${SPEC.travel_ft}\u00a0ft.`;
      // redrawn only when the width changes, so the boat can fade out from where it was
      if (this.drawing.clientWidth === this.width_px) this.place(); else this.render();
      this.sync();
    }

    render() {
      const W = this.drawing.clientWidth;
      this.width_px = W;
      if (!W) return;
      const compact = W < COMPACT_PX;
      this.toggleAttribute('data-compact', compact);
      this.tiny = W < TINY_PX ? this.renderTiny(W) : null;
      if (this.tiny) return this.place();
      const [left, right] = compact ? [-105, L + 105] : [-218, 432];
      const bottom = -82, top = 140;
      const s = W / (right - left), H = Math.ceil((top - bottom) * s);
      const X = (x) => (x - left) * s, Y = (y) => (top - y) * s;
      Object.assign(this, { X, Y, scale: s, compact });
      const svg = this.svg;
      svg.replaceChildren();
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      const bar_ft = 50 * s < 60 ? 100 : 50; // long enough to hold its own label
      this.scaleBar.style.width = `${(bar_ft * s).toFixed(1)}px`;
      this.scaleBar.textContent = `${bar_ft}\u00a0ft`;
      const { hatch, random } = g.structuresFacade;
      const d = (lines) => lines.map((pts) => `M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}`).join('');
      const line = (cls, lines, parent = svg) => node('path', { class: `lift-span__${cls}`, d: d(lines) }, parent);
      const shape = (cls, pts, parent = svg) => node('path', { class: `lift-span__${cls}`, d: `${d([pts])}Z` }, parent);
      const box = (cls, x, y, w, h, parent = svg) => shape(cls, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], parent);
      const group = (attrs = {}, parent = svg) => node('g', attrs, parent);

      // water: broken rules, closer and longer under the structure's feet
      const water = [];
      for (const [row, y] of [[0, WATER], [1, WATER - 4], [2, WATER - 10], [3, WATER - 18]].entries()) {
        if (compact && row % 2) continue;
        for (let i = 0, x = -210; x < 425 && i < 60; i++) {
          const run = 18 + random(row, i) * 46 - row * 3, gap = 6 + random(row + 9, i) * 16 + row * 5;
          water.push([[x, y[1]], [Math.min(425, x + run), y[1]]]);
          x += run + gap;
        }
      }
      line('water', water);
      if (!compact) for (const t of TOWERS) line('detail', [0, 1, 2, 3].map((i) => [[t.x - 20 + i * 4, WATER - 3 - i * 4], [t.x + 20 - i * 5, WATER - 3 - i * 4]]));

      this.boatLayer = group({ class: 'lift-span__boat' });

      // banks
      for (const [x, way] of [[-201, -1], [L + 201, 1]]) {
        line('ground', [[[x + way * 60, -5], [x + way * 14, -8], [x + way * 6, -34], [x, WATER - 2]]]);
        if (!compact) line('detail', hatch(way < 0 ? x - 50 : x + 14, -18, 36, 9, 45, 5));
      }
      // piers: tapered stone, shaded on the side away from the sun
      const pier = (x, topW, footW) => {
        shape('stone', [[x - footW / 2, WATER - 12], [x + footW / 2, WATER - 12], [x + topW / 2, -2], [x - topW / 2, -2]]);
        if (compact) return;
        for (let i = 0, y = -10; y > WATER - 10 && i < 12; i++, y -= 8) {
          const half = topW / 2 + ((footW - topW) / 2) * ((-2 - y) / (-2 - (WATER - 12)));
          line('detail', [[[x - half, y], [x - half + half * 0.8, y]], [[x + half * (0.2 + random(i, x) * 0.3), y], [x + half * 0.9, y]]]);
        }
        line('detail', hatch(x - topW / 2 + 1, WATER - 8, topW * 0.28, -WATER + 4, 60, 3.4));
      };
      for (const t of TOWERS) pier(t.x, 44, 58);
      for (const x of [-201, L + 201]) pier(x, 20, 28);

      // the fixed side spans and the lift span are Pratt trusses, scaled to the depths on the sheet
      const trussLines = (x0, length, depth) => {
        const t = g.structuresTruss.truss({ type: 'pratt', span: length });
        const at = (i) => [x0 + t.nodes[i].x, (t.nodes[i].y / t.depth) * depth];
        const of = (...kinds) => t.members.filter((m) => kinds.includes(m.kind)).map((m) => [at(m.a), at(m.b)]);
        if (compact) {
          const p = length / 8;
          return { chord: [[[x0, 0], [x0 + length, 0]], [[x0, 0], [x0 + p, depth], [x0 + length - p, depth], [x0 + length, 0]]], web: [[[x0 + p, depth], [x0 + p * 2.5, 0], [x0 + p * 4, depth], [x0 + p * 5.5, 0], [x0 + p * 7, depth]]], thin: [] };
        }
        return { chord: of('bottom', 'top', 'end'), web: of('diagonal', 'vertical', 'hip'), thin: of('counter') };
      };
      const truss = (x0, length, depth, parent) => {
        const t = trussLines(x0, length, depth);
        line('chord', t.chord, parent);
        line('member', t.web, parent);
        if (t.thin.length) line('detail', t.thin, parent);
        line('detail', [[[x0, -3], [x0 + length, -3]]], parent);
      };
      truss(-201, SPEC.side_ft, SPEC.sideDepth_ft);
      truss(L + 12, SPEC.side_ft, SPEC.sideDepth_ft);

      // the strut span between the tower heads
      if (!compact) {
        const zig = Array.from({ length: 21 }, (_, i) => [-7 + (i * (L + 14)) / 20, i % 2 ? 117 : 124]);
        line('member', [[[-7, 124], [L + 7, 124]], [[-7, 117], [L + 7, 117]]]);
        line('detail', [zig]);
      }

      // towers: battered legs, cross braced
      for (const t of TOWERS) {
        const at = (y) => 18 - (7 * y) / T, bays = compact ? 2 : 5;
        line('profile', [[[t.x - 18, 0], [t.x - 11, T]], [[t.x + 18, 0], [t.x + 11, T]], [[t.x - 11, T], [t.x + 11, T]]]);
        const brace = [];
        for (let i = 0; i < bays; i++) {
          const y0 = (i * T) / bays, y1 = ((i + 1) * T) / bays;
          brace.push([[t.x - at(y0), y0], [t.x + at(y1), y1]], [[t.x + at(y0), y0], [t.x - at(y1), y1]], [[t.x - at(y1), y1], [t.x + at(y1), y1]]);
        }
        line('detail', brace);
      }

      // counterweights: the darkest masses, concrete
      this.weights = TOWERS.map((t) => {
        const x = t.x + t.side * 3, top = T - DESIGN.WEIGHT_GAP_FT, w = 14, h = DESIGN.WEIGHT_H_FT;
        const g_ = group({ 'data-part': 'weight' });
        box('weight', x - w / 2, top - h, w, h, g_);
        if (!compact) line('weight-hatch', [...hatch(x - w / 2, top - h, w, h, 45, 3), ...hatch(x - w / 2, top - h, w, h, 135, 3)], g_);
        return { g: g_, x };
      });
      this.ropes = TOWERS.map(() => node('path', { class: 'lift-span__rope' }, svg));
      this.sheaves = TOWERS.map((t) => {
        const cx = X(t.x + t.side * (18 - R_FT)), cy = Y(T), r = R_FT * s;
        node('circle', { class: 'lift-span__sheave', cx, cy, r }, svg);
        const spokes = node('path', { class: 'lift-span__detail', d: compact ? '' : Array.from({ length: 3 }, (_, i) => { const a = (Math.PI * i) / 3, dx = r * Math.cos(a), dy = r * Math.sin(a); return `M${cx - dx} ${cy - dy}L${cx + dx} ${cy + dy}`; }).join('') }, svg);
        return { spokes, cx, cy, side: t.side };
      });

      // the lift span, with its machinery house and end posts
      this.span = group({ 'data-part': 'span' });
      truss(0, L, SPEC.liftDepth_ft, this.span);
      line('chord', [[[0, 0], [0, SPEC.liftDepth_ft]], [[L, 0], [L, SPEC.liftDepth_ft]]], this.span);
      line('accent', [[[0, 0], [L, 0]]], this.span);
      const house = [L / 2 - 17, SPEC.liftDepth_ft];
      shape('house', [[house[0], house[1]], [house[0] + 34, house[1]], [house[0] + 34, house[1] + 10], [house[0] + 17, house[1] + 16], [house[0], house[1] + 10]], this.span);
      if (!compact) for (const i of [0, 1, 2]) box('detail', house[0] + 5 + i * 9, house[1] + 3, 5, 5, this.span);

      // how far it has risen, on hover or focus
      this.rule = group({ class: 'lift-span__rule' });

      // gates on the approaches: a post and a striped pole, on a margin of paper so the truss behind does not swallow it
      this.gates = compact ? [] : [[DESIGN.GATE_X_FT, 1], [L - DESIGN.GATE_X_FT, -1]].map(([x, way]) => {
        const g_ = group();
        const [halo, bar, stripes] = ['gate-halo', 'gate', 'gate-stripes'].map((cls) => node('path', { class: `lift-span__${cls}` }, g_));
        box('solid', x - 3.5, -3, 7, 14, g_);
        return { arms: [halo, bar, stripes], x, way };
      });

      this.carG = group({ class: 'lift-span__car' });
      if (!compact) {
        shape('house', [[-7.5, 1.6], [7.5, 1.6], [7.5, 4], [4, 4.3], [2, 6.6], [-4, 6.6], [-5.5, 4.2], [-7.5, 4]].map(([x, y]) => [x + left, y]), this.carG);
        const r = (DESIGN.WHEEL_FT / 2) * s;
        this.wheels = [-4.6, 4.6].map((x) => { const w = group({}, this.carG); node('circle', { class: 'lift-span__solid', cx: x * s, cy: Y(DESIGN.WHEEL_FT / 2), r }, w); if (r >= 2.5) node('circle', { class: 'lift-span__hub', cx: x * s + r * 0.55, cy: Y(DESIGN.WHEEL_FT / 2), r: r * 0.25 }, w); return { g: w, cx: x * s }; });
      } else this.wheels = [];

      // a tug seen bow on, lying in the draw
      const boat = node('g', { class: 'lift-span__hull', transform: `translate(${X(BOAT_X_FT).toFixed(1)} ${Y(BOAT_Y_FT).toFixed(1)})` }, this.boatLayer), k = s;
      const bp = (pts, close = true) => `M${pts.map(([x, y]) => `${(x * k).toFixed(1)} ${(-y * k).toFixed(1)}`).join('L')}${close ? 'Z' : ''}`;
      node('path', { class: 'lift-span__house', d: bp([[-24, 16], [-17, 0], [17, 0], [24, 16], [0, 19]]) }, boat);
      node('path', { class: 'lift-span__house', d: bp([[-13, 18], [-13, 30], [13, 30], [13, 18]]) + bp([[-8, 30], [-8, 39], [8, 39], [8, 30]]) }, boat);
      node('path', { class: 'lift-span__member', d: bp([[0, 39], [0, DESIGN.MAST_FT]], false) + bp([[-11, 82], [11, 82]], false) + bp([[0, DESIGN.MAST_FT], [-22, 17]], false) + bp([[0, DESIGN.MAST_FT], [22, 17]], false) }, boat);
      if (!compact) node('path', { class: 'lift-span__detail', d: bp([[0, 19], [0, 0]], false) + [-9, -3, 3, 9].map((x) => bp([[x, 22], [x, 27]], false)).join('') }, boat);

      this.place();
    }

    /* move what moves; the rest was drawn once */
    place() {
      // only while the span stands fully up and is meant to stay there
      this.toggleAttribute('data-boat', this.rise_ft >= SPEC.travel_ft && this.target() >= SPEC.travel_ft);
      if (this.tiny) this.placeTiny(); else if (this.span) this.placeFull(); else return;
      this.announce();
    }

    placeFull() {
      const { X, Y, scale: s } = this, rise = this.rise_ft, r = rig(rise);
      this.span.setAttribute('transform', `translate(0 ${(-rise * s).toFixed(2)})`);
      this.weights.forEach((w, i) => {
        w.g.setAttribute('transform', `translate(0 ${(rise * s).toFixed(2)})`);
        const sh = this.sheaves[i], R = R_FT * s, x = sh.cx + sh.side * R;
        this.ropes[i].setAttribute('d', `M${x} ${Y(SPEC.liftDepth_ft + rise)}L${x} ${sh.cy}A${R} ${R} 0 0 ${sh.side > 0 ? 0 : 1} ${sh.cx - sh.side * R} ${sh.cy}L${X(w.x)} ${Y(T - r.ropeWeight_ft)}`);
        sh.spokes.setAttribute('transform', `rotate(${((-sh.side * r.sheaveAngle_rad * 180) / Math.PI).toFixed(1)} ${sh.cx} ${sh.cy})`);
      });
      for (const gate of this.gates) {
        const a = ((1 - this.gate) * Math.PI) / 2;
        const d = `M${X(gate.x)} ${Y(8)}L${X(gate.x + gate.way * DESIGN.GATE_ARM_FT * Math.cos(a))} ${Y(8 + DESIGN.GATE_ARM_FT * Math.sin(a))}`;
        for (const arm of gate.arms) arm.setAttribute('d', d);
      }
      this.carG.setAttribute('transform', `translate(${X(this.car.x_ft).toFixed(2)} 0)`);
      for (const w of this.wheels) w.g.setAttribute('transform', `rotate(${((this.car.wheel_rad * 180) / Math.PI % 360).toFixed(1)} ${w.cx} ${Y(DESIGN.WHEEL_FT / 2)})`);

      this.rule.replaceChildren();
      if (rise > 0 && !this.compact) {
        const x = X(L * 0.16);
        node('path', { d: `M${X(8)} ${Y(0)}H${X(L - 8)}`, class: 'lift-span__was' }, this.rule);
        node('path', { d: `M${x - 4} ${Y(0)}h8M${x} ${Y(0)}V${Y(rise)}M${x - 4} ${Y(rise)}h8` }, this.rule);
        node('text', { x: x + 7, y: Y(rise / 2), 'dominant-baseline': 'central' }, this.rule).textContent = `${ft(rise)}\u00a0ft up`;
      }
    }

    announce() {
      const rise = this.rise_ft, words = this.describe();
      if (this.said !== words || this.bar.textContent === '') {
        this.said = words;
        // the status line is read aloud when it changes, so it names states, not every foot
        const line = this.progress ? words : rise > 0 && rise < SPEC.travel_ft && !this.motionless ? 'Span moving, closed to road traffic' : words;
        if (this.bar.textContent !== line) this.bar.textContent = line;
        this.drawing.setAttribute('aria-label', `A vertical-lift bridge between two towers with counterweights. ${words}.`);
      }
    }

    /* 64 px: its own drawing on a 64 by 40 grid. The span starts a third of the way up so it reads as a lift bridge
       at any value; the height still grows with the value, and the words stay exact. */
    renderTiny(W) {
      const svg = this.svg;
      svg.replaceChildren();
      svg.setAttribute('viewBox', '0 0 64 40');
      svg.setAttribute('width', W);
      svg.setAttribute('height', (W * 40) / 64);
      const path = (cls, d, parent = svg) => node('path', { class: `lift-span__${cls}`, d }, parent);
      path('water', 'M0 37H64M24 39.5H40');
      path('solid', 'M7 30H23V37H7ZM41 30H57V37H41Z');
      path('tiny-deck', 'M0 29H10M54 29H64');
      path('member', 'M0 29L3 24H7L10 29M54 29L57 24H61L64 29');
      for (const x of [10, 44]) path('profile', `M${x} 30V4H${x + 10}V30`);
      for (const x of [15, 49]) node('circle', { class: 'lift-span__sheave', cx: x, cy: 4, r: 2.5 }, svg);
      // a unit of daylight each side, so a weight is a block in its tower and not part of it
      const weights = [12, 46].map((x) => node('rect', { class: 'lift-span__weight', x, width: 6, height: 9 }, svg));
      const span = node('g', {}, svg);
      path('tiny-span', 'M20.5 0L25.5 -6H38.5L43.5 0Z', span);
      path('member', 'M25.5 -6L32 0L38.5 -6', span);
      path('accent', 'M20.5 0H43.5', span);
      return { span, weights };
    }

    placeTiny() {
      const up = 0.35 + (0.65 * this.rise_ft) / SPEC.travel_ft;
      this.tiny.span.setAttribute('transform', `translate(0 ${(29 - 16 * up).toFixed(2)})`);
      for (const w of this.tiny.weights) w.setAttribute('y', (7 + 11 * up).toFixed(2));
    }

    /* where the span is wanted now */
    target() {
      if (this.progress) return riseFor(this.value, this.max);
      return this.cycle === 'raise' || this.cycle === 'open' ? SPEC.travel_ft : 0;
    }

    /* towards want_ft under a speed and an acceleration limit, braking in time to stop on it */
    lift(want_ft, dt_s) {
      const a = LIFT_FPS2, gap = want_ft - this.rise_ft, dv = a * dt_s;
      const aim = Math.sign(gap) * Math.min(LIFT_FPS, Math.sqrt((dv / 2) ** 2 + 2 * a * Math.abs(gap)) - dv / 2, Math.abs(gap) / dt_s);
      let v = this.speed_fps + Math.min(dv, Math.max(-dv, aim - this.speed_fps)), rise = this.rise_ft + v * dt_s;
      if (Math.abs(gap) <= Math.abs(v * dt_s) + 1e-9 && Math.abs(v) <= 2 * dv) { rise = want_ft; v = 0; }
      // a target that moved behind it is overshot, but never past the piers or the towers
      if (rise < 0 || rise > SPEC.travel_ft) { rise = Math.min(SPEC.travel_ft, Math.max(0, rise)); v = 0; }
      this.rise_ft = rise;
      this.speed_fps = v;
    }

    /* one animation frame's work */
    step(dt_s) {
      const want = this.target();
      const closed = this.progress ? want > 0 || this.rise_ft > 0 : !!this.cycle;
      this.gate = Math.min(1, Math.max(0, this.gate + ((closed ? 1 : -1) * dt_s) / DESIGN.GATE_S));
      this.car = drive(this.car, dt_s, !closed);
      const clear = this.car.x_ft <= DESIGN.STOP_FT || this.car.x_ft > L + 20;

      // the gates and car are waited for only before setting off; a new value under way just changes where it is heading
      if (dt_s > 0 && (this.speed_fps || (want !== this.rise_ft && this.gate === 1 && clear))) this.lift(want, dt_s);
      if (this.cycle === 'raise' && this.rise_ft >= SPEC.travel_ft) { this.cycle = 'open'; this.open_s = DESIGN.OPEN_S; }
      else if (this.cycle === 'open' && (this.open_s -= dt_s) <= 0) this.cycle = 'lower';
      else if (this.cycle === 'lower' && this.rise_ft <= 0) this.cycle = null;
      this.place();
    }

    sync() {
      if (!this.abort) return;
      this.halt.textContent = this.paused ? 'Play motion' : 'Pause motion';
      const run = !this.paused && this.visible && !document.hidden && !this.motionless;
      this.toggleAttribute('data-still', !run);
      this.lock();
      if (!run) return this.stop();
      if (this.raf) return;
      let last_ms;
      const tick = (now_ms) => {
        this.raf = requestAnimationFrame(tick); // first, so a frame that throws does not end the loop
        const dt_s = Math.min((now_ms - (last_ms ?? now_ms)) / 1000, FRAME_STEP_MAX_S);
        last_ms = now_ms;
        this.step(dt_s);
        this.lock();
      };
      this.raf = requestAnimationFrame(tick);
    }

    // aria-disabled, not disabled, which would drop focus; raise() ignores the press
    lock() { this.open.setAttribute('aria-disabled', !!this.cycle); }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  customElements.define('lift-span', LiftSpan);
})(globalThis);
