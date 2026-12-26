// Run: node --test plugin/skills/networks/pieces/arc-diagram/arc-diagram.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './arc-diagram.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });

test('every link is one arc, and it says whether it runs back up the list', () => {
  const s = G.arcs(graph, 'group');
  assert.equal(s.arcs.length, graph.links.length);
  for (const a of s.arcs) assert.equal(a.back, a.to < a.from);
  assert.deepEqual(s.ids.map((id) => id), G.order(graph, 'group'));
  assert.deepEqual(G.arcs(graph, 'data').ids, graph.nodes.map((n) => n.id));
});

test('over 150 items is refused', () => {
  assert.throws(() => G.arcs(G.graph(many(151)), 'name'), { name: 'RangeError', message: /151 items; the limit is 150.*collapse/ });
});
