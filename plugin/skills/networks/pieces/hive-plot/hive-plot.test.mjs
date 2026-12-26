// Run: node --test plugin/skills/networks/pieces/hive-plot/hive-plot.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './hive-plot.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });

test('three axes by role; place along an axis follows the number of links', () => {
  const s = G.hiveLayout(graph);
  const roles = G.roles(graph);
  for (const role of ['source', 'both', 'sink']) {
    assert.deepEqual(s.axes[role].map((p) => p.id).sort(), [...roles[role]].sort());
    s.axes[role].forEach((p, i, a) => i && assert.ok(p.t > a[i - 1].t && graph.in(p.id).length + graph.out(p.id).length >= graph.in(a[i - 1].id).length + graph.out(a[i - 1].id).length));
  }
  assert.equal(s.links.length, graph.links.length);
  assert.deepEqual(s.alone, roles.alone);
});

test('over 1,000 nodes or 3,000 links is refused', () => {
  assert.throws(() => G.hiveLayout(G.graph(many(1001))), { name: 'RangeError', message: /1001 nodes; the limit is 1000/ });
  const links = [];
  for (let a = 0; a < 60; a++) for (let b = 0; b < 60; b++) if (a !== b && links.length < 3001) links.push({ from: `${a}`, to: `${b}` });
  assert.throws(() => G.hiveLayout(G.graph(many(60, links))), /3001 links; the limit is 3000/);
});
