# quantile-dots

A distribution drawn as a fixed number of equally likely dots, with a threshold you can move: "4 in 20 above 300 ms". Readers count instead of judging area under a curve. For the chance of missing a latency target, an arrival time or a finish date. Not for comparing many groups (use `ridgeline`) or a forecast over time (use `fan-chart`).

It will not render without `method`, a sentence saying where the samples came from, which is printed under the plot.

## Use
Copy `viz-core.js`, `viz-core.css`, `quantile-dots.js` and `quantile-dots.css`.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="quantile-dots.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="quantile-dots.js"></script>
<script>
document.getElementById('slot').append(atelierViz.quantileDots(
  [182, 205, 214, 231, 240, 244, 262, 290, 335, 480],
  { method: 'Ten timed requests, 24 December.', unit: 'ms', threshold: 300 },
));
</script>
```

Signature: `atelierViz.quantileDots(samples, options) -> HTMLElement`. Options: `method` (required), `dots` (20; 10 to 100, and above 50 counting stops being quick), `threshold` (moved to the nearest column edge), `title`, `unit`, `digits`, `format`.

Dot `i` of `n` is the sample quantile at `(i + 0.5) / n`, with linear interpolation. Columns are equal steps of 1, 2 or 5 times a power of ten, and hold values above their left edge up to and including their right edge. The count is in dots, so it is a chance rounded to 1 in `n`. Events rarer than that do not show; say so where a tail matters.

## Knobs
`--quantile-dots-color` (`--ink-2`), `--quantile-dots-past` (`--accent`), `--quantile-dots-size` (1.5rem at most per dot).

## Accessibility and motion
The plot is an image named with the range and the current count. The threshold is a native range input whose value reads as the count sentence. Dots past it are hollow as well as recoloured. A "Data" table lists every dot's quantile, and the method is ordinary text. Nothing animates.

## Source
Quantile dot plots: [Wilke, Fundamentals of Data Visualization, visualizing uncertainty](https://clauswilke.com/dataviz/visualizing-uncertainty.html).
