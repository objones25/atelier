# Bundled ring

Every item on a circle, folder by folder, with links routed along the folder tree so links between the same two folders travel together. It shows which parts talk across boundaries, at item level. It needs a real hierarchy; without one, use adjacency-matrix.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `bundled-ring.js` and `bundled-ring.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="bundled-ring.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="bundled-ring.js"></script>
<script>
const data = {
  nodes: [{ id: 'api/orders', name: 'api/orders', group: 'api' }, { id: 'lib/log', name: 'lib/log', group: 'lib' }],
  links: [{ from: 'api/orders', to: 'lib/log' }],
};
document.getElementById('slot').append(atelierGraph.bundledRing(data));
</script>
```

Signature: `atelierGraph.bundledRing(data, {tension = 0.85, verbs}) -> HTMLElement`, with `destroy()`. Every node needs a `group`; slashes nest (`ui/forms`).

Ceiling: 250 items and 1,500 links; over either, a `RangeError`.

## Knobs

`--bundled-ring-tension` (0 straight lines, 1 along the tree; read once when the piece is placed), `--bundled-ring-link`.

## Accessibility and motion

One slider walks the ring and the line below names what the chosen item links to and is linked from (solid and dashed curves). Folder-to-folder counts and all links are tables. Narrow screens scroll the ring. Nothing moves.

## Versions

Single version.

## Source

[Hierarchical edge bundling](https://observablehq.com/@d3/hierarchical-edge-bundling), after Holten (2006).
