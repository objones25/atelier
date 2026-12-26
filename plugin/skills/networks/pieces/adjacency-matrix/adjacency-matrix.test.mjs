// Run: node --test plugin/skills/networks/pieces/adjacency-matrix/adjacency-matrix.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './adjacency-matrix.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const tiny = (ids, pairs) => G.graph({ nodes: ids.split(' ').map((id) => ({ id, name: id })), links: pairs.split(' ').filter(Boolean).map((p) => ({ from: p[0], to: p[1] })) });

test('every link has one cell, in every order', () => {
  for (const by of ['group', 'cluster', 'degree', 'name']) {
    const m = G.matrix(graph, by);
    assert.equal(m.cells.length, graph.links.length);
    for (const l of graph.links) assert.equal(m.cell(m.ids.indexOf(l.from), m.ids.indexOf(l.to)).link, l);
  }
});

test('cycle cells are the links inside a component', () => {
  const m = G.matrix(tiny('a b c', 'ab ba bc'), 'name');
  assert.deepEqual(m.cells.map((c) => c.cycle), [true, true, false]);
});

test('keys move the crosshair and stop at the edges', () => {
  const at = { row: 0, col: 5 };
  assert.deepEqual(G.matrixMove(at, 'ArrowUp', 8), at);
  assert.deepEqual(G.matrixMove(at, 'PageDown', 8), { row: 7, col: 5 });
  assert.deepEqual(G.matrixMove(at, 'Home', 8), { row: 0, col: 0 });
  assert.deepEqual(G.matrixMove(at, 'End', 8, true), { row: 7, col: 7 });
  assert.equal(G.matrixMove(at, 'a', 8), null);
});

test('over 500 items is refused', () => {
  const nodes = Array.from({ length: 501 }, (_, i) => ({ id: `${i}`, name: `${i}` }));
  assert.throws(() => G.matrix(G.graph({ nodes, links: [] })), /501 items; the limit is 500/);
});
