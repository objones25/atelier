// Run: node --test plugin/skills/networks/test/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../assets/graph-core.js');
const G = globalThis.atelierGraph;

let seed = 11;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const int = (n) => Math.floor(rnd() * n);
/* a random directed graph on 1..max nodes */
function random(max = 9) {
  const n = 1 + int(max), p = rnd() * 0.5;
  const nodes = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, name: `n${i}` }));
  const links = [];
  for (const a of nodes) for (const b of nodes) if (rnd() < p && (a !== b || rnd() < 0.1)) links.push({ from: a.id, to: b.id });
  return G.graph({ nodes, links });
}
const each = (fn, runs = 400, max) => { for (let run = 0; run < runs; run++) fn(random(max), run); };
const has = (g, a, b) => g.out(a).some((l) => l.to === b);
const of = (ids, pairs) => G.graph({ nodes: ids.split(' ').map((id) => ({ id, name: id })), links: pairs.split(' ').filter(Boolean).map((p) => ({ from: p[0], to: p[1] })) });
/* every simple path, by exhaustion */
function allPaths(g, from, to) {
  const out = [], walk = (path) => {
    const at = path.at(-1);
    if (at === to) return out.push(path);
    for (const l of g.out(at)) if (!path.includes(l.to)) walk([...path, l.to]);
  };
  walk([from]);
  return out;
}

test('bad data is refused', () => {
  const n = [{ id: 'a', name: 'A' }];
  assert.throws(() => G.graph({ nodes: [...n, ...n], links: [] }), /duplicate node id "a"/);
  assert.throws(() => G.graph({ nodes: n, links: [{ from: 'a', to: 'zz' }] }), /missing node "zz"/);
  assert.throws(() => G.graph({ nodes: n, links: [{ from: 'zz', to: 'a' }] }), /missing node "zz"/);
  assert.throws(() => G.graph({ nodes: [{ id: 'a' }], links: [] }), /name/);
  assert.throws(() => G.graph({ nodes: n }), TypeError);
  assert.throws(() => G.graph({ nodes: n, links: [{ from: 'a', to: 'a', value: 0 }] }), /value/);
  assert.throws(() => G.graph({ nodes: n, links: [{ from: 'a', to: 'a' }, { from: 'a', to: 'a' }] }), /duplicate link/);
});

test('neighbours in and out mirror each other', () => each((g) => {
  let out = 0, into = 0;
  for (const { id } of g.nodes) {
    for (const l of g.out(id)) assert.ok(g.in(l.to).includes(l));
    out += g.out(id).length; into += g.in(id).length;
  }
  assert.equal(out, g.links.length);
  assert.equal(into, g.links.length);
}));

test('find takes an id or a name; repeated names get the id in their label', () => {
  const g = G.graph({ nodes: [{ id: 'a/index', name: 'index' }, { id: 'b/index', name: 'index' }, { id: 'c', name: 'Cart' }], links: [] });
  assert.equal(g.label('a/index'), 'index (a/index)');
  assert.equal(g.find('index (b/index)'), 'b/index');
  assert.equal(g.find('cart'), 'c');
  assert.equal(g.find('index'), null);
  assert.throws(() => g.node('nope'), /no node/);
});

test('k shortest paths are real, simple, in length order, and match exhaustion', () => each((g) => {
  const from = g.nodes[int(g.nodes.length)].id, to = g.nodes[int(g.nodes.length)].id, k = 1 + int(6);
  const { paths } = G.paths(g, from, to, { k });
  const truth = allPaths(g, from, to).map((p) => p.length).sort((a, b) => a - b);
  assert.deepEqual(paths.map((p) => p.length), truth.slice(0, k));
  assert.equal(new Set(paths.map(String)).size, paths.length);
  for (const p of paths) {
    assert.equal(p[0], from); assert.equal(p.at(-1), to);
    assert.equal(new Set(p).size, p.length);
    for (let i = 1; i < p.length; i++) assert.ok(has(g, p[i - 1], p[i]));
  }
  const d = G.distances(g, from).get(to);
  if (paths.length) assert.equal(paths[0].length - 1, d); else assert.equal(d, undefined);
}, 600, 7));

