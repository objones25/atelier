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
  const MOVING_PX = 1.25; // canvas pixels per CSS pixel while drops move; a resting or paused frame gets all of them
  // entrance, in seconds: our own timings
  const OLDER_END_S = 2.4, OLDER_GAP_S = 0.12, OLDER_SPREAD_S = 0.6, HOLD_S = 0.4, NEWEST_S = 0.9;
  const LINE_LOOP_MIN_PX = 8; // shorter loops of the marked outline are specks
  // the base stops its loop after 5 s of running and counts at most 0.25 s a frame: finish inside that
  const ENTRANCE_MAX_S = 4.5, LAST_RAN_S = 4.7;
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
      // a drop too thin to hold a cell: its centre, pushed by every later drop as the ink was
      const pushed = (i) => {
        const [x, y] = discs.slice(i + 1).reduce((p, later) => FieldMarbled.spread(p, later), [discs[i].x, discs[i].y]);
        return { x, y };
      };
      const anchors = deepest.map((at, i) => at < 0 ? pushed(i)
        : { x: (at % cols + 0.5) * CELL_PX, y: (Math.floor(at / cols) + 0.5) * CELL_PX });
      return { stage, cols, rows, owner, sum, anchors, lines: [] };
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

    /* which px drop i covers, over its own box with three empty px all round. Only the px of map cells near
       its edge are asked: a cell wholly inside or outside is filled as a block. The edge is where the map's
       cells change hands, and along its own circle carried through the later drops (parts thinner than a cell). */
    static mask(discs, i, map) {
      const { cols: across, rows: down, owner } = map;
      const near = new Uint8Array(across * down);
      const spread = (x, y, bit) => {
        for (let v = Math.max(0, y - 1); v <= Math.min(down - 1, y + 1); v++) {
          for (let u = Math.max(0, x - 1); u <= Math.min(across - 1, x + 1); u++) near[v * across + u] |= bit;
        }
      };
      for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) spread(x, y, owner[y * across + x] === i ? 1 : 2);
      for (let n = 0; n < SAMPLES; n++) {
        const a = n / SAMPLES * 2 * Math.PI, d = discs[i];
        let p = [d.x + d.r * Math.cos(a), d.y + d.r * Math.sin(a)];
        for (let k = i + 1; k < discs.length; k++) p = FieldMarbled.spread(p, discs[k]);
        const x = Math.floor(p[0] / CELL_PX), y = Math.floor(p[1] / CELL_PX);
        if (x >= 0 && y >= 0 && x < across && y < down) spread(x, y, 3);
      }
      let x0 = across, y0 = down, x1 = -1, y1 = -1;
      near.forEach((bits, at) => {
        if (!(bits & 1)) return;
        const x = at % across, y = (at - x) / across;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      });
      if (x1 < 0) return { cols: 0 };
      const left = x0 * CELL_PX - 3, top = y0 * CELL_PX - 3;
      const cols = (x1 - x0 + 1) * CELL_PX + 6, rows = (y1 - y0 + 1) * CELL_PX + 6;
      // `edge` marks the px worth smoothing and tracing: the rest of the box is flat
      const inside = new Uint8Array(cols * rows), edge = new Uint8Array(cols * rows);
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const bits = near[cy * across + cx];
          if (!(bits & 1)) continue;
          if (bits === 3) {
            for (let y = cy * CELL_PX - 1; y <= (cy + 1) * CELL_PX; y++) edge.fill(1, (y - top) * cols + cx * CELL_PX - 1 - left, (y - top) * cols + (cx + 1) * CELL_PX + 1 - left);
          }
          for (let y = cy * CELL_PX; y < (cy + 1) * CELL_PX; y++) {
            for (let x = cx * CELL_PX; x < (cx + 1) * CELL_PX; x++) {
              inside[(y - top) * cols + x - left] = bits === 1 || FieldMarbled.owner(x + 0.5, y + 0.5, discs) === i;
            }
          }
        }
      }
      return { left, top, cols, rows, inside, edge };
    }

    /* the edge of drop i as SVG path data: its px smoothed, then traced (marching squares).
       Parts thinner than the smoothing drop out, so a sliver gets no dashes or doubled lines. */
    static outline(discs, i, stage, map = FieldMarbled.map(discs, stage)) {
      const { left, top, cols, rows, inside, edge } = FieldMarbled.mask(discs, i, map);
      if (!cols) return '';
      // two passes of a 3x3 mean: one alone leaves so few levels that the traced line steps
      let smooth = new Float32Array(inside);
      for (let pass = 0; pass < 2; pass++) {
        const next = smooth.slice();
        for (let y = 1; y < rows - 1; y++) {
          for (let x = 1; x < cols - 1; x++) {
            if (!edge[y * cols + x]) continue;
            let sum = 0;
            for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) sum += smooth[(y + v) * cols + x + u];
            next[y * cols + x] = sum / 9;
          }
        }
        smooth = next;
      }
      // a crossing is named by the grid edge it lies on, so the two cells that share it agree
      const points = new Map(), segments = [], parent = new Map();
      const root = (k) => {
        while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); }
        return k;
      };
      const cross = (a, b) => {
        const key = a * 2 + (b - a === 1 ? 0 : 1);
        if (!points.has(key)) {
          let t = (0.5 - smooth[a]) / (smooth[b] - smooth[a]);
          // where the unsmoothed px differ too, halve down to the drop's true edge, or the line steps
          const starts = inside[a] === 1;
          if (starts !== (inside[b] === 1)) {
            let lo = 0, hi = 1;
            for (let n = 0; n < 6; n++) {
              const mid = (lo + hi) / 2;
              const here = FieldMarbled.owner(left + a % cols + 0.5 + (b - a === 1 ? mid : 0), top + Math.floor(a / cols) + 0.5 + (b - a === 1 ? 0 : mid), discs) === i;
              if (here === starts) lo = mid; else hi = mid;
            }
            t = (lo + hi) / 2;
          }
          const x = left + a % cols + 0.5, y = top + Math.floor(a / cols) + 0.5;
          points.set(key, b - a === 1 ? [x + t, y] : [x, y + t]);
          parent.set(key, key);
        }
        return key;
      };
      for (let y = 0; y < rows - 1; y++) {
        for (let x = 0; x < cols - 1; x++) {
          const at = y * cols + x;
          if (!edge[at]) continue;
          const up = smooth[at] > 0.5;
          if (up === smooth[at + 1] > 0.5 && up === smooth[at + cols] > 0.5 && up === smooth[at + cols + 1] > 0.5) continue;
          const sides = [[at, at + 1], [at + 1, at + cols + 1], [at + cols, at + cols + 1], [at, at + cols]]
            .filter(([a, b]) => (smooth[a] > 0.5) !== (smooth[b] > 0.5)).map(([a, b]) => cross(a, b));
          for (let n = 0; n + 1 < sides.length; n += 2) {
            segments.push([sides[n], sides[n + 1]]);
            parent.set(root(sides[n]), root(sides[n + 1]));
          }
        }
      }
      const length = new Map();
      for (const [a, b] of segments) {
        const [x1, y1] = points.get(a), [x2, y2] = points.get(b);
        length.set(root(a), (length.get(root(a)) ?? 0) + Math.hypot(x2 - x1, y2 - y1));
      }
      const say = (k) => points.get(k).map((v) => v.toFixed(2)).join(' ');
      return segments.filter(([a]) => length.get(root(a)) >= LINE_LOOP_MIN_PX).map(([a, b]) => `M${say(a)}L${say(b)}`).join('');
    }

    get fragment() {
      return `uniform vec3 drop[${DRAWN_MAX}], fill[${DRAWN_MAX}], edge; uniform float count;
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
      void main(){
        vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / px;
        vec4 a = at(p + vec2(0.55, 0.2)), b = at(p + vec2(-0.2, 0.55)), c = at(p + vec2(-0.55, -0.2)), d = at(p + vec2(0.2, -0.55));
        vec4 ink = (vec4(a.rgb, 1.0) * min(a.a, 1.0) + vec4(b.rgb, 1.0) * min(b.a, 1.0)
          + vec4(c.rgb, 1.0) * min(c.a, 1.0) + vec4(d.rgb, 1.0) * min(d.a, 1.0)) / 4.0;
        float cut = differ(a.a, b.a) + differ(b.a, c.a) + differ(c.a, d.a) + differ(d.a, a.a);
        ink = mix(ink, vec4(edge, 1.0), min(1.0, cut * 0.45));
        gl_FragColor = ink;
      }`;
    }

    setup() {
      // a clone arrives with its original's children; the base has just given it a canvas of its own
      for (const old of this.querySelectorAll(':scope > .field__canvas, :scope > .field-marbled__figure, :scope > .field-marbled__key, :scope > .field-marbled__summary')) {
        if (old !== this.canvas) old.remove();
      }
      this.marked = -1;
      this.hover = this.focused = null;
      // the key comes first: it still says everything when WebGL is missing
      const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
      // the drawing and, directly under it, its button
      this.figure = make('div', 'field-marbled__figure');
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
      this.outline = svg('svg', 'field-marbled__outline');
      this.outline.append(svg('path', 'field-marbled__outline-path'));
      this.stage.append(this.outline, this.lead, this.tag);
      this.key = make('ol', 'field-marbled__key');
      this.summary = make('p', 'field__sr field-marbled__summary');
      this.figure.append(this.stage);
      this.append(this.figure, this.key, this.summary);

      const point = (e) => {
        if (!this.shown) return;
        const box = this.stage.getBoundingClientRect(); // scaled by any transform above; offsetWidth is not
        const i = FieldMarbled.owner((e.clientX - box.left) * this.stage.offsetWidth / box.width,
          (e.clientY - box.top) * this.stage.offsetHeight / box.height, this.shown);
        this.hover = i < 0 ? null : i;
        this.mark();
      };
      // a finger marks by tapping: the start of a swipe that scrolls the page must mark nothing
      this.stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') point(e); });
      this.stage.addEventListener('click', point);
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
      try {
        super.setup();
      } catch (error) {
        this.stage.hidden = true; // no WebGL: no empty box above the key
        throw error;
      }
    }

    get drops() { return this.list ?? null; }

    set drops(value) {
      if (value !== null) FieldMarbled.check(value);
      const held = this.held();
      this.list = value;
      this.restart();
      this.describe();
      this.refresh();
      this.hold(held);
    }

    /* the entrance, and the base's 5 s count, from the start */
    restart() {
      this.done = this.resume = false;
      this.started_ms = null;
      this.at_s = this.ran_s = 0;
      this.clear();
    }

    replay() {
      this.hover = null; // a tap leaves its mark, which would fade the whole entrance
      this.mark();
      this.restart();
      this.paused = false;
      this.refresh();
    }

    /* nothing is labelled while drops move */
    clear() {
      if (!this.tag?.hasAttribute('data-on')) return; // called on every moving frame: write only when something shows
      this.tag.removeAttribute('data-on');
      this.lead.removeAttribute('data-on');
      this.outline.firstChild.setAttribute('d', '');
    }

    /* the entry whose key row has focus, before the rows are rebuilt */
    held() {
      const row = this.getRootNode().activeElement;
      if (!this.key?.contains(row)) return null;
      const i = Number(row.dataset.i);
      return { ...this.entries[i], i };
    }

    /* focus the same entry again: by name, date and group, the nearest if several; else the row in its place */
    hold(was) {
      if (!was || !this.entries) return;
      const same = this.entries.map((d, i) => ({ d, i }))
        .filter(({ d }) => d.label === was.label && d.date === was.date && d.group === was.group)
        .sort((a, b) => Math.abs(a.i - was.i) - Math.abs(b.i - was.i))[0];
      const gone = this.list.slice(0, this.entries[0].merged ?? 0).some((d) => d.label === was.label && d.date === was.date);
      const i = same ? same.i : gone ? 0 : Math.min(was.i, this.entries.length - 1);
      this.key.querySelectorAll('button')[i].focus({ preventScroll: true });
    }

    /* one button throughout, so focus stays put: pause, play, and once the entrance is over, replay.
       Not super.control(): it would write its own words first, replacing the text under the pointer. */
    control() {
      if (!this.abort || !this.hasAttribute('pause-button') || this.motionless) {
        this.button?.remove();
        this.button = null;
        return;
      }
      if (!this.button) {
        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.className = 'field__pause';
        this.button.addEventListener('click', () => { if (this.done) this.replay(); else this.paused = !this.paused; });
        this.figure.append(this.button);
      }
      const label = this.done ? 'Replay' : this.paused ? 'Play motion' : 'Pause motion';
      if (this.button.textContent !== label) this.button.textContent = label;
    }

    /* a finished drawing needs no loop, whatever wakes the element */
    get still() { return super.still || this.done; }

    say(value) {
      const unit = this.getAttribute('unit');
      // two decimals would print 0.004 as 0
      const digits = Math.abs(value) < 1 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 };
      return `${this.getAttribute('prefix') ?? ''}${value.toLocaleString('en-US', digits)}${unit ? `\u00a0${unit}` : ''}`;
    }

    describe() {
      if (!this.key) return;
      // before the rows go: removing a focused row fires focusout, which must find nothing to redraw
      this.hover = this.focused = null;
      this.marked = -1;
      this.key.textContent = '';
      this.summary.textContent = '';
      this.tag.textContent = '';
      this.clear();
      this.map = null;
      this.shown = this.entries = null;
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
      // on a right-to-left page "£90 kg" keeps its own order
      const amount = (value) => Object.assign(span('field-marbled__amount', this.say(value)), { dir: 'auto' });
      const more = (d) => [d.date, d.group].filter(Boolean).join(' · ');
      // isolated, so that on a right-to-left page "7 earlier entries" keeps its number first
      const isolated = (cls, text) => { const s = span(cls, ''); s.append(Object.assign(document.createElement('bdi'), { textContent: text })); return s; };
      this.entries.forEach((d, i) => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'field-marbled__row';
        button.dataset.i = i;
        const swatch = span('field-marbled__swatch', '');
        swatch.style.setProperty('--_c', `var(${this.hues[i].token})`);
        swatch.style.setProperty('--_k', `${this.hues[i].share * 100}%`);
        button.append(swatch, span('field-marbled__name', d.label), ' ', amount(d.value), ' ',
          isolated('field-marbled__more', d.merged ? `${d.merged} earlier entries` : more(d)));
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
      this.summary.textContent = `${this.getAttribute('label') || 'Marbling'}: ${this.list.length} ${this.list.length === 1 ? 'entry' : 'entries'}, `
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
        if (text) this.tag.append(Object.assign(document.createElement('span'), { className: `field-marbled__${cls}`, textContent: text, dir: cls === 'amount' || d.merged && cls === 'date' ? 'auto' : '' }));
      }
    }

    attributeChangedCallback(name) {
      if (name === 'drops') {
        let list;
        try {
          list = JSON.parse(this.getAttribute(name));
        } catch (error) {
          throw new TypeError(`<field-marbled> drops is not valid JSON: ${error.message}`, { cause: error });
        }
        this.drops = list;
      }
      const rebuild = ['label', 'prefix', 'unit', 'seed'].includes(name);
      const held = rebuild ? this.held() : null;
      if (rebuild) this.describe();
      super.attributeChangedCallback(name);
      this.hold(held);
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
      this.edge = rgb('--_field-marbled-edge');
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
      // never more than 40% of the box, so a long name cannot squeeze the drawing away
      this.reserve = Math.min(tallest + 2 * GAP_PX + CELL_PX * 2, this.stage.clientHeight * 0.4);
      this.map = null;
    }

    resize() { this.fullPx = this.px; }

    /* move the label to the marked entry, or back to the newest */
    point(stage, discs, at_s) {
      const i = this.marked < 0 ? this.entries.length - 1 : this.marked;
      this.label(i);
      if (this.map?.stage.w !== stage.w || this.map.stage.h !== stage.h || this.map.at_s !== at_s) this.map = { ...FieldMarbled.map(discs, stage), at_s };
      const at = FieldMarbled.place(this.map, i, { w: this.tag.offsetWidth, h: this.tag.offsetHeight });
      this.tag.style.left = `${at.x}px`;
      this.tag.style.top = `${at.y}px`;
      this.tag.setAttribute('data-on', '');
      if (this.marked >= 0) this.map.lines[i] ??= FieldMarbled.outline(discs, i, stage, this.map);
      this.outline.firstChild.setAttribute('d', this.marked >= 0 ? this.map.lines[i] : '');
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
      if (this.done || this.motionless) return Infinity;
      if (this.paused) {
        if (this.started_ms == null) return Infinity; // paused before it began: show the drawing
        this.resume = true;
        return this.at_s;
      }
      if (this.ran_s >= LAST_RAN_S) return Infinity;
      // the clock starts with the first frame on screen
      if (this.started_ms == null) {
        if (!this.raf) return 0;
        this.started_ms = performance.now();
      }
      // a slow speed still has to finish
      const end = this.steps.at(-1).at + this.steps.at(-1).dur;
      const rate = Math.max(this.num('speed', 1), end / ENTRANCE_MAX_S);
      if (this.resume) this.started_ms = performance.now() - this.at_s / rate * 1000;
      this.resume = false;
      this.at_s = (performance.now() - this.started_ms) / 1000 * rate;
      return this.at_s;
    }

    draw() {
      if (!this.entries || !this.w) return;
      if (this.paints?.length !== this.entries.length) this.colors();
      const stage = { w: this.stage.clientWidth, h: this.stage.clientHeight };
      if (!stage.w) return;
      this.discs = FieldMarbled.fit(this.world, this.box, stage, this.reserve);
      const t = this.elapsed_s();
      this.shown = this.discs.map((d, i) => ({ ...d, r: FieldMarbled.radiusAt(d.r, this.steps[i], t) }));

      const last = this.steps.at(-1);
      if (t >= last.at + last.dur) {
        const ended = !this.done;
        this.done = true;
        this.stop();
        this.point(stage, this.discs, Infinity);
        if (ended) this.control();
      } else if (this.paused && this.shown[this.marked]?.r) this.point(stage, this.shown, t); // held: label what is there
      else this.clear();

      if (!this.program) return;
      const ratio = this.done || this.paused ? this.fullPx : Math.min(this.fullPx, MOVING_PX);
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
      this.uniform('edge', ...this.edge);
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
    &:where([data-forced]) { --_field-marbled-edge: CanvasText; --_field-marbled-fill: Canvas; --_field-marbled-mark: Highlight; }
    & > :where(:not([class^='field'])) { flex: 0 0 100%; }
    /* order: the element can upgrade before its own children are parsed, so they may follow these two in the source */
    & > .field-marbled__figure { order: 1; flex: 1 1 20rem; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: var(--space-2); }
    /* at least 10rem: in less, no label fits without covering its neighbours */
    & .field-marbled__stage { position: relative; align-self: stretch; height: max(10rem, var(--field-marbled-height, min(32rem, calc(92vw + 4.5rem)))); touch-action: manipulation; }
    & > .field-marbled__key { order: 2; flex: 1 1 24rem; min-width: 0; margin: 0; padding: 0; list-style: none; font-size: var(--text-s); line-height: var(--leading-tight);
      columns: 2 12rem; column-gap: var(--space-3); }
    & .field-marbled__key > li { break-inside: avoid; }
    & .field-marbled__row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-content: center; align-items: baseline; column-gap: var(--space-2);
      width: 100%; min-height: 32px; padding: var(--space-1) var(--space-2); text-align: start; cursor: pointer; font: inherit; color: var(--ink);
      background: transparent; border: var(--border-w) solid transparent; border-radius: var(--radius-control); corner-shape: var(--corner-shape-control); }
    & [data-mark] > .field-marbled__row { background: var(--surface-2); border-color: var(--ink); }
    & .field-marbled__row:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
    & .field-marbled__swatch { width: 0.75em; height: 0.75em; border: 1px solid var(--ink); background: color-mix(in srgb, var(--_c) var(--_k), var(--surface)); }
    & .field-marbled__name, & .field-marbled__more { min-width: 0; overflow-wrap: anywhere; }
    & .field-marbled__amount { white-space: nowrap; font-variant-numeric: tabular-nums; }
    & .field-marbled__more { grid-column: 2 / -1; color: var(--ink-2); font-size: var(--text-xs); }
    & .field-marbled__tag { position: absolute; left: 0; top: 0; box-sizing: border-box; width: max-content; max-width: min(100%, 16rem); display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center;
      padding: var(--space-1) var(--space-2); text-align: center; font-size: var(--text-s); line-height: var(--leading-tight); color: var(--ink); background: var(--surface);
      border: var(--border-w) solid var(--ink); border-radius: var(--radius-s);
      pointer-events: none; opacity: 0; transition: opacity var(--dur-2) var(--ease-out); }
    & .field-marbled__tag:empty { display: none; }
    /* the key has the whole name */
    & .field-marbled__tag > span { max-width: 100%; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
    & .field-marbled__outline { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
    & .field-marbled__outline-path { fill: none; stroke: var(--ink); stroke-width: 3; stroke-linecap: round; }
    & .field__pause { position: static; }
    & .field-marbled__lead { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none;
      opacity: 0; transition: opacity var(--dur-2) var(--ease-out); }
    & .field-marbled__lead-under { stroke: var(--surface); stroke-width: 3; }
    & .field-marbled__lead-line { stroke: var(--ink); stroke-width: 1; }
    & .field-marbled__lead-dot { fill: var(--ink); stroke: var(--surface); stroke-width: 1; }
    & .field-marbled__tag[data-on], & .field-marbled__lead[data-on] { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { & .field-marbled__tag, & .field-marbled__lead { transition: none; } }
    @media (forced-colors: active) {
      & .field-marbled__outline-path { stroke: CanvasText; }
      & .field-marbled__lead-under { stroke: Canvas; }
      & .field-marbled__lead-line { stroke: CanvasText; }
      & .field-marbled__lead-dot { fill: CanvasText; stroke: Canvas; }
      & .field-marbled__swatch { visibility: hidden; } /* every drop is Canvas here; keep the column */
      & .field-marbled__row { border-color: Canvas; }
      & [data-mark] > .field-marbled__row { border: 2px solid Highlight; }
    }`);
})();
