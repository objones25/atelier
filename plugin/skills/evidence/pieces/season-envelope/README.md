# Season envelope

Where does this week sit among past years? This year runs over the median, middle half and middle 80% of the years before it, and a gauge staff at the cursor (at the latest point when idle) carries one dot per past year at its true height, moved only sideways where dots would touch. Use it for anything with a yearly cycle. It needs 10 past years for bands, and it is not a forecast (see `fan-chart`) or a test for a trend.

## Use

Copy `viz-core.js` and `viz-core.css` from `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/`, plus `season-envelope.js` and `season-envelope.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="season-envelope.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="season-envelope.js"></script>
<script>
const rows = [];
for (let y = 2014; y <= 2026; y++)
  for (let w = 0; w < (y === 2026 ? 30 : 52); w++)
    rows.push({ date: new Date(Date.UTC(y, 0, 4 + 7 * w)).toISOString().slice(0, 10), value: 100 + ((y * 7 + w) % 13) + w });
document.getElementById('slot').append(atelierViz.seasonEnvelope(rows, { title: 'Weekly demand', unit: 'GWh' }));
</script>
```

Signatures: `atelierViz.seasonEnvelope(rows, options) -> HTMLElement` and `atelierViz.seasonStats(rows, options)`, the calculation alone.

`rows`: `[{ date: 'YYYY-MM-DD', value }]`, up to 40000, one row per week or day; `null` is a gap. The latest year in the rows is "this year"; every other year is the reference and is named under the chart. Filter the rows to change it.

## How it is worked out

- Weeks are ISO weeks (`period: 'week'`, the default) or calendar days (`'day'`).
- A past year's week 53 or 29 February is not used. This year's is drawn and compared with past years' week 52 or 28 February.
- Quantiles are linear (type 7, as Python's `statistics.quantiles(method='inclusive')`), over past years only.
- The rank counts this year among them, from whichever end is nearer, and says "joint" for ties.
- Fewer than 10 past years at a slot: no band there, and `cannot-tell` if that is the latest point. So is a missing latest value, or `stale: true`.
- The state is `look` outside the middle 80%. About one point in five of ordinary years falls outside it, so this marks where to look and is not an alarm.

When the middle 80% at the latest point is narrower than 0.1, values print with enough decimals to tell them apart; `digits` or `format` overrides.

## Knobs

Options: `period`, `stale`, `asOf`, `title`, `unit`, `digits`, `format`, `height`.

CSS: `--season-envelope-current`, `--season-envelope-band` (middle 80%), `--season-envelope-core` (middle half), `--season-envelope-dot`, `--season-envelope-gutter` (room right of the plot).

## Accessibility and motion

The finding is printed first. The plot is one slider that starts at the latest point: arrow keys, Page Up, Page Down, Home and End move the staff and read the value, rank and band. While the cursor is out, a line under the chart reads out the staff (no tooltip), and a "Data" table holds every slot. Nothing moves on its own.

## Not covered

Monthly data, a season starting in another month, mean plus or minus 2 standard deviations, naming chosen past years as lines.

## Source

[NSIDC Charctic](https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph) (median with interquartile and interdecile bands) and [Climate Reanalyzer](https://climatereanalyzer.org/clim/t2_daily/) (past years behind the current one).