test('paths can ignore direction, and k and length are capped', () => {
  const g = of('a b c', 'ab cb');
  assert.deepEqual(G.paths(g, 'a', 'c').paths, []);
  assert.deepEqual(G.paths(g, 'a', 'c', { dir: 'both' }).paths, [['a', 'b', 'c']]);
  assert.throws(() => G.paths(g, 'a', 'c', { k: 21 }), RangeError);
  const nodes = Array.from({ length: 200 }, (_, i) => ({ id: `${i}`, name: `${i}` }));
  const chain = G.graph({ nodes, links: nodes.slice(1).map((n, i) => ({ from: `${i}`, to: n.id })) });
  const long = G.paths(chain, '0', '199', { k: 5 });
  assert.equal(long.paths.length, 1);
  assert.equal(long.longOnly, true);
});

test('components partition the nodes, and two share one exactly when each reaches the other', () => each((g) => {
  const comps = G.components(g);
  assert.deepEqual(comps.flat().sort(), g.nodes.map((n) => n.id).sort());
  const of_ = new Map(comps.flatMap((c, i) => c.map((id) => [id, i])));
  const reach = new Map(g.nodes.map((n) => [n.id, G.distances(g, n.id)]));
  for (const a of of_.keys()) for (const b of of_.keys()) assert.equal(of_.get(a) === of_.get(b), reach.get(a).has(b) && reach.get(b).has(a));
}));

test('a long chain does not overflow the stack', () => {
  const nodes = Array.from({ length: 20000 }, (_, i) => ({ id: `${i}`, name: `${i}` }));
  const g = G.graph({ nodes, links: nodes.slice(1).map((n, i) => ({ from: `${i}`, to: n.id })) });
  assert.equal(G.components(g).length, 20000);
  assert.equal(G.layers(g).layers.length, 20000);
});

test('layering puts every link downward except the reported ones, which all sit in cycles', () => each((g) => {
  const { layers, up, cycles } = G.layers(g);
  assert.deepEqual(layers.flat().sort(), g.nodes.map((n) => n.id).sort());
  const at = new Map(layers.flatMap((l, i) => l.map((id) => [id, i])));
  for (const l of g.links) {
    if (!up.includes(l)) assert.ok(at.get(l.to) > at.get(l.from), `${l.from}>${l.to} should point down`);
    else assert.ok(l.from === l.to || cycles.some((c) => c.includes(l.from) && c.includes(l.to)), 'upward link outside a cycle');
  }
  if (!cycles.length) assert.equal(up.length, 0);
  for (const c of cycles) assert.ok(up.some((l) => c.includes(l.from) && c.includes(l.to)), 'a cycle with no link reported');
}));

test('one link closes a ring, and one link is reported for it', () => {
  const { layers, up } = G.layers(of('a b c d', 'ab bc ca cd'));
  assert.equal(up.length, 1);
  assert.equal(layers.length, 4);
});

test('reverse Cuthill-McKee is a permutation and keeps a shuffled chain adjacent', () => {
  each((g) => assert.deepEqual(G.order(g, 'cluster').sort(), g.nodes.map((n) => n.id).sort()), 100);
  const ids = G.order(of('a b c d e', 'ca ae eb bd'), 'cluster').join('');
  assert.ok(ids === 'caebd' || ids === 'dbeac', ids);
});

