# Horizon chart

Dozens of time series in 28px rows. The value range is cut into bands that are drawn on top of each other, each stronger than the last, so a row keeps its resolution at a fraction of the height. Use it for load per host or readings per sensor. It needs a short explanation for first-time readers (the key helps); for six series or fewer, use small multiples.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `horizon-chart.js`, `horizon-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="horizon-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="horizon-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.horizonChart([
  { name: 'web-1', values: [12, 18, 40, 77, 63] },
  { name: 'web-2', values: [9, 11, null, 35, 30] },
], { times: ['00:00', '00:15', '00:30', '00:45', '01:00'], max: 100, unit: '%' }));
</script>
```

Signature: `atelierViz.horizonChart(series, options) -> HTMLElement`.

`series`: `[{ name, values: (number|null)[] }]`, 1 to 200 rows of equal length, values 0 or more. Options: `times` (string per sample), `max` (scale top, default the largest value, shared by all rows), `bands` (2 to 6, default 4), `rowHeight` (px, default 28), `title`, `unit`, `digits`, `format`.

## Knobs

CSS: `--horizon-lo`, `--horizon-hi`.

## Accessibility and motion

A column at the right shows every series at the cursor time, latest by default. Each row is a slider: left and right move in time, up and down change series. No data is a dashed line, not zero. A data table is under "Data". Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[D3 horizon chart](https://observablehq.com/@d3/horizon-chart/2). Drawn as step columns, so a band edge is never invented between samples.
