# Target path

From actual values to a target value and date: the pace needed from the latest actual, the pace averaged over a named window, a dashed line for "if that average continued", and the gap at the deadline dimensioned like an engineering drawing. Use it for targets above or below today, including zero. Use `quota-meter` for an allowance used up within one period, and `bullet-chart` when there is no date.

It is not a forecast. It does not model seasonality, give an uncertainty range, or carry an average further than the window it was measured over (then no shortfall is given).

## Use

Copy `viz-core.js` and `viz-core.css` from `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/`, plus `target-path.js` and `target-path.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own).

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="target-path.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="target-path.js"></script>
<script>
document.getElementById('slot').append(atelierViz.targetPath({
  values: [{ t: 2010, value: 100 }, { t: 2017, value: 80 }, { t: 2024, value: 62 }],
  target: { t: 2030, value: 40 },
}, { window: [2010, 2024], unit: 'Mt', title: 'Emissions' }));
</script>
```

Signature: `atelierViz.targetPath({values, target, milestones?}, options) -> HTMLElement`. The arithmetic alone is `atelierViz.targetPace(data, options)`.

`values`: `[{ t, value }]`, `null` is a gap. `target`: `{ t, value }`. `milestones`: `[{ t, value, label? }]`, judged once their date has passed. Times are numbers, or `YYYY`, `YYYY-MM` or `YYYY-MM-DD` strings (then a pace is per year). A date counts as the fraction of its own year that has gone by, leap years included, so a day is 1/365 or 1/366. A month without a day means its first day, so monthly points are spaced by the real length of each month; a year alone is that whole number. A date that does not exist is refused.

With `unit: '%'`, a difference between two percentages (the shortfall or margin, a missed milestone, a linear pace) is in points (`pts`); the values themselves stay in `%`.

The average is carried forward only as far as the window reaches when laid again from the latest actual. Dates are compared by calendar months and days, with a month end staying a month end, so 29 February never decides whether two years back cover two years forward.

The observed pace is taken between the two ends of `window` only; values in between do not enter it, so choose ends that are not freak years.

The finding is `look` when the observed pace is slower than needed (or the target date has passed short of it), `quiet` when it is at least as fast or the latest actual is at the target, and `cannot-tell` with one actual or when `expected` is newer than the latest.

Values get at least the usual two decimals, and more when the gap to the target or the shortfall needs them to show two figures; the value the average would end at keeps one more decimal than the shortfall.

`formatDate` `(t) => text` prints every date shown (finding, "as of", axis, readout, tooltip, table) from the `t` you passed; its spaces become no-break spaces, and longer words get fewer axis labels. Without it, `t` is printed as it is.

## Knobs

Options: `window` `[from, to]` (default: first to latest actual; `to` may be left out, and is then the newest actual; anything else that is not such a pair is refused), `path` (`'linear'` default, or `'compound'`, refused if any value is at or below zero), `good` (`'up'` or `'down'`, needed only when it cannot be read from the values), `expected`, `per` (the word for one time unit when times are numbers, default `'year'`), `unit`, `digits`, `format`, `title`, `height`.

CSS: `--target-path-actual`, `--target-path-required`.

## Accessibility and motion

The finding carries both paces and the gap. The actuals are one tab stop; arrows move between them. A "Data" table holds actuals, milestones, the continued value and the target. Lines are told apart by weight and dash as well as colour. Nothing moves.

## Source

Required against observed pace as in the [CCC 2025 progress report](https://www.theccc.org.uk/publication/progress-in-reducing-emissions-2025-report-to-parliament/) and [Eurostat's assessment of indicator trends](https://ec.europa.eu/eurostat/documents/d/sdi/eu-dg-assessment-approach-2026-06-03).
