// Run: node --test plugin/skills/networks/pieces/layer-map/layer-map.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './layer-map.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const tiny = (ids, pairs) => G.graph({ nodes: ids.split(' ').map((id) => ({ id, name: id })), links: pairs.split(' ').filter(Boolean).map((p) => ({ from: p[0], to: p[1] })) });

test('the sample: two upward imports, one for each knot, and a sentence that says so', () => {
  const s = G.stack(graph);
  assert.equal(s.finding, `2 of ${graph.links.length} imports point upward.`);
  assert.equal(s.cycles.length, 2);
  assert.equal(s.layers.flat().length, graph.nodes.length);
});

test('no cycle, no upward link', () => {
  assert.equal(G.stack(tiny('a b', 'ab')).finding, 'No import points upward, out of 1.');
});

test('over 150 boxes is refused, and collapsing by group is the way under', () => {
  const data = { nodes: Array.from({ length: 151 }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}` })), links: [{ from: '0', to: '1' }] };
  assert.throws(() => G.stack(G.graph(data)), /151 boxes; the limit is 150.*collapse/);
  assert.equal(G.stack(G.graph(G.collapse(data))).layers.flat().length, 3);
});
