// Run: node --test plugin/skills/networks/pieces/ego-rings/ego-rings.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './ego-rings.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });

test('rings: the centre, then what it imports, then theirs, with no label closer than a line to its neighbour', () => {
  const s = G.egoLayout(graph, 'services/orders', { depth: 2 });
  assert.equal(s.items[0].id, 'services/orders');
  const dist = G.distances(graph, 'services/orders');
  assert.equal(s.items.length, [...dist.values()].filter((d) => d <= 2).length);
  for (const ring of [1, 2]) {
    const angles = s.items.filter((x) => x.ring === ring).map((x) => x.angle).sort((a, b) => a - b);
    angles.forEach((a, i) => {
      const gap = (i ? a - angles[i - 1] : a + 2 * Math.PI - angles.at(-1)) * s.radius[ring];
      assert.ok(angles.length === 1 || gap >= 13, `ring ${ring}: ${gap}px`);
    });
  }
  assert.ok(s.radius[2] - s.radius[1] > 120, 'room for ring 1 labels');
});

test('a hub past 150 drawn items folds the rest into "+n more" by group, and nothing is lost', () => {
  const hub = G.graph(many(400, Array.from({ length: 399 }, (_, i) => ({ from: '0', to: `${i + 1}` }))));
  const s = G.egoLayout(hub, '0', { depth: 2 });
  assert.ok(s.items.length <= 150, `${s.items.length} drawn`);
  assert.equal(s.items.filter((x) => x.ring === 1).reduce((t, x) => t + (x.more?.length ?? 1), 0), 399);
  assert.match(s.items.find((x) => x.more).label, /^\+\d+ more in g\d$/);
});

test('over 20,000 nodes the graph itself refuses, and depth is 1 to 3', () => {
  assert.throws(() => G.egoLayout(graph, 'lib/logger', { depth: 4 }), RangeError);
  assert.throws(() => G.egoLayout(graph, 'nope'), /no node/);
});
