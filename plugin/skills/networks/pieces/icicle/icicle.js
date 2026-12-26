/* icicle: a hierarchy as nested bars sized by a number, three levels at a time; open one to go in.
   Needs graph-core.js and net-ui.js.
   atelierGraph.icicle({name, size?, children?}, {unit = '', label?}) -> <section> with destroy() */
(function (g_) {
  const G = g_.atelierGraph;
  // under SLIVER_PX a block is all separator and no fill, so those are folded together
  const NODES_MAX = 10000, LEVELS = 3, TEXT_PX = 17, BUTTON_PX = 24, SLIVER_PX = 4;

  G.icicleTree = (data) => {
    const root = G.hierarchy(data);
    let count = 0;
    const all = [root];
    for (; count < all.length; count++) if (all[count].children) all.push(...all[count].children);
    G.ui.ceiling('icicle', count, NODES_MAX, 'nodes', 'Show one branch at a time.');
    return { root, count };
  };
  G.share = (part, whole) => {
    const p = whole ? (100 * part) / whole : 0;
    return p > 0 && p < 1 ? 'under 1%' : `${Math.round(p)}%`;
  };

  G.icicle = (data, { unit = '', label } = {}) => {
    const { el, uid, amount } = G.ui;
    const { root: tree } = G.icicleTree(data);
    const size = (n) => amount(n.total, unit);
    const trail = (n) => (n.parent ? [...trail(n.parent), n] : [n]);
    let focus = tree;

    const root = el('section', { class: 'net icicle', 'aria-label': label || `${tree.name} by size` });
    const crumbs = el('nav', { class: 'icicle__trail', 'aria-label': 'Path' }, root);
    const pickId = uid('icicle-into'), pick = el('div', { class: 'icicle__pick' }, root);
    el('label', { for: pickId }, pick, 'Go into');
    const select = el('select', { id: pickId }, pick);
    const status = el('p', { class: 'icicle__status', role: 'status' }, root);
    const plot = el('div', { class: 'icicle__plot' }, root);
    el('p', { class: 'net-help' }, root, 'Columns are levels and height is share of the whole bar. Open a block to fill the chart with it; Escape goes back up. Blocks too small to draw are folded together.');
    const data_ = el('details', { class: 'net-data' }, root);
    el('summary', {}, data_, 'As a nested list');
    const nested = el('div', { class: 'net-data__scroll', tabindex: 0, role: 'region', 'aria-label': 'Nested list' }, data_);

    const listOf = (node, parent) => {
      const ul = el('ul', {}, parent);
      for (const child of node.children || []) {
        const li = el('li', {}, ul, `${child.name}: ${size(child)}, ${G.share(child.total, node.total)}`);
        if (child.children) listOf(child, li);
      }
    };
    const text = () => { nested.textContent = ''; if (data_.open) listOf(focus, nested); };
    data_.addEventListener('toggle', text);

    const go = (node, move) => {
      focus = node;
      draw();
      status.textContent = `${node.name}: ${size(node)}${node.parent ? `, ${G.share(node.total, node.parent.total)} of ${node.parent.name}` : ''}.`;
      if (move) (plot.querySelector('button') || select).focus();
    };

    function draw() {
      crumbs.textContent = '';
      const ol = el('ol', {}, crumbs);
      for (const n of trail(focus)) {
        const li = el('li', {}, ol);
        if (n === focus) el('span', { class: 'net-name', 'aria-current': 'location' }, li, n.name);
        else el('button', { type: 'button', class: 'icicle__crumb net-name' }, li, n.name).addEventListener('click', () => go(n, true));
      }
      select.textContent = '';
      el('option', { value: '' }, select, `${focus.name} (here)`);
      const inner = (focus.children || []).filter((c) => c.children);
      inner.forEach((c, i) => el('option', { value: i }, select, `${c.name}, ${size(c)}`));
      select.onchange = () => inner[select.value] && go(inner[select.value], false);
      select.disabled = !inner.length;

      plot.textContent = '';
      const height = plot.clientHeight || 448;
      for (const c of G.partition(focus, { levels: LEVELS, min: SLIVER_PX / height })) {
        const px = (c.to - c.from) * height;
        const open = c.node?.children && px >= BUTTON_PX;
        const cell = el(open ? 'button' : 'div', { type: open ? 'button' : undefined, class: `icicle__cell icicle__cell--${c.level}${c.merged ? ' icicle__cell--merged' : ''}` }, plot);
        cell.style.cssText = `left:${((c.level - 1) * 100) / LEVELS}%;width:${100 / LEVELS}%;top:${c.from * 100}%;height:${(c.to - c.from) * 100}%`;
        const name = c.merged ? `${c.merged.length} small items` : c.node.name;
        const total = c.merged ? c.merged.reduce((t, n) => t + n.total, 0) : c.node.total;
        cell.title = `${name}: ${amount(total, unit)}, ${G.share(total, c.parent.total)} of ${c.parent.name}`;
        if (open) cell.addEventListener('click', () => go(c.node, true));
        if (px >= TEXT_PX) {
          el('span', { class: 'icicle__name net-name' }, cell, name);
          // two lines only where both fit; the title and the nested list always have the number
          if (px >= 2 * TEXT_PX) { cell.append(' '); el('span', { class: 'icicle__size' }, cell, amount(total, unit)); }
        }
      }
      text();
    }
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && focus.parent && e.target !== select) { e.preventDefault(); go(focus.parent, true); }
    });
    draw();
    // what fits depends on the plot's height, known only once it is on the page
    let drawnAt = 448;
    const seen = new ResizeObserver(() => { if (plot.clientHeight && plot.clientHeight !== drawnAt) { drawnAt = plot.clientHeight; draw(); } });
    seen.observe(plot);
    root.destroy = () => seen.disconnect();
    return root;
  };
})(globalThis);
