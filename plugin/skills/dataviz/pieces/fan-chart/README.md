# Fan chart

Observed history as a line, then a central forecast inside bands of stated coverage, with up to three named scenarios. For capacity, spend and finish-date forecasts. It will not render without `method`, a sentence saying how the bands were built, which is printed under the chart. If you have no basis for the bands, draw scenario lines in a `line-chart` instead. The chart cannot check that your bands are honest, only that they nest and that you have said where they came from.

## Use

Copy `viz-core.js`, `viz-core.css`, `line-chart.js`, `line-chart.css`, `fan-chart.js` and `fan-chart.css`.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="line-chart.css">
<link rel="stylesheet" href="fan-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="line-chart.js"></script>
<script src="fan-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.fanChart({
  history: [{ t: 'Nov', value: 63 }, { t: 'Dec', value: 65 }],
  forecast: [{ t: 'Jan', mid: 67, bands: [[66, 68], [65, 70]] }],
  scenarios: [{ name: 'Launch', values: [74] }],
}, { method: 'Quantiles of one-month errors over the last 24 months.', levels: [50, 90], unit: 'TB' }));
</script>
```

Signature: `atelierViz.fanChart({ history, forecast, scenarios? }, options) -> HTMLElement`.

Each forecast point has `mid` and one `[lo, hi]` per level, innermost first. Options: `method` (required), `levels` (required, 1 to 4 increasing percentages), `title`, `unit`, `digits`, `format`, `height` (px, default 280, grows so all names fit).

## Knobs

CSS: `--fan-chart-ink` (bands and central line), `--fan-chart-history`.

## Accessibility and motion

One tab stop: the plot is a slider whose value reads the observation, or the central forecast, every band and every scenario. A "Data" table lists all of them, and the method is ordinary text. The central line is dashed and history solid, so the split does not rest on color. Nothing animates.

## Versions

Single version.

## Source

[OBR on presenting forecast uncertainty](https://obr.uk/box/presenting-uncertainty-in-our-forecasts/) and [Datawrapper confidence intervals](https://www.datawrapper.de/docs/how-to-show-confidence-intervals-in-datawrapper-line-charts).
