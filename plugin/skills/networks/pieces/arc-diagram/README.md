# Arc diagram

Items down one line with links as arcs. Arcs on the right go down the list, dashed arcs on the left come back up, so in data order (chapters, pipeline stages, layers) the left side is the list of exceptions. Use it only when the order means something.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `arc-diagram.js` and `arc-diagram.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="arc-diagram.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="arc-diagram.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.arcDiagram(data));
</script>
```

Signature: `atelierGraph.arcDiagram(data, {order = "data", verbs, unit}) -> HTMLElement`. `order` is `data` (the order of `nodes`), `group`, `degree` or `name`. A link from an item to itself is in the table but not drawn.

Ceiling: 150 items; over it, a `RangeError`.

## Knobs

`--arc-diagram-height` (the scroll box), `--arc-diagram-width` (widest the right side gets), `--arc-diagram-arc`.

## Accessibility and motion

Names are an ordered list of buttons with one tab stop: arrows, Home and End move, Enter keeps a name raised, Escape releases it. Each name is described by what it links to and what links to it, and all links are in a table. Back links differ by side and dashing, not only tone. Nothing moves.

## Versions

Single version.

## Source

[D3 arc diagram](https://observablehq.com/@d3/arc-diagram).
