// Run: node --test plugin/skills/networks/pieces/dependency-tree/dependency-tree.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['../../assets/graph-core.js', '../../assets/net-ui.js', './dependency-tree.js', '../../assets/sample-graph.js']) await import(f);
const G = globalThis.atelierGraph;
const graph = G.graph(globalThis.atelierGraphSample);
const tiny = (ids, pairs) => G.graph({ nodes: ids.split(' ').map((id) => ({ id, name: id })), links: pairs.split(' ').filter(Boolean).map((p) => ({ from: p[0], to: p[1] })) });

/* every row of the fully opened outline, in reading order */
function rows(g, root, dir) {
  const tree = G.outline(g, root, dir), out = [{ id: root, kind: 'here', path: [] }];
  const walk = (id, path) => {
    for (const r of tree.rows(id)) {
      out.push({ ...r, path: [...path, id] });
      assert.ok(out.length <= g.links.length + 1, 'the outline does not explode');
      if (r.kind === 'here') walk(r.id, [...path, id]);
    }
  };
  walk(root, []);
  return { tree, out };
}

test('each item opens once, repeats point to a row above, cycles point to an ancestor', () => {
  for (const dir of ['out', 'in']) {
    for (const { id: root } of graph.nodes) {
      const { tree, out } = rows(graph, root, dir);
      const opened = new Set();
      for (const r of out) {
        if (r.kind === 'here') { assert.ok(!opened.has(r.id)); opened.add(r.id); }
        else assert.ok(opened.has(r.id), `${r.id} is marked before it is shown`);
        if (r.kind === 'cycle') assert.ok(r.path.includes(r.id));
        if (r.kind === 'repeat') assert.ok(!r.path.includes(r.id));
      }
      assert.equal(opened.size, tree.size);
      assert.equal(opened.size, G.distances(graph, root, dir).size);
    }
  }
});

test('a ring ends in the word cycle, a diamond in a repeat', () => {
  assert.deepEqual(rows(tiny('a b', 'ab ba'), 'a').out.map((r) => r.kind), ['here', 'here', 'cycle']);
  assert.deepEqual(rows(tiny('a b c d', 'ab ac bd cd'), 'a').out.map((r) => r.id + r.kind), ['ahere', 'bhere', 'dhere', 'chere', 'drepeat']);
});
