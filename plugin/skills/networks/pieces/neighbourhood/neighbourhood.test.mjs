// Run: node --test plugin/skills/networks/pieces/neighbourhood/neighbourhood.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './neighbourhood.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const tiny = (ids, pairs) => G.graph({ nodes: ids.split(' ').map((id) => ({ id, name: id })), links: pairs.split(' ').filter(Boolean).map((p) => ({ from: p[0], to: p[1] })) });

test('lists hold every neighbour once, heaviest first then by name', () => {
  for (const { id } of graph.nodes) {
    const { in: into, out } = G.neighbours(graph, id);
    assert.equal(into.length, graph.in(id).length);
    assert.equal(out.length, graph.out(id).length);
    for (let i = 1; i < out.length; i++) assert.ok(out[i - 1].value > out[i].value || (out[i - 1].value === out[i].value && out[i - 1].id < out[i].id));
  }
});

test('the trail cuts back to an item already visited, and stays short', () => {
  assert.deepEqual(G.trail(['a', 'b', 'c'], 'b'), ['a', 'b']);
  assert.deepEqual(G.trail(['a'], 'b'), ['a', 'b']);
  let trail = [];
  for (let i = 0; i < 30; i++) trail = G.trail(trail, `n${i}`);
  assert.equal(trail.length, 8);
  assert.equal(trail.at(-1), 'n29');
});
