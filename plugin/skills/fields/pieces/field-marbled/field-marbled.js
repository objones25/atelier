/* <field-marbled>: each entry is an ink drop whose area is its amount; every later drop pushes the earlier ones
   outward without changing their area. The map is A. Jaffer's "dropping paint":
   http://people.csail.mit.edu/jaffer/Marbling/Dropping-Paint
   <field-marbled prefix="£" label="Roof fund" drops='[{"label":"Alumni","value":34,"group":"People","date":"May"}]'> */
(function () {
  const DRAWN_MAX = 24; // the shader's array length
  const LIST_MAX = 2000;
  const SAMPLES = 360; // points per circle when measuring the outline
  const FIT_PAD_PX = 3;
  const CELL_PX = 3, GAP_PX = 4; // the label's grid, and the room it keeps from ink
  const SPOT_STEP_PX = 4;
  const MOVING_PX = 1.25; // canvas pixels per CSS pixel while drops move; the resting frame gets all of them
  // entrance, in seconds: our own timings
  const OLDER_END_S = 2.4, OLDER_GAP_S = 0.12, OLDER_SPREAD_S = 0.6, HOLD_S = 0.4, NEWEST_S = 0.9;
  const TINTS = [1, 0.74, 0.87]; // share of the group hue, so two drops of one group differ

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  class FieldMarbled extends AtelierShaderField {
    static observedAttributes = [...AtelierField.observedAttributes, 'drops', 'label', 'prefix', 'unit'];

    /* where the point p goes when a drop lands on the disc d */
    static spread(p, d) {
      const dx = p[0] - d.x, dy = p[1] - d.y, q = dx * dx + dy * dy;
      if (!q) return [d.x + d.r, d.y];
      const k = Math.sqrt(1 + d.r * d.r / q);
      return [d.x + dx * k, d.y + dy * k];
    }

    /* the exact inverse, for a point outside d */
    static unspread(p, d) {
      const dx = p[0] - d.x, dy = p[1] - d.y, q = dx * dx + dy * dy;
      const k = q ? Math.sqrt(Math.max(0, 1 - d.r * d.r / q)) : 0;
      return [d.x + dx * k, d.y + dy * k];
    }

    /* index of the drop that covers (x, y) once every disc has landed, oldest first; -1 for none */
    static owner(x, y, discs) {
      for (let i = discs.length - 1; i >= 0; i--) {
        const d = discs[i], dx = x - d.x, dy = y - d.y, q = dx * dx + dy * dy, rr = d.r * d.r;
        if (q < rr) return i;
        if (!rr) continue;
        const k = Math.sqrt(1 - rr / q);
        x = d.x + dx * k;
        y = d.y + dy * k;
      }
      return -1;
    }

    /* the box that holds the ink after every drop of the entrance, not only the last one */
    static bounds(discs) {
      const points = [];
      const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const d of discs) {
        for (let i = 0; i < points.length; i++) points[i] = FieldMarbled.spread(points[i], d);
        for (let i = 0; i < SAMPLES; i++) {
          const a = i / SAMPLES * 2 * Math.PI;
          points.push([d.x + d.r * Math.cos(a), d.y + d.r * Math.sin(a)]);
        }
        for (const [x, y] of points) {
          box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
          box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
        }
      }
      // room for what falls between two samples
      const pad = Math.max(box.x1 - box.x0, box.y1 - box.y0) * 0.004;
      return { x0: box.x0 - pad, y0: box.y0 - pad, x1: box.x1 + pad, y1: box.y1 + pad };
    }

    static check(list) {
      if (!Array.isArray(list) || !list.length || list.length > LIST_MAX) {
        throw new TypeError(`<field-marbled> drops needs a list of 1 to ${LIST_MAX} entries, oldest first`);
      }
      list.forEach((d, i) => {
        const bad = !d || typeof d.label !== 'string' || !d.label ? 'needs a label'
          : !Number.isFinite(d.value) || d.value <= 0 ? 'needs a value above 0'
            : ['group', 'date'].find((k) => d[k] !== undefined && typeof d[k] !== 'string');
        if (bad) throw new TypeError(`<field-marbled> drops[${i}] ${bad === 'group' || bad === 'date' ? `${bad} must be text` : bad}`);
      });
    }

    /* what gets a drop: past 24, the oldest are summed into one */
    static drawn(list) {
      if (list.length <= DRAWN_MAX) return list.slice();
      const old = list.slice(0, list.length - DRAWN_MAX + 1);
      return [{ label: 'Earlier', value: old.reduce((sum, d) => sum + d.value, 0), merged: old.length }, ...list.slice(old.length)];
    }

    /* world discs, area = value. Each group has its own source point on a ring, with a little seeded jitter. */
    static layout(drawn, seed) {
      const whole = Math.sqrt(drawn.reduce((sum, d) => sum + d.value, 0) / Math.PI);
      const groups = [...new Set(drawn.filter((d) => !d.merged).map((d) => d.group ?? ''))];
      let state = Math.imul(seed | 0, 2654435761) >>> 0;
      const rand = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const ring = groups.length > 1 ? Math.max(0.35, groups.length * 0.07) * whole : 0;
      return drawn.map((d) => {
        const a = Math.PI + groups.indexOf(d.group ?? '') / groups.length * 2 * Math.PI;
        const out = d.merged ? 0 : ring;
        const j = Math.sqrt(rand()) * 0.14 * whole, turn = rand() * 2 * Math.PI;
        return { x: out * Math.cos(a) + j * Math.cos(turn), y: out * Math.sin(a) + j * Math.sin(turn), r: Math.sqrt(d.value / Math.PI) };
      });
    }

    static timeline(n) {
      const older = n - 1;
      const gap = older > 1 ? Math.min(OLDER_GAP_S, (OLDER_END_S - OLDER_SPREAD_S) / (older - 1)) : 0;
      const steps = Array.from({ length: older }, (_, i) => ({ at: i * gap, dur: OLDER_SPREAD_S }));
      steps.push({ at: older ? (older - 1) * gap + OLDER_SPREAD_S + HOLD_S : 0, dur: NEWEST_S });
      return steps;
    }

    /* the area, not the radius, eases out */
    static radiusAt(r, step, t) {
      const u = clamp((t - step.at) / step.dur, 0, 1);
      return r * Math.sqrt(1 - (1 - u) ** 3);
    }

    /* the world discs scaled into the stage, above a strip of `reserve` px that is always free for the label */
    static fit(world, box, stage, reserve) {
      const h = stage.h - reserve;
      const k = Math.max(0, Math.min((stage.w - 2 * FIT_PAD_PX) / (box.x1 - box.x0), (h - 2 * FIT_PAD_PX) / (box.y1 - box.y0)));
      return world.map((d) => ({ x: stage.w / 2 + (d.x - (box.x0 + box.x1) / 2) * k, y: h / 2 + (d.y - (box.y0 + box.y1) / 2) * k, r: d.r * k }));
    }

    /* who covers each cell of the stage, how much ink lies above and left of it, and the point deepest inside each drop */
    static map(discs, stage) {
      const cols = Math.ceil(stage.w / CELL_PX), rows = Math.ceil(stage.h / CELL_PX);
      const owner = new Int8Array(cols * rows), depth = new Float32Array(cols * rows);
      const sum = new Int32Array((cols + 1) * (rows + 1));
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = FieldMarbled.owner((x + 0.5) * CELL_PX, (y + 0.5) * CELL_PX, discs);
          owner[y * cols + x] = i;
          sum[(y + 1) * (cols + 1) + x + 1] = (i >= 0) + sum[y * (cols + 1) + x + 1] + sum[(y + 1) * (cols + 1) + x] - sum[y * (cols + 1) + x];
        }
      }
      // two sweeps give each cell its distance to the edge of its own drop
      let at = 0, x = 0, y = 0, dir = 1;
      const near = (dx, dy) => {
        const u = x + dx * dir, v = y + dy * dir;
        if (u < 0 || v < 0 || u >= cols || v >= rows || owner[v * cols + u] !== owner[at]) return 1;
        return depth[v * cols + u] + (dx && dy ? Math.SQRT2 : 1);
      };
      for (dir of [1, -1]) {
        for (let n = 0; n < cols * rows; n++) {
          at = dir > 0 ? n : cols * rows - 1 - n;
          x = at % cols;
          y = (at - x) / cols;
          const d = Math.min(near(-1, 0), near(0, -1), near(-1, -1), near(1, -1));
          depth[at] = dir > 0 ? d : Math.min(depth[at], d);
        }
      }
      const deepest = discs.map(() => -1);
      owner.forEach((i, at) => { if (i >= 0 && (deepest[i] < 0 || depth[at] > depth[deepest[i]])) deepest[i] = at; });
      const anchors = deepest.map((at, i) => at < 0 ? discs[i]
        : { x: (at % cols + 0.5) * CELL_PX, y: (Math.floor(at / cols) + 0.5) * CELL_PX });
      return { stage, cols, rows, owner, sum, anchors };
    }

    /* top-left of drop i's label: on the drop if the drop can hold it, else the nearest spot clear of all ink,
       with a leader from the label into the drop */
    static place(map, i, tag) {
      const { stage, cols, rows, owner, sum, anchors } = map;
      const a = anchors[i];
      const cells = (x, y) => ({
        x0: clamp(Math.floor((x - GAP_PX) / CELL_PX), 0, cols), x1: clamp(Math.ceil((x + tag.w + GAP_PX) / CELL_PX), 0, cols),
        y0: clamp(Math.floor((y - GAP_PX) / CELL_PX), 0, rows), y1: clamp(Math.ceil((y + tag.h + GAP_PX) / CELL_PX), 0, rows),
      });
      const on = { x: a.x - tag.w / 2, y: a.y - tag.h / 2 };
      if (on.x >= 0 && on.y >= 0 && on.x + tag.w <= stage.w && on.y + tag.h <= stage.h) {
        const c = cells(on.x, on.y);
        let own = true;
        for (let y = c.y0; own && y < c.y1; y++) for (let x = c.x0; own && x < c.x1; x++) own = owner[y * cols + x] === i;
        if (own) return { ...on, leader: null };
      }
      const clear = (x, y) => {
        const c = cells(x, y), w = cols + 1;
        return sum[c.y1 * w + c.x1] - sum[c.y0 * w + c.x1] - sum[c.y1 * w + c.x0] + sum[c.y0 * w + c.x0] === 0;
      };
      const endX = Math.max(0, stage.w - tag.w), endY = Math.max(0, stage.h - tag.h);
      let best = { x: endX / 2, y: endY }, far = Infinity;
      for (let row = 0; row <= Math.ceil(endY / SPOT_STEP_PX); row++) {
        const y = Math.min(row * SPOT_STEP_PX, endY);
        for (let col = 0; col <= Math.ceil(endX / SPOT_STEP_PX); col++) {
          const x = Math.min(col * SPOT_STEP_PX, endX);
          const d = Math.hypot(a.x - clamp(a.x, x, x + tag.w), a.y - clamp(a.y, y, y + tag.h));
          if (d < far && clear(x, y)) { best = { x, y }; far = d; }
        }
      }
      return { ...best, leader: { x1: clamp(a.x, best.x, best.x + tag.w), y1: clamp(a.y, best.y, best.y + tag.h), x2: a.x, y2: a.y } };
    }

    get fragment() {
      return `uniform vec3 drop[${DRAWN_MAX}], fill[${DRAWN_MAX}], edge, line; uniform float count, mark;
      // colour and number (from 1; 0 is bare paper) of the drop covering p: undo the drops, newest first
      vec4 at(vec2 p){
        for (int i = 0; i < ${DRAWN_MAX}; i++) {
          if (float(i) >= count) break;
          vec3 d = drop[i];
          if (d.z <= 0.0) continue;
          vec2 v = p - d.xy; float q = dot(v, v);
          if (q < d.z * d.z) return vec4(fill[i], float(i) + 1.0);
          p = d.xy + v * sqrt(1.0 - d.z * d.z / q);
        }
        return vec4(0.0);
      }
      float differ(float a, float b){ return step(0.5, abs(a - b)); }
      float marked(vec2 p){ return 1.0 - differ(at(p).a, mark + 1.0); }
      void main(){
        vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / px;
        vec4 a = at(p + vec2(0.55, 0.2)), b = at(p + vec2(-0.2, 0.55)), c = at(p + vec2(-0.55, -0.2)), d = at(p + vec2(0.2, -0.55));
        vec4 ink = (vec4(a.rgb, 1.0) * min(a.a, 1.0) + vec4(b.rgb, 1.0) * min(b.a, 1.0)
          + vec4(c.rgb, 1.0) * min(c.a, 1.0) + vec4(d.rgb, 1.0) * min(d.a, 1.0)) / 4.0;
        float cut = differ(a.a, b.a) + differ(b.a, c.a) + differ(c.a, d.a) + differ(d.a, a.a);
        ink = mix(ink, vec4(edge, 1.0), min(1.0, cut * 0.45));
        if (mark >= 0.0) {
          float m = marked(p + vec2(2.0, 0.0)) + marked(p - vec2(2.0, 0.0)) + marked(p + vec2(0.0, 2.0)) + marked(p - vec2(0.0, 2.0));
          if (m > 0.5 && m < 3.5) ink = vec4(line, 1.0);
        }
        gl_FragColor = ink;
      }`;
    }

    setup() {
      this.marked = -1;
      this.hover = this.focused = null;
      // the key comes first: it still says everything when WebGL is missing
      const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
      this.stage = make('div', 'field-marbled__stage');
      this.stage.setAttribute('aria-hidden', 'true');
      this.tag = make('div', 'field-marbled__tag');
      const svg = (tag, cls) => {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        el.setAttribute('class', cls);
        return el;
      };
      this.lead = svg('svg', 'field-marbled__lead');
      this.lead.append(svg('line', 'field-marbled__lead-under'), svg('line', 'field-marbled__lead-line'), svg('circle', 'field-marbled__lead-dot'));
      this.stage.append(this.lead, this.tag);
      this.key = make('ol', 'field-marbled__key');
      this.summary = make('p', 'field__sr');
      this.append(this.stage, this.key, this.summary);

      const point = (e) => {
        if (!this.shown) return;
        const box = this.stage.getBoundingClientRect(); // scaled by any transform above; offsetWidth is not
        const i = FieldMarbled.owner((e.clientX - box.left) * this.stage.offsetWidth / box.width,
          (e.clientY - box.top) * this.stage.offsetHeight / box.height, this.shown);
        this.hover = i < 0 ? null : i;
        this.mark();
      };
      this.stage.addEventListener('pointermove', point);
      this.stage.addEventListener('pointerdown', point);
      // a finger lifting also "leaves"; its mark stays until the next tap
      this.stage.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { this.hover = null; this.mark(); } });
      const row = (e) => { const b = e.target.closest('button'); return b ? Number(b.dataset.i) : null; };
      this.key.addEventListener('focusin', (e) => { this.focused = row(e); this.hover = null; this.mark(); });
      this.key.addEventListener('focusout', () => { this.focused = null; this.mark(); });
      this.key.addEventListener('pointerover', (e) => { this.hover = row(e); this.mark(); });
      this.key.addEventListener('pointerleave', () => { this.hover = null; this.mark(); });
      this.key.addEventListener('click', (e) => e.target.closest('button')?.focus()); // Safari does not focus a tapped button

      // a page script may have set the property before the element was defined
      if (Object.hasOwn(this, 'drops')) {
        const early = this.drops;
        delete this.drops;
        this.drops = early;
      } else this.describe();
      super.setup();
    }

    get drops() { return this.list ?? null; }

    set drops(value) {
      if (value !== null) FieldMarbled.check(value);
      this.list = value;
      this.done = false;
      this.started_ms = null;
      this.describe();
      this.refresh();
    }

    get still() { return super.still || this.done; }

    say(value) {
      const unit = this.getAttribute('unit');
      return `${this.getAttribute('prefix') ?? ''}${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}${unit ? `\u00a0${unit}` : ''}`;
    }

    describe() {
      if (!this.key) return;
      this.key.textContent = '';
      this.summary.textContent = '';
      this.tag.textContent = '';
      this.tag.removeAttribute('data-on');
      this.lead.removeAttribute('data-on');
      this.map = null;
      this.shown = this.entries = null;
      this.hover = this.focused = null; // the rows they pointed at are gone
      this.marked = -1;
      if (!this.list) return;
      this.entries = FieldMarbled.drawn(this.list);
      this.world = FieldMarbled.layout(this.entries, this.num('seed', 7));
      this.box = FieldMarbled.bounds(this.world);
      this.steps = FieldMarbled.timeline(this.entries.length);

      // hue by group, in the order groups first appear in the whole list
      const groups = [...new Set(this.list.map((d) => d.group ?? ''))];
      const seen = new Map();
      this.hues = this.entries.map((d) => {
        if (d.merged) return { token: '--line-strong', share: 1 };
        const g = groups.indexOf(d.group ?? ''), n = seen.get(g) ?? 0;
        seen.set(g, n + 1);
        return { token: `--viz-${g % 6 + 1}`, share: TINTS[n % TINTS.length] };
      });

      const span = (cls, text) => Object.assign(document.createElement('span'), { className: cls, textContent: text });
      const more = (d) => [d.date, d.group].filter(Boolean).join(' · ');
      this.entries.forEach((d, i) => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'field-marbled__row';
        button.dataset.i = i;
        const swatch = span('field-marbled__swatch', '');
        swatch.style.setProperty('--_c', `var(${this.hues[i].token})`);
        swatch.style.setProperty('--_k', `${this.hues[i].share * 100}%`);
        button.append(swatch, span('field-marbled__name', d.label), ' ', span('field-marbled__amount', this.say(d.value)), ' ',
          span('field-marbled__more', d.merged ? `${d.merged} earlier entries` : more(d)));
        li.append(button);
        if (d.merged) {
          const all = document.createElement('ol');
          all.className = 'field__sr';
          for (const old of this.list.slice(0, d.merged)) {
            all.append(Object.assign(document.createElement('li'), { textContent: [old.label, this.say(old.value), more(old)].filter(Boolean).join(', ') }));
          }
          li.append(all);
        }
        this.key.append(li);
      });
      const newest = this.list.at(-1);
      this.summary.textContent = `${this.getAttribute('label') || 'Marbling'}: ${this.list.length} entries, `
        + `${this.say(this.list.reduce((sum, d) => sum + d.value, 0))} in all. Each ink drop's area is its amount. `
        + `The key lists them oldest first; the newest is ${newest.label}, ${this.say(newest.value)}.`;
      this.label(this.entries.length - 1);
    }

    /* fill the on-drawing label with entry i */
    label(i) {
      const d = this.entries[i];
      const more = d.merged ? `${d.merged} earlier entries` : d.date;
      // one part to a line: a narrow label fits in a small space
      this.tag.textContent = '';
      for (const [cls, text] of [['name', d.label], ['amount', this.say(d.value)], ['date', more]]) {
        if (text) this.tag.append(Object.assign(document.createElement('span'), { className: `field-marbled__${cls}`, textContent: text }));
      }
    }

    attributeChangedCallback(name) {
      if (name === 'drops') this.drops = JSON.parse(this.getAttribute(name));
      else if (name !== 'paused' && name !== 'speed') {
        this.describe();
      }
      super.attributeChangedCallback(name);
    }

    mark() {
      const i = this.hover ?? this.focused ?? -1;
      if (i === this.marked) return;
      this.marked = i;
      [...this.key.children].forEach((li, k) => li.toggleAttribute('data-mark', k === i));
      this.draw(this.time_s);
    }

    colors() {
      this.toggleAttribute('data-forced', this.forced);
      const rgb = (name) => atelier.rgb(this, name).slice(0, 3).map((v) => v / 255);
      const mix = (a, b, share) => a.map((v, i) => v * share + b[i] * (1 - share));
      const surface = rgb('--surface');
      this.ink = { edge: rgb('--_field-marbled-edge'), line: rgb('--_field-marbled-line') };
      const paper = rgb('--bg');
      const flat = this.forced && { fill: rgb('--_field-marbled-fill'), mark: rgb('--_field-marbled-mark') };
      // [at rest, marked, another one is marked]
      this.paints = (this.hues ?? []).map(({ token, share }) => {
        if (flat) return [flat.fill, flat.mark, flat.fill];
        const c = mix(rgb(token), surface, share);
        return [c, c, mix(c, paper, 0.45)];
      });
      if (!this.entries) return;
      // room under the ink for the tallest label any entry can show
      let tallest = 0;
      this.entries.forEach((_, i) => { this.label(i); tallest = Math.max(tallest, this.tag.offsetHeight); });
      this.reserve = tallest + 2 * GAP_PX + CELL_PX * 2;
      this.map = null;
    }

    resize() { this.fullPx = this.px; }

    /* move the label to the marked entry, or back to the newest */
    point(stage) {
      const i = this.marked < 0 ? this.entries.length - 1 : this.marked;
      this.label(i);
      if (this.map?.stage.w !== stage.w || this.map.stage.h !== stage.h) this.map = FieldMarbled.map(this.discs, stage);
      const at = FieldMarbled.place(this.map, i, { w: this.tag.offsetWidth, h: this.tag.offsetHeight });
      this.tag.style.left = `${at.x}px`;
      this.tag.style.top = `${at.y}px`;
      this.tag.setAttribute('data-on', '');
      this.lead.toggleAttribute('data-on', !!at.leader);
      if (!at.leader) return;
      const [under, line, dot] = this.lead.children;
      for (const el of [under, line]) for (const [k, v] of Object.entries(at.leader)) el.setAttribute(k, v);
      dot.setAttribute('cx', at.leader.x2);
      dot.setAttribute('cy', at.leader.y2);
      dot.setAttribute('r', 3);
    }

    /* seconds into the entrance; Infinity is the last frame */
    elapsed_s() {
      if (this.done || this.motionless || this.paused) return Infinity;
      // the clock starts with the first frame on screen
      if (this.started_ms == null) {
        if (!this.raf) return 0;
        this.started_ms = performance.now();
      }
      return (performance.now() - this.started_ms) / 1000 * this.num('speed', 1);
    }

    draw() {
      if (!this.entries || !this.w) return;
      if (this.paints?.length !== this.entries.length) this.colors();
      const stage = { w: this.stage.clientWidth, h: this.stage.clientHeight };
      this.discs = FieldMarbled.fit(this.world, this.box, stage, this.reserve);
      const t = this.elapsed_s();
      this.shown = this.discs.map((d, i) => ({ ...d, r: FieldMarbled.radiusAt(d.r, this.steps[i], t) }));

      const last = this.steps.at(-1);
      if (t >= last.at + last.dur) {
        this.done = true;
        this.stop();
        this.point(stage);
      }

      if (!this.program) return;
      const ratio = this.done ? this.fullPx : Math.min(this.fullPx, MOVING_PX);
      const width = Math.max(1, Math.round(this.w * ratio));
      if (this.canvas.width !== width) {
        this.px = ratio;
        this.canvas.width = width;
        this.canvas.height = Math.max(1, Math.round(this.h * ratio));
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      }
      const n = this.shown.length;
      const left = this.stage.offsetLeft, top = this.stage.offsetTop;
      for (let i = 0; i < n; i++) {
        const d = this.shown[n - 1 - i], j = n - 1 - i;
        this.uniform(`drop[${i}]`, d.x + left, d.y + top, d.r);
        this.uniform(`fill[${i}]`, ...this.paints[j][this.marked < 0 ? 0 : j === this.marked ? 1 : 2]);
      }
      this.uniform('count', n);
      this.uniform('mark', this.marked < 0 ? -1 : n - 1 - this.marked);
      this.uniform('edge', ...this.ink.edge);
      this.uniform('line', ...this.ink.line);
      // the canvas lies under the whole element; shade only the stage, where the ink is
      const px = this.px;
      this.gl.enable(this.gl.SCISSOR_TEST);
      this.gl.scissor(Math.floor(left * px), Math.floor(this.canvas.height - (top + stage.h) * px), Math.ceil(stage.w * px) + 1, Math.ceil(stage.h * px) + 1);
      super.draw(this.time_s);
    }
  }

  AtelierField.define('field-marbled', FieldMarbled, `    display: flex; flex-wrap: wrap; align-content: flex-start; align-items: center; gap: var(--space-3) var(--space-5);
    --_field-intensity: var(--field-intensity, 1);
    --_field-marbled-edge: var(--field-marbled-edge, var(--bg));
    --_field-marbled-line: var(--ink);
    &:where([data-forced]) { --_field-marbled-edge: CanvasText; --_field-marbled-line: CanvasText; --_field-marbled-fill: Canvas; --_field-marbled-mark: Highlight; }
    & > :where(:not([class^='field'])) { flex: 0 0 100%; }
    /* order: the element can upgrade before its own children are parsed, so they may follow these two in the source */
    & > .field-marbled__stage { order: 1; position: relative; flex: 1 1 20rem; min-width: 0; height: var(--field-marbled-height, min(32rem, calc(92vw + 4.5rem))); touch-action: manipulation; }
    & > .field-marbled__key { order: 2; flex: 1 1 24rem; min-width: 0; margin: 0; padding: 0; list-style: none; font-size: var(--text-s); line-height: var(--leading-tight);
      columns: 2 12rem; column-gap: var(--space-3); }
    & .field-marbled__key > li { break-inside: avoid; }
    & .field-marbled__row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-content: center; align-items: baseline; column-gap: var(--space-2);
      width: 100%; min-height: 32px; padding: var(--space-1) var(--space-2); text-align: left; cursor: pointer; font: inherit; color: var(--ink);
      background: transparent; border: var(--border-w) solid transparent; border-radius: var(--radius-control); corner-shape: var(--corner-shape-control); }
    & [data-mark] > .field-marbled__row { background: var(--surface-2); border-color: var(--ink); }
    & .field-marbled__row:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
    & .field-marbled__swatch { width: 0.75em; height: 0.75em; border: 1px solid var(--ink); background: color-mix(in srgb, var(--_c) var(--_k), var(--surface)); }
    & .field-marbled__amount { white-space: nowrap; font-variant-numeric: tabular-nums; }
    & .field-marbled__more { grid-column: 2 / -1; color: var(--ink-2); font-size: var(--text-xs); }
    & .field-marbled__tag { position: absolute; left: 0; top: 0; box-sizing: border-box; width: max-content; max-width: 100%; display: grid; justify-items: center;
      padding: var(--space-1) var(--space-2); text-align: center; font-size: var(--text-s); line-height: var(--leading-tight); color: var(--ink); background: var(--surface);
      border: var(--border-w) solid var(--ink); border-radius: var(--radius-s);
      pointer-events: none; opacity: 0; transition: opacity var(--dur-2) var(--ease-out); }
    & .field-marbled__tag:empty { display: none; }
    & .field-marbled__lead { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none;
      opacity: 0; transition: opacity var(--dur-2) var(--ease-out); }
    & .field-marbled__lead-under { stroke: var(--surface); stroke-width: 3; }
    & .field-marbled__lead-line { stroke: var(--ink); stroke-width: 1; }
    & .field-marbled__lead-dot { fill: var(--ink); stroke: var(--surface); stroke-width: 1; }
    & .field-marbled__tag[data-on], & .field-marbled__lead[data-on] { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { & .field-marbled__tag, & .field-marbled__lead { transition: none; } }
    @media (forced-colors: active) {
      & .field-marbled__lead-under { stroke: Canvas; }
      & .field-marbled__lead-line { stroke: CanvasText; }
      & .field-marbled__lead-dot { fill: CanvasText; stroke: Canvas; }
      & .field-marbled__swatch { visibility: hidden; } /* every drop is Canvas here; keep the column */
      & .field-marbled__row { border-color: Canvas; }
      & [data-mark] > .field-marbled__row { border: 2px solid Highlight; }
    }`);
})();
