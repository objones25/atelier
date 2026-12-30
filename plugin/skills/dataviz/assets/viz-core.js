/* dataviz core: load before any piece. Classic script; fills window.atelierViz.
   Charts are SVG in percentages plus HTML text, styled with tokens, so they resize and re-theme
   without redrawing: no ResizeObserver, no theme listener, nothing to destroy. */
(function (g) {
  const v = (g.atelierViz = g.atelierViz || {});
  const NS = 'http://www.w3.org/2000/svg';
  let ids = 0;

  v.uid = (prefix) => `${prefix}-${++ids}`;

  /* ---- data checks and arithmetic ---- */
  v.series = (values, name) => {
    if (!Array.isArray(values) || !values.every((x) => x === null || Number.isFinite(x)) || !values.some((x) => x !== null))
      throw new TypeError(`${name}: expected an array of finite numbers or null (gap), with at least one number`);
    if (values.length > 5000) throw new RangeError(`${name}: ${values.length} points; aggregate to 5000 or fewer`);
    return values;
  };
  v.present = (values) => values.filter((x) => x !== null);
  v.num = (x, name) => {
    if (!Number.isFinite(x)) throw new TypeError(`${name}: expected a finite number, got ${x}`);
    return x;
  };
  v.quantile = (values, q) => {
    const s = [...values].sort((a, b) => a - b);
    const at = (s.length - 1) * q;
    const lo = Math.floor(at);
    return s[lo] + ((s[lo + 1] ?? s[lo]) - s[lo]) * (at - lo);
  };
  /* the 1, 2 or 5 times a power of ten at or above x, for axis ticks */
  v.niceStep = (x) => {
    const unit = 10 ** Math.floor(Math.log10(x));
    return [1, 2, 5, 10].find((m) => m * unit >= x * (1 - 1e-9)) * unit;
  };
  /* numeric axis: at(x) is 0 to 1 from lo to hi. Bounds round out to whole ticks unless `exact`. */
  const TICKS_LOG_MAX = 7;
  v.scale = (min, max, { log = false, exact = false } = {}) => {
    v.num(min, 'scale min');
    v.num(max, 'scale max');
    if (min > max) throw new RangeError(`scale: min ${min} is above max ${max}`);
    if (log && min <= 0) throw new RangeError(`scale: a log axis needs values above 0, got ${min}`);
    const tidy = (x) => +x.toPrecision(12);
    const linear = () => {
      const step = v.niceStep((max - min || Math.abs(max) || 1) / (exact ? 5 : 4));
      const from = exact ? Math.ceil(min / step - 1e-9) : Math.floor(min / step + 1e-9);
      const to = exact ? Math.floor(max / step + 1e-9) : Math.max(Math.ceil(max / step - 1e-9), from + 1);
      return Array.from({ length: to - from + 1 }, (_, i) => tidy((from + i) * step));
    };
    let ticks;
    if (log) {
      const low = Math.floor(Math.log10(min)) - 1, high = Math.ceil(Math.log10(max)) + 1;
      const inside = (list) => {
        const from = list.findLastIndex((t) => t <= min * (1 + 1e-9));
        const to = list.findIndex((t, i) => i > from && t >= max * (1 - 1e-9));
        return exact ? list.filter((t) => t >= min * (1 - 1e-9) && t <= max * (1 + 1e-9)) : list.slice(from, to + 1);
      };
      const powers = Array.from({ length: high - low + 1 }, (_, i) => low + i);
      ticks = inside(powers.flatMap((e) => [1, 2, 5].map((m) => tidy(m * 10 ** e))));
      if (ticks.length > TICKS_LOG_MAX) {
        const every = Math.ceil((high - low - 1) / (TICKS_LOG_MAX - 1));
        ticks = inside(Array.from({ length: Math.ceil((high - low) / every) + 1 }, (_, i) => tidy(10 ** (low + i * every))));
      }
      if (ticks.length < 2) ticks = linear();
    } else ticks = linear();
    const lo = exact ? min : ticks[0], hi = exact ? max : ticks.at(-1);
    const f = log ? Math.log10 : (x) => x;
    return { lo, hi, ticks, at: (x) => (hi === lo ? 0.5 : (f(x) - f(lo)) / (f(hi) - f(lo))) };
  };

  /* ---- findings: what the figure says, and whether it can say anything ---- */
  const STATES = { act: '■ Act', look: '▲ Look', 'cannot-tell': '? Cannot tell', quiet: '○ Quiet', info: '' }; // worst first
  /* the one line a dashboard leads with: its worst finding */
  v.headline = (figures) => {
    if (!figures?.length) throw new RangeError('headline: at least one figure');
    const found = figures.map((f, i) => {
      if (!f.finding) throw new TypeError(`headline: figure ${i + 1} has no finding`);
      return f.finding;
    });
    for (const state of ['act', 'look', 'cannot-tell']) {
      const worst = found.find((f) => f.state === state);
      if (worst) return { ...worst };
    }
    // figures that only inform have judged nothing: lead with the first, never with an all-clear
    return found.some((f) => f.state === 'quiet') ? { state: 'quiet', text: 'Nothing needs you.' } : { ...found[0] };
  };
  /* prints the finding above the drawing and leaves it on fig.finding for a headline or a test */
  v.finding = (fig, { state, text, asOf }) => {
    if (!(state in STATES)) throw new RangeError(`finding: state is one of ${Object.keys(STATES).join(', ')}, got ${state}`);
    fig.finding = asOf === undefined ? { state, text } : { state, text, asOf };
    const p = v.html('p', { class: 'viz__finding', 'data-state': state }, fig);
    if (STATES[state]) {
      const [glyph, ...word] = STATES[state].split(' ');
      const tag = v.html('span', { class: 'viz__state' }, p);
      v.html('span', { class: 'viz__glyph', 'aria-hidden': 'true' }, tag, glyph);
      tag.append(` ${word.join(' ')}`);
      p.append(' ');
    }
    p.append(text);
    if (asOf !== undefined) v.html('span', { class: 'viz__sub viz__asof' }, p, ` as of ${asOf}`);
    return p;
  };
  /* signDisplay 'negative' keeps a value that rounds to nothing from printing as -0 */
  /* formatter: unit goes after the number; pass `format` to override everything */
  v.formatter = ({ format, unit = '', digits } = {}) => {
    const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits ?? 2, signDisplay: 'negative' });
    // unless digits are asked for, small values keep two significant digits so 0.004 does not print as 0
    const small = digits === undefined ? new Intl.NumberFormat('en-US', { maximumSignificantDigits: 2, signDisplay: 'negative' }) : nf;
    const number = (x) => (Math.abs(x) < 1e-12 ? nf.format(0) : (Math.abs(x) < 1 ? small : nf).format(x)); // 1e-12: float noise
    return format || ((x) => (x === null ? 'no data' : `${number(x)}${unit === '%' || !unit ? unit : ` ${unit}`}`));
  };

  /* decimals that show `size` to two significant digits; pass the smallest quantity the reader must tell from zero */
  v.places = (size) => {
    if (!Number.isFinite(size)) throw new TypeError(`places: expected a finite number, got ${size}`);
    return size === 0 ? 0 : Math.max(0, 1 - Math.floor(Math.log10(Math.abs(size))));
  };

  /* the size of a change; between two percentages it is points, not percent */
  v.changeText = (diff, { unit, digits, format } = {}) =>
    unit === '%' ? `${v.formatter({ digits })(Math.abs(diff))} pts` : v.formatter({ unit, digits, format })(Math.abs(diff));

  /* positions at least `gap` apart inside [lo, hi], keeping order and staying as close to `want` as possible */
  v.spread = (want, gap, lo, hi) => {
    if (gap * (want.length - 1) > hi - lo) throw new RangeError(`spread: ${want.length} labels need more than ${hi - lo}px`);
    const order = want.map((_, i) => i).sort((a, b) => want[a] - want[b]);
    const blocks = [];
    for (const i of order) {
      let block = { items: [i], sum: want[i] };
      const start = (b) => Math.max(lo, Math.min(hi - gap * (b.items.length - 1), b.sum / b.items.length));
      // a block that runs into the one before it merges with it and re-centres
      while (blocks.length && start(blocks.at(-1)) + gap * blocks.at(-1).items.length > start(block)) {
        const prev = blocks.pop();
        block = { items: [...prev.items, ...block.items], sum: prev.sum + block.sum - gap * prev.items.length * block.items.length };
      }
      block.start = start;
      blocks.push(block);
    }
    const out = [];
    for (const b of blocks) b.items.forEach((i, k) => { out[i] = b.start(b) + k * gap; });
    return out;
  };

  /* ---- DOM ---- */
  const make = (node, attrs, parent, text) => {
    for (const [k, val] of Object.entries(attrs || {})) if (val !== undefined) node.setAttribute(k, val);
    if (text !== undefined) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  };
  v.html = (tag, attrs, parent, text) => make(document.createElement(tag), attrs, parent, text);
  v.svg = (tag, attrs, parent, text) => make(document.createElementNS(NS, tag), attrs, parent, text);

  v.figure = (cls, label, caption) => {
    const fig = v.html('figure', { class: `viz ${cls}`, 'aria-label': label });
    if (caption) v.html('figcaption', { class: 'viz__title' }, fig, caption);
    return fig;
  };
  /* full-width svg of a fixed pixel height; x positions are percentages */
  v.plot = (parent, height, attrs) => v.svg('svg', { width: '100%', height, class: 'viz__plot', ...attrs }, parent);
  /* stretched coordinate space for paths: x in 0..w, y in 0..h, strokes keep their pixel width */
  v.stretch = (parent, w, h, attrs) =>
    v.svg('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', width: '100%', height: '100%', overflow: 'visible', ...attrs }, parent);
  /* A plot with numeric axes. x and y: {min, max, log?, exact?, label?, format?}; x also takes ticks: [{at, label}].
     Returns {svg, lines, x, y, sx, sy}: x(value) in percent, y(value) in px, `lines` a 1000-wide stretched
     space for paths (so x there is x(value) * 10). */
  const PAD = 8; // px above and below the data
  v.frame = (parent, { x, y, height = 240 }) => {
    const sx = v.scale(x.min, x.max, { exact: true, ...x }), sy = v.scale(y.min, y.max, y);
    const fx = x.format || v.formatter(), fy = y.format || v.formatter();
    const px = (value) => sx.at(value) * 100, py = (value) => PAD + (height - 2 * PAD) * (1 - sy.at(value));
    const box = v.html('div', { class: 'viz-frame' }, parent);
    if (y.label) v.html('div', { class: 'viz-frame__label', 'aria-hidden': 'true' }, box, y.label);
    const left = v.html('div', { class: 'viz-frame__y', 'aria-hidden': 'true', style: `height:${height}px` }, box);
    const sizer = v.html('div', { class: 'viz-frame__sizer' }, left);
    for (const t of sy.ticks) {
      v.html('div', {}, sizer, fy(t));
      v.html('span', { style: `top:${py(t)}px` }, left, fy(t));
    }
    const svg = v.plot(box, height, { class: 'viz__plot viz-frame__plot' });
    for (const t of sy.ticks) v.svg('line', { class: 'viz-frame__grid', x1: 0, x2: '100%', y1: py(t), y2: py(t) }, svg);
    const lines = v.stretch(v.svg('svg', { width: '100%', height }, svg), 1000, height);
    const foot = v.html('div', { class: 'viz-frame__x', 'aria-hidden': 'true' }, box);
    const marks = x.ticks || sx.ticks.map((t) => ({ at: t, label: fx(t) }));
    marks.forEach(({ at: t, label }, i) => v.html('span', {
      style: `--at:${px(t)}`,
      class: `${px(t) < 3 ? 'is-first' : px(t) > 97 ? 'is-last' : ''}${marks.length > 4 && i % 2 ? ' is-minor' : ''}`,
    }, foot, label));
    if (x.label) v.html('div', { class: 'viz-frame__label viz-frame__label--x', 'aria-hidden': 'true' }, box, x.label);
    return { box, svg, lines, x: px, y: py, sx, sy, height };
  };
  /* path through [x, y] points; null y breaks the line (a gap stays a gap) */
  v.path = (points) => {
    let d = '', pen = 'M';
    for (const [x, y] of points) {
      if (y === null) { pen = 'M'; continue; }
      d += `${pen}${+x.toFixed(3)} ${+y.toFixed(3)}${pen === 'M' ? 'h0' : ''}`; // h0: a lone point between gaps still shows
      pen = 'L';
    }
    return d;
  };

  /* the text twin: a disclosure holding the real values */
  v.table = (fig, head, rows) => {
    const box = v.html('details', { class: 'viz__data' }, fig);
    v.html('summary', {}, box, 'Data');
    const scroll = v.html('div', { class: 'viz__scroll', tabindex: 0, role: 'region', 'aria-label': `${fig.getAttribute('aria-label')}: data` }, box);
    const table = v.html('table', {}, scroll);
    const tr = v.html('tr', {}, v.html('thead', {}, table));
    for (const h of head) v.html('th', { scope: 'col' }, tr, h);
    const body = v.html('tbody', {}, table);
    for (const row of rows) {
      const r = v.html('tr', {}, body);
      row.forEach((cell, i) => v.html(i ? 'td' : 'th', i ? {} : { scope: 'row' }, r, cell));
    }
  };

  /* ---- tooltips ---- */
  const tooltip = (fig) => {
    const tip = v.html('div', { class: 'viz__tip', 'aria-hidden': 'true' }, fig);
    tip.hidden = true;
    return {
      show(node, text, clientX) {
        tip.textContent = text;
        tip.hidden = false;
        const f = fig.getBoundingClientRect(), n = node.getBoundingClientRect();
        // rects are in screen px; a scaled ancestor makes those differ from the figure's own CSS px
        const k = f.width / fig.offsetWidth || 1;
        const x = ((clientX ?? n.left + n.width / 2) - f.left) / k - tip.offsetWidth / 2;
        const above = (n.top - f.top) / k - tip.offsetHeight - 6;
        tip.style.left = `${Math.max(0, Math.min(x, fig.offsetWidth - tip.offsetWidth))}px`;
        tip.style.top = `${above < -24 ? (n.bottom - f.top) / k + 6 : above}px`;
      },
      hide() { tip.hidden = true; },
    };
  };

  /* Discrete marks. rows: [[{node, text}]]. One tab stop for the chart; arrows move inside it.
     byColumn: rows are columns on screen (calendar weeks), so the arrow axes swap. */
  v.marks = (fig, rows, { byColumn = false } = {}) => {
    const tip = tooltip(fig);
    let current = null;
    // role="img" marks do not tell a screen reader that arrows move between them
    if (rows.reduce((n, row) => n + row.length, 0) > 1) {
      const id = v.uid('viz-keys');
      v.html('p', { id, class: 'viz__sr' }, fig, 'Arrow keys move between points. The data table below has every value.');
      fig.setAttribute('aria-describedby', id);
    }
    rows.forEach((row, r) => row.forEach(({ node, text }, c) => {
      make(node, { tabindex: current ? -1 : 0, role: 'img', 'aria-label': text });
      node.classList.add('viz__mark');
      current = current || node;
      node.addEventListener('pointerenter', () => tip.show(node, text));
      node.addEventListener('pointerleave', tip.hide);
      node.addEventListener('blur', tip.hide);
      node.addEventListener('focus', () => {
        current.setAttribute('tabindex', -1);
        current = node;
        node.setAttribute('tabindex', 0);
        tip.show(node, text);
      });
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') return tip.hide();
        let key = byColumn ? { ArrowUp: 'ArrowLeft', ArrowDown: 'ArrowRight', ArrowLeft: 'ArrowUp', ArrowRight: 'ArrowDown' }[e.key] || e.key : e.key;
        // a list has one direction, so both arrow pairs walk it
        if (rows.length === 1) key = { ArrowUp: 'ArrowLeft', ArrowDown: 'ArrowRight' }[key] || key;
        else if (rows.every((x) => x.length === 1)) key = { ArrowLeft: 'ArrowUp', ArrowRight: 'ArrowDown' }[key] || key;
        const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Home: [0, -Infinity], End: [0, Infinity] }[key];
        if (!step) return;
        e.preventDefault();
        const nextRow = rows[Math.max(0, Math.min(rows.length - 1, r + step[0]))];
        nextRow[Math.max(0, Math.min(nextRow.length - 1, c + step[1]))]?.node.focus();
      });
    }));
  };

  /* A shared time cursor over one or more plots. Hover or arrow keys move it; every plot follows.
     Each plot is exposed as a slider so screen readers announce the value under the cursor.
     plots: [{node, text(i)}]; count: samples; at(i): x position in percent; onMove(i | null); start: the first sample shown */
  v.scrub = (fig, plots, count, at, onMove, { start = count - 1 } = {}) => {
    const tip = tooltip(fig);
    let index = start;
    const lines = plots.map(({ node }) => v.svg('line', { class: 'viz__cursor', y1: 0, y2: '100%', visibility: 'hidden' }, node));
    const move = (i, plot, clientX) => {
      index = Math.max(0, Math.min(count - 1, i));
      for (const line of lines) make(line, { x1: `${at(index)}%`, x2: `${at(index)}%`, visibility: 'visible' });
      plots.forEach((p) => make(p.node, { 'aria-valuenow': index, 'aria-valuetext': p.text(index) }));
      tip.show(plot.node, plot.text(index), clientX);
      onMove?.(index);
    };
    const clear = () => {
      for (const line of lines) line.setAttribute('visibility', 'hidden');
      tip.hide();
      onMove?.(null);
    };
    // one tab stop per chart: up and down reach the other plots
    plots.forEach((plot, p) => {
      plot.node.addEventListener('focus', () => plots.forEach((q) => q.node.setAttribute('tabindex', q === plot ? 0 : -1)));
      make(plot.node, { tabindex: p ? -1 : 0, role: 'slider', 'aria-valuemin': 0, 'aria-valuemax': count - 1, 'aria-valuenow': index, 'aria-valuetext': plot.text(index), 'aria-label': plot.label });
      plot.node.classList.add('viz__mark');
      plot.node.addEventListener('pointermove', (e) => {
        const box = plot.node.getBoundingClientRect();
        const pct = ((e.clientX - box.left) / box.width) * 100;
        let best = 0;
        for (let i = 1; i < count; i++) if (Math.abs(at(i) - pct) < Math.abs(at(best) - pct)) best = i;
        move(best, plot, e.clientX);
      });
      plot.node.addEventListener('pointerleave', clear);
      plot.node.addEventListener('blur', clear);
      plot.node.addEventListener('focus', () => move(index, plot));
      plot.node.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') return clear();
        const to = { ArrowLeft: index - 1, ArrowRight: index + 1, PageDown: index - 10, PageUp: index + 10, Home: 0, End: count - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); return move(to, plot); }
        const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        // with no other plot to reach, up raises the value, as on any slider
        if (plots.length === 1) return move(index - step, plot);
        // screen order, which a sort may have changed
        const order = [...plots].sort((a, b) => (a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        order[order.indexOf(plot) + step]?.node.focus();
      });
    });
  };

  /* texture fills, so categories never rest on color alone. returns a url() for fill */
  v.texture = (svg, kind, color) => {
    const id = v.uid('viz-tex');
    const p = v.svg('pattern', { id, width: 4, height: 4, patternUnits: 'userSpaceOnUse' }, v.svg('defs', {}, svg));
    v.svg('rect', { width: 4, height: 4, style: `fill:${color}` }, p);
    const cut = { style: 'fill:none;stroke:var(--viz-surface, var(--surface));stroke-width:1.4' };
    if (kind === 'hatch') v.svg('path', { d: 'M-1 1l2-2M0 4l4-4M3 5l2-2', ...cut }, p);
    if (kind === 'cross') v.svg('path', { d: 'M0 2H4M2 0V4', ...cut }, p);
    if (kind === 'dots') v.svg('circle', { cx: 2, cy: 2, r: 1.1, style: 'fill:var(--viz-surface, var(--surface))' }, p);
    return `url(#${id})`;
  };
})(globalThis);
