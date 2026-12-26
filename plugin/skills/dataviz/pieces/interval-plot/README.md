# Interval plot

One estimate and its interval per row, with an optional baseline: experiment results, benchmark timings, evaluation scores. Use it whenever a decision rests on whether a difference is real. Do not use it for counts or totals that have no uncertainty; a bullet chart or bar says those better. The axis need not include zero, since position carries the value.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `interval-plot.js`, `interval-plot.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="interval-plot.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="interval-plot.js"></script>
<script>
document.getElementById('slot').append(atelierViz.intervalPlot([
  { label: 'Shorter signup form', value: 4.1, lo: 2.6, hi: 5.6, n: 18200 },
  { label: 'New onboarding email', value: 0.9, lo: -0.7, hi: 2.5, n: 9100 },
], { interval: '95% CI', baseline: 0, baselineLabel: 'control', unit: '%' }));
</script>
```

Signature: `atelierViz.intervalPlot(rows, options) -> HTMLElement`.

`rows`: `[{ label, value, lo, hi, n? }]`, 1 to 100, with `lo <= value <= hi`. Options: `interval` (required, what the whiskers are: `'95% CI'`, `'min to max'`), `baseline`, `baselineLabel`, `domain` `[a, b]`, `sort` (by value, largest first), `title`, `unit`, `digits`, `format`. The kit does not compute intervals; pass the ones your analysis produced.

"Includes the baseline" describes the drawn interval. It is not a significance test between two rows.

## Knobs

CSS: `--interval-ink`, `--interval-base`. Under 26rem the label takes its own line.

## Accessibility and motion

The note above the chart says what dot, line and dashed rule mean. An interval that includes the baseline gets a hollow dot, and the tooltip and table say above, below or includes in words. One tab stop; up and down move between rows. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

Not in the research notes. The form is the common dot-and-whisker (forest) plot.
