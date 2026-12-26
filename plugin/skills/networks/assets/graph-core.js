/* networks core: load before any piece. Classic script; fills window.atelierGraph. No DOM.
   graph({nodes: [{id, name, group?, size?, date?}], links: [{from, to, value?}]}) */
(function (g_) {
  const G = (g_.atelierGraph = g_.atelierGraph || {});
  const NODES_MAX = 20000, LINKS_MAX = 100000;
  const K_MAX = 20, SPUR_STEPS_MAX = 100; // Yen reruns a search per step of a path, so long paths get the shortest only

  G.graph = ({ nodes, links } = {}) => {
    if (!Array.isArray(nodes) || !Array.isArray(links)) throw new TypeError('graph: expected {nodes: [], links: []}');
    if (nodes.length > NODES_MAX || links.length > LINKS_MAX) throw new RangeError(`graph: ${nodes.length} nodes and ${links.length} links; the limit is ${NODES_MAX} and ${LINKS_MAX}`);
    const byId = new Map(), out = new Map(), into = new Map(), names = new Map();
    for (const n of nodes) {
      if (typeof n.id !== 'string' || !n.id) throw new TypeError('graph: every node needs a string id');
      if (typeof n.name !== 'string' || !n.name) throw new TypeError(`graph: node "${n.id}" needs a name`);
      if (byId.has(n.id)) throw new TypeError(`graph: duplicate node id "${n.id}"`);
      byId.set(n.id, n); out.set(n.id, []); into.set(n.id, []);
      names.set(n.name, (names.get(n.name) || 0) + 1);
    }
    const seen = new Set();
    for (const l of links) {
      for (const end of [l.from, l.to]) if (!byId.has(end)) throw new TypeError(`graph: link to missing node "${end}"`);
      if (l.value !== undefined && !(Number.isFinite(l.value) && l.value > 0)) throw new TypeError(`graph: link ${l.from} to ${l.to}: value must be a positive number`);
      const key = JSON.stringify([l.from, l.to]);
      if (seen.has(key)) throw new TypeError(`graph: duplicate link ${l.from} to ${l.to}; add their values first`);
      seen.add(key);
      out.get(l.from).push(l); into.get(l.to).push(l);
    }
    const node = (id) => {
      if (!byId.has(id)) throw new RangeError(`graph: no node "${id}"`);
      return byId.get(id);
    };
    const label = (id) => {
      const { name } = node(id);
      return names.get(name) > 1 ? `${name} (${id})` : name;
    };
    const lookup = new Map(nodes.flatMap((n) => [[label(n.id).toLowerCase(), n.id]]));
    return {
      nodes, links, node, label,
      has: (id) => byId.has(id),
      out: (id) => (node(id), out.get(id)),
      in: (id) => (node(id), into.get(id)),
      /* what a person typed: a label in any case, or an id */
      find: (text) => (byId.has(text) ? text : lookup.get(String(text).trim().toLowerCase()) ?? null),
    };
  };

  /* neighbour ids going 'out' (what it depends on), 'in' (what depends on it) or 'both' */
  G.step = (g, id, dir = 'out') => {
    if (dir === 'out') return g.out(id).map((l) => l.to);
    if (dir === 'in') return g.in(id).map((l) => l.from);
    if (dir === 'both') return [...new Set([...g.out(id).map((l) => l.to), ...g.in(id).map((l) => l.from)])];
    throw new RangeError(`unknown direction "${dir}"`);
  };

  G.distances = (g, from, dir = 'out') => {
    const dist = new Map([[g.node(from).id, 0]]), queue = [from];
    for (let i = 0; i < queue.length; i++) {
      for (const next of G.step(g, queue[i], dir)) {
        if (!dist.has(next)) { dist.set(next, dist.get(queue[i]) + 1); queue.push(next); }
      }
    }
    return dist;
  };

  /* breadth first, skipping banned nodes and banned first steps */
  function shortest(g, from, to, dir, banned, bannedNext) {
    const prev = new Map([[from, null]]), queue = [from];
    for (let i = 0; i < queue.length && !prev.has(to); i++) {
      for (const next of G.step(g, queue[i], dir)) {
        if (prev.has(next) || banned.has(next) || (i === 0 && bannedNext.has(next))) continue;
        prev.set(next, queue[i]); queue.push(next);
      }
    }
    if (!prev.has(to)) return null;
    const path = [];
    for (let at = to; at !== null; at = prev.get(at)) path.push(at);
    return path.reverse();
  }

  /* the k shortest simple paths (Yen), shortest first */
  G.paths = (g, from, to, { k = 5, dir = 'out' } = {}) => {
    g.node(from); g.node(to);
    if (!Number.isInteger(k) || k < 1 || k > K_MAX) throw new RangeError(`paths: k must be 1 to ${K_MAX}`);
    const first = shortest(g, from, to, dir, new Set(), new Set());
    if (!first) return { paths: [], longOnly: false };
    if (first.length - 1 > SPUR_STEPS_MAX) return { paths: [first], longOnly: true };
    const paths = [first], candidates = new Map();
    while (paths.length < k) {
      const last = paths.at(-1);
      for (let i = 0; i < last.length - 1; i++) {
        const root = last.slice(0, i + 1);
        const bannedNext = new Set(paths.filter((p) => root.every((id, j) => p[j] === id)).map((p) => p[i + 1]));
        const spur = shortest(g, last[i], to, dir, new Set(root.slice(0, i)), bannedNext);
        if (!spur) continue;
        const path = [...root.slice(0, i), ...spur];
        const key = JSON.stringify(path);
        if (!paths.some((p) => JSON.stringify(p) === key)) candidates.set(key, path);
      }
      let best = null;
      for (const [key, p] of candidates) if (!best || p.length < best[1].length) best = [key, p];
      if (!best) break;
      candidates.delete(best[0]);
      paths.push(best[1]);
    }
    return { paths, longOnly: false };
  };

  /* strongly connected components (Tarjan, with its own stack); each comes before anything that reaches it */
  G.components = (g) => {
    const index = new Map(), low = new Map(), stack = [], on = new Set(), comps = [];
    const enter = (id) => {
      index.set(id, index.size); low.set(id, index.get(id));
      stack.push(id); on.add(id);
      return { id, next: g.out(id), i: 0 };
    };
    for (const { id: start } of g.nodes) {
      if (index.has(start)) continue;
      const work = [enter(start)];
      while (work.length) {
        const f = work.at(-1);
        if (f.i < f.next.length) {
          const to = f.next[f.i++].to;
          if (!index.has(to)) work.push(enter(to));
          else if (on.has(to)) low.set(f.id, Math.min(low.get(f.id), index.get(to)));
          continue;
        }
        work.pop();
        if (work.length) low.set(work.at(-1).id, Math.min(low.get(work.at(-1).id), low.get(f.id)));
        if (low.get(f.id) !== index.get(f.id)) continue;
        const comp = stack.splice(stack.lastIndexOf(f.id));
        for (const id of comp) on.delete(id);
        comps.push(comp);
      }
    }
    return comps;
  };

  /* components that are cycles: two or more items, or one that links to itself */
  G.cycles = (g) => G.components(g).filter((c) => c.length > 1 || g.out(c[0]).some((l) => l.to === c[0]));

  /* an order for one cycle that leaves few links pointing backwards (Eades, Lin and Smyth, 1993) */
  function unknot(g, comp) {
    const left = new Set(comp), head = [], tail = [];
    const live = (id, dir) => G.step(g, id, dir).filter((n) => n !== id && left.has(n)).length;
    const take = (list, id) => { list.push(id); left.delete(id); };
    while (left.size) {
      const sink = [...left].find((id) => !live(id, 'out'));
      if (sink !== undefined) { take(tail, sink); continue; }
      let best, score = -Infinity;
      for (const id of left) {
        const into = live(id, 'in'), s = into ? live(id, 'out') - into : Infinity;
        if (s > score) { best = id; score = s; }
      }
      take(head, best);
    }
    return [...head, ...tail.reverse()];
  }

  /* top-down layers where dependencies point downward. `up` holds the links that cannot:
     the ones this heuristic picks to open each cycle (few, not provably fewest). */
  G.layers = (g) => {
    const comps = G.components(g);
    const rank = new Map(), cycles = [];
    for (const c of comps) {
      const cycle = c.length > 1 || g.out(c[0]).some((l) => l.to === c[0]);
      if (cycle) cycles.push(c);
      (c.length > 1 ? unknot(g, c) : c).forEach((id) => rank.set(id, rank.size));
    }
    const comp = new Map(comps.flatMap((c, i) => c.map((id) => [id, i])));
    const up = g.links.filter((l) => comp.get(l.from) === comp.get(l.to) && rank.get(l.to) <= rank.get(l.from));
    const skip = new Set(up), height = new Map();
    /* rank order is dependency order once `up` is set aside: walk it from the bottom */
    const sorted = [...rank.keys()].sort((a, b) => comp.get(a) - comp.get(b) || rank.get(b) - rank.get(a));
    let top = 0;
    for (const id of sorted) {
      let h = 0;
      for (const l of g.out(id)) if (!skip.has(l)) h = Math.max(h, height.get(l.to) + 1);
      height.set(id, h);
      top = Math.max(top, h);
    }
    const layers = Array.from({ length: g.nodes.length ? top + 1 : 0 }, () => []);
    for (const { id } of g.nodes) layers[top - height.get(id)].push(id);
    return { layers, up, cycles };
  };

  /* barycentre ordering, a fixed number of sweeps down then up */
  G.untangle = (g, layers, sweeps = 4) => {
    const rows = layers.map((l) => [...l]);
    const where = new Map();
    const place = (row) => row.forEach((id, i) => where.set(id, (i + 0.5) / row.length));
    rows.forEach(place);
    for (let s = 0; s < sweeps; s++) {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[s % 2 ? rows.length - 1 - i : i];
        const dir = s % 2 ? 'out' : 'in';
        const mean = new Map(row.map((id) => {
          const near = G.step(g, id, dir);
          return [id, near.length ? near.reduce((t, n) => t + where.get(n), 0) / near.length : where.get(id)];
        }));
        row.sort((a, b) => mean.get(a) - mean.get(b));
        place(row);
      }
    }
    return rows;
  };

  const degree = (g, id) => g.in(id).length + g.out(id).length;

  /* reverse Cuthill-McKee over the links taken both ways: keeps linked items near the diagonal */
  function rcm(g) {
    const byDegree = (a, b) => degree(g, a) - degree(g, b);
    const seen = new Set(), order = [];
    for (const start of g.nodes.map((n) => n.id).sort(byDegree)) {
      if (seen.has(start)) continue;
      seen.add(start);
      order.push(start);
      for (let i = order.length - 1; i < order.length; i++) {
        for (const next of G.step(g, order[i], 'both').filter((n) => !seen.has(n)).sort(byDegree)) { seen.add(next); order.push(next); }
      }
    }
    return order.reverse();
  }

  G.order = (g, by) => {
    const ids = g.nodes.map((n) => n.id);
    const name = (a, b) => g.node(a).name.localeCompare(g.node(b).name, 'en');
    if (by === 'name') return ids.sort(name);
    if (by === 'degree') return ids.sort((a, b) => degree(g, b) - degree(g, a) || name(a, b));
    if (by === 'cluster') return rcm(g);
    if (by === 'group') {
      const groups = [...new Set(g.nodes.map((n) => n.group))];
      const at = (id) => groups.indexOf(g.node(id).group);
      return ids.sort((a, b) => at(a) - at(b) || degree(g, b) - degree(g, a) || name(a, b));
    }
    throw new RangeError(`unknown order "${by}"`);
  };

  /* breadth first to `depth`: ring d holds what is d links from `id`, kept together under the item that reached it */
  G.rings = (g, id, { depth = 2, dir = 'out' } = {}) => {
    const rings = [[{ id: g.node(id).id, parent: null }]], seen = new Set([id]);
    const by = (a, b) => (g.node(a).group || '').localeCompare(g.node(b).group || '', 'en') || g.label(a).localeCompare(g.label(b), 'en');
    for (let d = 1; d <= depth; d++) {
      const ring = [];
      for (const { id: parent } of rings[d - 1]) {
        for (const next of G.step(g, parent, dir).sort(by)) if (!seen.has(next)) { seen.add(next); ring.push({ id: next, parent }); }
      }
      rings.push(ring);
    }
    return rings;
  };

  /* longest path from any source, so every link goes to a higher rank. A cycle has no such rank and throws */
  G.ranks = (g) => {
    const rank = new Map(g.nodes.map((n) => [n.id, 0]));
    const waiting = new Map(g.nodes.map((n) => [n.id, g.in(n.id).length]));
    const queue = [...rank.keys()].filter((id) => !waiting.get(id));
    for (let i = 0; i < queue.length; i++) {
      for (const { to } of g.out(queue[i])) {
        rank.set(to, Math.max(rank.get(to), rank.get(queue[i]) + 1));
        waiting.set(to, waiting.get(to) - 1);
        if (!waiting.get(to)) queue.push(to);
      }
    }
    if (queue.length < g.nodes.length) throw new TypeError(`ranks: there is a cycle through ${G.cycles(g)[0].map(g.label).join(', ')}`);
    return rank;
  };

  const TREE_DEPTH_MAX = 100;
  /* {name, size?, children?} to the same shape with `total` and `parent` on every node. Leaves need a size */
  G.hierarchy = (data) => {
    const seen = new Set();
    let count = 0;
    const build = (node, parent, depth) => {
      if (!node || typeof node.name !== 'string' || !node.name) throw new TypeError(`hierarchy: every node needs a name (under "${parent?.name ?? 'the root'}")`);
      if (seen.has(node)) throw new TypeError(`hierarchy: "${node.name}" appears twice`);
      if (depth > TREE_DEPTH_MAX || ++count > NODES_MAX) throw new RangeError(`hierarchy: more than ${TREE_DEPTH_MAX} levels or ${NODES_MAX} nodes`);
      seen.add(node);
      const made = { name: node.name, parent, total: 0 };
      if (node.children?.length) {
        const names = new Set();
        made.children = node.children.map((child) => {
          const kid = build(child, made, depth + 1);
          if (names.has(kid.name)) throw new TypeError(`hierarchy: "${node.name}" has two children called "${kid.name}"`);
          names.add(kid.name);
          made.total += kid.total;
          return kid;
        }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'en'));
      } else {
        if (!(Number.isFinite(node.size) && node.size >= 0)) throw new TypeError(`hierarchy: leaf "${node.name}" needs a size of zero or more`);
        made.total = node.size;
      }
      return made;
    };
    return build(data, null, 0);
  };

  /* shares of `root` for `levels` levels below it, as from..to in 0..1. Children narrower than `min`
     are folded into one cell with `merged`, listing them */
  G.partition = (root, { levels = 3, min = 0 } = {}) => {
    const cells = [];
    const split = (parent, from, level) => {
      if (level > levels || !parent.children) return;
      const small = [];
      let at = from;
      const cell = (width, extra) => { cells.push({ from: at, to: at + width, level, parent, ...extra }); at += width; };
      for (const node of parent.children) {
        const width = node.total / root.total;
        if (!width) continue;
        if (width < min) { small.push(node); continue; }
        const start = at;
        cell(width, { node });
        split(node, start, level + 1);
      }
      if (small.length > 1) cell(small.reduce((t, n) => t + n.total, 0) / root.total, { merged: small });
    };
    if (root.total) split(root, 0, 1);
    return cells;
  };

  /* from leaf to leaf through their lowest common ancestor, as joined paths; '' is the root */
  G.treeRoute = (a, b) => {
    let same = 0;
    while (same < a.length - 1 && same < b.length - 1 && a[same] === b[same]) same++;
    const route = [];
    for (let n = a.length; n >= same; n--) route.push(a.slice(0, n).join('/'));
    for (let n = same + 1; n <= b.length; n++) route.push(b.slice(0, n).join('/'));
    return route;
  };

  /* pull control points towards the straight line between the ends: 1 keeps them, 0 is straight (Holten, 2006) */
  G.straighten = (points, tension) => {
    const [x0, y0] = points[0], [x1, y1] = points.at(-1), n = points.length - 1;
    return points.map(([x, y], i) => [tension * x + (1 - tension) * (x0 + ((x1 - x0) * i) / n), tension * y + (1 - tension) * (y0 + ((y1 - y0) * i) / n)]);
  };

  /* who only links out, who is only linked to, who does both */
  G.roles = (g) => {
    const roles = { source: [], both: [], sink: [], alone: [] };
    for (const { id } of g.nodes) {
      const out = g.out(id).length, into = g.in(id).length;
      roles[out && into ? 'both' : out ? 'source' : into ? 'sink' : 'alone'].push(id);
    }
    return roles;
  };

  /* one node per group, for data over a piece's ceiling; link values add up */
  G.collapse = ({ nodes, links }) => {
    const groups = new Map(), of = new Map(), sums = new Map();
    for (const n of nodes) {
      if (!n.group) throw new TypeError(`collapse: node "${n.id}" has no group`);
      of.set(n.id, n.group);
      groups.set(n.group, (groups.get(n.group) || 0) + 1);
    }
    for (const l of links) {
      const from = of.get(l.from), to = of.get(l.to);
      if (from === undefined || to === undefined) throw new TypeError(`collapse: link to missing node "${from === undefined ? l.from : l.to}"`);
      if (from === to) continue;
      const key = JSON.stringify([from, to]);
      sums.set(key, { from, to, value: (sums.get(key)?.value || 0) + (l.value || 1) });
    }
    return { nodes: [...groups].map(([name, size]) => ({ id: name, name, group: name, size })), links: [...sums.values()] };
  };
})(globalThis);
