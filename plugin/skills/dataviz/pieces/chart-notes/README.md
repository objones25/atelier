# Chart notes

Numbered callouts, shaded ranges and threshold lines on a `line-chart`, `fan-chart` or `slope-chart`. Use them for what the lines cannot say: what happened, what was agreed. Do not annotate the peak a reader can already see. With up to four notes on a chart at least 640px wide, the text sits above the plot with a leader to its mark; otherwise the notes are a numbered list under the chart.

## Use

Copy the files of the chart you annotate, then `chart-notes.js` and `chart-notes.css`.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="line-chart.css">
<link rel="stylesheet" href="chart-notes.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="line-chart.js"></script>
<script src="chart-notes.js"></script>
<script>
const chart = atelierViz.lineChart([{ name: 'web', values: [9.8, 9.6, 8.1] }], { times: ['Oct', 'Nov', 'Dec'], unit: 'min' });
document.getElementById('slot').append(atelierViz.chartNotes(chart, [
  { at: 'Dec', series: 'web', text: 'Cache keyed on the lockfile' },
  { y: 9, text: 'Budget: 9 minutes' },
]));
</script>
```

Signature: `atelierViz.chartNotes(figure, notes, options) -> figure`.

A note has `text` and one of: `{ at, series }` (a point), `{ from, to }` (a shaded time range, line and fan charts), `{ y }` (a threshold line), `{ band: [lo, hi] }` (a shaded value range, cut at the plot edge). Notes are numbered left to right. On a fan chart `series` is `observed` or `central`. For a slope chart, `at` is one of its `labels` and `series` is an item name. A note outside the chart's scale throws.

## Knobs

CSS: `--chart-notes-ink`, `--chart-notes-range`. JS: `collapse_px` (default 640). `figure.destroy()` disconnects the resize observer.

## Accessibility and motion

The notes are a real ordered list, each followed by hidden text saying what it points at. Markers and leaders are hidden from screen readers. Notes add no tab stops. Nothing animates.

## Versions

Single version.

## Source

[Datawrapper text annotations](https://www.datawrapper.de/docs/how-to-create-text-annotations) ("Show as key on mobile") and [range highlights](https://www.datawrapper.de/blog/better-more-responsive-annotations-in-datawrapper-data-visualizations).
