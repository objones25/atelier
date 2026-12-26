# Marey chart

A train timetable for runs that pass through the same stages in order: CI jobs, batches, orders. x is time, y is the stage, one line per run. Slope is speed and a flat stretch is waiting, so queueing shows as a shape you can see across runs. It does not fit pipelines whose stages run in parallel or out of order; a dashboard with one run has no use for it either.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `marey-chart.js`, `marey-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="marey-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="marey-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.mareyChart([
  { name: '#4181', queued: 0, stages: [{ start: 0.5, end: 5 }, { start: 5.5, end: 14 }] },
  { name: '#4182', queued: 3, stages: [{ start: 4, end: 9 }, { start: 21, end: null }] },
], { stages: ['build', 'e2e tests'], stallAfter: 8, now: 24 }));
</script>
```

Signature: `atelierViz.mareyChart(runs, options) -> HTMLElement`.

`runs`: `[{ name, queued?, stages: [{ start, end, status? }] }]`, 1 to 200. Times are numbers in one unit. `stages[i]` belongs to the i-th stage name; a run may stop early. `end: null` on the last stage means still running. `status: 'failed'` marks the end with a cross. Overlapping or backwards times throw.

Options: `stages` (names in order, required), `stallAfter` (waits this long or longer are drawn thick and labelled; waits that coincide at one stage are stacked, five deep, then counted as `+n`), `now` (required if a run is still running), `tick(t)` (formats axis and start times), `unit` (of durations, default `'min'`), `digits`, `title`, `rowHeight` (px, default 56).

## Knobs

CSS: `--marey-line`, `--marey-active`, `--marey-stall`.

## Accessibility and motion

The line above the chart names the longest wait. Stalls are thicker and labelled with the duration, so they do not rest on color; a running stage is dashed with an open end. One tab stop: left and right move between runs, which highlights the run and lists its stages. The data table has every stage with start, run time, wait and state. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[Tufte, graphical timetables](https://www.edwardtufte.com/notebook/graphical-timetables/).
