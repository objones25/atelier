/* <truss-span load="62" capacity="100" unit="t" type="parker" label="Ingest queue"></truss-span>
   A through truss as a capacity gauge: the load crosses as a truck, and every member's force is solved as it moves.
   type: parker (default), pratt, warren or k. Load ../../assets/facade.js and ../../assets/truss.js first.
   el.load, el.capacity are live; el.describe() -> the state in words.
   The force model illustrates your quantity; it is not a bridge rating.
   trussSpan.axles(front_ft, load), .rating(truss), .analyse(truss, front_ft, load, capacity), .kind(force, share), .drive(truck, dt_s, span), .describe(...) */
(function (g) {
  const { node, html } = g.structuresFacade;
  // design values, see the README
  const DESIGN = {
    TRUCK_FPS: 65.6, // 20 m/s
    AXLES: [{ back_ft: 0, share: 0.2 }, { back_ft: 14, share: 0.4 }, { back_ft: 28, share: 0.4 }],
    LENGTH_FT: 28, CENTROID_FT: 16.8, WHEEL_FT: 3.4, REST_S: 4, IDLE_SHARE: 0.03,
  };
  const NAMES = {
    bottom: 'bottom chord', top: 'top chord', end: 'end post', hip: 'hip vertical', vertical: 'vertical', diagonal: 'diagonal', counter: 'counter',
    'k-upper': 'upper diagonal', 'k-lower': 'lower diagonal', 'post-lower': 'lower half-vertical', 'post-upper': 'upper half-vertical',
  };
  const RUN_OFF_FT = 8, FRAME_STEP_MAX_S = 0.1, COMPACT_PX = 260, NARROW_PX = 480, TINY_PX = 100, SWEEP_FT = 1;

  const axles = (front_ft, load) => DESIGN.AXLES.map((a) => ({ x: front_ft - a.back_ft, load: load * a.share }));
  const solveAt = (t, front_ft, load) => g.structuresTruss.solve(t, g.structuresTruss.deckLoads(t, axles(front_ft, load))).forces;
  const worstOf = (values) => values.reduce((best, v, k) => (v > values[best] + 1e-9 ? k : best), 0);

  /* one crossing with one unit of load: each member's hardest push and pull, the role that makes, and the
     member that works hardest of all. Forces bend where an axle reaches a joint, so those positions are
     tried exactly; a step between them catches a counter taking over part way. */
  const crossings = new WeakMap();
  function crossing(t) {
    if (crossings.has(t)) return crossings.get(t);
    const at = t.deck.flatMap((i) => DESIGN.AXLES.map((a) => t.nodes[i].x + a.back_ft));
    for (let x = 0; x <= t.span + DESIGN.LENGTH_FT; x += SWEEP_FT) at.push(x);
    const pull = t.members.map(() => 0), push = t.members.map(() => 0);
    let best = { perUnit: 0, member: 0, front_ft: 0 };
    for (const front_ft of at) {
      solveAt(t, front_ft, 1).forEach((f, k) => {
        pull[k] = Math.max(pull[k], f);
        push[k] = Math.max(push[k], -f);
        // ties go to the lower-numbered member, or mirror twins would take turns
        if (Math.abs(f) > best.perUnit + 1e-9 || (Math.abs(f) > best.perUnit - 1e-9 && k < best.member)) best = { perUnit: Math.abs(f), member: k, front_ft };
      });
    }
    const idle = DESIGN.IDLE_SHARE * best.perUnit;
    // mirror twins with equal peaks must not differ by rounding, hence the margin
    const roles = pull.map((p, k) => (Math.max(p, push[k]) < idle ? 'idle' : push[k] > p + 1e-9 ? 'compression' : 'tension'));
    const c = { ...best, pull, push, peak: pull.map((p, k) => Math.max(p, push[k])), roles };
    crossings.set(t, c);
    return c;
  }

  const rating = (t) => { const { perUnit, member, front_ft } = crossing(t); return { perUnit, member, front_ft }; };

  /* every member is given the same rating: what the hardest-worked one carries when the load is at capacity */
  function analyse(t, front_ft, load, capacity) {
    if (!(load >= 0) || !Number.isFinite(load) || !(capacity > 0) || !Number.isFinite(capacity)) throw new RangeError(`truss-span: load ${load} of ${capacity}`);
    const forces = solveAt(t, front_ft, load), limit = rating(t).perUnit * capacity;
    const shares = forces.map((f) => Math.abs(f) / limit);
    return { forces, shares, worst: worstOf(shares), first: rating(t).member };
  }

  const kind = (force, share) => (share < DESIGN.IDLE_SHARE ? 'idle' : force > 0 ? 'tension' : 'compression');

  function drive({ front_ft, wheel_rad }, dt_s, span) {
    const next = front_ft + DESIGN.TRUCK_FPS * dt_s;
    return { front_ft: next > span + DESIGN.LENGTH_FT + RUN_OFF_FT ? -RUN_OFF_FT : next, wheel_rad: wheel_rad + (next - front_ft) / (DESIGN.WHEEL_FT / 2) };
  }

  const amount = (n, unit) => `${Math.abs(n) < 10 ? +n.toFixed(1) : Math.round(n)}${unit ? `\u00a0${unit}` : ''}`;
  const percent = (share) => `${Math.round(share * 100)}%`;
  const name = (m) => `${NAMES[m.kind]} ${m.name}`;
  const capital = (s) => s[0].toUpperCase() + s.slice(1);

  const HOW = { tension: 'pulled with', compression: 'pushed with', idle: 'near idle at' };
  function memberText(t, a, k, unit) {
    const now = kind(a.forces[k], a.shares[k]), role = crossing(t).roles[k];
    const turned = now !== 'idle' && role !== 'idle' && now !== role ? ', reversed' : '';
    return `${capital(name(t.members[k]))} now: ${HOW[now]} ${amount(Math.abs(a.forces[k]), unit)}${turned}, ${percent(a.shares[k])} of its limit`;
  }

  /* the member that sets the limit: at its peak it stands exactly where the headline does */
  function governs(t, load, capacity, unit) {
    const c = crossing(t), k = c.member, how = c.roles[k] === 'compression' ? 'pushed' : 'pulled';
    return `Governs the crossing: ${name(t.members[k])}, ${how} with ${amount(c.peak[k] * load, unit)} at its peak, ${percent(load / capacity)} of its limit`;
  }

  function headline(load, capacity, unit) {
    const said = `load ${amount(load)} of ${amount(capacity, unit)}, ${percent(load / capacity)} of the limit`;
    return load > capacity ? `Over limit: ${said}` : capital(said);
  }

  function describe(t, load, capacity, unit) {
    if (!(load >= 0) || !(capacity > 0)) throw new RangeError(`truss-span: load ${load} of ${capacity}`);
    // spoken text takes plain spaces; the no-break ones are for what wraps on screen
    return `${headline(load, capacity, unit)}. ${governs(t, load, capacity, unit)}.`.replace(/\u00a0/g, ' ');
  }

  g.trussSpan = { DESIGN, axles, rating, crossing, analyse, kind, drive, describe };
  if (!g.customElements) return;

  class TrussSpan extends HTMLElement {
    static observedAttributes = ['load', 'capacity', 'unit', 'type', 'label'];

    num(attr, fallback) {
      const raw = this.getAttribute(attr);
      const n = raw === null ? fallback : Number(raw);
      if (!Number.isFinite(n)) throw new TypeError(`<truss-span> ${attr}="${raw}" is not a number`);
      return n;
    }

    get load() { return this.num('load', 0); }
    set load(v) { this.setAttribute('load', v); }
    get capacity() { return this.num('capacity', 100); }
    set capacity(v) { this.setAttribute('capacity', v); }
    get unit() { return this.getAttribute('unit') ?? ''; }
    get motionless() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }
    /* where the truck rests: its weight over the third point */
    get rest_ft() { return this.truss.span / 3 + DESIGN.CENTROID_FT; }
    describe() { return describe(this.truss, this.load, this.capacity, this.unit); }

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
      this.selected = null;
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

    attributeChangedCallback(attr) {
      if (!this.abort) return;
      if (attr === 'type') { this.truss = null; this.selected = null; }
      this.update();
    }

    build() {
      const head = html('div', { className: 'truss-span__head' });
      this.heading = html('span', { className: 'truss-span__title' }, head);
      this.meter = html('span', { className: 'truss-span__load' }, head);
      this.meter.setAttribute('role', 'meter');
      this.drawing = html('div', { className: 'truss-span__drawing', tabIndex: 0 });
      this.drawing.setAttribute('role', 'slider');
      this.drawing.setAttribute('aria-label', 'Member shown');
      this.svg = node('svg', { 'aria-hidden': 'true' }, this.drawing);
      const foot = html('div', { className: 'truss-span__foot' });
      this.readout = html('span', { className: 'truss-span__member-text' }, foot);
      this.halt = html('button', { type: 'button' }, foot);
      this.halt.addEventListener('click', () => (this.paused ? this.play() : this.pause()));
      const under = html('div', { className: 'truss-span__under' });
      this.scaleBar = html('span', { className: 'truss-span__scale', textContent: '20\u00a0ft' }, under);
      const key = html('ul', { className: 'truss-span__key' }, under);
      for (const [k, word] of [['tension', 'doubled: mostly pulled'], ['compression', 'solid: mostly pushed'], ['idle', 'dashed: idle all the way over'], ['worst', 'marked: governs']]) {
        const li = html('li', {}, key);
        const swatch = node('svg', { width: 22, height: 10, 'aria-hidden': 'true' }, li);
        node('path', { class: `truss-span__swatch truss-span__swatch--${k}`, d: { tension: 'M0 3H22M0 7H22', compression: 'M0 5H22', idle: 'M0 5H22', worst: 'M6 1h10l-5 8z' }[k] }, swatch);
        li.append(word);
      }
      this.note = html('p', { className: 'truss-span__note', textContent: 'Illustrative: your load is drawn as one truck on this truss, and every member has the same rating.' });
      // a table will not shrink to 1px, so the hidden box is a div round it
      const twin = html('div', { className: 'truss-span__twin' });
      this.table = html('table', {}, twin);
      this.prepend(head, this.drawing, foot, under, this.note, twin);

      this.drawing.addEventListener('keydown', (e) => {
        const n = this.truss.members.length, at = this.selected ?? this.shownMember;
        if (e.key === 'Escape') this.selected = null;
        else {
          const to = { ArrowUp: at + 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowLeft: at - 1, Home: 0, End: n - 1 }[e.key];
          if (to === undefined) return;
          this.selected = (to + n) % n;
        }
        e.preventDefault();
        this.place();
      });
      this.drawing.addEventListener('focusout', () => { this.selected = null; this.place(); });
      this.svg.addEventListener('pointerover', (e) => { const k = e.target.dataset?.k; if (k) { this.selected = Number(k); this.place(); } });
      this.svg.addEventListener('pointerleave', () => { this.selected = null; this.place(); });
    }

    pause() { this.paused = true; this.sync(); }
    play() { this.paused = false; this.rest_s = 0; this.sync(); }

    update() {
      if (!this.truss) {
        this.truss = g.structuresTruss.truss({ type: this.getAttribute('type') || 'parker' });
        this.truck = null;
      }
      if (!this.truck || this.motionless) { this.truck = { front_ft: this.rest_ft, wheel_rad: 0 }; this.rest_s = DESIGN.REST_S; }
      const { load, capacity, unit, truss } = this;
      const said = this.describe(); // throws on bad numbers, before anything on the page is changed
      const label = this.getAttribute('label') || 'Load';
      const c = crossing(truss), limit = c.perUnit * capacity;
      this.heading.textContent = label;
      this.meter.textContent = `${load > capacity ? '▲ Over limit · ' : ''}${amount(load)} of ${amount(capacity, unit)} · ${percent(load / capacity)}`;
      for (const [k, v] of Object.entries({ 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': capacity, 'aria-valuenow': Math.min(load, capacity), 'aria-valuetext': said })) this.meter.setAttribute(k, v);
      this.toggleAttribute('data-over', load > capacity);
      this.table.replaceChildren();
      html('caption', { textContent: `Each member over a whole crossing. ${governs(truss, load, capacity, unit)}.` }, this.table);
      const head = html('tr', {}, html('thead', {}, this.table));
      for (const h of ['Member', 'Over a crossing', 'Peak', 'Of its limit']) html('th', { textContent: h, scope: 'col' }, head);
      const body = html('tbody', {}, this.table);
      const role = { tension: 'mostly pulled', compression: 'mostly pushed', idle: 'idle' };
      truss.members.forEach((m, k) => {
        const row = html('tr', {}, body);
        html('th', { textContent: name(m), scope: 'row' }, row);
        for (const v of [role[c.roles[k]], amount(c.peak[k] * load, unit), percent((c.peak[k] * load) / limit)]) html('td', { textContent: v }, row);
      });
      this.halt.hidden = this.motionless;
      this.render();
      this.sync();
    }

    render() {
      const W = this.drawing.clientWidth;
      this.width_px = W;
      if (!W) return;
      const t = this.truss, compact = W < COMPACT_PX, tiny = W < TINY_PX;
      this.toggleAttribute('data-compact', compact);
      this.toggleAttribute('data-narrow', W < NARROW_PX);
      const side = compact ? 14 : 30;
      const left = -side, right = t.span + side, bottom = compact ? -24 : -38, top = t.depth + (compact ? 3 : 10);
      // a thumbnail stretches the truss upward, or its depth is three pixels
      const s = W / (right - left), H = Math.ceil((top - bottom) * s);
      const X = (x) => (x - left) * s, Y = (y) => (top - y) * s;
      Object.assign(this, { X, Y, scale: s, compact, tiny });
      const svg = this.svg;
      svg.replaceChildren();
      if (tiny) { this.truckG = null; this.renderTiny(W); return this.place(); }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      const bar_ft = 20 * s < 60 ? 50 : 20; // long enough to hold its own label
      this.scaleBar.style.width = `${(bar_ft * s).toFixed(1)}px`;
      this.scaleBar.textContent = `${bar_ft}\u00a0ft`;
      const { hatch, random } = g.structuresFacade;
      const d = (lines) => lines.map((pts) => `M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}`).join('');
      const line = (cls, lines, parent = svg) => node('path', { class: `truss-span__${cls}`, d: d(lines) }, parent);
      const shape = (cls, pts, parent = svg) => node('path', { class: `truss-span__${cls}`, d: `${d([pts])}Z` }, parent);

      const water = -26, span = t.span;
      const rules = [];
      for (const [row, y] of [water, water - 3.5, water - 8].entries()) {
        if (compact && row === 1) continue;
        for (let i = 0, x = left + 4; x < right - 4 && i < 60; i++) {
          const run = 8 + random(row, i) * 20 - row * 2, gap = 3 + random(row + 7, i) * 8 + row * 3;
          rules.push([[x, y], [Math.min(right - 4, x + run), y]]);
          x += run + gap;
        }
      }
      line('water', rules);
      for (const [x, way] of [[0, -1], [span, 1]]) {
        // stone pier under the end pin, and the bank behind it
        shape('stone', [[x - 6, water - 5], [x + 6, water - 5], [x + 4.5, -3.5], [x - 4.5, -3.5]]);
        line('ground', [[[x + way * side, -3.5], [x + way * 9, -5], [x + way * 7, -20], [x + way * 6, water - 5]]]);
        line('frame', [[[x + way * 4.5, -3.5], [x + way * side, -3.5]]]);
        if (compact) continue;
        line('detail', [-8, -12.5, -17, -21.5, -26].map((y, i) => [[x - 5 + (i % 2) * 2.5, y], [x + 1 + (i % 3), y]]));
        line('detail', hatch(x - 4.5, water, 3, -water - 5, 60, 1.6));
        line('detail', hatch(way < 0 ? x - 27 : x + 10, -13, 17, 6, 45, 2.6));
      }

      this.truckG = node('g', {}, svg);
      const cab = compact ? [[-34, 3], [4, 3], [4, 13], [-34, 13]] : [[-8, 2.6], [4, 2.6], [4, 7], [1, 11], [-8, 11]];
      // drawn with the front axle at 0 ft, so sliding the group by front * s puts it there
      shape('body', cab, this.truckG);
      if (!compact) {
        shape('body', [[-34, 4.4], [-9.5, 4.4], [-9.5, 13], [-34, 13]], this.truckG);
        line('detail', [[[-9.5, 4.4], [-8, 4.4]], [[-3, 7], [-3, 11]], ...[-28, -22, -16].map((x) => [[x, 4.4], [x, 13]])], this.truckG);
      }
      const r = (DESIGN.WHEEL_FT / 2) * s;
      this.wheels = DESIGN.AXLES.map((a) => {
        const cx = X(0) - a.back_ft * s, cy = Y(0) - r;
        const w = node('g', {}, this.truckG);
        node('circle', { class: 'truss-span__solid', cx, cy, r: Math.max(r, 1) }, w);
        if (r >= 2.5) node('circle', { class: 'truss-span__hub', cx: cx + r * 0.5, cy, r: r * 0.25 }, w);
        return { g: w, cx, cy };
      });
      line('detail', [[[0, -2], [span, -2]]]);
      if (!compact) {
        line('rail', [[[-side, 3.5], [0, 3.5]], [[span, 3.5], [right, 3.5]]]);
        line('frame', t.deck.map((i) => [[t.nodes[i].x, 0], [t.nodes[i].x, -2]]));
      }

      this.halo = node('path', { class: 'truss-span__halo' }, svg);
      this.members = t.members.map(() => node('path', {}, svg));
      this.joints = node('g', {}, svg);
      if (!compact) for (const p of t.nodes) node('circle', { class: 'truss-span__joint', cx: X(p.x), cy: Y(p.y), r: Math.min(3.4, Math.max(1.6, 0.8 * s)) }, this.joints);
      this.mark = node('path', { class: 'truss-span__mark' }, svg);
      if (!compact) t.members.forEach((m, k) => node('path', { class: 'truss-span__hit', 'data-k': k, d: d([[[t.nodes[m.a].x, t.nodes[m.a].y], [t.nodes[m.b].x, t.nodes[m.b].y]]]) }, svg));
      this.place();
    }

    /* 64 px: a truss bridge on a 64 by 30 grid, with nothing that would turn to grey: no truck, no forces */
    renderTiny(W) {
      const svg = this.svg, { type } = this.truss;
      svg.setAttribute('viewBox', '0 0 64 30');
      svg.setAttribute('width', W);
      svg.setAttribute('height', (W * 30) / 64);
      const path = (cls, d) => node('path', { class: `truss-span__${cls}`, d }, svg);
      const hip = type === 'parker' ? 9 : 5;
      path('water', 'M0 29.5H64M12 26H28M36 26H52');
      path('tiny-pier', 'M1 19H9V28H1ZM55 19H63V28H55Z');
      path('tiny truss-span__tiny--chord', 'M2 18H62'); // the deck
      path('tiny truss-span__tiny--chord', type === 'warren' ? 'M3 18L9.5 5H54.5L61 18' : `M3 18L15 ${hip}L26 5H38L49 ${hip}L61 18`);
      path('tiny', {
        warren: `M9.5 5${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `L${9.5 + i * 5.625} ${i % 2 ? 18 : 5}`).join('')}`,
        k: `M15 5V18M26 5V18M38 5V18M49 5V18M15 ${hip}L26 11.5L15 18M49 ${hip}L38 11.5L49 18M26 5L32 18L38 5`,
      }[type] ?? `M15 ${hip}V18M26 5V18M38 5V18M49 ${hip}V18M15 ${hip}L26 18M26 5L38 18M38 5L26 18M49 ${hip}L38 18`);
    }

    /* what the line under the drawing says: the member asked for, as it is now, or else the one that governs */
    say(a) {
      const t = this.truss, k = this.selected ?? crossing(t).member;
      this.shownMember = k;
      const text = this.selected === null ? governs(t, this.load, this.capacity, this.unit) : memberText(t, a, k, this.unit);
      if (text === this.said) return;
      this.said = text;
      this.readout.textContent = text;
      for (const [key, v] of Object.entries({ 'aria-valuemin': 1, 'aria-valuemax': t.members.length, 'aria-valuenow': k + 1, 'aria-valuetext': text.replace(/\u00a0/g, ' ') })) this.drawing.setAttribute(key, v);
    }

    /* solve at where the truck is now. A member's line comes from its role over the whole crossing, so it
       never changes kind on the way over; only its width follows the force. */
    place() {
      if (!this.drawing) return;
      const { truss: t, X, Y, scale: s, compact } = this;
      const a = analyse(t, this.truck.front_ft, this.load, this.capacity);
      this.say(a);
      if (!this.truckG) return;
      const c = crossing(t);
      this.truckG.setAttribute('transform', `translate(${(this.truck.front_ft * s).toFixed(2)} 0)`);
      const spin = ((this.truck.wheel_rad * 180) / Math.PI) % 360;
      for (const w of this.wheels) w.g.setAttribute('transform', `rotate(${spin.toFixed(1)} ${w.cx} ${w.cy})`);

      const ends = (m) => [t.nodes[m.a], t.nodes[m.b]].map((p) => [X(p.x), Y(p.y)]);
      const seg = ([p, q], off = 0, trim = 0) => {
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], n = [-u[1], u[0]];
        const at = ([x, y], along) => `${(x + n[0] * off + u[0] * along).toFixed(1)} ${(y + n[1] * off + u[1] * along).toFixed(1)}`;
        return `M${at(p, trim)}L${at(q, -trim)}`;
      };
      this.members.forEach((el, k) => {
        const m = t.members[k], share = Math.min(1.2, a.shares[k]), how = c.roles[k];
        const heavy = m.kind === 'top' || m.kind === 'end';
        el.setAttribute('class', `truss-span__member truss-span__member--${how}${heavy ? ' truss-span__member--heavy' : ''}`);
        el.toggleAttribute('data-worst', k === c.member);
        // the tie of a crossed pair that hangs slack just now is drawn faint
        el.toggleAttribute('data-slack', (m.kind === 'counter' || m.paired === true) && a.forces[k] === 0);
        const e = ends(m);
        if (compact) return el.setAttribute('d', seg(e));
        const gap = 2 + 4.5 * share;
        el.setAttribute('d', how === 'tension' ? seg(e, gap / 2, 2) + seg(e, -gap / 2, 2) : seg(e));
        el.style.strokeWidth = how === 'compression' ? `${(1.8 + 5.5 * share).toFixed(2)}px` : '';
      });

      this.halo.setAttribute('d', this.selected === null ? '' : seg(ends(t.members[this.shownMember])));
      // the mark sits outside the truss, pointing in at the member that governs
      const [p, q] = ends(t.members[c.member]), mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      let n = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len];
      if (n[0] * (mid[0] - X(t.span / 2)) + n[1] * (mid[1] - Y(t.depth * 0.4)) < 0) n = [-n[0], -n[1]];
      const size = compact ? 4 : 9, tip = [mid[0] + n[0] * 7, mid[1] + n[1] * 7];
      const back = [tip[0] + n[0] * size, tip[1] + n[1] * size], w = [-n[1] * size * 0.6, n[0] * size * 0.6];
      this.mark.setAttribute('d', `M${tip}L${back[0] + w[0]},${back[1] + w[1]}L${back[0] - w[0]},${back[1] - w[1]}Z`);
    }

    /* one animation frame's work: the truck waits at the third point, then drives round to it again */
    step(dt_s) {
      if (this.rest_s > 0) { this.rest_s -= dt_s; return; }
      const stop = this.rest_ft, from = this.truck.front_ft;
      this.truck = drive(this.truck, dt_s, this.truss.span);
      if (from < stop && this.truck.front_ft >= stop) {
        this.truck = { front_ft: stop, wheel_rad: this.truck.wheel_rad - (this.truck.front_ft - stop) / (DESIGN.WHEEL_FT / 2) };
        this.rest_s = DESIGN.REST_S;
      }
      this.place();
    }

    sync() {
      if (!this.abort) return;
      this.halt.textContent = this.paused ? 'Play truck' : 'Pause truck';
      // a member being read holds the truck still under it (see tick)
      const run = !this.paused && this.visible && !document.hidden && !this.motionless;
      if (!run) return this.stop();
      if (this.raf) return;
      let last_ms;
      const tick = (now_ms) => {
        this.raf = requestAnimationFrame(tick); // first, so a frame that throws does not end the loop
        const dt_s = Math.min((now_ms - (last_ms ?? now_ms)) / 1000, FRAME_STEP_MAX_S);
        last_ms = now_ms;
        if (this.selected === null) this.step(dt_s);
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  customElements.define('truss-span', TrussSpan);
})(globalThis);
