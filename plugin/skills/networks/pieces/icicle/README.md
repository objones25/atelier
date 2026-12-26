# Icicle

A hierarchy as nested bars sized by a number (lines, bytes, pounds), three levels at a time. It answers "where is the weight?" for thousands of items. It takes a tree, not a graph.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `icicle.js` and `icicle.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="icicle.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="icicle.js"></script>
<script>
const tree = { name: 'src', children: [
  { name: 'api', children: [{ name: 'orders.ts', size: 310 }, { name: 'seats.ts', size: 120 }] },
  { name: 'lib.ts', size: 90 },
] };
document.getElementById('slot').append(atelierGraph.icicle(tree, { unit: 'lines' }));
</script>
```

Signature: `atelierGraph.icicle({name, size, children}, {unit, label}) -> HTMLElement`, with `destroy()`. Leaves need a `size` of zero or more; a parent is the sum of its children and its own `size` is ignored. Siblings are drawn largest first, and two with one name throw.

Ceiling: 10,000 nodes; over it, a `RangeError`. Blocks under 4px tall are folded into one "n small items" block, which also keeps the number drawn in the hundreds. Zero-sized items are not drawn.

## Knobs

`--icicle-height` (plot height, 28rem), `--icicle-ink`.

## Accessibility and motion

Blocks tall enough to hit (24px) and holding children are buttons. The "Go into" menu reaches every child folder, including ones too thin to click. Escape goes up, the path above the chart goes up too, and the nested list under the chart gives every size and share of parent. Nothing moves.

## Versions

Single version.

## Source

[Zoomable icicle](https://observablehq.com/@d3/zoomable-icicle).
