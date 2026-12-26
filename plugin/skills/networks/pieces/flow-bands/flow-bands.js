/* flow-bands: quantities moving between stages as bands whose width is the amount (a sankey diagram).
   Needs graph-core.js and net-ui.js.
   atelierGraph.flowBands(data, {unit = '', label?}) -> <section> with destroy() */
(function (g_) {
  const G = g_.atelierGraph;
  const NODES_MAX = 60, BANDS_MAX = 200, GAP = 30, SWEEPS = 6, BAR = 8, COLUMN_MIN = 150, TAIL = 140;

  /* columns, bar positions and band ends, in px of a box `height` tall; x is left to the drawing */
  G.flowLayout = (graph, { height = 420 } = {}) => {
    G.ui.ceiling('flow-bands', graph.nodes.length, NODES_MAX, 'nodes', 'Merge the small stages into one.');
    G.ui.ceiling('flow-bands', graph.links.length, BANDS_MAX, 'bands', 'Merge the small flows into one.');
    for (const l of graph.links) if (l.value === undefined) throw new TypeError(`flow-bands: link ${l.from} to ${l.to} needs a value`);
    const rank = G.ranks(graph);
    const cols = Math.max(0, ...rank.values()) + 1;
    const columns = G.untangle(graph, Array.from({ length: cols }, (_, c) => graph.nodes.filter((n) => rank.get(n.id) === c).map((n) => n.id)), SWEEPS);
    const sum = (links) => links.reduce((t, l) => t + l.value, 0);
    const value = (id) => Math.max(sum(graph.in(id)), sum(graph.out(id)));
    const room = (c) => height - GAP * (c.length - 1);
    const tight = columns.find((c) => room(c) <= 0);
    if (tight) throw new RangeError(`flow-bands: ${tight.length} stages in one column do not fit in ${height}px`);
    const scale = Math.min(...columns.map((c) => room(c) / (c.reduce((t, id) => t + value(id), 0) || 1)));
    const at = new Map();
    columns.forEach((column, col) => {
      let y = (height - column.reduce((t, id) => t + value(id) * scale, 0) - GAP * (column.length - 1)) / 2;
      for (const id of column) {
        const into = sum(graph.in(id)), out = sum(graph.out(id));
        at.set(id, { id, col, y, h: value(id) * scale, value: value(id), off: graph.in(id).length && graph.out(id).length ? into - out : 0 });
        y += value(id) * scale + GAP;
      }
    });
    const bands = graph.links.map((l) => ({ from: l.from, to: l.to, value: l.value, width: l.value * scale }));
    // at each end, stack bands in the order of where they go, so they cross as little as possible
    for (const n of at.values()) {
      for (const [mine, other, key] of [['from', 'to', 'y0'], ['to', 'from', 'y1']]) {
        let y = n.y;
        for (const b of bands.filter((x) => x[mine] === n.id).sort((a, b) => at.get(a[other]).y - at.get(b[other]).y)) { b[key] = y + b.width / 2; y += b.width; }
      }
    }
    return { nodes: [...at.values()], bands, cols, scale, height };
  };

  G.flowBands = (data, { unit = '', label } = {}) => {
    const { el, svg, amount, table } = G.ui;
    const graph = G.ui.graph(data);
    const s = G.flowLayout(graph);
    const num = (v) => v.toLocaleString('en-GB');
    const say = (v) => (unit ? `${num(v)} ${unit}` : num(v));

    const root = el('section', { class: 'net flow-bands', 'aria-label': label || 'Flow between stages' });
    const off = s.nodes.filter((n) => n.off);
    // where the most of it ends up
    const ends = () => {
      const total = s.nodes.filter((n) => !graph.in(n.id).length).reduce((t, n) => t + n.value, 0);
      const [a, b] = s.nodes.filter((n) => !graph.out(n.id).length).sort((x, y) => y.value - x.value);
      return `Of ${say(total)}, ${num(a.value)} end at ${graph.label(a.id)}${b ? ` and ${num(b.value)} at ${graph.label(b.id)}` : ''}.`;
    };
    el('p', { class: 'flow-bands__finding' }, root, off.length
      ? off.map((n) => `${graph.label(n.id)} has ${say(Math.abs(n.off))} more ${n.off > 0 ? 'in than out' : 'out than in'}.`).join(' ')
      : ends());
    const scroll = el('div', { class: 'net-scroll', tabindex: 0, role: 'region', 'aria-label': 'Flow chart, scrollable' }, root);
    const stage = el('div', { class: 'flow-bands__stage' }, scroll);
    stage.style.height = `${s.height}px`;
    const chart = svg('svg', { class: 'flow-bands__chart', 'aria-hidden': 'true' }, stage);
    const readout = el('p', { class: 'net-readout', role: 'status' }, root);
    el('p', { class: 'net-help' }, root, 'Width is the amount. Point at a stage or focus it to trace what leads to it and from it; Enter keeps it traced.');
    table(root, `All ${s.bands.length} flows`, ['From', 'To', unit ? G.ui.cap(unit) : 'Amount'], s.bands.map((b) => [graph.label(b.from), graph.label(b.to), num(b.value)]));
    table(root, 'Totals per stage', ['Stage', 'In', 'Out'], graph.nodes.map((n) => [graph.label(n.id), num(graph.in(n.id).reduce((t, l) => t + l.value, 0)), num(graph.out(n.id).reduce((t, l) => t + l.value, 0))]));

    const paths = s.bands.map((b) => ({ b, node: svg('path', { class: 'flow-bands__band' }, chart) }));
    for (const p of paths) svg('title', {}, p.node, `${graph.label(p.b.from)} to ${graph.label(p.b.to)}: ${say(p.b.value)}`);
    const bars = s.nodes.map(() => svg('rect', { class: 'flow-bands__bar', width: BAR }, chart));
    const names = s.nodes.map((n) => {
      const button = el('button', { type: 'button', class: 'flow-bands__name', 'aria-pressed': 'false' }, stage);
      el('span', { class: 'net-name' }, button, graph.label(n.id));
      el('span', { class: 'net-quiet' }, button, num(n.value));
      return button;
    });

    let pinned = null;
    function trace(id) {
      const down = id === null ? new Set() : new Set(G.distances(graph, id, 'out').keys());
      const up = id === null ? new Set() : new Set(G.distances(graph, id, 'in').keys());
      stage.classList.toggle('flow-bands__stage--lit', id !== null);
      for (const p of paths) p.node.classList.toggle('is-on', (down.has(p.b.from) && down.has(p.b.to)) || (up.has(p.b.from) && up.has(p.b.to)));
      if (id === null) { readout.textContent = ''; return; }
      const list = (links, end) => links.map((l) => `${graph.label(l[end])} ${num(l.value)}`).join(', ') || 'nothing';
      readout.textContent = `${graph.label(id)}: in from ${list(graph.in(id), 'from')}; out to ${list(graph.out(id), 'to')}.`;
    }
    names.forEach((button, i) => {
      const id = s.nodes[i].id;
      button.addEventListener('focus', () => trace(id));
      button.addEventListener('pointerenter', () => trace(id));
      button.addEventListener('pointerleave', () => trace(pinned));
      button.addEventListener('blur', () => trace(pinned));
      button.addEventListener('keydown', (e) => { if (e.key === 'Escape') { pinned = null; names.forEach((b) => b.setAttribute('aria-pressed', 'false')); trace(null); } });
      button.addEventListener('click', () => {
        pinned = pinned === id ? null : id;
        names.forEach((b, j) => b.setAttribute('aria-pressed', String(s.nodes[j].id === pinned)));
        trace(pinned ?? id);
      });
    });

    function draw(width) {
      const w = Math.max(width, (s.cols - 1) * COLUMN_MIN + TAIL);
      const x = (col) => (s.cols > 1 ? (col * (w - TAIL)) / (s.cols - 1) : 0);
      stage.style.width = `${w}px`;
      chart.setAttribute('viewBox', `0 0 ${w} ${s.height}`);
      const at = new Map(s.nodes.map((n) => [n.id, n]));
      for (const { b, node } of paths) {
        const x0 = x(at.get(b.from).col) + BAR, x1 = x(at.get(b.to).col), mid = (x0 + x1) / 2;
        node.setAttribute('d', `M${x0} ${b.y0}C${mid} ${b.y0} ${mid} ${b.y1} ${x1} ${b.y1}`);
        node.style.strokeWidth = `${Math.max(1, b.width)}px`;
      }
      s.nodes.forEach((n, i) => {
        Object.entries({ x: x(n.col), y: n.y, height: Math.max(1, n.h) }).forEach(([k, v]) => bars[i].setAttribute(k, v));
        names[i].style.left = `${x(n.col) + BAR + 4}px`;
        // two lines of label, kept inside the chart
        names[i].style.top = `${Math.max(0, Math.min(s.height - 30, n.y + n.h / 2 - 15))}px`;
      });
    }
    trace(null);
    const stop = G.ui.watch(scroll, draw);
    root.destroy = stop;
    return root;
  };
})(globalThis);
