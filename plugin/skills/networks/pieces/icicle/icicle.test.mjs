// Run: node --test plugin/skills/networks/pieces/icicle/icicle.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './icicle.js', '../../assets/sample-graph.js', '../../assets/sample-tree.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });
const tree = globalThis.atelierTreeSample;

test('the sample folder tree is under the ceiling and sums to its files', () => {
  const s = G.icicleTree(tree);
  assert.equal(s.root.total, s.root.children.reduce((t, c) => t + c.total, 0));
  assert.ok(s.count > 200);
});

test('share of parent is said in whole percent, and tiny shares are not called zero', () => {
  assert.equal(G.share(1, 4), '25%');
  assert.equal(G.share(1, 1000), 'under 1%');
  assert.equal(G.share(0, 0), '0%');
});

test('over 10,000 nodes is refused', () => {
  const wide = { name: 'r', children: Array.from({ length: 10000 }, (_, i) => ({ name: `${i}`, size: 1 })) };
  assert.throws(() => G.icicleTree(wide), { name: 'RangeError', message: /10001 nodes; the limit is 10000/ });
});
