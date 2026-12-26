/* ego-rings: one item in the middle, what is one link away on the first ring, two on the second.
   Needs graph-core.js and net-ui.js.
   atelierGraph.egoRings(data, {id?, depth = 2, dir = 'out', verbs?}) -> <section> */
(function (g_) {
  const G = g_.atelierGraph;
  const DRAWN_MAX = 150, DEPTH_MAX = 3, LINE = 13.5, CHAR = 7.3, ADD = 24;

  /* who is drawn, on which ring and at what angle */
  G.egoLayout = (graph, id, { depth = 2, dir = 'out' } = {}) => {
    if (!Number.isInteger(depth) || depth < 1 || depth > DEPTH_MAX) throw new RangeError(`ego-rings: depth must be 1 to ${DEPTH_MAX}`);
    const rings = G.rings(graph, id, { depth, dir });
    const items = [{ key: id, id, ring: 0, label: graph.label(id), angle: 0, kids: [] }];
    const holder = new Map([[id, items[0]]]);
    let left = DRAWN_MAX - 1;
    rings.slice(1).forEach((ring, i) => {
      const d = i + 1;
      // keep a few places for each ring still to come
      const room = Math.max(1, left - rings.slice(d + 1).filter((r) => r.length).length * 12);
      let shown = ring, folded = [];
      if (ring.length > room) {
        const groups = new Set(ring.map((r) => graph.node(r.id).group));
        const slots = groups.size < room ? groups.size : 1;
        shown = ring.slice(0, room - slots);
        const rest = ring.slice(shown.length);
        const by = new Map();
        for (const r of rest) {
          const group = slots > 1 ? graph.node(r.id).group : undefined;
          if (!by.has(group)) by.set(group, []);
          by.get(group).push(r);
        }
        folded = [...by].map(([group, list]) => ({ key: `+${d} ${group}`, ring: d, more: list.map((r) => r.id), label: `+${list.length} more${group ? ` in ${group}` : ''}`, parent: list[0].parent, kids: [] }));
      }
      const made = [...shown.map((r) => ({ key: r.id, id: r.id, ring: d, parent: r.parent, label: graph.label(r.id), kids: [] })), ...folded];
      for (const item of made) {
        for (const one of item.more || [item.id]) holder.set(one, item);
        item.from = holder.get(item.parent);
        item.from.kids.push(item);
        items.push(item);
      }
      left -= made.length;
    });
    // each item gets a slice of the circle as wide as the number of ends under it
    const weigh = (item) => (item.weight = Math.max(1, item.kids.reduce((t, k) => t + weigh(k), 0)));
    const total = weigh(items[0]);
    const place = (item, from) => {
      for (const kid of item.kids) {
        kid.angle = ((from + kid.weight / 2) / total) * 2 * Math.PI - Math.PI / 2;
        place(kid, from);
        from += kid.weight;
      }
    };
    place(items[0], 0);
    const longest = Math.max(...items.map((x) => x.label.length));
    const radius = [0];
    for (let d = 1; d <= depth; d++) {
      const angles = items.filter((x) => x.ring === d).map((x) => x.angle).sort((a, b) => a - b);
      const gap = angles.reduce((m, a, i) => Math.min(m, i ? a - angles[i - 1] : a + 2 * Math.PI - angles.at(-1)), 2 * Math.PI);
      radius.push(Math.ceil(Math.max(d === 1 ? 90 : radius[d - 1] + longest * CHAR + ADD, LINE / gap)));
    }
    return { items, radius, rings, extent: radius.at(-1) + Math.ceil(longest * CHAR) + 16 };
  };

  G.egoRings = (data, { id, depth = 2, dir = 'out', verbs } = {}) => {
    const { el, svg, uid, cap, picker } = G.ui;
    const graph = G.ui.graph(data), words = G.ui.verbs(verbs);
    if (!graph.nodes.length) throw new RangeError('ego-rings: the graph has no nodes');
    let centre = id === undefined ? graph.nodes[0].id : graph.node(id).id;
    let layout, current;

    const root = el('section', { class: 'net ego-rings', 'aria-label': `Rings around one ${words.noun}` });
    const bar = el('div', { class: 'ego-rings__bar' }, root);
    const input = picker(graph, { label: `Centre ${words.noun}`, parent: bar, onPick: (found, typed) => (found ? recentre(found) : (status.textContent = `No ${words.noun} called “${typed}”.`)) });
    const choose = (label, options, value, set) => {
      const sid = uid('ego-rings'), box = el('div', { class: 'net-pick' }, bar);
      el('label', { for: sid }, box, label);
      const select = el('select', { id: sid }, box);
      for (const [v, text] of options) el('option', { value: v }, select, text);
      select.value = value;
      select.addEventListener('change', () => { set(select.value); draw(); });
      return select;
    };
    const depthPick = choose('Rings', [[1, '1'], [2, '2'], [3, '3']], depth, (v) => { depth = Number(v); });
    choose('Direction', [['out', cap(words.out)], ['in', cap(words.in)], ['both', 'both ways']], dir, (v) => { dir = v; });
    const status = el('p', { class: 'ego-rings__status', role: 'status' }, root);
    const scroll = el('div', { class: 'net-scroll ego-rings__scroll', tabindex: 0, role: 'region', 'aria-label': 'Rings, scrollable' }, root);
    const stage = el('div', { class: 'ego-rings__stage' }, scroll);
    // data-qa-overlap: labels are turned along their spoke, so their boxes cross; the layout test keeps the ink a line apart
    const chart = svg('svg', { class: 'ego-rings__chart', 'aria-hidden': 'true', 'data-qa-overlap': '' }, stage);
    const guides = svg('g', {}, chart), lines = svg('g', {}, chart), marks = svg('g', {}, chart);
    const cursor = el('button', { type: 'button', class: 'net-cursor ego-rings__cursor' }, stage);
    el('p', { class: 'net-help' }, root, `Ring number is the number of links from the centre; a spoke shows one shortest way there. Click a name, or move with the arrow keys and press Enter, to centre on it. Plus and minus change the rings.`);
    const data_ = el('details', { class: 'net-data' }, root);
    el('summary', {}, data_, 'Each ring as a list');
    const lists = el('div', {}, data_);
    const drawn = new Map();

    const xy = (item) => (item.ring ? [layout.radius[item.ring] * Math.cos(item.angle), layout.radius[item.ring] * Math.sin(item.angle)] : [0, 0]);
    const say = (item) => (item.ring === 0 ? `${item.label}, the centre` : `${item.label}, ring ${item.ring}, from ${item.from.label}`);
    function point(item) {
      current = item;
      const [x, y] = xy(item);
      cursor.style.left = `${layout.extent + x}px`;
      cursor.style.top = `${layout.extent + y}px`;
      cursor.setAttribute('aria-label', say(item));
      for (const [key, node] of drawn) node.classList.toggle('is-on', key === item.key);
    }
    function move(item) {
      if (!item) return;
      point(item);
      status.textContent = say(item);
      const c = cursor.getBoundingClientRect(), s = scroll.getBoundingClientRect();
      scroll.scrollLeft += Math.min(0, c.left - s.left) + Math.max(0, c.right - s.right);
      scroll.scrollTop += Math.min(0, c.top - s.top) + Math.max(0, c.bottom - s.bottom);
    }
    const open = (item) => {
      if (item.id && item.id !== centre) recentre(item.id);
      else if (item.more) { data_.open = true; data_.querySelector('summary').focus(); }
    };

    function draw() {
      layout = G.egoLayout(graph, centre, { depth, dir });
      const e = layout.extent;
      Object.entries({ viewBox: `${-e} ${-e} ${2 * e} ${2 * e}`, width: 2 * e, height: 2 * e }).forEach(([k, v]) => chart.setAttribute(k, v));
      guides.textContent = lines.textContent = '';
      for (let d = 1; d <= depth; d++) svg('circle', { r: layout.radius[d], class: 'ego-rings__guide' }, guides);
      const keep = new Set();
      for (const item of layout.items) {
        keep.add(item.key);
        const [x, y] = xy(item);
        if (item.from) { const [px, py] = xy(item.from); svg('line', { x1: px, y1: py, x2: x, y2: y, class: 'ego-rings__link' }, lines); }
        let node = drawn.get(item.key);
        if (!node) {
          node = svg('g', { class: 'ego-rings__item' }, marks);
          svg('circle', {}, node);
          svg('text', {}, node);
          drawn.set(item.key, node);
          node.addEventListener('click', () => { const now = layout.items.find((x2) => x2.key === item.key); move(now); open(now); });
        }
        node.classList.toggle('ego-rings__item--centre', !item.ring);
        node.style.transform = `translate(${x}px, ${y}px)`;
        node.firstChild.setAttribute('r', item.ring ? 3 : 5);
        const deg = ((item.angle || 0) * 180) / Math.PI, flip = deg > 90;
        const text = node.lastChild;
        text.textContent = item.label;
        Object.entries(item.ring
          ? { x: flip ? -8 : 8, y: 4, 'text-anchor': flip ? 'end' : 'start', transform: `rotate(${flip ? deg - 180 : deg})` }
          : { x: 0, y: 22, 'text-anchor': 'middle', transform: '' }).forEach(([k, v]) => text.setAttribute(k, v));
      }
      for (const [key, node] of drawn) if (!keep.has(key)) { node.remove(); drawn.delete(key); }

      lists.textContent = '';
      layout.rings.slice(1).forEach((ring, i) => {
        el('h4', {}, lists, `Ring ${i + 1} (${ring.length})`);
        if (!ring.length) return el('p', { class: 'net-quiet' }, lists, 'Nothing.');
        const list = el('ul', {}, lists);
        for (const r of ring) {
          const li = el('li', {}, list);
          el('span', { class: 'net-name' }, li, graph.label(r.id));
          if (i) li.append(` from ${graph.label(r.parent)}`);
        }
      });
      input.value = graph.label(centre);
      depthPick.value = depth;
      status.textContent = `${graph.label(centre)}: ${layout.rings.slice(1).map((r, i) => `${r.length} on ring ${i + 1}`).join(', ')}.`;
      point(layout.items[0]);
      // centre the middle in the scroll box
      scroll.scrollLeft = e - scroll.clientWidth / 2;
      scroll.scrollTop = e - scroll.clientHeight / 2;
    }
    function recentre(next) {
      centre = next;
      draw();
      root.dispatchEvent(new CustomEvent('ego-rings:select', { bubbles: true, detail: { id: next } }));
    }

    cursor.addEventListener('click', () => open(current));
    cursor.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '+' || e.key === '=' || e.key === '-') {
        e.preventDefault();
        depth = Math.max(1, Math.min(DEPTH_MAX, depth + (e.key === '-' ? -1 : 1)));
        return draw();
      }
      const ring = layout.items.filter((x) => x.ring === current.ring).sort((a, b) => a.angle - b.angle);
      const at = ring.indexOf(current), n = ring.length;
      const to = {
        ArrowRight: () => ring[(at + 1) % n], ArrowLeft: () => ring[(at + n - 1) % n],
        ArrowDown: () => current.kids[0], ArrowUp: () => current.from, Home: () => layout.items[0],
      }[e.key];
      if (!to) return;
      e.preventDefault();
      move(to());
    });
    let watch = G.ui.watch(scroll, () => { scroll.scrollLeft = layout.extent - scroll.clientWidth / 2; scroll.scrollTop = layout.extent - scroll.clientHeight / 2; });
    draw();
    root.destroy = () => watch();
    return root;
  };
})(globalThis);
