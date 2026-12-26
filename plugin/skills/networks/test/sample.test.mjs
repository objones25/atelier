// Run: node --test plugin/skills/networks/test/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sample, source } from '../assets/make-sample.mjs';
await import('../assets/graph-core.js');
const G = globalThis.atelierGraph;

test('sample-graph.js is what the generator writes', () => {
  assert.equal(readFileSync(new URL('../assets/sample-graph.js', import.meta.url), 'utf8'), source());
});

test('the sample is a valid codebase: 60 to 150 modules, a couple of cycles, all reachable from the entries', () => {
  const g = G.graph(sample());
  assert.ok(g.nodes.length >= 60 && g.nodes.length <= 150, `${g.nodes.length} modules`);
  const cycles = G.cycles(g);
  assert.deepEqual(cycles.map((c) => c.length).sort(), [2, 3]);
  const reach = new Set(g.nodes.filter((n) => n.group === 'bin').flatMap((n) => [...G.distances(g, n.id).keys()]));
  assert.deepEqual(g.nodes.filter((n) => !reach.has(n.id)).map((n) => n.id), []);
});

test('the other samples are what the generator writes, and are sound', async () => {
  const { sources, tree, flows, decisions } = await import('../assets/make-sample.mjs');
  for (const [file, text] of Object.entries(sources())) assert.equal(readFileSync(new URL(`../assets/${file}`, import.meta.url), 'utf8'), text);
  assert.equal(G.hierarchy(tree()).children.length, 11);
  const flow = G.graph(flows());
  for (const { id } of flow.nodes) {
    const sum = (links) => links.reduce((t, l) => t + l.value, 0);
    if (flow.in(id).length && flow.out(id).length) assert.equal(sum(flow.in(id)), sum(flow.out(id)), id);
  }
  G.ranks(flow);
  const log = decisions(), dates = new Map(log.nodes.map((n) => [n.id, n.date]));
  G.graph(log);
  for (const l of log.links) assert.ok(dates.get(l.to) < dates.get(l.from));
});
