/* <field-contour>: slowly shifting topographic lines (marching squares over noise), every fifth one heavier
   as on a survey map. The pointer raises a small hill.
   Give it `elevation` (rows of numbers, as a property or JSON attribute) and it maps that instead: still,
   tinted by height, index contours labelled, with a text twin. */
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
  function smooth(points, closed) {
    let p = closed ? points.slice(0, -1) : points;
    const n = p.length;
    for (let pass = 0; pass < SMOOTH_PASSES; pass++) {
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

  class FieldContour extends AtelierField {
    static observedAttributes = [...AtelierField.observedAttributes, 'levels', 'zoom', 'elevation', 'interval', 'unit', 'rows', 'columns'];

    get elevation() { return this.grid ?? null; }

    set elevation(value) {
      if (value !== null) {
        const width = value?.[0]?.length;
        const ok = Array.isArray(value) && value.length >= 2 && width >= 2 && value.length * width <= DATA_MAX
          && value.every((row) => Array.isArray(row) && row.length === width && row.every(Number.isFinite));
        if (!ok) throw new TypeError(`<field-contour> elevation needs a rectangle of finite numbers, 2x2 to ${DATA_MAX} cells`);
      }
      this.grid = value;
      this.toggleAttribute('data-grid', !!value);
      this.describe();
      if (this.abort) { this.resize(); this.refresh(); }
    }

    get motionless() { return !!this.grid || super.motionless; }

    attributeChangedCallback(name) {
      if (name === 'elevation') this.elevation = JSON.parse(this.getAttribute(name));
      else if (name === 'unit' || name === 'rows' || name === 'columns') this.describe();
      super.attributeChangedCallback(name);
    }

    unit(v) {
      const unit = this.getAttribute('unit');
      return `${v.toLocaleString('en-US', { maximumFractionDigits: 3 })}${unit ? ` ${unit}` : ''}`;
    }

    /* the text twin: the real numbers, for anyone who cannot see the lines */
    describe() {
      if (!this.twin) return;
      this.twin.textContent = '';
      const grid = this.grid;
      if (!grid) return;
      const flat = grid.flat();
      const lo = Math.min(...flat), hi = Math.max(...flat);
      const rows = JSON.parse(this.getAttribute('rows') || '[]');
      const columns = JSON.parse(this.getAttribute('columns') || '[]');
      const at = flat.indexOf(hi), width = grid[0].length;
      const r = Math.floor(at / width), c = at % width;
      const summary = document.createElement('p');
      summary.textContent = `Contour map of ${grid.length} by ${width} values, ${lo.toLocaleString('en-US')} to ${this.unit(hi)}. `
        + `Highest at ${rows[r] ?? `row ${r + 1}`}, ${columns[c] ?? `column ${c + 1}`}.`;
      this.twin.append(summary);
      if (flat.length > TABLE_CELLS_MAX) return;
      const table = document.createElement('table');
      const line = (cells, tag) => {
        const tr = table.insertRow();
        for (const text of cells) tr.append(Object.assign(document.createElement(tag), { textContent: text }));
        return tr;
      };
      if (columns.length) line(['', ...columns], 'th');
      grid.forEach((row, i) => {
        const tr = line(row.map((v) => this.unit(v)), 'td');
        if (rows[i] !== undefined) tr.prepend(Object.assign(document.createElement('th'), { textContent: rows[i] }));
      });
      this.twin.append(table);
    }

    setup() {
      this.twin = document.createElement('div');
      this.twin.className = 'field__sr';
      this.canvas.after(this.twin);
      // a page script may have set the property before the element was defined
      if (Object.hasOwn(this, 'elevation')) {
        const early = this.elevation;
        delete this.elevation;
        this.elevation = early;
      } else this.describe();
      this.pointer = null;
      this.addEventListener('pointermove', (e) => {
        const r = this.getBoundingClientRect();
        this.pointer = [e.clientX - r.left, e.clientY - r.top];
      });
      this.addEventListener('pointerleave', () => { this.pointer = null; });
    }

    resize() {
      // data is drawn once, so it can afford a finer grid than the drifting backdrop
      this.cell = this.grid ? Math.max(4, Math.sqrt((this.w * this.h) / DATA_GRID_CELLS_MAX)) : Math.max(8, Math.sqrt((this.w * this.h) / CELLS_MAX));
      this.cols = Math.ceil(this.w / this.cell) + 1;
      this.rows = Math.ceil(this.h / this.cell) + 1;
      this.field = new Float32Array(this.cols * this.rows);
    }

    colors() {
      this.line = atelier.token(this, '--_field-contour-line');
      this.major = atelier.token(this, '--_field-contour-major');
      this.tint = atelier.token(this, '--_field-contour-tint');
      this.label = atelier.token(this, '--_field-contour-label');
      this.mono = atelier.token(this, '--font-mono');
    }

    draw(t) {
      const g = this.canvas.getContext('2d');
      g.setTransform(this.px, 0, 0, this.px, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
      this.labels = [];
      if (this.grid) this.drawData(g);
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
      // a 1, 2 or 5 step giving about 12 lines, unless `interval` fixes it
      const raw = (hi - lo || 1) / 12;
      const unit = 10 ** Math.floor(Math.log10(raw));
      let step = this.num('interval', [1, 2, 5, 10].find((m) => m * unit >= raw) * unit);
      step = Math.max(step, (hi - lo) / 60 || 1);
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
        g.fillText(text, x, y);
        this.labels.push(text);
      }
    }

    sample(at) {
      for (let j = 0; j < this.rows; j++) {
        for (let i = 0; i < this.cols; i++) this.field[j * this.cols + i] = at(i * this.cell, j * this.cell);
      }
    }

    /* strokes one level and returns the smoothed points of its lines */
    contour(g, level, major) {
      const { cols, rows, cell, field } = this;
      const segments = [], points = new Map();
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const n = j * cols + i;
          const a = field[n], b = field[n + 1], c = field[n + cols + 1], d = field[n + cols];
          const mask = (a > level) | (b > level) << 1 | (c > level) << 2 | (d > level) << 3;
          let edges = EDGES[mask];
          if (!edges.length) continue;
          // a saddle whose centre is high connects the other pair, or the line pinches
          if ((mask === 5 || mask === 10) && (a + b + c + d) / 4 > level) edges = EDGES[15 - mask];
          const x = i * cell, y = j * cell;
          const at = (p, q) => (level - p) / (q - p) * cell;
          // each grid edge has one id, shared by the two cells beside it: top 2n, left 2n+1
          const id = (e) => e === 0 ? 2 * n : e === 1 ? 2 * (n + 1) + 1 : e === 2 ? 2 * (n + cols) : 2 * n + 1;
          const point = (e) => e === 0 ? [x + at(a, b), y] : e === 1 ? [x + cell, y + at(b, c)]
            : e === 2 ? [x + at(d, c), y + cell] : [x, y + at(a, d)];
          for (let e = 0; e < edges.length; e += 2) {
            const pair = [edges[e], edges[e + 1]].map((edge) => {
              if (!points.has(id(edge))) points.set(id(edge), point(edge));
              return id(edge);
            });
            segments.push(pair);
          }
        }
      }
      g.strokeStyle = major ? this.major : this.line;
      g.lineWidth = major ? 1.6 : 0.8;
      g.lineJoin = 'round';
      g.beginPath();
      const drawn = [];
      for (const { ids, closed } of chain(segments)) {
        // on the backdrop a ring a couple of cells across reads as a knot; on data it is a real peak
        if (!this.grid && closed && ids.length <= SPECK_SEGMENTS_MAX) continue;
        const line = smooth(ids.map((k) => points.get(k)), closed);
        trace(g, line, closed);
        drawn.push(...line);
      }
      g.stroke();
      return drawn;
    }
    get fps() { return 20; }
  }
  AtelierField.define('field-contour', FieldContour, `    --_field-intensity: var(--field-intensity, 0.6);
    --_field-contour-line: var(--field-contour-line, var(--line-strong));
    --_field-contour-major: var(--field-contour-major, var(--accent));
    --_field-contour-tint: var(--field-contour-tint, var(--viz-seq-hi));
    --_field-contour-label: var(--field-contour-label, var(--ink));
    &:where([data-grid]) { --_field-intensity: var(--field-intensity, 1); }`);
})();
