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
| `asOf` | string, `Date` or ms | when the last value was read, printed under it; an ISO date-time is shortened to local time, other strings are printed as given |
| `expires` | number | seconds after `asOf` at which the value is stale; needs an `asOf` that `Date` can read (ISO 8601) |

A stale tile keeps its value, dimmed, with a "? stale" flag and "stale, as of" under it. It drops better, worse and the normal status, from the label too, and states the change as "at the last reading". A tile left open turns stale by itself. To show a new reading, build a new tile.

Each tile sets `fig.finding`, so `atelierViz.headline(tiles)` counts it, without printing a line: stale is `cannot-tell`, outside `range` is `look`, inside is `quiet`, no range is `info`.

```js
atelierViz.kpiTile({ label: 'Error rate', values: [1.4, 1.1], unit: '%', good: 'down', range: [0.5, 2], asOf: '2026-12-27T06:00:00Z', expires: 900 });
```

## Knobs

CSS: `--kpi-stroke`, `--kpi-now`, `--kpi-band`, `--kpi-value-size` (raise it for a hero tile). Below 11rem wide the tile drops the range legend.

## Accessibility and motion

The figure label reads value, normality and delta. The arrow follows the sign of the change; better or worse is written as a word and colored; out of range is written too. The sparkline is a slider: arrow keys move through time and announce each value. While scrubbing, by pointer or keys, the headline shows that point's value and the delta line shows its time; both return on leave. A data table is under "Data". Nothing animates, so reduced motion shows the same chart. Staleness is written in words and dashed outlines, not carried by the dimming alone.

## Versions

`kpi-tile.v1.js` and `.v1.css` are the common "big number plus arrow" tile. Its problems: a rise is painted green even for build time, where a rise is bad; the percentage names no base; the sparkline is stretched to its own min and max with no reference, so noise and a real shift look alike; color is the main signal; there is no text or keyboard access to the history. The current version takes `good`, names the base, writes "better" or "worse", draws the normal band, marks low and high with their values, and has a scrubber and a table. An intermediate draft pointed the arrow by verdict (a rising build time showed ▼); the arrow now follows the sign, and the word and color carry the verdict.

## Source

Sparkline with a normal band: [Tufte, sparkline theory](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/).
