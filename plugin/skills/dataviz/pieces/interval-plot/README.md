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

`rows`: `[{ label, value, lo, hi, n? }]`, 1 to 100, with `lo <= value <= hi`. Options: `interval` (required, what the whiskers are: `'95% CI'`, `'min to max'`), `baseline`, `baselineLabel`, `domain` `[a, b]`, `scale`, `pooled`, `sort` (by value, largest first), `title`, `unit`, `digits`, `format`. The kit does not compute intervals or pooled estimates; pass the ones your analysis produced.

- `scale: 'log'` for ratios (risk, odds, hazard), so 0.5 and 2 sit the same distance from 1. Values, baseline and domain at or below 0 are refused.
- `domain` may be narrower than the data: an interval that runs past it ends in an arrow, its numbers still printed, and an estimate outside it gets no dot. The baseline must lie inside.
- `pooled: { label?, value, lo, hi, n?, note? }` is drawn last, under a rule, as a diamond. `note` is where heterogeneity goes; a diamond over studies that disagree misleads without it ([Cochrane Handbook, chapter 10](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10)).

```js
atelierViz.intervalPlot([{ label: 'Aronson 1948', value: 0.41, lo: 0.13, hi: 1.26 }], {
  interval: '95% CI', scale: 'log', domain: [0.2, 2], baseline: 1, baselineLabel: 'no effect',
  pooled: { value: 0.49, lo: 0.34, hi: 0.70, note: 'I² = 92.2%' },
});
```

"Includes the baseline" describes the drawn interval. It is not a significance test between two rows.

## Knobs

CSS: `--interval-ink`, `--interval-base`. Under 26rem the label takes its own line.

## Accessibility and motion

The note above the chart says what dot, line and dashed rule mean. An interval that includes the baseline gets a hollow dot, and the tooltip and table say above, below or includes in words. One tab stop; up and down move between rows. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

The dot-and-whisker (forest) plot. The log axis, edge arrow and diamond follow the [metafor forest plot](https://www.metafor-project.org/doku.php/plots:forest_plot), whose BCG figures the demo and tests use.
