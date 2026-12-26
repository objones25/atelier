# KPI tile with context

The current value, the change against a named period, and a sparkline with the normal range, low, high and latest point. Use it for a headline number whose direction and normality matter. For a number with a fixed target, use the bullet chart.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `kpi-tile.js`, `kpi-tile.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="kpi-tile.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="kpi-tile.js"></script>
<script>
const tile = atelierViz.kpiTile({ label: 'Median build time', values: [5.9, 6.4, 7.1, 8.3], unit: 'min', good: 'down', range: [5.5, 8] });
document.getElementById('slot').append(tile);
</script>
```

Signature: `atelierViz.kpiTile(options) -> HTMLElement` (a `<figure>`).

| option | type | meaning |
|---|---|---|
| `label` | string | required |
| `values` | `(number\|null)[]` | required, oldest first; `null` is a gap; up to 5000 |
| `previous` | number | comparison base; default is the first value |
| `period` | string | names the base: "vs {period}" |
| `good` | `'up'` or `'down'` | which direction is better, default `'up'` |
| `range` | `[lo, hi]` | normal band |
| `times` | string[] | one label per value |
| `unit`, `digits`, `format` | | number formatting; with `unit: '%'` the delta is in points |

## Knobs

CSS: `--kpi-stroke`, `--kpi-now`, `--kpi-band`, `--kpi-value-size` (raise it for a hero tile). Below 11rem wide the tile drops the range legend.

## Accessibility and motion

The figure label reads value, normality and delta. The arrow follows the sign of the change; better or worse is written as a word and colored; out of range is written too. The sparkline is a slider: arrow keys move through time and announce each value. While scrubbing, by pointer or keys, the headline shows that point's value and the delta line shows its time; both return on leave. A data table is under "Data". Nothing animates, so reduced motion shows the same chart.

## Versions

`kpi-tile.v1.js` and `.v1.css` are the common "big number plus arrow" tile. Its problems: a rise is painted green even for build time, where a rise is bad; the percentage names no base; the sparkline is stretched to its own min and max with no reference, so noise and a real shift look alike; color is the main signal; there is no text or keyboard access to the history. The current version takes `good`, names the base, writes "better" or "worse", draws the normal band, marks low and high with their values, and has a scrubber and a table. An intermediate draft pointed the arrow by verdict (a rising build time showed ▼); the arrow now follows the sign, and the word and color carry the verdict.

## Source

Sparkline with a normal band: [Tufte, sparkline theory](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/).
