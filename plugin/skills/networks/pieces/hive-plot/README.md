# Hive plot

Three straight arms by role (only links out, both, only linked to), with each item placed along its arm by number of links or by group. Because every place follows from a stated rule, two releases of the same system can be compared. It is unfamiliar: keep the how-to-read line.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `hive-plot.js` and `hive-plot.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="hive-plot.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="hive-plot.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.hivePlot(data));
</script>
```

Signature: `atelierGraph.hivePlot(data, {by = "degree", verbs}) -> HTMLElement`, with `destroy()`. `by` is `degree` or `group`. Items with no links are listed, not drawn.

Ceiling: 1,000 nodes and 3,000 links; over either, a `RangeError`. Past a few dozen items on an arm the dots merge into a solid line, and the slider is how one is picked out.

## Knobs

`--hive-plot-link`.

## Accessibility and motion

One slider walks the dots arm by arm and the line below names the chosen item's links (out solid, in dashed). The three arms are lists with in and out counts, and all links are a table. Nothing moves.

## Versions

Single version.

## Source

[Hive plots](https://www.hiveplot.com/) and [Bostock's dependency example](https://bost.ocks.org/mike/hive/).
