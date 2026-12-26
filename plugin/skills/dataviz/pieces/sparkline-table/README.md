# Sparkline table

A plain sortable table with a trend column: one sparkline per row with low, high and last marked, plus those numbers and the change. Use it to scan many measures or entities where exact values matter as much as shape. It is for reading; for selecting and editing rows use the components kit data table.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `sparkline-table.js` and `sparkline-table.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="sparkline-table.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="sparkline-table.js"></script>
<script>
document.getElementById('slot').append(atelierViz.sparklineTable([
  { name: 'p95 latency', values: [240, 231, 262, 219], unit: 'ms' },
  { name: 'Error rate', values: [3.1, null, 2.4, 2.2], unit: '%' },
], { times: ['Mon', 'Tue', 'Wed', 'Thu'], nameLabel: 'Measure' }));
</script>
```

Signature: `atelierViz.sparklineTable(rows, options) -> HTMLElement`.

`rows`: `[{ name, values: (number|null)[], unit?, digits?, format? }]`, 1 to 200, equal lengths, oldest first. Options: `times`, `shared` (one scale for all rows; default each row has its own, and the caption says which), `nameLabel`, `title`, `unit`, `digits`, `format`, `height` (px, default 28). Change is last minus first; for a `%` column it reads in points (`pts`).

## Knobs

CSS: `--sparktable-stroke`, `--sparktable-last`. Under 34rem the Low and High columns are hidden (the marks stay), and under 24rem Change too.

## Accessibility and motion

A real `<table>` with row and column headers. Headers are buttons that sort and set `aria-sort`. The trend column is one tab stop: up and down move between rows in their sorted order, left and right move through time, and each point is announced. Every value is in the data table below. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

Sparklines after [Tufte, sparkline theory](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/).
