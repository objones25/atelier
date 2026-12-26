/* arc-diagram: items down one line, links as arcs beside them. Right of the names a link goes down
   the list, left of them it comes back up. Needs graph-core.js and net-ui.js.
   atelierGraph.arcDiagram(data, {order = 'data', verbs?, unit?}) -> <section> */
(function (g_) {
  const G = g_.atelierGraph;
  const ITEMS_MAX = 150, ROW = 24; // px, matches .arc-diagram__name
  const ORDERS = [['data', 'as given'], ['group', 'group, then links'], ['degree', 'number of links'], ['name', 'name']];

  /* rows and arcs: from and to are row numbers */
  G.arcs = (graph, order = 'data') => {
    G.ui.ceiling('arc-diagram', graph.nodes.length, ITEMS_MAX, 'items', 'Pass atelierGraph.collapse(data) to show one row per group.');
    const ids = order === 'data' ? graph.nodes.map((n) => n.id) : G.order(graph, order);
    const at = new Map(ids.map((id, i) => [id, i]));
    const arcs = graph.links.filter((l) => l.from !== l.to).map((link) => ({ from: at.get(link.from), to: at.get(link.to), back: at.get(link.to) < at.get(link.from), link }));
    return { ids, arcs };
  };

  G.arcDiagram = (data, { order = 'data', verbs, unit } = {}) => {
    const { el, svg, uid, cap, table } = G.ui;
    const graph = G.ui.graph(data), words = G.ui.verbs(verbs);
    let s = G.arcs(graph, order), pinned = null;

    const root = el('section', { class: 'net arc-diagram', 'aria-label': `Arc diagram of ${words.noun}s` });
    const bar = el('div', { class: 'arc-diagram__bar' }, root);
    const sid = uid('arc-diagram-order');
    el('label', { for: sid }, bar, 'Order by');
    const select = el('select', { id: sid }, bar);
    for (const [value, text] of ORDERS) el('option', { value }, select, text);
    select.value = order;
    const finding = el('p', { class: 'arc-diagram__finding', role: 'status' }, root);
    const scroll = el('div', { class: 'arc-diagram__scroll' }, root);
    const body = el('div', { class: 'arc-diagram__body' }, scroll);
    const side = (name) => svg('svg', { class: `arc-diagram__arcs arc-diagram__arcs--${name}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, body);
    const back = side('back');
    const list = el('ol', { class: 'arc-diagram__names' }, body);
    const forward = side('forward');
    el('p', { class: 'net-help' }, root, `Arcs on the right: a ${words.noun} ${words.out} one below it. Dashed arcs on the left go back up the list. Arrow keys move between names, Enter keeps one raised.`);
    table(root, `All ${graph.links.length} ${words.link}s`, [cap(words.noun), cap(words.out), unit ? cap(unit) : 'Weight'], graph.links.map((l) => [graph.label(l.from), graph.label(l.to), l.value || 1]));

    let paths = [], names = [], tab = 0;
    function light(row) {
      body.classList.toggle('arc-diagram__body--lit', row !== null);
      const near = new Set();
      for (const p of paths) {
        const on = row !== null && (p.from === row || p.to === row);
        p.node.classList.toggle('is-on', on);
        if (on) near.add(p.from).add(p.to);
      }
      names.forEach((b, i) => b.classList.toggle('is-near', near.has(i) && i !== row));
    }
    function draw() {
      list.textContent = back.textContent = forward.textContent = '';
      const n = s.ids.length, span = s.arcs.reduce((m, a) => Math.max(m, Math.abs(a.to - a.from)), 1);
      const max = graph.links.reduce((m, l) => Math.max(m, l.value || 1), 1);
      for (const half of [back, forward]) { half.setAttribute('viewBox', `0 0 100 ${n * ROW}`); half.style.height = `${n * ROW}px`; }
      names = s.ids.map((id, i) => {
        const b = el('button', { type: 'button', class: 'arc-diagram__name net-name', tabindex: i === 0 ? 0 : -1, 'aria-pressed': 'false' }, el('li', {}, list), graph.label(id));
        const note = el('span', { class: 'net-sr', id: uid('arc-diagram-near') }, b.parentElement);
        const say = (dir) => G.step(graph, id, dir).map(graph.label).join(', ') || 'nothing';
        note.textContent = `${cap(words.out)}: ${say('out')}. ${cap(words.in)}: ${say('in')}.`;
        b.setAttribute('aria-describedby', note.id);
        return b;
      });
      tab = 0;
      paths = s.arcs.map((a) => {
        const y1 = a.from * ROW + ROW / 2, y2 = a.to * ROW + ROW / 2;
        // a cubic with both handles this far out reaches three quarters of it
        const reach = (133 * Math.abs(a.to - a.from)) / span;
        const x = a.back ? 100 : 0, far = a.back ? 100 - reach : reach;
        const node = svg('path', { d: `M${x} ${y1}C${far} ${y1} ${far} ${y2} ${x} ${y2}`, class: 'arc-diagram__arc', 'vector-effect': 'non-scaling-stroke' }, a.back ? back : forward);
        node.style.strokeWidth = `${1 + (2 * ((a.link.value || 1) - 1)) / Math.max(1, max - 1)}px`;
        return { node, from: a.from, to: a.to };
      });
      const up = s.arcs.filter((a) => a.back).length;
      finding.textContent = up ? `${up} of ${s.arcs.length} ${words.link}s go back up this list.` : `All ${s.arcs.length} ${words.link}s go down this list.`;
      pinned = null;
      light(null);
    }

    const rowOf = (e) => names.indexOf(e.target.closest?.('.arc-diagram__name'));
    const move = (i) => {
      const b = names[i];
      if (!b) return;
      names[tab].tabIndex = -1;
      b.tabIndex = 0;
      tab = i;
      b.focus();
    };
    list.addEventListener('keydown', (e) => {
      const i = rowOf(e);
      if (i < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: names.length - 1 }[e.key];
      if (e.key === 'Escape') { names[pinned]?.setAttribute('aria-pressed', 'false'); pinned = null; light(i); }
      else if (to !== undefined) move(to);
      else return;
      e.preventDefault();
    });
    list.addEventListener('click', (e) => {
      const i = rowOf(e);
      if (i < 0) return;
      move(i);
      names[pinned]?.setAttribute('aria-pressed', 'false');
      pinned = pinned === i ? null : i;
      names[pinned]?.setAttribute('aria-pressed', 'true');
      light(pinned ?? i);
    });
    list.addEventListener('focusin', (e) => { const i = rowOf(e); if (i >= 0) light(i); });
    list.addEventListener('pointerover', (e) => { const i = rowOf(e); if (i >= 0) light(i); });
    list.addEventListener('pointerleave', () => light(pinned));
    list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) light(pinned); });
    select.addEventListener('change', () => { s = G.arcs(graph, select.value); draw(); });
    draw();
    return root;
  };
})(globalThis);
