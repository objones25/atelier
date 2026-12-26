// Run: node --test plugin/skills/networks/pieces/path-finder/path-finder.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './path-finder.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const tiny = (ids, pairs) => G.graph({ nodes: ids.split(' ').map((id) => ({ id, name: id })), links: pairs.split(' ').filter(Boolean).map((p) => ({ from: p[0], to: p[1] })) });

test('each step says how it is joined to the one before', () => {
  const g = tiny('a b c', 'ab cb');
  const both = G.chains(g, 'a', 'c', { dir: 'both' });
  assert.deepEqual(both.chains[0].map((s) => [s.id, s.how]), [['a', null], ['b', 'imports'], ['c', 'imported by']]);
  assert.equal(both.summary, 'There is one path, 2 steps.');
});

test('no path is said, and so is the one going the other way', () => {
  const g = tiny('a b c', 'ab');
  const back = G.chains(g, 'b', 'a');
  assert.equal(back.summary, 'No chain of imports leads from b to a. The other way there is one, 1 step from a.');
  assert.deepEqual(back.reverse, ['a', 'b']);
  assert.equal(G.chains(g, 'a', 'c').reverse, null);
  assert.equal(G.chains(g, 'a', 'c', { dir: 'both' }).summary, 'Nothing connects a and c.');
});

test('five paths are called the shortest, fewer are called all', () => {
  const many = G.chains(graph, 'bin/server', 'lib/logger');
  assert.equal(many.chains.length, 5);
  assert.match(many.summary, /^The 5 shortest paths\. The shortest has \d+ steps?\.$/);
  const two = G.chains(tiny('a b c d', 'ab ac bd cd'), 'a', 'd');
  assert.equal(two.summary, 'All 2 paths without a repeat, the shortest 2 steps.');
});
