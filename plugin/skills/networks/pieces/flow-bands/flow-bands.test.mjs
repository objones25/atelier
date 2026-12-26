// Run: node --test plugin/skills/networks/pieces/flow-bands/flow-bands.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './flow-bands.js', '../../assets/sample-graph.js', '../../assets/sample-flows.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });
const flows = () => G.graph(globalThis.atelierFlowSample);

test('columns follow the links, widths are to one scale, and nothing overlaps or leaves the box', () => {
  const g = flows(), s = G.flowLayout(g, { height: 420 });
  const at = new Map(s.nodes.map((n) => [n.id, n]));
  for (const b of s.bands) {
    assert.ok(at.get(b.to).col > at.get(b.from).col);
    assert.ok(Math.abs(b.width - b.value * s.scale) < 1e-9);
  }
  for (let c = 0; c < s.cols; c++) {
    const col = s.nodes.filter((n) => n.col === c).sort((a, b) => a.y - b.y);
    col.forEach((n, i) => {
      assert.ok(n.y >= 0 && n.y + n.h <= 420 + 1e-6);
      if (i) assert.ok(n.y - (col[i - 1].y + col[i - 1].h) >= 30 - 1e-6, 'room for two lines of label');
    });
  }
  assert.ok(s.nodes.every((n) => n.off === 0));
});

test('an unbalanced stage says by how much, and a cycle is refused', () => {
  const data = { nodes: ['a', 'b', 'c'].map((id) => ({ id, name: id })), links: [{ from: 'a', to: 'b', value: 100 }, { from: 'b', to: 'c', value: 80 }] };
  const s = G.flowLayout(G.graph(data));
  assert.equal(s.nodes.find((n) => n.id === 'b').off, 20);
  assert.throws(() => G.flowLayout(G.graph({ ...data, links: [...data.links, { from: 'c', to: 'a', value: 1 }] })), /cycle/);
  assert.throws(() => G.flowLayout(G.graph({ ...data, links: [{ from: 'a', to: 'b' }] })), /value/);
});

test('over 60 nodes or 200 bands is refused', () => {
  assert.throws(() => G.flowLayout(G.graph(many(61))), { name: 'RangeError', message: /61 nodes; the limit is 60/ });
  const links = [];
  for (let a = 0; a < 15; a++) for (let b = 15; b < 30; b++) links.push({ from: `${a}`, to: `${b}`, value: 1 });
  assert.throws(() => G.flowLayout(G.graph(many(30, links))), /225 bands; the limit is 200/);
});
