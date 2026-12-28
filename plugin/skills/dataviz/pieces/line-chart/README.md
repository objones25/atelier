# Line chart

Several series over the same times, each named at the end of its line, with no legend to look up. Highlight the one or two that matter; the rest are neutral, told apart by shade and dash. Up to 12 series. Use `slope-chart` for two time points and `small-multiples` when the lines cross so often that none can be followed. The vertical scale fits the data and does not start at zero.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js` and `viz-core.css`, `line-chart.js` and `line-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own).

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="line-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="line-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.lineChart([
  { name: 'web', values: [9.8, 9.6, 8.1] },
  { name: 'api', values: [6.4, null, 7.2] },
], { times: ['Oct', 'Nov', 'Dec'], highlight: ['web'], unit: 'min', title: 'Build time' }));
</script>
```

Signature: `atelierViz.lineChart(series, options) -> HTMLElement`.

`series`: `[{ name, values }]`. `null` is a gap, but every series needs a value at the last time, where its name sits. Options: `times` (required, one label per value), `highlight`, `title`, `unit`, `digits` (by default two decimals, and two significant digits under 1), `format`, `height` (px, default 260, grows so all names fit), `breaks`, `provisionalFrom`, `provisionalAs`.

- `breaks: [{ at, reason }]` for a change of method, source or definition between the time before `at` and `at`. A rule is drawn there with the reason under the axis, and no line is joined across it ([UK Government Analysis Function](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/)).
- `provisionalFrom: time` marks that point and every later one as not final: dashed lines over a shaded tail, with `provisionalAs` (`'provisional'`, the default, `'estimate'` or `'modelled'`) written under the axis, in the tooltip and in the table.

## Forecasts that were re-estimated

Pass `revisions` when one quantity was measured and forecast several times, and the point is how the forecast moved: a finish date that keeps slipping, a budget estimate redone each quarter. The measured line is solid ink, the newest forecast is in the accent, and up to three older ones stay behind, dashed and quieter with each step, each labelled with when it was made. A sentence above the plot states the change from the first forecast to the newest.

Not for uncertainty ahead (`fan-chart`), several measured series (the plain line chart) or corrections to measured history.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="line-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="line-chart.js"></script>
<script>
const chart = atelierViz.lineChart([{ name: 'Work left', values: [100, 92, null, null, null, null] }], {
  times: ['2 Mar', '9 Mar', '16 Mar', '23 Mar', '30 Mar', '6 Apr'],
  revisions: [{ made: '2 Mar', values: [null, 66, 33, 0, null, null] }],
  target: 0, every: [7, 'day'], unit: '%',
});
document.getElementById('slot').append(chart);
// later, when a new estimate arrives
chart.revise({ made: '9 Mar', values: [null, null, 70, 48, 24, 0] });
</script>
```

- `series`: exactly one, the measured line, with `null` for times not yet measured.
- `revisions`: 1 to 24 of `{ made, values }`, oldest first. `made` is one of `times`; `values` has one entry per time, `null` up to and after the forecast's run. It starts at the measured value on `made`, and may end before or after the others, but has no gaps. `times` must reach the latest end you will add.
- `target`: the value that counts as finished, approached from the side the measured line starts on. A forecast's finish is the first time it reaches it (float residue counts as reaching it). Once the measured line runs past the time of the newest finish without getting there, the sentence says it is not finished; while the measured line is exactly at that time it still reads as planned, since the period may be running. Without `target` the sentence names the largest change at one time between the first and newest forecasts.
- `every`: what one step of `times` is, such as `[7, 'day']`, so the shift can be counted ("63 days later"). Without it the two finish labels are named. `times` are taken to be evenly spaced.
- The chart copies the data, so reusing or changing your arrays afterwards has no effect.
- `chart.revise(revision, measured?)`: adds a forecast, and the measured line if it has grown. Changing an earlier measured value throws, as does a `made` no later than the last one.

Dates sit under each forecast's end (over it for a rising line). Forecasts that end at or near one time at different values have their dates beside their own ends instead, in the order of the ends, with a leader; below 26rem those become numbers with the dates in a key. The lines and the key keep their height across `revise()`, so room for four dates is held from the start, under or over the lines and, below 26rem, in the key; a later date for which no row was held goes beside its line end, and the plot keeps its height. `times` must not repeat a label. On narrow screens the sentence has two lines held for it; one that grows to three moves what follows down by a line. `height` must be at least 64.

`highlight`, `breaks` and `provisionalFrom` do not apply, and throw. The chart has no `chartFrame`, so `chart-notes` does not attach to it. `height` is the plot's; rows for dates under or over it are added to it.

## Knobs

CSS: `--line-chart-stroke` (highlighted, or the newest forecast), `--line-chart-muted` (the rest), `--line-chart-tail` (shading behind the provisional tail), `--line-chart-measured` (the measured line when there are `revisions`).

## Accessibility and motion

One tab stop. The plot is a slider: left and right (or down and up), Page Up, Page Down, Home and End move a cursor, and each position reads out the time and every series. A "Data" table holds all values. Highlighted lines are thicker and their names bold. Break reasons and the provisional word are in the figure's label, the tooltip and the table. Under 26rem the names become numbers with a key below. Without `revisions` nothing animates.

With `revisions`, the change is a visible sentence, the slider reads the measured value and each drawn forecast, and the Data table has every revision, including those no longer drawn. Nothing moves on load. On `revise()` the old forecast stays 250 ms (our design value), then the new one moves off it over `--dur-4` with `--ease-in-out`, matched by time, while the older lines step down; a second call finishes the first. The new date and sentence are announced once. Reduced motion, and themes with no motion, show the result at once.

## Versions

Single version.

## Source

End-of-line labels as on [Our World in Data](https://ourworldindata.org/grapher/life-expectancy) and the [FT coronavirus tracker](https://ig.ft.com/coronavirus-chart/). Keeping old forecasts in view follows an idea from river maps: in [NASA's Landsat sequence of 1985 to 2023](https://svs.gsfc.nasa.gov/15021), a river's abandoned loops stay visible as thin arcs and crescent lakes.
