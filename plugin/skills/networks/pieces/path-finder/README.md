# Path finder

Pick A and B and get the shortest chains between them as named steps: why a package is shipped, how one paper leads to another. Up to five paths, none visiting an item twice. It answers about two items; for everything under one, use `dependency-tree`.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `path-finder.js` and `path-finder.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="path-finder.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="path-finder.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.pathFinder(data, { from: 'app', to: 'db' }));
</script>
```

Signature: `atelierGraph.pathFinder(data, options) -> HTMLElement`. Options: `from`, `to` (ids), `k` (paths shown, 1 to 20, default 5), `verbs`. `atelierGraph.paths(graph, from, to, {k, dir})` returns the id arrays without any page.

Over 50,000 links it throws. When the shortest path is more than 100 steps long it shows that one only and says so, because finding the next ones gets slow.

## Knobs

`--path-finder-column` (narrowest a path column gets, 14rem), `--path-finder-line`.

## Accessibility and motion

Two text inputs with completion, a Swap button and a choice of direction. Each path is an ordered list with a heading that gives its length, and each step says how it is joined to the one before. The result count is announced. "No path" is stated, and so is a path the other way. Nothing moves.

## Versions

Single version.

## Source

"Show paths" in [GitHub's dependency graph](https://docs.github.com/en/code-security/concepts/supply-chain-security/about-the-dependency-graph) and [`cargo tree -i`](https://doc.rust-lang.org/cargo/commands/cargo-tree.html). Later paths are found with Yen's method.
