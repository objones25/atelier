# Forecast record

Many past forecasts against what happened: mean error, mean absolute error and n for each horizon, beside a naive forecast (the last value known when the forecast was issued, labelled "last value" in the table). One horizon is drawn at a time, at first the longest one with enough outcomes to judge, with each miss hanging from the outcome line; the table compares horizons. A slider steps through issue dates; each step shows only the forecasts issued by that date and the outcome only as far as it was known then, then the miss, marked "known later". Use it in a report about forecasting quality. It is not a fan chart for one forecast looking forward.

It does not split errors into causes, weigh horizons together, score probabilities (only whether an outcome fell inside a range), handle more than one revision of an actual, or test whether two forecasters differ.

## Use

Copy `viz-core.js` and `viz-core.css` from `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/`, plus `forecast-record.js` and `forecast-record.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own).

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="forecast-record.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="forecast-record.js"></script>
<script>
document.getElementById('slot').append(atelierViz.forecastRecord({
  actuals: [{ t: '2026-01', value: 41 }, { t: '2026-02', value: 39 }, { t: '2026-03', value: 44 }, { t: '2026-04', value: 46 }],
  forecasts: [
    { issued: '2026-01', target: '2026-02', value: 42, horizon: '1 month ahead' },
    { issued: '2026-02', target: '2026-03', value: 40, lo: 37, hi: 43, horizon: '1 month ahead' },
    { issued: '2026-03', target: '2026-04', value: 45, horizon: '1 month ahead' },
  ],
}, { scored: 'the month-end count', unit: 'k' }));
</script>
```

Signature: `atelierViz.forecastRecord({actuals, forecasts}, options) -> HTMLElement`. The arithmetic alone is `atelierViz.forecastScores(data, options) -> {rows, horizons, picked, state, text, note, asOf}`; each horizon also has its own `text` and `state`.

`actuals`: `[{ t, value, published? }]`, one per period; `value: null` is a gap. `published` (default `t`) is when the value became known. Pass the version you score against and name it in `scored`.

`forecasts`: `[{ issued, target, horizon, value?, lo?, hi? }]`. `horizon` is a label such as `'1 year ahead'`. A range without `value` is scored at its midpoint. A forecast issued at or after its outcome was published is refused.

Times are all numbers, or all `YYYY`, `YYYY-MM` or `YYYY-MM-DD` strings. A date counts as the fraction of its year gone by, a missing month or day means the first, and a date that does not exist is refused.

Error is outcome minus forecast. The finding follows the picked horizon. It is `cannot-tell` when `expected` is newer than the newest outcome, or when that horizon has fewer than 3 scored forecasts and there is no sentence about all of them; otherwise it is `info`. The sentence about all of them already rests on at least 3 outcomes, so the same minimum is met. It is never `look`: the figure has no threshold for how far is too far.

The figure fires `forecast-record:date` whenever the drawing changes, with `event.detail.issued` set to the picked issue date, or `null` for all dates, so a page can keep a list beside it in step.

With `unit: '%'`, every error (mean, typical miss, per forecast) is in points (`pts`); forecasts, outcomes and ranges stay in `%`.

`formatDate` `(t) => text` prints every date shown (finding, "as of", axis, readout, tooltip, table) from the `t` you passed; its spaces become no-break spaces, and longer words get fewer axis labels. Without it, `t` is printed as it is.

It opens on the longest horizon with at least three scored outcomes; `horizon: '3 years ahead'` opens on that one instead. When every scored forecast at every horizon missed the same way, over at least three different outcomes, the finding starts with that count and the range of the misses. Horizons share outcomes, so it is not a count of independent tests and no probability is given.

Yearly actuals need `published`, the date each value became known. Without it `t: '2022'` counts as known on 1 January 2022, and a forecast made that month for 2022 is refused:

```js
atelierViz.forecastRecord({
  actuals: [
    { t: '2022', value: 104, published: '2023-02' },
    { t: '2023', value: 109, published: '2024-02' },
  ],
  forecasts: [
    { issued: '2022-01', target: '2022', value: 110, horizon: '1 year ahead' },
    { issued: '2023-01', target: '2023', value: 118, horizon: '1 year ahead' },
  ],
}, { scored: 'the first published figure' });
```

A comparison with the last value uses only the forecasts that had one (`pairedMeanAbsError` against `naiveMeanAbsError`), and says how many when that is not all of them. With none, there is no comparison.

## Knobs

Options: `scored` (required), `asOf` (read the record as of this date), `expected` (the newest period that should have an outcome), `max` (forecasts drawn, default 60; beyond it whole issue dates are thinned and the count is printed, scores still use all), `unit`, `digits` (one number of decimals is used throughout; by default it is enough to show the smallest typical miss to two figures, and a smaller non-zero difference reads "less than"), `format`, `title`, `height`.

CSS: `--forecast-record-actual`, `--forecast-record-spine`, `--forecast-record-miss`, `--forecast-record-reveal` (delay before the miss appears).

## Accessibility and motion

The finding and the score table are plain text. The horizon choice is a native radio group. "All dates" is a button; the issue-date slider is a native range input (arrows, Page Up and Down, Home and End, and the first key press from "All dates" picks the date under the thumb). Each date is read out in a live region. A "Data" table lists every forecast with its outcome and both errors. Misses are vertical bars with a foot, so they do not rest on colour. The one motion is the fade that reveals the miss after a step; with reduced motion everything appears at once.

## Source

[OBR Forecast evaluation report, June 2026](https://obr.uk/forecast-evaluation-report-june-2026/), table 3.2, for errors by horizon; the "hedgehog" drawing as in [pv magazine on IEA solar forecasts](https://pv-magazine-usa.com/2020/07/12/has-the-international-energy-agency-finally-improved-at-forecasting-solar-growth).
