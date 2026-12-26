// Run: node --test plugin/skills/networks/pieces/bundled-ring/bundled-ring.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './bundled-ring.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });

test('leaves are kept together by folder, one gap per folder, and every link has a route', () => {
  const s = G.ringLayout(graph);
  assert.equal(s.leaves.length, graph.nodes.length);
  const folders = s.leaves.map((l) => l.folder);
  assert.equal(folders.filter((f, i) => f !== folders[i - 1]).length, new Set(folders).size);
  assert.equal(s.paths.length, graph.links.length);
  for (const p of s.paths) assert.ok(/^M[\d. -]+C/.test(p.d), p.d);
  assert.equal(s.folders.reduce((t, f) => t + f.count, 0), graph.links.length);
});

test('labels on the ring are at least a line apart', () => {
  const s = G.ringLayout(graph);
  s.leaves.forEach((l, i) => i && assert.ok((l.angle - s.leaves[i - 1].angle) * s.radius >= 13 - 1e-6));
});

test('no hierarchy, over 250 leaves or over 1,500 links is refused', () => {
  assert.throws(() => G.ringLayout(G.graph({ nodes: [{ id: 'a', name: 'a' }], links: [] })), /group/);
  assert.throws(() => G.ringLayout(G.graph(many(251))), { name: 'RangeError', message: /251 leaves; the limit is 250/ });
  const links = [];
  for (let a = 0; a < 40; a++) for (let b = 0; b < 40; b++) if (a !== b && links.length < 1501) links.push({ from: `${a}`, to: `${b}` });
  assert.throws(() => G.ringLayout(G.graph(many(40, links))), /1501 links; the limit is 1500/);
});
