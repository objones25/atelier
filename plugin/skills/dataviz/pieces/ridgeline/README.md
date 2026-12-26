# Ridgeline

Stacked, slightly overlapping histograms that compare how a measure is distributed across groups: latency by endpoint or by hour. Overlap hides some of the row above, so read numbers from the p50 / p95 column. No smoothing is applied.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `ridgeline.js`, `ridgeline.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="ridgeline.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="ridgeline.js"></script>
<script>
document.getElementById('slot').append(atelierViz.ridgeline([
  { name: 'GET /search', samples: [120, 150, 180, 190, 240, 520] },
  { name: 'GET /assets', samples: [30, 35, 44, 45, 60, 90] },
], { unit: 'ms', bins: 24 }));
</script>
```

Signature: `atelierViz.ridgeline(rows, options) -> HTMLElement`.

`rows`: `[{ name, samples: number[] }]`, 1 to 60. Options: `domain` `[lo, hi]` (samples outside it throw), `bins` (4 to 200, default 48), `overlap` (default 1.8), `rowHeight` (px, default 30), `title`, `unit`, `digits`, `format`. Each row is normalised to its own sample count and all rows share one height scale.

## Knobs

CSS: `--ridge-stroke`, `--ridge-fill`, `--ridge-median`. Under 30rem the p50 / p95 column is hidden.

## Accessibility and motion

One tab stop; up and down move between groups and highlight the row. The tooltip and table give n, p50, p95 and max. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[D3 ridgeline plot](https://observablehq.com/@d3/ridgeline-plot).
