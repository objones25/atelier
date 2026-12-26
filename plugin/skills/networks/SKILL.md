---
name: networks
description: Readable views of linked data as dependency-free vanilla JS (one item's neighbourhood, shortest paths, dependency tree, layer map, adjacency matrix, ego rings, arc diagram, icicle, sankey flow bands, reading map, bundled ring, hive plot). Use when building or restyling a view of imports, dependencies, citations, pipelines, service calls a hierarchy by size, or any graph of 50 to 500 or more items in plain HTML, or when a page shows a force-directed hairball. Not for a decorative network picture or for free pan and zoom over a whole graph.
---

# atelier networks

Each piece is a function on `window.atelierGraph` that takes plain data and returns a `<section>`. Every mark is a real item and every line a real link. Positions come from the data, so a place stays put between visits. Every picture has the same facts as text.

```js
const data = {
  nodes: [{ id: 'api/orders', name: 'api/orders', group: 'api', size: 210, date: '2026-12-01' }], // only id and name are required
  links: [{ from: 'api/orders', to: 'lib/log', value: 3 }],                                        // value is optional
};
```

A duplicate id, a link to a missing node, a duplicate link or a value that is not a positive number throws. A node without a name throws.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Pieces

| piece | answers | call | ceiling |
|---|---|---|---|
| neighbourhood | what touches this | `neighbourhood(data, {id, key})` | 20,000 nodes, 100,000 links |
| path-finder | why is B reachable from A | `pathFinder(data, {from, to})` | 50,000 links |
| dependency-tree | what does this pull in, or who needs it | `dependencyTree(data, {root, dir})` | 5,000 items under the root |
| layer-map | which links point the wrong way | `layerMap(data)` | 150 boxes |
| adjacency-matrix | where the blocks and the shared items are | `adjacencyMatrix(data, {order})` | 500 items |
| ego-rings | how far a change reaches | `egoRings(data, {id, depth, dir})` | 150 drawn, rest folded |
| arc-diagram | which links run against an order | `arcDiagram(data, {order})` | 150 items |
| icicle | where the weight is in a hierarchy | `icicle(tree, {unit})` | 10,000 nodes |
| flow-bands | how much moves between stages, and where it is lost | `flowBands(data, {unit})` | 60 nodes, 200 bands |
| reading-map | what is foundation and what is recent | `readingMap(data, {y})` | 500 items |
| bundled-ring | which folders talk to which, item by item | `bundledRing(data, {tension})` | 250 items, 1,500 links |
| hive-plot | has the shape changed between releases | `hivePlot(data, {by})` | 1,000 nodes, 3,000 links |

icicle takes `{name, size, children}`. flow-bands needs `value` on every link and no cycle. reading-map needs `date` on every node. bundled-ring needs `group` on every node.

Over a ceiling a piece throws a `RangeError` that says what to do. Nothing is cut silently. `atelierGraph.collapse(data)` folds nodes into their `group`, which is the way under the layer-map and matrix limits.

## Core

`${CLAUDE_SKILL_DIR}/assets/graph-core.js` has no DOM and can run in Node: `graph`, `step`, `distances`, `paths` (k shortest simple paths), `components`, `cycles`, `layers`, `untangle`, `order`, `collapse`, `rings`, `ranks`, `hierarchy`, `partition`, `treeRoute`, `straighten`, `roles`.

## Install

1. Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `${CLAUDE_SKILL_DIR}/assets/net-ui.js`, `${CLAUDE_SKILL_DIR}/assets/net.css`, and the `.js` and `.css` of the pieces you use.
2. Load the `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or map the project's own variables onto `--ink`, `--ink-2`, `--ink-3`, `--bg`, `--surface`, `--surface-2`, `--line`, `--line-strong`, `--accent`, `--accent-ink`, `--focus`, `--font-body`, `--font-display`, `--font-mono`, `--weight-*`, `--text-*`, `--space-*`, `--radius-s`, `--border-w`.
3. Load `graph-core.js`, then `net-ui.js`, then the pieces. adjacency-matrix also needs the `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`.
4. `append()` the returned element. Call its `destroy()` before removing it, where it has one.

## Taste rules

- No force-directed layout.
- Ink for the data, `--accent` for the selection only. Say direction with a word, an arrowhead or a line style.
- Lead with the finding ("2 of 239 imports point upward") and name the items.
- Start from a question and an item, not from the whole graph. Pair the matrix with path-finder: a matrix is poor at showing paths.
- Set `verbs` to the data's own words: `{ out: 'cites', in: 'cited by', noun: 'paper', link: 'citation' }`.

