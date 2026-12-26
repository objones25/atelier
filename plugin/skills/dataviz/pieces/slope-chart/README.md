# Slope chart

Many items at two points in time: before and after a change, last year and this year. The angle shows who moved and which way, and crossings show changes of rank. Every item keeps its label; crowded labels are spread and led back to their value. Use a table instead for more than 60 items, and a line chart when there are more than two time points.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `slope-chart.js` and `slope-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="slope-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="slope-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.slopeChart([
  { name: 'search', before: 480, after: 210 },
  { name: 'publish', before: 390, after: 610 },
  { name: 'feed', before: 215, after: 190 },
], { labels: ['2025', '2026'], unit: 'ms', highlight: ['publish'] }));
</script>
```

Signature: `atelierViz.slopeChart(items, options) -> HTMLElement`.

`items`: `[{ name, before, after }]`, 1 to 60. Options: `labels` (required, the two time points), `highlight` (names drawn in the accent), `height` (px, default 320, grows so all labels fit), `title`, `unit`, `digits`, `format`. The vertical scale runs from the smallest to the largest value and does not start at zero; the note under the chart says so.

## Knobs

CSS: `--slope-line`, `--slope-on` (highlighted items).

## Accessibility and motion

One tab stop; left and right walk the items from the top of the later column, and the tooltip gives both values and the change with an arrow. Highlighted items are thicker and their labels bold, so the emphasis does not rest on color. Long names are cut with an ellipsis on narrow screens; the tooltip and data table have them in full. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

Not in the research notes. The form follows Tufte's slopegraph.
