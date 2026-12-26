/* bundled-ring: every item on a circle, folder by folder; links follow the folder tree, so links
   between the same two folders travel together (hierarchical edge bundling). Needs graph-core.js and net-ui.js.
   atelierGraph.bundledRing(data, {tension = 0.85, verbs?}) -> <section> */
(function (g_) {
  const G = g_.atelierGraph;
  const LEAVES_MAX = 250, LINKS_MAX = 1500, LINE = 13, CHAR = 7.3;

  /* a uniform cubic B-spline through control points, as one SVG path */
  function spline(points) {
    const p = [points[0], points[0], ...points, points.at(-1), points.at(-1)];
    const mix = (a, b, c, wa, wb, wc) => [0, 1].map((k) => ((wa * a[k] + wb * b[k] + wc * c[k]) / 6).toFixed(1)).join(' ');
    let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
    for (let i = 1; i + 2 < p.length; i++) d += `C${mix(p[i], p[i + 1], p[i], 4, 2, 0)} ${mix(p[i], p[i + 1], p[i], 2, 4, 0)} ${mix(p[i], p[i + 1], p[i + 2], 1, 4, 1)}`;
    return d;
  }

  /* where each leaf sits and the path of each link; `group` (slashes nest) is the hierarchy */
  G.ringLayout = (graph, { tension = 0.85 } = {}) => {
    G.ui.ceiling('bundled-ring', graph.nodes.length, LEAVES_MAX, 'leaves', 'Pass one package at a time, or use atelierGraph.collapse(data) with adjacencyMatrix.');
    G.ui.ceiling('bundled-ring', graph.links.length, LINKS_MAX, 'links', 'Drop the weakest links first.');
    for (const n of graph.nodes) if (!n.group) throw new TypeError(`bundled-ring: "${n.id}" needs a group, its place in the hierarchy`);
    const groups = [...new Set(graph.nodes.map((n) => n.group))];
    const byFolder = groups.sort((a, b) => a.split('/')[0].localeCompare(b.split('/')[0], 'en') || a.localeCompare(b, 'en'));
    const leaves = byFolder.flatMap((folder) => graph.nodes.filter((n) => n.group === folder).map((n) => ({ id: n.id, folder, label: graph.label(n.id) })).sort((a, b) => a.label.localeCompare(b.label, 'en')));
    // one empty slot between folders
    const slots = leaves.length + byFolder.length;
    const radius = Math.max(120, Math.ceil((LINE * slots) / (2 * Math.PI)));
    let slot = 0, previous;
    for (const leaf of leaves) {
      if (previous && leaf.folder !== previous) slot++;
      previous = leaf.folder;
      leaf.angle = (slot++ / slots) * 2 * Math.PI - Math.PI / 2;
      leaf.path = [...leaf.folder.split('/'), `:${leaf.id}`];
    }
    const depth = Math.max(1, ...leaves.map((l) => l.path.length));
    const under = new Map([['', { angle: 0, n: 0 }]]);
    for (const leaf of leaves) {
      for (let i = 1; i < leaf.path.length; i++) {
        const key = leaf.path.slice(0, i).join('/');
        const at = under.get(key) || under.set(key, { angle: 0, n: 0, deep: i }).get(key);
        at.angle += leaf.angle;
        at.n++;
      }
    }
    const polar = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
    const spot = new Map([...under].map(([key, u]) => [key, key ? polar(u.angle / u.n, (radius * u.deep) / depth) : [0, 0]]));
    const leafOf = new Map(leaves.map((l) => [l.id, l]));
    for (const l of leaves) spot.set(l.path.join('/'), polar(l.angle, radius));
    const counts = new Map();
    const paths = graph.links.map((link) => {
      const a = leafOf.get(link.from), b = leafOf.get(link.to);
      const key = JSON.stringify([a.folder, b.folder]);
      counts.set(key, (counts.get(key) || 0) + 1);
      return { link, d: spline(G.straighten(a === b ? [spot.get(a.path.join('/')), spot.get(a.path.join('/'))] : G.treeRoute(a.path, b.path).map((k) => spot.get(k)), tension)) };
    });
    const folders = [...counts].map(([key, count]) => { const [from, to] = JSON.parse(key); return { from, to, count }; }).sort((a, b) => b.count - a.count);
    const longest = Math.max(0, ...leaves.map((l) => l.label.length));
    return { leaves, paths, folders, radius, extent: radius + Math.ceil(longest * CHAR) + 14 };
  };

  G.bundledRing = (data, { tension = 0.85, verbs } = {}) => {
    const { el, svg, cap, table } = G.ui;
    const graph = G.ui.graph(data), words = G.ui.verbs(verbs);
    const root = el('section', { class: 'net bundled-ring', 'aria-label': `Bundled ring of ${words.noun}s` });
    // the knob is read from the element once it is on the page
    let s = G.ringLayout(graph, { tension });
    if (!s.leaves.length) throw new RangeError('bundled-ring: the graph has no nodes');
    const e = s.extent;
    const crossing = s.folders.filter((f) => f.from !== f.to).reduce((t, f) => t + f.count, 0);
    el('p', { class: 'bundled-ring__finding' }, root, `${crossing} of ${graph.links.length} ${words.link}s cross from one folder to another.`);
    const scroll = el('div', { class: 'net-scroll', tabindex: 0, role: 'region', 'aria-label': 'Ring, scrollable' }, root);
    const stage = el('div', { class: 'bundled-ring__stage' }, scroll);
    // data-qa-overlap: labels are turned along the radius, so their boxes cross; the layout test keeps them a line apart
    const chart = svg('svg', { class: 'bundled-ring__chart', viewBox: `${-e} ${-e} ${2 * e} ${2 * e}`, width: 2 * e, height: 2 * e, 'aria-hidden': 'true', 'data-qa-overlap': '' }, stage);
    const lines = svg('g', {}, chart);
    const paths = s.paths.map((p) => ({ ...p, node: svg('path', { d: p.d, class: 'bundled-ring__link' }, lines) }));
    const labels = s.leaves.map((l, i) => {
      const deg = (l.angle * 180) / Math.PI, flip = deg > 90;
      const text = svg('text', { class: 'bundled-ring__label', transform: `rotate(${flip ? deg - 180 : deg})`, x: flip ? -s.radius - 6 : s.radius + 6, y: 4, 'text-anchor': flip ? 'end' : 'start' }, chart, l.label);
      text.addEventListener('click', () => { slider.set(i); slider.el.focus({ preventScroll: true }); });
      text.addEventListener('pointerenter', () => mark(i));
      text.addEventListener('pointerleave', () => mark(slider.at));
      return text;
    });
    const readout = el('p', { class: 'net-readout', role: 'status' });

    function mark(i) {
      const id = s.leaves[i].id;
      const out = new Set(G.step(graph, id, 'out')), into = new Set(G.step(graph, id, 'in'));
      chart.classList.add('bundled-ring__chart--lit');
      for (const p of paths) {
        const isOut = p.link.from === id, isIn = p.link.to === id;
        p.node.classList.toggle('bundled-ring__link--out', isOut);
        p.node.classList.toggle('bundled-ring__link--in', isIn && !isOut);
        if (isOut || isIn) lines.append(p.node);
      }
      s.leaves.forEach((l, j) => {
        labels[j].classList.toggle('is-on', j === i);
        labels[j].classList.toggle('is-near', out.has(l.id) || into.has(l.id));
      });
      const names = (set) => [...set].map(graph.label).sort().join(', ') || 'nothing';
      readout.textContent = `${graph.label(id)} ${words.out}: ${names(out)}. ${cap(words.in)}: ${names(into)}.`;
    }
    const slider = G.ui.slider(stage, {
      label: `${cap(words.noun)}s around the ring`, count: s.leaves.length,
      text: (i) => s.leaves[i].label,
      onMove: (i, cursor) => {
        cursor.style.left = `${e + s.radius * Math.cos(s.leaves[i].angle)}px`;
        cursor.style.top = `${e + s.radius * Math.sin(s.leaves[i].angle)}px`;
        mark(i);
        const c = cursor.getBoundingClientRect(), box = scroll.getBoundingClientRect();
        if (document.activeElement !== cursor) return;
        scroll.scrollLeft += Math.min(0, c.left - box.left - 60) + Math.max(0, c.right - box.right + 60);
      },
    });
    root.append(readout);
    el('p', { class: 'net-help' }, root, `Solid lines: what the chosen ${words.noun} ${words.out}. Dashed: ${words.in}. Click a name, or use the arrow keys to walk the ring.`);
    table(root, `${cap(words.link)}s from folder to folder`, ['From', 'To', `${cap(words.link)}s`], s.folders.map((f) => [f.from, f.to, f.count]));
    table(root, `All ${graph.links.length} ${words.link}s`, [cap(words.noun), cap(words.out), 'Weight'], graph.links.map((l) => [graph.label(l.from), graph.label(l.to), l.value || 1]));
    // start on the busiest item, where there is something to see
    const links = (l) => graph.in(l.id).length + graph.out(l.id).length;
    slider.set(s.leaves.reduce((best, l, i) => (links(l) > links(s.leaves[best]) ? i : best), 0));
    let placed = false;
    root.destroy = G.ui.watch(scroll, (width) => {
      if (!placed) scroll.scrollLeft = e - width / 2;
      placed = true;
      const knob = Number.parseFloat(getComputedStyle(root).getPropertyValue('--bundled-ring-tension'));
      if (knob >= 0 && knob <= 1) G.ringLayout(graph, { tension: knob }).paths.forEach((p, i) => paths[i].node.setAttribute('d', p.d));
    });
    return root;
  };
})(globalThis);
