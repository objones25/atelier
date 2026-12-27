# Cohort grid

Do newer cohorts stay longer, and what hit all of them at once? A retention triangle as a real table with the number in every cell. "Age" lines cohorts up by time since they started; "Calendar date" shifts each to its start date, so a dated event runs as one line through all of them. For one cohort, use a line chart or `survival-steps`.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/viz-core.js` and `viz-core.css`, `cohort-grid.js` and `cohort-grid.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="cohort-grid.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="cohort-grid.js"></script>
<script>
document.getElementById('slot').append(atelierViz.cohortGrid([
  { start: '2026-03-01', size: 1000, retained: [1000, 500, 420] },
  { start: '2026-03-02', size: 500, retained: [500, 400, { value: 90, incomplete: true }] },
], { period: 'day', measure: 'on', events: [{ at: '2026-03-03', text: 'outage' }] }));
</script>
```

Signature: `atelierViz.cohortGrid(cohorts, options) -> HTMLElement`.

`cohorts`: 1 to 60 of `{ start: 'YYYY-MM-DD', label?, size, retained }`, in start order. `retained[k]` belongs to period k: a number, `null` (not recorded, shown as "no data", never zero) or `{ value, incomplete: true }` for a period still running. `retained[0]` equals `size`. Leave future periods out. Up to 60 periods.

Options:

- `period` (required): `'day'`, `'week'` or `'month'`. Weekly cohorts start whole weeks apart; monthly ones on day 01.
- `measure` (required): `'on'` (active in that period) or `'on or after'` (in that period or any later one; a count that rises is refused).
- `basis`: `'count'` (default, never above size) or `'revenue'`, where `size` is starting revenue and a share may pass 100%.
- `average`: `'pooled'` (default, total retained over total size) or `'simple'` (mean of the cohorts' shares). Complete cells only, named in the finding and the last row, with the number of cohorts.
- `events`: up to 4 of `{ at: 'YYYY-MM-DD', text }`. Each is a line down the left edge of the period that contains the date (the legend says so when the date falls later in it), named at the top: over the column by date, over its first tick by age. Keep `text` short: a name the scroll edge would cut is left out of the header, and the legend still has it. An event dated before the first period or after the last is drawn in neither view and the legend says it is outside; the age view also says when no cohort has reached that age.
- `view` (`'age'` or `'calendar'`), `title`, `asOf`, `format` (for sizes).

`atelierViz.cohortTable(cohorts, options)` is the calculation alone: `{ rows, averages, columns, events }`.

The finding reports the pooled or mean value for the first and the latest period that at least 2 complete cohorts have reached. With none, it says it cannot tell. Each column averages a different set of cohorts, so a rise along the average row can come from older cohorts alone remaining.

A share short of everyone that would round to 100% prints as ">99%" (and ">100%" just above it), one that would round to 0% as "<1%".

## What it does not cover

It does not test whether one cohort differs from another, does not decide which periods are complete (the caller marks them), and does not compute retention from raw events.

Columns have one width in both views. Under 30rem the age view shrinks period 0 to a sliver and says "100% at week 0" in the caption; a line above the table says when it scrolls sideways. The scrolling box ends on a column edge and snaps to columns, so a number is never half hidden.

## Knobs

CSS: `--cohort-grid-fill`, the cell shade (default `--viz-seq-hi`). The shade is relative to the highest share after period 0.

## Accessibility and motion

The grid is a table with row and column headers; every cell states its number, "so far" or "no data" in text, so shade and hatching add nothing a screen reader misses. The view buttons report which is pressed. The scrolling region takes focus and arrow keys, and the cohort column stays put. A "Data" table holds the counts behind the shares. Event lines differ by line style. Nothing animates.

## Source

Conventions from [PostHog](https://posthog.com/docs/product-analytics/retention) (mark unfinished periods, say which average), [Amplitude](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret) ("on" and "on or after" are different measures) and [Mixpanel](https://docs.mixpanel.com/docs/reports/retention), whose example the tests use. Mixpanel prints 56% with its own weighting; the pooled figure from the same inputs is 60%.