test('the other orders: name, degree, group', () => {
  const g = G.graph({ nodes: [{ id: 'b', name: 'b', group: 'x' }, { id: 'a', name: 'a', group: 'y' }, { id: 'c', name: 'c', group: 'x' }], links: [{ from: 'a', to: 'c' }, { from: 'b', to: 'c' }] });
  assert.deepEqual(G.order(g, 'name'), ['a', 'b', 'c']);
  assert.deepEqual(G.order(g, 'degree'), ['c', 'a', 'b']);
  assert.deepEqual(G.order(g, 'group'), ['c', 'b', 'a']); // groups in data order, busiest first: c has two links, b one
  assert.throws(() => G.order(g, 'random'), /unknown order/);
});

test('collapse folds nodes into their groups and sums the links between them', () => {
  const data = { nodes: [{ id: '1', name: '1', group: 'ui' }, { id: '2', name: '2', group: 'ui' }, { id: '3', name: '3', group: 'db' }], links: [{ from: '1', to: '3', value: 2 }, { from: '2', to: '3' }, { from: '1', to: '2' }] };
  assert.deepEqual(G.collapse(data), { nodes: [{ id: 'ui', name: 'ui', group: 'ui', size: 2 }, { id: 'db', name: 'db', group: 'db', size: 1 }], links: [{ from: 'ui', to: 'db', value: 3 }] });
  assert.throws(() => G.collapse({ nodes: [{ id: '1', name: '1' }], links: [] }), /group/);
});

/* wave 2: rings, ranks, hierarchy, partition, tree routes, straightening, hive roles */

test('rings hold exactly the items at each distance, grouped under the parent that reached them', () => each((g) => {
  const id = g.nodes[int(g.nodes.length)].id, depth = 1 + int(3), dir = ['out', 'in', 'both'][int(3)];
  const rings = G.rings(g, id, { depth, dir }), dist = G.distances(g, id, dir);
  assert.equal(rings.length, depth + 1);
  rings.forEach((ring, d) => {
    assert.deepEqual(ring.map((r) => r.id).sort(), [...dist].filter(([, x]) => x === d).map(([k]) => k).sort());
    if (!d) return;
    const above = rings[d - 1].map((r) => r.id);
    const parents = ring.map((r) => above.indexOf(r.parent));
    for (const r of ring) assert.ok(G.step(g, r.parent, dir).includes(r.id));
    assert.deepEqual(parents, [...parents].sort((a, b) => a - b)); // siblings stay together, in parent order
  });
}));

/* a random DAG: links only from a lower to a higher number */
function dag(max = 9) {
  const g = random(max);
  return G.graph({ nodes: g.nodes, links: g.links.filter((l) => Number(l.from.slice(1)) < Number(l.to.slice(1))) });
}

test('ranks are the longest path from any source, and a cycle is refused', () => {
  for (let run = 0; run < 300; run++) {
    const g = dag(), rank = G.ranks(g);
    for (const { id } of g.nodes) assert.equal(rank.get(id), g.in(id).length ? 1 + Math.max(...g.in(id).map((l) => rank.get(l.from))) : 0);
  }
  assert.throws(() => G.ranks(of('a b c', 'ab bc ca')), /cycle through/);
  assert.throws(() => G.ranks(of('a', 'aa')), /cycle/);
});

/* a random hierarchy */
function tree(depth = 0) {
  const name = `t${int(1e6)}`;
  if (depth > 3 || (depth && rnd() < 0.4)) return { name, size: int(500) };
  return { name, children: Array.from({ length: 1 + int(5) }, (_, i) => ({ ...tree(depth + 1), name: `c${i}` })) };
}

