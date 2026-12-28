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

## Knobs

CSS: `--line-chart-stroke` (highlighted), `--line-chart-muted` (the rest), `--line-chart-tail` (shading behind the provisional tail).

## Accessibility and motion

One tab stop. The plot is a slider: left and right (or down and up), Page Up, Page Down, Home and End move a cursor, and each position reads out the time and every series. A "Data" table holds all values. Highlighted lines are thicker and their names bold. Break reasons and the provisional word are in the figure's label, the tooltip and the table. Under 26rem the names become numbers with a key below. Nothing animates.

## Versions

Single version.

## Source

End-of-line labels as on [Our World in Data](https://ourworldindata.org/grapher/life-expectancy) and the [FT coronavirus tracker](https://ig.ft.com/coronavirus-chart/).
