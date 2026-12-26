/* reading-map: items placed by date (across) and a number (up), with the citations between them.
   Needs graph-core.js and net-ui.js.
   atelierGraph.readingMap(data, {y = 'cited', verbs?, size?}) -> <section> with destroy() */
(function (g_) {
  const G = g_.atelierGraph;
  const POINTS_MAX = 500, LEFT = 32, RIGHT = 12, TOP = 12, BOTTOM = 24, HEIGHT = 340;

  const day = (n) => {
    const t = /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? Date.parse(n.date) : NaN;
    if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== n.date) throw new TypeError(`reading-map: "${n.id}" needs a date as YYYY-MM-DD`);
    return t;
  };

  /* items in date order with x and y in 0..1 */
  G.readingPoints = (graph, y = 'cited') => {
    G.ui.ceiling('reading-map', graph.nodes.length, POINTS_MAX, 'points', 'Filter by date or topic first.');
    const value = {
      cited: (n) => graph.in(n.id).length,
      cites: (n) => graph.out(n.id).length,
      size: (n) => { if (!Number.isFinite(n.size) || n.size < 0) throw new TypeError(`reading-map: "${n.id}" needs a size`); return n.size; },
    }[y];
    if (!value) throw new RangeError(`reading-map: y must be cited, cites or size, not "${y}"`);
    const items = graph.nodes.map((n) => ({ id: n.id, date: n.date, t: day(n), value: value(n) })).sort((a, b) => a.t - b.t || a.id.localeCompare(b.id, 'en', { numeric: true }));
    const from = items[0]?.t ?? 0, span = (items.at(-1)?.t ?? 0) - from || 1;
    const max = items.reduce((m, p) => Math.max(m, p.value), 0);
    for (const p of items) { p.x = (p.t - from) / span; p.y = p.value / (max || 1); }
    return { items, max, from, to: from + span };
  };

  G.readingMap = (data, { y = 'cited', verbs, size = 'size' } = {}) => {
    const { el, svg, uid, cap } = G.ui;
    const graph = G.ui.graph(data), words = G.ui.verbs({ out: 'cites', in: 'cited by', noun: 'item', link: 'citation', ...verbs });
    if (!graph.nodes.length) throw new RangeError('reading-map: the graph has no nodes');
    const Y = { cited: cap(words.in), cites: cap(words.out), size: cap(size) };
    let s = G.readingPoints(graph, y), width = 0;

    const root = el('section', { class: 'net reading-map', 'aria-label': `${cap(words.noun)}s by date` });
    const bar = el('div', { class: 'reading-map__bar' }, root);
    const sid = uid('reading-map-y');
    el('label', { for: sid }, bar, 'Height shows');
    const select = el('select', { id: sid }, bar);
    for (const [value, text] of Object.entries(Y)) if (value !== 'size' || graph.nodes.every((n) => Number.isFinite(n.size))) el('option', { value }, select, text);
    select.value = y;
    const stage = el('div', { class: 'reading-map__stage' }, root);
    const chart = svg('svg', { class: 'reading-map__chart', 'aria-hidden': 'true', height: HEIGHT }, stage);
    const title = el('div', { class: 'reading-map__title', 'aria-hidden': 'true' }, stage);
    let slider;
    const readout = el('p', { class: 'net-readout', role: 'status' }, root);
    el('p', { class: 'net-help' }, root, `Older is left. A line joins the chosen ${words.noun} to what it ${words.out} (solid) and what it is ${words.in} (dashed). Click a point, or use the arrow keys to walk in date order.`);

    const X = (p) => LEFT + RIGHT + p.x * (width - LEFT - 2 * RIGHT), Yp = (p) => TOP + (1 - p.y) * (HEIGHT - TOP - BOTTOM);
    const names = (list) => list.map(graph.label).join('; ') || 'nothing';
    const describe = (p) => `${graph.label(p.id)}, ${p.date}. ${Y[select.value]}: ${p.value}.`;
    let dots = new Map(), lines = [];

    function mark(i) {
      const p = s.items[i];
      const out = new Set(G.step(graph, p.id, 'out')), into = new Set(G.step(graph, p.id, 'in'));
      for (const l of lines) {
        l.node.classList.toggle('reading-map__link--out', l.link.from === p.id);
        l.node.classList.toggle('reading-map__link--in', l.link.to === p.id);
      }
      for (const [id, dot] of dots) { dot.classList.toggle('is-on', id === p.id); dot.classList.toggle('is-near', out.has(id) || into.has(id)); }
      slider.el.style.left = `${X(p)}px`;
      slider.el.style.top = `${Yp(p)}px`;
      title.textContent = graph.label(p.id);
      // the title sits towards the middle, above the point unless the point is at the top
      title.style.cssText = `${p.x > 0.5 ? `right:${width - X(p) - 4}px` : `left:${X(p) - 4}px`};top:${Yp(p) < 56 ? Yp(p) + 16 : Yp(p) - 36}px;max-width:${p.x > 0.5 ? X(p) : width - X(p)}px`;
      readout.textContent = `${describe(p)} ${cap(words.out)}: ${names([...out])}. ${cap(words.in)}: ${names([...into])}.`;
    }

    function draw() {
      if (!width) return;
      chart.textContent = '';
      chart.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`);
      const floor = HEIGHT - BOTTOM;
      for (const v of [...new Set([0, Math.round(s.max / 2), s.max])]) {
        const at = Yp({ y: v / (s.max || 1) });
        svg('line', { x1: LEFT, x2: width - RIGHT, y1: at, y2: at, class: 'reading-map__rule' }, chart);
        svg('text', { x: LEFT - 8, y: at + 4, 'text-anchor': 'end' }, chart, v);
      }
      const first = new Date(s.from).getUTCFullYear(), last = new Date(s.to).getUTCFullYear();
      // at most about one year label per 60px
      const step = Math.max(1, Math.ceil((last - first) / Math.max(1, (width - LEFT) / 60)));
      for (let year = first + 1; year <= last; year += step) {
        const x = X({ x: (Date.UTC(year, 0, 1) - s.from) / (s.to - s.from) });
        svg('line', { x1: x, x2: x, y1: floor, y2: floor + 4, class: 'reading-map__tick' }, chart);
        svg('text', { x, y: floor + 18, 'text-anchor': 'middle' }, chart, year);
      }
      const at = new Map(s.items.map((p) => [p.id, p]));
      lines = graph.links.map((link) => {
        const a = at.get(link.from), b = at.get(link.to);
        return { link, node: svg('line', { x1: X(a), y1: Yp(a), x2: X(b), y2: Yp(b), class: 'reading-map__link' }, chart) };
      });
      dots = new Map(s.items.map((p) => [p.id, svg('circle', { cx: X(p), cy: Yp(p), r: 3.5, class: 'reading-map__dot' }, chart)]));
      slider.set(slider.at);
    }

    slider = G.ui.slider(stage, { label: `${cap(words.noun)}s in date order`, count: s.items.length, text: (i) => describe(s.items[i]), onMove: mark });
    stage.addEventListener('click', (e) => {
      const box = chart.getBoundingClientRect(), x = e.clientX - box.left, y2 = e.clientY - box.top;
      const near = s.items.reduce((best, p, i) => { const d = Math.hypot(X(p) - x, Yp(p) - y2); return d < best.d ? { d, i } : best; }, { d: 24, i: -1 });
      if (near.i < 0) return;
      slider.set(near.i);
      slider.el.focus({ preventScroll: true });
      root.dispatchEvent(new CustomEvent('reading-map:select', { bubbles: true, detail: { id: s.items[near.i].id } }));
    });

    const box = el('details', { class: 'net-data' }, root);
    el('summary', {}, box, `All ${graph.nodes.length} ${words.noun}s as a table`);
    const scroll = el('div', { class: 'net-data__scroll', tabindex: 0, role: 'region', 'aria-label': 'Table' }, box);
    const tbl = el('table', {}, scroll);
    const top = el('tr', {}, el('thead', {}, tbl)), body = el('tbody', {}, tbl);
    const COLUMNS = [cap(words.noun), 'Date', cap(size), cap(words.out), cap(words.in)];
    const rows = graph.nodes.map((n) => [graph.label(n.id), n.date, n.size ?? '', graph.out(n.id).length, graph.in(n.id).length]);
    let sorted = 1, down = false;
    function fill() {
      body.textContent = '';
      const by = (a, b) => (typeof a[sorted] === 'number' ? a[sorted] - b[sorted] : String(a[sorted]).localeCompare(String(b[sorted]), 'en', { numeric: true }));
      for (const row of [...rows].sort((a, b) => (down ? by(b, a) : by(a, b)))) {
        const tr = el('tr', {}, body);
        row.forEach((cell, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, tr, String(cell)));
      }
      [...top.children].forEach((th, i) => th.setAttribute('aria-sort', i !== sorted ? 'none' : down ? 'descending' : 'ascending'));
    }
    COLUMNS.forEach((name, i) => {
      el('button', { type: 'button', class: 'reading-map__sort' }, el('th', { scope: 'col' }, top), name)
        .addEventListener('click', () => { down = i === sorted && !down; sorted = i; fill(); });
    });
    fill();

    select.addEventListener('change', () => {
      const id = s.items[slider.at].id;
      s = G.readingPoints(graph, select.value);
      draw();
      slider.set(s.items.findIndex((p) => p.id === id));
    });
    // start on the most cited, which is where a reader would
    const best = s.items.reduce((b, p, i) => (graph.in(p.id).length > graph.in(s.items[b].id).length ? i : b), 0);
    let started = false;
    root.destroy = G.ui.watch(stage, (w) => { width = w; draw(); if (!started) { started = true; slider.set(best); } });
    return root;
  };
})(globalThis);
