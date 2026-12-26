/* hive-plot: three straight axes by role (only links out, both, only linked to); place along an axis
   follows the number of links, so the same data always draws the same picture. Needs graph-core.js and net-ui.js.
   atelierGraph.hivePlot(data, {by = 'degree', verbs?}) -> <section> with destroy() */
(function (g_) {
  const G = g_.atelierGraph;
  const NODES_MAX = 1000, LINKS_MAX = 3000, SIDE_MAX = 560, INNER = 0.1;
  const rad = (deg) => (deg * Math.PI) / 180;
  // the "both" axis is drawn twice, so links within it have somewhere to go
  const ANGLE = { source: rad(-90), bothIn: rad(18), bothOut: rad(42), sink: rad(150) };

  G.hiveLayout = (graph, { by = 'degree' } = {}) => {
    G.ui.ceiling('hive-plot', graph.nodes.length, NODES_MAX, 'nodes', 'Pass atelierGraph.collapse(data) to plot groups.');
    G.ui.ceiling('hive-plot', graph.links.length, LINKS_MAX, 'links', 'Drop the weakest links first.');
    if (by !== 'degree' && by !== 'group') throw new RangeError(`hive-plot: by must be degree or group, not "${by}"`);
    const degree = (id) => graph.in(id).length + graph.out(id).length;
    const order = (a, b) => (by === 'group' ? String(graph.node(a).group).localeCompare(String(graph.node(b).group), 'en') : 0) || degree(a) - degree(b) || graph.label(a).localeCompare(graph.label(b), 'en');
    const roles = G.roles(graph);
    const axes = {}, where = new Map();
    for (const role of ['source', 'both', 'sink']) {
      axes[role] = roles[role].sort(order).map((id, i, all) => ({ id, role, t: (i + 0.5) / all.length }));
      for (const p of axes[role]) where.set(p.id, p);
    }
    const links = graph.links.map((link) => {
      const a = where.get(link.from), b = where.get(link.to);
      return { link, a: { t: a.t, axis: a.role === 'both' ? 'bothOut' : a.role }, b: { t: b.t, axis: b.role === 'both' ? 'bothIn' : b.role } };
    });
    return { axes, links, alone: roles.alone };
  };

  G.hivePlot = (data, { by = 'degree', verbs } = {}) => {
    const { el, svg, uid, cap } = G.ui;
    const graph = G.ui.graph(data), words = G.ui.verbs(verbs);
    let s = G.hiveLayout(graph, { by }), side = 0;
    let order = [...s.axes.source, ...s.axes.both, ...s.axes.sink];
    if (!order.length) throw new RangeError('hive-plot: there are no links to plot');
    const TITLES = { source: `only ${words.out}`, both: 'both', sink: `only ${words.in}` };

    const root = el('section', { class: 'net hive-plot', 'aria-label': `Hive plot of ${words.noun}s` });
    el('p', { class: 'hive-plot__how' }, root, `How to read this: each ${words.noun} is a dot on one of three arms, by whether it ${words.out} others, is ${words.in} others, or both. A curve is one ${words.link}.`);
    const bar = el('div', { class: 'hive-plot__bar' }, root);
    const sid = uid('hive-plot-by');
    el('label', { for: sid }, bar, 'Along each arm, from the middle out');
    const select = el('select', { id: sid }, bar);
    el('option', { value: 'degree' }, select, 'fewest to most links');
    if (graph.nodes.every((n) => n.group)) el('option', { value: 'group' }, select, 'by group, then links');
    select.value = by;
    const stage = el('div', { class: 'hive-plot__stage' }, root);
    const chart = svg('svg', { class: 'hive-plot__chart', 'aria-hidden': 'true' }, stage);
    for (const role of ['source', 'both', 'sink']) {
      el('span', { class: `hive-plot__axis-name hive-plot__axis-name--${role}`, 'aria-hidden': 'true' }, stage, `${TITLES[role]} (${s.axes[role].length})`);
    }
    const readout = el('p', { class: 'net-readout', role: 'status' });

    let paths = [], dots = new Map();
    const radius = (t) => (side / 2 - 34) * (INNER + (1 - INNER) * t);
    const xy = (r, a) => [side / 2 + r * Math.cos(a), side / 2 + r * Math.sin(a)];
    const axisOf = (p) => ANGLE[p.role === 'both' ? 'bothIn' : p.role];
    const describe = (i) => {
      const { id, role } = order[i];
      return `${graph.label(id)}, ${TITLES[role]}: ${words.out} ${graph.out(id).length}, ${words.in} ${graph.in(id).length}.`;
    };
    function mark(i, cursor) {
      const p = order[i];
      const [x, y] = xy(radius(p.t), axisOf(p));
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
      chart.classList.add('hive-plot__chart--lit');
      for (const path of paths) {
        const out = path.link.from === p.id, into = path.link.to === p.id;
        path.node.classList.toggle('hive-plot__link--out', out);
        path.node.classList.toggle('hive-plot__link--in', into && !out);
        if (out || into) path.node.parentNode.append(path.node);
      }
      const names = (dir) => G.step(graph, p.id, dir).map(graph.label).sort().join(', ') || 'nothing';
      readout.textContent = `${describe(i)} ${cap(words.out)}: ${names('out')}. ${cap(words.in)}: ${names('in')}.`;
    }
    function draw() {
      if (!side) return;
      chart.textContent = '';
      Object.entries({ viewBox: `0 0 ${side} ${side}`, width: side, height: side }).forEach(([k, v]) => chart.setAttribute(k, v));
      for (const a of Object.values(ANGLE)) {
        const [x1, y1] = xy(radius(0), a), [x2, y2] = xy(radius(1), a);
        svg('line', { x1, y1, x2, y2, class: 'hive-plot__axis' }, chart);
      }
      const lines = svg('g', {}, chart);
      paths = s.links.map(({ link, a, b }) => {
        const r1 = radius(a.t), r2 = radius(b.t), a1 = ANGLE[a.axis];
        // turn the short way round
        const turn = ((ANGLE[b.axis] - a1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const d = `M${xy(r1, a1)}C${xy(r1, a1 + turn / 3)} ${xy(r2, a1 + (2 * turn) / 3)} ${xy(r2, ANGLE[b.axis])}`;
        return { link, node: svg('path', { d, class: 'hive-plot__link' }, lines) };
      });
      dots = new Map();
      for (const p of order) {
        for (const a of p.role === 'both' ? [ANGLE.bothIn, ANGLE.bothOut] : [ANGLE[p.role]]) {
          const [cx, cy] = xy(radius(p.t), a);
          dots.set(p.id, svg('circle', { cx, cy, r: 2.5, class: 'hive-plot__dot' }, chart));
        }
      }
      slider.set(slider.at);
    }
    const slider = G.ui.slider(stage, { label: `${cap(words.noun)}s, arm by arm`, count: order.length, text: describe, onMove: mark });
    stage.addEventListener('click', (e) => {
      const box = chart.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      let best = -1, near = 20;
      order.forEach((p, i) => { const [px, py] = xy(radius(p.t), axisOf(p)), d = Math.hypot(px - x, py - y); if (d < near) { near = d; best = i; } });
      if (best < 0) return;
      slider.set(best);
      slider.el.focus({ preventScroll: true });
    });
    root.append(readout);
    el('p', { class: 'net-help' }, root, `Solid curves: what the chosen ${words.noun} ${words.out}. Dashed: ${words.in}. Click near a dot, or use the arrow keys. The “both” arm is drawn twice so curves inside it show.`);
    const box = el('details', { class: 'net-data' }, root);
    el('summary', {}, box, 'The three arms as lists');
    const lists = el('div', { class: 'net-data__scroll', tabindex: 0, role: 'region', 'aria-label': 'Arms' }, box);
    for (const [title, ids] of [...['source', 'both', 'sink'].map((r) => [TITLES[r], s.axes[r].map((p) => p.id)]), ['no links', s.alone]]) {
      if (!ids.length) continue;
      el('h4', {}, lists, `${cap(title)} (${ids.length})`);
      const ul = el('ul', {}, lists);
      for (const id of [...ids].reverse()) el('li', {}, ul, `${graph.label(id)}: ${words.out} ${graph.out(id).length}, ${words.in} ${graph.in(id).length}`);
    }
    G.ui.table(root, `All ${graph.links.length} ${words.link}s`, [cap(words.noun), cap(words.out), 'Weight'], graph.links.map((l) => [graph.label(l.from), graph.label(l.to), l.value || 1]));

    select.addEventListener('change', () => {
      const id = order[slider.at].id;
      s = G.hiveLayout(graph, { by: select.value });
      order = [...s.axes.source, ...s.axes.both, ...s.axes.sink];
      draw();
      slider.set(order.findIndex((p) => p.id === id));
    });
    // start on the busiest item, where there is something to see
    const links = (p) => graph.in(p.id).length + graph.out(p.id).length;
    let started = false;
    root.destroy = G.ui.watch(stage, (w) => {
      side = Math.min(w, SIDE_MAX);
      stage.style.setProperty('--_side', `${side}px`);
      draw();
      if (!started) slider.set(order.reduce((best, p, i) => (links(p) > links(order[best]) ? i : best), 0));
      started = true;
    });
    return root;
  };
})(globalThis);
