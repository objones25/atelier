# Flow bands

Quantities moving between stages, as bands whose width is the amount (a sankey diagram). For funnels, spend and request routing, where the losses should be visible. Give a loss its own stage so the numbers add up.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `flow-bands.js` and `flow-bands.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="flow-bands.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="flow-bands.js"></script>
<script>
const data = {
  nodes: ['Visits', 'Basket', 'Left'].map((id) => ({ id, name: id })),
  links: [{ from: 'Visits', to: 'Basket', value: 580 }, { from: 'Visits', to: 'Left', value: 420 }],
};
document.getElementById('slot').append(atelierGraph.flowBands(data, { unit: 'visits' }));
</script>
```

Signature: `atelierGraph.flowBands(data, {unit, label}) -> HTMLElement`, with `destroy()`. Every link needs a `value`. A cycle throws a `TypeError`. A middle stage that takes in more or less than it passes on is named, with the difference, in the sentence on top.

Ceiling: 60 nodes and 200 bands; over either, a `RangeError`. A stage sits one column after its furthest source, and each column is ordered to reduce crossings (six passes).

## Knobs

`--flow-bands-band`.

## Accessibility and motion

Each stage name is a button: focus or point at it to trace everything upstream and downstream, Enter keeps the trace, Escape drops it, and the line below says what comes in and goes out. All flows and the totals per stage are tables. Narrow screens scroll the chart sideways. Nothing moves.

## Versions

Single version.

## Source

[D3 sankey](https://observablehq.com/@d3/sankey/2); [d3-sankey](https://github.com/d3/d3-sankey) also runs six passes by default.
