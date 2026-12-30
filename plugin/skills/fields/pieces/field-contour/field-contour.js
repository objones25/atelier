/* <field-contour>: slowly shifting topographic lines (marching squares over noise), every fifth one heavier
   as on a survey map. The pointer raises a small hill.
   Give it `elevation` (rows of numbers, as a property or JSON attribute) and it maps that instead: still,
   tinted by height, index contours labelled, with a text twin.
   Give it `arrival` (times on a spatial grid, null where never reached) and a front crosses the map once,
   leaving a numbered line at each interval, then hatches what it never reached. */
(function () {
  const CELLS_MAX = 24000;
  const DATA_GRID_CELLS_MAX = 96000;
  const DATA_MAX = 40000;
  const TABLE_CELLS_MAX = 600; // beyond this the text twin is a summary
  // marching squares: for each corner mask, pairs of edges (0 top, 1 right, 2 bottom, 3 left) to join.
  // Saddles (5, 10) depend on the cell's centre: see contour().
  const EDGES = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2],
    [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];
  const SMOOTH_PASSES = 4; // irons out the grid's facets; moves a line by less than a cell
  const SPECK_SEGMENTS_MAX = 8;
  const ARRIVAL_SMOOTH_PASSES = 16; // times are sampled coarsely and mixed linearly, so more facets to iron out
  // the arrival entrance, in wall seconds: origin alone, front crossing, front fading. Under field-base's 5 s.
  const ORIGIN_S = 0.3, FRONT_S = 3.5, FADE_S = 0.2, END_S = ORIGIN_S + FRONT_S + FADE_S;
  const TICK_S_MAX = 0.25; // the longest step the clock takes, as field-base counts its 5 s
  const HATCH_PX = 7;
  const LINES_MAX = 60;
  const DRIFT_SAMPLES_MAX = 0.05; // how far smoothing may carry an arrival line off its true place
  // a clear half-step apart, then each 10 % further: fine enough to catch any box, however much larger than its window
  const SEEN_STEPS = [0, 0.5, ...Array.from({ length: 100 }, (_, k) => 1.1 ** -k)].sort((a, b) => a - b);
  const RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/;

  /* joins segments that share a grid edge into whole lines. segments: [[idA, idB]]; returns [{ids, closed}] */
  function chain(segments) {
    const at = new Map();
    segments.forEach((s, i) => { for (const id of s) at.set(id, [...(at.get(id) || []), i]); });
    const used = new Uint8Array(segments.length);
    const walk = (first, from) => {
      const ids = [from];
      for (let i = first; i !== undefined && !used[i];) {
        used[i] = 1;
        const [a, b] = segments[i];
        const next = a === ids.at(-1) ? b : a;
        ids.push(next);
        i = at.get(next).find((j) => !used[j]);
      }
      return { ids, closed: ids.length > 2 && ids[0] === ids.at(-1) };
    };
    const out = [];
    // open lines start at an edge only one segment touches (the field's border); what is left is rings
    for (const [id, list] of at) if (list.length === 1 && !used[list[0]]) out.push(walk(list[0], id));
    segments.forEach((s, i) => { if (!used[i]) out.push(walk(i, s[0])); });
    return out;
  }

  /* neighbour averaging, ends of an open line held */
  function smooth(points, closed, passes) {
    let p = closed ? points.slice(0, -1) : points;
    const n = p.length;
    for (let pass = 0; pass < passes; pass++) {
      p = p.map(([x, y], i) => {
        if (!closed && (i === 0 || i === n - 1)) return [x, y];
        const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
        return [(a[0] + 2 * x + b[0]) / 4, (a[1] + 2 * y + b[1]) / 4];
      });
    }
    return p;
  }

  /* a curve through the midpoints, each point the control: no corners at any sample */
  function trace(g, p, closed) {
    const n = p.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (closed && n > 2) {
      g.moveTo(...mid(p[n - 1], p[0]));
      for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % n]));
      return;
    }
    g.moveTo(...p[0]);
    for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...p[i], ...mid(p[i], p[i + 1]));
    g.lineTo(...p[n - 1]);
  }

  const rectangle = (value, cell) => {
    const width = value?.[0]?.length;
    // Array.from turns holes into undefined, which `every` alone would skip
    return Array.isArray(value) && value.length >= 2 && width >= 2 && value.length * width <= DATA_MAX
      && Array.from(value).every((row) => Array.isArray(row) && row.length === width && Array.from(row).every(cell));
  };
  // decimals enough to tell apart times a step apart
  const digits = (step) => Math.min(20, Math.max(3, Math.ceil(-Math.log10(step)) + 2));
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  class FieldContour extends AtelierField {
    static observedAttributes = [...AtelierField.observedAttributes, 'levels', 'zoom', 'elevation', 'interval', 'unit', 'rows', 'columns', 'arrival', 'origin', 'unreached'];

    get elevation() { return this.grid ?? null; }

    set elevation(value) {
      if (value !== null) {
        if (!rectangle(value, Number.isFinite)) throw new TypeError(`<field-contour> elevation needs a rectangle of finite numbers, 2x2 to ${DATA_MAX} cells`);
        if (this.times) throw new TypeError('<field-contour> takes elevation or arrival, not both');
      }
      this.refused = false;
      this.grid = value;
      this.changed();
    }

    get arrival() { return this.times ?? null; }

    set arrival(value) {
      if (value !== null) {
        this.orRefuse(() => {
          if (!rectangle(value, (v) => v === null || (Number.isFinite(v) && v >= 0))) {
            throw new TypeError(`<field-contour> arrival needs a rectangle of times (0 or more, null where never reached), 2x2 to ${DATA_MAX} cells`);
          }
          if (this.grid) throw new TypeError('<field-contour> takes elevation or arrival, not both');
          this.checkOrigin(this.origin, value);
          this.arrivalStep(value);
        });
      }
      this.refused = false;
      this.times = value;
      this.changed();
    }

    get origin() { return this.from ?? null; }

    set origin(value) {
      if (value !== null) this.checkOrigin(value, this.times);
      this.from = value;
      this.changed();
    }

    checkOrigin(from, times) {
      if (!from) return;
      const [col, row, label] = Array.isArray(from) ? from : [];
      const inside = (v, n) => Number.isFinite(v) && v >= 0 && v <= n - 1;
      if (!Array.isArray(from) || from.length > 3 || !['string', 'undefined'].includes(typeof label)
        || !inside(col, times?.[0].length ?? Infinity) || !inside(row, times?.length ?? Infinity)) {
        const size = times ? ` of ${times[0].length} columns by ${times.length} rows` : '';
        throw new TypeError(`<field-contour> origin ${JSON.stringify(from)} is not [column, row] or [column, row, label] inside the arrival grid${size}; `
          + 'to replace the grid with a smaller one, set origin to null or a new one first');
      }
    }

    /* arrival asked for and refused, with no good map to keep: draw nothing, never the decorative contours */
    orRefuse(work) {
      try { return work(); } catch (error) {
        if (!this.times && !this.grid) {
          this.refused = true;
          this.describe();
          this.refresh();
        }
        throw error;
      }
    }

    changed() {
      this.toggleAttribute('data-grid', !!(this.grid || this.times));
      this.ran_s = 0; // time spent drifting as a backdrop does not count against the arrival
      // the node stays, and keeps focus, unless the other mode's button is needed
      if (this.button && !!this.button.arrives !== !!this.times) {
        this.button.remove();
        this.button = null;
      }
      this.describe();
      if (this.abort) { this.resize(); this.refresh(); }
    }

    get motionless() {
      if (this.refused) return true;
      if (this.times) return this.clock_s >= END_S || super.motionless;
      return !!this.grid || super.motionless;
    }

    /* an arrival plays once, so it does not start until enough of it can be watched */
    get still() { return super.still || (!!this.times && !this.clock_s && !this.enough && !this.asked); }

    /* plays the arrival again; under reduced motion the full map simply stays */
    replay() {
      if (!this.times) return;
      this.clock_s = this.last_ms = this.ran_s = 0;
      this.asked = true; // asked for, so however much of it shows
      this.paused = false;
      this.refresh();
    }

    /* an arrival keeps one button throughout, so focus stays put: pause, play, then replay */
    control() {
      if (!this.times) return super.control();
      if (!this.abort || !this.hasAttribute('pause-button') || super.motionless) {
        this.button?.remove();
        this.button = null;
        return;
      }
      if (!this.button) {
        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.className = 'field__pause';
        this.button.arrives = true;
        this.button.addEventListener('click', () => {
          if (this.clock_s >= END_S) return this.replay();
          this.asked = true;
          this.paused = !this.paused;
        });
        this.append(this.button);
      }
      const label = this.clock_s >= END_S ? 'Replay' : this.paused ? 'Play motion' : 'Pause motion';
      if (this.button.textContent !== label) this.button.textContent = label;
    }

    connectedCallback() {
      super.connectedCallback();
      // half the map, or nearly all the room there is for one too big for its window or scroll panel
      const enough = (size, shown, room) => shown >= (size > room ? 0.9 * room : size / 2);
      this.eye = new IntersectionObserver((entries) => {
        const { boundingClientRect: box, intersectionRect: part, rootBounds } = entries.at(-1);
        let height = rootBounds?.height ?? innerHeight, width = rootBounds?.width ?? innerWidth;
        for (let a = this.parentElement; a; a = a.parentElement ?? a.getRootNode().host) {
          const { overflowX, overflowY } = getComputedStyle(a);
          if (overflowY !== 'visible') height = Math.min(height, a.getBoundingClientRect().height);
          if (overflowX !== 'visible') width = Math.min(width, a.getBoundingClientRect().width);
        }
        this.enough = enough(box.height, part.height, height) && enough(box.width, part.width, width);
        if (this.times && this.enough) this.sync();
      }, { threshold: SEEN_STEPS });
      this.eye.observe(this);
      // the base only stops the loop when motion is turned off; the finished map has to be painted
      // paper has no first sight: print the whole map
      addEventListener('beforeprint', () => {
        if (!this.times) return;
        this.clock_s = END_S;
        this.refresh();
      }, { signal: this.abort.signal });
    }

    disconnectedCallback() {
      this.eye?.disconnect();
      super.disconnectedCallback();
    }

    sync() {
      // seen, or under way, while nothing may move: that was its one showing
      if (this.times && (this.enough || this.clock_s) && super.motionless) this.clock_s = END_S;
      super.sync();
    }

    stop() {
      this.last_ms = 0;
      super.stop();
    }

    attributeChangedCallback(name) {
      if (name === 'arrival') this.orRefuse(() => { this.arrival = JSON.parse(this.getAttribute(name)); });
      else if (name === 'elevation' || name === 'origin') this[name] = JSON.parse(this.getAttribute(name));
      else if (name === 'interval' && this.times) {
        // a live map is never left at a spacing that is not the one asked for
        this.refused = false;
        try { this.arrivalStep(); } catch (error) {
          this.refused = true;
          this.describe();
          this.refresh();
          throw error;
        }
        this.describe();
      } else if (name === 'unit' || name === 'rows' || name === 'columns') this.describe();
      super.attributeChangedCallback(name);
    }

    unit(v, decimals = 3) {
      const unit = this.getAttribute('unit');
      return `${v.toLocaleString('en-US', { maximumFractionDigits: decimals })}${unit ? ` ${unit}` : ''}`;
    }

    /* the text twin: the real numbers, for anyone who cannot see the lines */
    describe() {
      if (!this.twin) return;
      const grid = this.grid ?? this.times;
      this.twin.textContent = '';
      if (!grid || this.refused) return;
      const decimals = this.times ? digits(this.arrivalStep()) : 3;
      const flat = grid.flat();
      const known = flat.filter((v) => v !== null);
      const lo = known.reduce((a, b) => Math.min(a, b), Infinity), hi = known.reduce((a, b) => Math.max(a, b), -Infinity);
      const rows = JSON.parse(this.getAttribute('rows') || '[]');
      const columns = JSON.parse(this.getAttribute('columns') || '[]');
      const width = grid[0].length;
      const row = (r) => rows[r] ?? `row ${r + 1}`, column = (c) => columns[c] ?? `column ${c + 1}`;
      const summary = document.createElement('p');
      if (this.grid) {
        const at = flat.indexOf(hi);
        summary.textContent = `Contour map of ${grid.length} by ${width} values, ${lo.toLocaleString('en-US')} to ${this.unit(hi)}. `
          + `Highest at ${row(Math.floor(at / width))}, ${column(at % width)}.`;
      } else {
        const never = flat.length - known.length;
        const [c, r, label] = this.from ?? [];
        summary.textContent = `Arrival times on a ${grid.length} by ${width} grid. `
          + (known.length ? `Earliest ${this.unit(lo, decimals)}, latest ${this.unit(hi, decimals)}; ` : '')
          + `${never} of ${flat.length} cells never reached.`
          + (this.from ? ` Started at ${column(Math.round(c))}, ${row(Math.round(r))}${label ? ` (${label})` : ''}.` : '');
      }
      this.twin.append(summary);
      if (flat.length > TABLE_CELLS_MAX) return;
      const table = document.createElement('table');
      const line = (cells, tag) => {
        const tr = table.insertRow();
        for (const text of cells) tr.append(Object.assign(document.createElement(tag), { textContent: text }));
        return tr;
      };
      // the corner is there only over row names, and says something: an empty header cell tells a screen reader nothing
      if (columns.length) line(rows.length ? ['Row', ...columns] : columns, 'th');
      grid.forEach((values, i) => {
        const tr = line(values.map((v) => (v === null ? 'not reached' : this.unit(v, decimals))), 'td');
        if (rows.length) tr.prepend(Object.assign(document.createElement('th'), { textContent: row(i) }));
      });
      this.twin.append(table);
    }

    setup() {
      this.twin = document.createElement('div');
      this.twin.className = 'field__sr';
      this.canvas.after(this.twin);
      this.clock_s = 0;
      // a page script may have set a property before the element was defined
      for (const name of ['elevation', 'arrival', 'origin']) {
        if (!Object.hasOwn(this, name)) continue;
        const early = this[name];
        delete this[name];
        this[name] = early;
      }
      this.describe();
      this.pointer = null;
      this.addEventListener('pointermove', (e) => {
        const r = this.getBoundingClientRect();
        this.pointer = [e.clientX - r.left, e.clientY - r.top];
      });
      this.addEventListener('pointerleave', () => { this.pointer = null; });
    }

    resize() {
      // data is drawn once, so it can afford a finer grid than the drifting backdrop
      this.cache = null;
      this.cell = this.grid || this.times ? Math.max(4, Math.sqrt((this.w * this.h) / DATA_GRID_CELLS_MAX)) : Math.max(8, Math.sqrt((this.w * this.h) / CELLS_MAX));
      this.cols = Math.ceil(this.w / this.cell) + 1;
      this.rows = Math.ceil(this.h / this.cell) + 1;
      this.cellX = this.cellY = this.cell;
      if (this.times) {
        // every sample, and at least every half sample, is a drawing point: samples closer than a cell
        // would otherwise be stepped over, losing walls and mixing the times either side of them
        const across = this.times[0].length, down = this.times.length;
        const most = Math.floor(Math.sqrt(DATA_GRID_CELLS_MAX / (across * down)));
        const per = (px) => Math.max(2, Math.min(Math.ceil(px / 4), most));
        this.cols = (across - 1) * per(this.w / (across - 1)) + 1;
        this.rows = (down - 1) * per(this.h / (down - 1)) + 1;
        this.cellX = this.w / (this.cols - 1);
        this.cellY = this.h / (this.rows - 1);
      }
      this.field = new Float32Array(this.cols * this.rows);
    }

    colors() {
      this.line = atelier.token(this, '--_field-contour-line');
      this.major = atelier.token(this, '--_field-contour-major');
      this.tint = atelier.token(this, '--_field-contour-tint');
      this.label = atelier.token(this, '--_field-contour-label');
      this.mono = atelier.token(this, '--font-mono');
      this.body = atelier.token(this, '--font-body');
      this.index = atelier.token(this, '--_field-contour-index');
      this.head = atelier.token(this, '--_field-contour-front');
      if (this.times && this.forced) {
        this.line = this.index = this.label = 'CanvasText';
        this.head = 'Highlight';
      }
      this.cache = null; // label widths follow the theme's fonts
    }

    draw(t) {
      const g = this.canvas.getContext('2d');
      g.setTransform(this.px, 0, 0, this.px, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
      this.labels = [];
      // canvas text takes the page's direction, which would print "3 min" as "min 3"
      this.write = (text, ...at) => {
        g.direction = RTL.test(text) ? 'rtl' : 'ltr';
        g.fillText(text, ...at);
      };
      if (this.refused) return;
      if (this.times) this.drawArrival(g);
      else if (this.grid) this.drawData(g);
      else this.drawNoise(g, t);
    }

    drawNoise(g, t) {
      const noise = AtelierField.noise;
      const zoom = Math.max(40, this.num('zoom', 230));
      const z = t * 0.035;
      this.sample((x, y) => {
        let v = noise(x / zoom, y / zoom, z) * 0.75 + noise(x / zoom * 2.3 + 9, y / zoom * 2.3, z * 1.6) * 0.25;
        if (this.pointer && !this.still) v += 0.16 * Math.exp(-((x - this.pointer[0]) ** 2 + (y - this.pointer[1]) ** 2) / 9000);
        return v;
      });
      const levels = Math.min(40, Math.max(3, Math.round(this.num('levels', 16))));
      for (let k = 1; k < levels; k++) this.contour(g, k / levels, k % 5 === 0);
    }

    drawData(g) {
      const grid = this.grid;
      const height = grid.length, width = grid[0].length;
      const flat = grid.flat();
      const lo = Math.min(...flat), hi = Math.max(...flat);
      const value = (col, row) => grid[Math.min(height - 1, Math.max(0, row))][Math.min(width - 1, Math.max(0, col))];
      // Catmull-Rom between data points, so the lines curve instead of kinking at every sample
      const spline = (a, b, c, d, u) => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
      this.sample((x, y) => {
        const fx = Math.min(1, x / this.w) * (width - 1), fy = Math.min(1, y / this.h) * (height - 1);
        const i = Math.floor(fx), j = Math.floor(fy);
        const row = (n) => spline(value(i - 1, n), value(i, n), value(i + 1, n), value(i + 2, n), fx - i);
        return spline(row(j - 1), row(j), row(j + 1), row(j + 2), fy - j);
      });
      const { cols, rows, cell, field } = this;
      g.fillStyle = this.tint;
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const share = Math.min(1, Math.max(0, (field[j * cols + i] - lo) / (hi - lo || 1)));
          g.globalAlpha = Math.round(share * 8) / 8 * 0.3; // hypsometric bands
          // edges snapped to device pixels, so neighbouring bands neither gap nor double up
          const snap = (v) => Math.round(v * this.px) / this.px;
          g.fillRect(snap(i * cell), snap(j * cell), snap((i + 1) * cell) - snap(i * cell), snap((j + 1) * cell) - snap(j * cell));
        }
      }
      g.globalAlpha = 1;
      const step = this.step(lo, hi);
      const marks = [];
      for (let k = Math.floor(lo / step) + 1; k * step < hi; k++) {
        const major = k % 5 === 0;
        const points = this.contour(g, k * step, major);
        if (major && points.length) marks.push([k * step, points]);
      }
      // labels last, each in a gap cut from its own line, as a survey map sets them
      g.font = `500 11px ${this.mono}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = this.label;
      for (const [level, points] of marks) {
        const text = this.unit(Math.round(level * 1e6) / 1e6);
        const half = g.measureText(text).width / 2 + 3;
        let [x, y] = points[Math.floor(points.length / 2)];
        x = Math.min(this.w - half, Math.max(half, x));
        y = Math.min(this.h - 8, Math.max(8, y));
        g.clearRect(x - half, y - 7, half * 2, 14);
        this.write(text, x, y);
        this.labels.push(text);
      }
    }

    /* a 1, 2 or 5 step giving about 12 lines, unless `interval` fixes it */
    step(lo, hi) {
      const raw = (hi - lo || 1) / 12;
      const unit = 10 ** Math.floor(Math.log10(raw));
      const step = this.num('interval', [1, 2, 5, 10].find((m) => m * unit >= raw) * unit);
      return Math.max(step, (hi - lo) / 60 || 1);
    }

    /* the interval between arrival lines: `interval` if given, never silently changed */
    arrivalStep(times = this.times) {
      let max = 0;
      for (const row of times) for (const v of row) if (v > max) max = v;
      const raw = this.getAttribute('interval');
      if (raw === null) return this.step(0, max);
      const step = raw.trim() ? Number(raw) : NaN;
      if (!(Number.isFinite(step) && step > 0)) throw new TypeError(`<field-contour> interval="${raw}" must be a positive number`);
      const lines = Math.max(0, Math.ceil(max / step - 1e-9) - 1);
      if (lines > LINES_MAX) throw new RangeError(`<field-contour> interval="${raw}" needs ${lines} lines up to ${max}; the limit is ${LINES_MAX}`);
      return step;
    }

    drawArrival(g) {
      const now_ms = performance.now();
      if (this.raf && this.last_ms) this.clock_s += Math.min((now_ms - this.last_ms) / 1000, TICK_S_MAX);
      this.last_ms = this.raf ? now_ms : 0;
      // nothing may move, or it was paused before it began: the finished map
      const clock = super.motionless || (this.paused && !this.clock_s) ? END_S : this.clock_s;
      this.cache ??= this.build(g);
      const { levels, max, hatch, region, origin, tags, unreached } = this.cache;
      const moving = clock > ORIGIN_S && clock < END_S;
      // linear in data time, never eased: crowded lines must mean it slowed
      const now = clock >= END_S ? max : max * Math.min(1, Math.max(0, (clock - ORIGIN_S) / FRONT_S));
      const passed = clock > ORIGIN_S ? levels.filter((l) => l.value <= now + max * 1e-9) : [];
      this.boxes = [];
      g.lineJoin = 'round';
      for (const { lines, major } of passed) {
        g.strokeStyle = major ? this.index : this.line;
        g.lineWidth = major ? 1.6 : 0.8;
        g.beginPath();
        for (const { points, closed } of lines) trace(g, points, closed);
        g.stroke();
      }
      let front = null, alpha = 0;
      if (moving && max > 0) {
        front = Math.min(now, max * 0.999); // at the maximum itself there is no line left to draw
        alpha = Math.min(1, (END_S - clock) / FADE_S);
        const path = new Path2D();
        for (const { points, closed } of this.lines(front)) trace(path, points, closed);
        g.globalAlpha = alpha;
        g.strokeStyle = this.head;
        g.lineWidth = 3;
        g.stroke(path);
        g.globalAlpha = 1;
      }
      const hatched = clock >= END_S && !!region;
      if (hatched) {
        g.save();
        g.clip(region, 'evenodd');
        g.strokeStyle = this.line;
        g.lineWidth = 1;
        g.stroke(hatch);
        g.restore();
        g.strokeStyle = this.line;
        g.lineWidth = 0.8;
        g.stroke(region);
      }
      const write = (tag) => {
        const { x, y, w, h } = tag.box;
        g.clearRect(x, y, w, h);
        g.font = tag.font;
        g.fillStyle = this.label;
        this.write(tag.text, x + w / 2, y + h / 2, w);
        this.boxes.push(tag.box);
        this.labels.push(tag.text);
      };
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const tag of tags) if (passed.includes(tag.level)) write(tag);
      if (hatched && unreached) write(unreached);
      if (origin) {
        g.fillStyle = this.head;
        g.beginPath();
        g.arc(origin.x, origin.y, 5, 0, 7);
        g.fill();
        if (origin.tag) write(origin.tag);
      }
      this.frame = { front, front_alpha: alpha, lines: passed.length, hatched };
      if (this.raf && this.clock_s >= END_S) this.sync();
    }

    /* everything about an arrival map that does not move: traced once per size, theme or data */
    build(g) {
      const times = this.times, height = times.length, width = times[0].length;
      const clamp = (v, hi) => Math.min(hi, Math.max(0, v));
      // the four samples around a point given in samples, clockwise from top left, with bilinear weights
      const around = (fx, fy) => {
        const i = Math.min(width - 2, Math.floor(fx)), j = Math.min(height - 2, Math.floor(fy));
        const u = fx - i, v = fy - j;
        return { i, j, u, v, t: [times[j][i], times[j][i + 1], times[j + 1][i + 1], times[j + 1][i]],
          w: [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v] };
      };
      const nullness = ({ t, w }) => w.reduce((sum, k, n) => sum + (t[n] === null ? k : 0), 0);
      // Catmull-Rom from b to c, kept between them. A missing outer sample carries the line straight on
      const line = (a, b, c, d, u) => {
        const p = a ?? 2 * b - c, q = d ?? 2 * c - b;
        const v = b + 0.5 * u * (c - p + u * (2 * p - 5 * b + 4 * c - q + u * (3 * (b - c) + q - p)));
        return Math.min(Math.max(b, c), Math.max(Math.min(b, c), v));
      };
      const at = (i, j) => times[j]?.[i] ?? null;
      // how far the curve along one grid line stands off the straight chord between samples (i, j) and the next
      const bow = (i, j, di, dj, u) => {
        const b = at(i, j), c = at(i + di, j + dj);
        if (b === null || c === null) return 0;
        return line(at(i - di, j - dj), b, c, at(i + 2 * di, j + 2 * dj), u) - (b + (c - b) * u);
      };
      // across the grid's points: exact samples sit on exact fractions of the drawing grid
      const perX = (this.cols - 1) / (width - 1), perY = (this.rows - 1) / (height - 1);
      // true where all sixteen samples of a bicubic patch are there, or off the edge of the grid
      const whole = (i, j) => [j - 1, j, j + 1, j + 2].every((n) => !times[n] || times[n].slice(Math.max(0, i - 1), i + 3).every((s) => s !== null));
      this.sample((x, y, col, row) => {
        const q = around(col / perX, row / perY);
        const { i, j, u, v, t } = q;
        const gone = nullness(q);
        const diagonal = (t[0] === null && t[2] === null) || (t[1] === null && t[3] === null);
        // never reached where the blend of never-reached samples passes half
        if (gone > 0.5 + 1e-9 || (diagonal && gone > 0.5 - 1e-9)) return NaN;
        const near = v < 0.5 ? (u < 0.5 ? 0 : 1) : (u < 0.5 ? 3 : 2);
        // two samples touching only at a corner do not pass the thing between them
        if (t[near] !== null && t[(near + 1) % 4] === null && t[(near + 3) % 4] === null) return t[near];
        let value;
        if (whole(i, j)) {
          const across = (n) => (times[n] ? line(at(i - 1, n), at(i, n), at(i + 1, n), at(i + 2, n), u) : null);
          value = line(across(j - 1), across(j), across(j + 1), across(j + 2), v);
        } else {
          // beside never-reached ground: the real samples' blend, bent to meet the same curves along the grid
          // lines. Both kinds of patch agree on every shared edge, so there is no step for a line to follow
          value = q.w.reduce((sum, k, n) => sum + (t[n] === null ? 0 : k * t[n]), 0) / (1 - gone)
            + (1 - v) * bow(i, j, 1, 0, u) + v * bow(i, j + 1, 1, 0, u) + (1 - u) * bow(i, j, 0, 1, v) + u * bow(i + 1, j, 0, 1, v);
        }
        // nor may a point get a time outside those of the samples around it
        const real = t.filter((s) => s !== null);
        return Math.min(Math.max(...real), Math.max(Math.min(...real), value));
      });
      const known = times.flat().filter((v) => v !== null);
      const max = known.reduce((a, b) => Math.max(a, b), 0);
      const step = this.arrivalStep();
      const decimals = digits(step);
      const levels = [];
      for (let k = 1; k <= LINES_MAX && k < max / step - 1e-9; k++) {
        const value = Number((k * step).toPrecision(12));
        // a hair early: ground that holds exactly this time counts as reached, or the line frays along it
        levels.push({ value, major: k % 5 === 0, lines: this.lines(value - step * 1e-3) });
      }

      // the never-reached ground, outlined on a grid padded by one cell so every outline closes
      let region = null, hatch = null;
      if (known.length < width * height) {
        const { cols, rows, cellX, cellY } = this;
        const mask = new Float32Array((cols + 2) * (rows + 2));
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) mask[(j + 1) * (cols + 2) + i + 1] = nullness(around(i / perX, j / perY));
        region = new Path2D();
        for (const { points, closed } of this.lines(0.499, mask, cols + 2, rows + 2)) {
          trace(region, points.map(([x, y]) => [x - cellX, y - cellY]), closed);
          region.closePath();
        }
        hatch = new Path2D();
        for (let x = -this.h; x < this.w; x += HATCH_PX) {
          hatch.moveTo(x, this.h);
          hatch.lineTo(x + this.h, 0);
        }
      }

      const taken = [];
      const tag = (text, x, y, font = `500 11px ${this.mono}`) => {
        g.font = font;
        const w = Math.min(this.w - 4, Math.ceil(g.measureText(text).width) + 6);
        return { text, font, box: { x: x - w / 2, y: y - 7, w, h: 14 } };
      };
      const fits = ({ box }) => box.x >= 2 && box.y >= 2 && box.x + box.w <= this.w - 2 && box.y + box.h <= this.h - 2
        && !taken.some((other) => overlap(other, box));
      // does the box touch the cell of a never-reached sample (or, for `gone` false, of a reached one)?
      // A page may draw a wall over those cells, and a wall can be narrower than a pixel step
      const touches = ({ x, y, w, h }, gone) => {
        const cellAt = (px, size, n) => Math.round(clamp(px / size, 1) * (n - 1));
        for (let j = cellAt(y, this.h, height); j <= cellAt(y + h, this.h, height); j++) {
          for (let i = cellAt(x - 2, this.w, width); i <= cellAt(x + w + 2, this.w, width); i++) {
            if ((times[j][i] === null) === gone) return true;
          }
        }
        return false;
      };
      const sampleAt = (i, j) => [(i / (width - 1)) * this.w, (j / (height - 1)) * this.h];

      let origin = null, start = null;
      if (this.from) {
        const [col, row, text] = this.from;
        const [x, y] = sampleAt(col, row);
        start = [clamp(x, this.w), clamp(y, this.h)];
        origin = { x: start[0], y: start[1], tag: null };
        taken.push({ x: x - 7, y: y - 7, w: 14, h: 14 });
        if (text) {
          const font = `500 12px ${this.body}`;
          const made = tag(text, 0, 0, font);
          const inX = (v) => Math.min(this.w - 2 - made.box.w / 2, Math.max(2 + made.box.w / 2, v));
          const side = made.box.w / 2 + 9;
          const spots = [[inX(x), y + 17], [inX(x), y - 17], [inX(x + side), y], [inX(x - side), y], [inX(x), y + 32], [inX(x), y - 32]];
          const tried = spots.map(([px, py]) => tag(text, px, py, font)).filter(fits);
          origin.tag = tried.find((made) => !touches(made.box, true)) ?? tried[0] ?? null;
          if (origin.tag) taken.push(origin.tag.box);
        }
      }

      // line numbers sit near the path from the start to the latest arrival, so they read in order
      let end = null;
      for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
        if (times[j][i] === max) end ??= sampleAt(i, j);
        if (times[j][i] !== null && !this.from && (!start || times[j][i] < start[2])) start = [...sampleAt(i, j), times[j][i]];
      }
      const off = ([x, y]) => {
        const dx = end[0] - start[0], dy = end[1] - start[1];
        const k = clamp(((x - start[0]) * dx + (y - start[1]) * dy) / (dx * dx + dy * dy || 1), 1);
        return Math.hypot(x - start[0] - k * dx, y - start[1] - k * dy);
      };
      const tags = [];
      for (const level of [...levels].sort((a, b) => b.major - a.major)) {
        const points = level.lines.flatMap((l) => l.points).map((p) => [off(p), p]).sort((a, b) => a[0] - b[0]);
        for (const [, [x, y]] of points) {
          const made = tag(this.unit(level.value, decimals), x, y);
          if (!fits(made) || touches(made.box, true)) continue;
          const { box } = made;
          taken.push({ x: box.x - 3, y: box.y - 3, w: box.w + 6, h: box.h + 6 });
          tags.push({ ...made, level });
          break;
        }
      }

      // one caption for the hatching, in the middle of where it has room
      let unreached = null;
      const caption = this.getAttribute('unreached') ?? 'not reached';
      if (region && caption) {
        const room = [];
        for (let y = 9; y < this.h - 8; y += 8) {
          for (let x = 8; x < this.w; x += 8) {
            const made = tag(caption, x, y);
            if (!touches(made.box, false) && fits(made)) room.push([x, y]);
          }
        }
        if (room.length) {
          const mean = [0, 1].map((n) => room.reduce((sum, p) => sum + p[n], 0) / room.length);
          room.sort((a, b) => Math.hypot(a[0] - mean[0], a[1] - mean[1]) - Math.hypot(b[0] - mean[0], b[1] - mean[1]));
          unreached = tag(caption, ...room[0]);
        }
      }
      return { levels, max, region, hatch, origin, tags, unreached };
    }

    sample(at) {
      for (let j = 0; j < this.rows; j++) {
        for (let i = 0; i < this.cols; i++) this.field[j * this.cols + i] = at(i * this.cellX, j * this.cellY, i, j);
      }
    }

    /* the smoothed lines of one level: [{points, closed}]. Cells touching NaN (never reached) carry none */
    lines(level, field = this.field, cols = this.cols, rows = this.rows) {
      const { cellX, cellY } = this;
      const segments = [], points = new Map();
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const n = j * cols + i;
          const a = field[n], b = field[n + 1], c = field[n + cols + 1], d = field[n + cols];
          if (Number.isNaN(a + b + c + d)) continue;
          const mask = (a > level) | (b > level) << 1 | (c > level) << 2 | (d > level) << 3;
          let edges = EDGES[mask];
          if (!edges.length) continue;
          // a saddle whose centre is high connects the other pair, or the line pinches
          if ((mask === 5 || mask === 10) && (a + b + c + d) / 4 > level) edges = EDGES[15 - mask];
          const x = i * cellX, y = j * cellY;
          const at = (p, q) => (level - p) / (q - p);
          // each grid edge has one id, shared by the two cells beside it: top 2n, left 2n+1
          const id = (e) => e === 0 ? 2 * n : e === 1 ? 2 * (n + 1) + 1 : e === 2 ? 2 * (n + cols) : 2 * n + 1;
          const point = (e) => e === 0 ? [x + at(a, b) * cellX, y] : e === 1 ? [x + cellX, y + at(b, c) * cellY]
            : e === 2 ? [x + at(d, c) * cellX, y + cellY] : [x, y + at(a, d) * cellY];
          for (let e = 0; e < edges.length; e += 2) {
            const pair = [edges[e], edges[e + 1]].map((edge) => {
              if (!points.has(id(edge))) points.set(id(edge), point(edge));
              return id(edge);
            });
            segments.push(pair);
          }
        }
      }
      const out = [];
      for (const { ids, closed } of chain(segments)) {
        // on the backdrop a ring a couple of cells across reads as a knot; on data it is a real peak
        if (!this.grid && !this.times && closed && ids.length <= SPECK_SEGMENTS_MAX) continue;
        const raw = ids.map((k) => points.get(k));
        let smoothed = smooth(raw, closed, this.times ? ARRIVAL_SMOOTH_PASSES : SMOOTH_PASSES);
        if (this.times) {
          const limit = DRIFT_SAMPLES_MAX * Math.min(this.w / (this.times[0].length - 1), this.h / (this.times.length - 1));
          smoothed = smoothed.map(([x, y], i) => {
            const [px, py] = raw[i];
            const k = Math.min(1, limit / (Math.hypot(x - px, y - py) || 1));
            return [px + (x - px) * k, py + (y - py) * k];
          });
        }
        out.push({ points: smoothed, closed });
      }
      return out;
    }

    /* strokes one level and returns the smoothed points of its lines */
    contour(g, level, major) {
      g.strokeStyle = major ? this.major : this.line;
      g.lineWidth = major ? 1.6 : 0.8;
      g.lineJoin = 'round';
      g.beginPath();
      const drawn = [];
      for (const { points, closed } of this.lines(level)) {
        trace(g, points, closed);
        drawn.push(...points);
      }
      g.stroke();
      return drawn;
    }

    get fps() { return this.times ? 30 : 20; }
  }
  AtelierField.define('field-contour', FieldContour, `    --_field-intensity: var(--field-intensity, 0.6);
    --_field-contour-line: var(--field-contour-line, var(--line-strong));
    --_field-contour-major: var(--field-contour-major, var(--accent));
    --_field-contour-tint: var(--field-contour-tint, var(--viz-seq-hi));
    --_field-contour-label: var(--field-contour-label, var(--ink));
    --_field-contour-index: var(--field-contour-major, var(--ink));
    --_field-contour-front: var(--field-contour-front, var(--accent));
    &:where([data-grid]) { --_field-intensity: var(--field-intensity, 1); }`);
})();
