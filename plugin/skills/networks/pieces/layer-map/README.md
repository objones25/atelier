# Layer map

Stacks items in layers so that dependencies point downward, and calls out every link that cannot: a sentence with the count, then the list. For a codebase's imports those links are the finding. For more than 150 items, fold them by group first with `atelierGraph.collapse(data)`.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `layer-map.js` and `layer-map.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="layer-map.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="layer-map.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.layerMap(data));
</script>
```

Signature: `atelierGraph.layerMap(data, {verbs}) -> HTMLElement`, with `destroy()`. Over 150 nodes it throws.

A link points upward only when it is part of a cycle. Which link of a cycle is named comes from the Eades, Lin and Smyth ordering: it keeps the number small but does not promise the fewest, and it does not know which link you would rather cut. Read the named link as one place where the cycle can be opened.

Boxes in a layer are ordered by the mean position of their neighbours, four sweeps.

## Knobs

`--layer-map-gap` (space above and below each layer), `--layer-map-link`.

## Accessibility and motion

Every layer is a headed list of buttons, and the upward links and the cycles are lists of their own. One tab stop for the boxes: arrows move within and between layers, Home and End go to a layer's ends, Enter pins a box and Escape unpins it. The focused box is described by a line naming what it imports and what imports it. Upward links are dashed with an arrowhead, so they do not rely on colour. Nothing moves.

Under 30rem only the upward links and the links of the focused box are drawn, because layers wrap onto several lines there.

## Versions

Single version.

## Source

The stages of [ELK Layered](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html).
