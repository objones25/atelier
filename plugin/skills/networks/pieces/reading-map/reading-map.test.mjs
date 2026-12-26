// Run: node --test plugin/skills/networks/pieces/reading-map/reading-map.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './reading-map.js', '../../assets/sample-graph.js', '../../assets/sample-decisions.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const many = (n, links = []) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `${i}`, group: `g${i % 3}`, date: '2026-01-01' })), links });
const log = G.graph(globalThis.atelierDecisionSample);

test('items come in date order, placed by date and the chosen number', () => {
  const s = G.readingPoints(log, 'cited');
  assert.equal(s.items.length, log.nodes.length);
  s.items.forEach((p, i) => {
    assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1);
    assert.equal(p.value, log.in(p.id).length);
    if (i) assert.ok(p.date >= s.items[i - 1].date && p.x >= s.items[i - 1].x);
  });
  assert.equal(s.max, Math.max(...s.items.map((p) => p.value)));
  assert.equal(G.readingPoints(log, 'cites').items[0].value, 0);
});

test('a missing or bad date, an unknown number and over 500 points are refused', () => {
  assert.throws(() => G.readingPoints(G.graph({ nodes: [{ id: 'a', name: 'a' }], links: [] })), /"a" needs a date/);
  assert.throws(() => G.readingPoints(G.graph({ nodes: [{ id: 'a', name: 'a', date: '2026-13-01' }], links: [] })), /date/);
  assert.throws(() => G.readingPoints(log, 'colour'), RangeError);
  assert.throws(() => G.readingPoints(G.graph({ nodes: [{ id: 'a', name: 'a', date: '2026-01-01' }], links: [] }), 'size'), /size/);
  assert.throws(() => G.readingPoints(G.graph(many(501))), { name: 'RangeError', message: /501 points; the limit is 500/ });
});