test('a hierarchy adds up, and a partition tiles each parent with its children', () => {
  for (let run = 0; run < 300; run++) {
    const root = G.hierarchy(tree()), min = rnd() * 0.05;
    const walk = (n) => { if (!n.children) return; assert.equal(n.total, n.children.reduce((t, c) => t + c.total, 0)); n.children.forEach(walk); };
    walk(root);
    if (!root.total) continue;
    const cells = G.partition(root, { levels: 3, min });
    for (const c of cells) {
      assert.ok(c.from >= -1e-9 && c.to <= 1 + 1e-9 && c.to > c.from && c.level >= 1 && c.level <= 3);
      if (c.merged) assert.ok(c.merged.length > 1); else assert.ok(Math.abs((c.to - c.from) - c.node.total / root.total) < 1e-9);
      if (!c.merged && c.level < 3 && c.node.children) {
        const under = cells.filter((k) => k.parent === c.node);
        const covered = under.reduce((t, k) => t + k.to - k.from, 0);
        assert.ok(covered <= c.to - c.from + 1e-9);
        for (const k of under) assert.ok(k.from >= c.from - 1e-9 && k.to <= c.to + 1e-9);
        // what is not drawn is narrower than `min`
        assert.ok(c.to - c.from - covered < min + 1e-9);
      }
    }
    for (let level = 1; level <= 3; level++) {
      const row = cells.filter((c) => c.level === level).sort((a, b) => a.from - b.from);
      for (let i = 1; i < row.length; i++) assert.ok(row[i].from >= row[i - 1].to - 1e-9);
    }
  }
});

test('a hierarchy refuses bad data', () => {
  assert.throws(() => G.hierarchy({ name: 'a', size: -1 }), /size/);
  assert.throws(() => G.hierarchy({ name: 'a' }), /size/);
  assert.throws(() => G.hierarchy({ size: 1 }), /name/);
  const a = { name: 'a', children: [] }; a.children.push(a);
  assert.throws(() => G.hierarchy(a), /twice/);
  assert.throws(() => G.hierarchy({ name: 'r', children: [{ name: 'x', size: 1 }, { name: 'x', size: 2 }] }), /two children called "x"/);
});

test('a tree route climbs to the lowest common ancestor and comes down', () => {
  for (let run = 0; run < 500; run++) {
    const path = () => Array.from({ length: int(4) }, () => `d${int(3)}`);
    const a = [...path(), 'A'], b = [...path(), 'B'];
    const route = G.treeRoute(a, b);
    assert.equal(route[0], a.join('/'));
    assert.equal(route.at(-1), b.join('/'));
    for (let i = 1; i < route.length; i++) {
      const [p, q] = [route[i - 1], route[i]].map((s) => (s ? s.split('/') : []));
      assert.equal(Math.abs(p.length - q.length), 1);
      const [short, long] = p.length < q.length ? [p, q] : [q, p];
      assert.deepEqual(long.slice(0, -1), short);
    }
    assert.equal(new Set(route).size, route.length);
  }
});

test('straightening keeps the ends; tension 1 keeps the route and 0 makes it a straight line', () => {
  for (let run = 0; run < 300; run++) {
    const pts = Array.from({ length: 2 + int(6) }, () => [rnd() * 100, rnd() * 100]);
    assert.deepEqual(G.straighten(pts, 1), pts);
    const flat = G.straighten(pts, 0), [x0, y0] = pts[0], [x1, y1] = pts.at(-1);
    flat.forEach(([x, y]) => assert.ok(Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) < 1e-6));
    for (const t of [0, rnd()]) { const s = G.straighten(pts, t); assert.ok(Math.hypot(s[0][0] - x0, s[0][1] - y0) < 1e-9 && Math.hypot(s.at(-1)[0] - x1, s.at(-1)[1] - y1) < 1e-9); }
  }
});

test('roles: every item is in exactly one, decided by whether links leave it, reach it or both', () => each((g) => {
  const r = G.roles(g);
  assert.deepEqual([...r.source, ...r.sink, ...r.both, ...r.alone].sort(), g.nodes.map((n) => n.id).sort());
  for (const id of r.source) assert.ok(g.out(id).length && !g.in(id).length);
  for (const id of r.sink) assert.ok(!g.out(id).length && g.in(id).length);
  for (const id of r.both) assert.ok(g.out(id).length && g.in(id).length);
  for (const id of r.alone) assert.ok(!g.out(id).length && !g.in(id).length);
}));
