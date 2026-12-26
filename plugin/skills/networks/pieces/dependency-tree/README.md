# Dependency tree

A foldable outline of what a root depends on, or with "Inverted" who depends on it. A dependency graph is not a tree, so each item opens in one place only. Later mentions say "shown above" and jump there, and a link back to a parent says "cycle". Use `file-tree` for real folders.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `dependency-tree.js` and `dependency-tree.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="dependency-tree.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="dependency-tree.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.dependencyTree(data, { root: 'app' }));
</script>
```

Signature: `atelierGraph.dependencyTree(data, options) -> HTMLElement`. Options: `root` (required), `dir` (`'out'` or `'in'`), `open` (levels open at the start, default 1), `verbs`. The element has `reveal(id)`, which opens the way to an item and focuses it; an id that is not under the root throws.

Rows are built when their parent is first opened. Over 5,000 items under the root it throws.

Which place an item opens in comes from a depth-first walk in name order, as in `cargo tree`, so an item can sit deeper than its shortest route from the root.

## Knobs

`--dependency-tree-indent`, `--dependency-tree-guide`.

## Accessibility and motion

The [WAI-ARIA tree pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/): one tab stop, up and down, right to open or step in, left to close or step out, Home, End, `*` to open siblings, type to find, Enter to toggle or to follow "shown above". Nothing moves.

## Versions

Single version.

## Source

[`cargo tree`](https://doc.rust-lang.org/cargo/commands/cargo-tree.html): de-duplication, `--invert` and depth.
