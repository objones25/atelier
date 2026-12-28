# Control chart

Is a change a signal, or ordinary noise? Individuals (one reading at a time) and p-charts (a share of a varying total). Limits are worked out from a baseline, flagged readings get a square, and a bracket over the exact run that broke a rule marks where it began and the reading on which the rule was first met: a run rule cannot fire before its Nth reading, and the dashed part of the bracket is the time in which nobody could yet know. A point beyond a limit is known at once. Beside the plot, on the same scale, the readings under the current limits are piled by value, with the flagged readings in their own pile (squares; dots are unflagged baseline readings, rings unflagged later ones), so a shift shows as two piles at two heights; the piles are left out of p-charts, whose limits differ from point to point, above 150 readings, and when the figure is narrower than 40rem. For a limit you already know, use `threshold-curve` or a `chart-notes` line instead.

## Use

Copy `viz-core.js` and `viz-core.css` from `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/`, plus `control-chart.js` and `control-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="control-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="control-chart.js"></script>
<script>
const values = [49.6, 47.6, 49.9, 51.3, 47.8, 51.2, 52.6, 52.4, 53.6, 52.1];
document.getElementById('slot').append(atelierViz.controlChart(
  values.map((value, i) => ({ at: `run ${i + 1}`, value })), { unit: 'l/h', title: 'Flow rate' }));
</script>
```

Signatures: `atelierViz.controlChart(rows, options) -> HTMLElement` and `atelierViz.controlLimits(rows, options)`, the calculation alone (`segments`, `signals`, `state`, `text`).

`rows`: `[{ at, value }]`, or `[{ at, count, n }]` with `chart: 'p'`; 1 to 2000, `at` unique, a `null` value or count is a gap.

## How the limits are worked out

- Individuals: centre is the baseline mean; limits are 3 sigma, with sigma the mean moving range over 1.128. No moving range is taken across a gap.
- p-chart: centre is the pooled share; limits are 3 binomial sigma for each row's `n`, held within 0 and 1.
- Rules: beyond a limit, and `runLength` (8) in a row strictly on one side of the centre. A reading on the centre line or a gap breaks a run, and so does a rebase.
- Under 20 baseline readings the limits are called provisional. Under 10, or with no spread, there are none and the state is `cannot-tell`. So is a missing latest reading, or `stale: true`.
- A stretch with no limits (for example too few readings before a rebase) is not tested: it is shaded, bracketed "not tested" and named in the finding, and only tested readings are counted. An earlier untested stretch does not stop `quiet`, because the rebase says that process is gone and nothing will test it later; an untested current stretch gives `cannot-tell`.
- p-chart rates under 1% print three significant digits; individuals with sigma under 0.1 get enough decimals to tell limits from centre. `digits` or `format` overrides both.
- An x-axis label is shown only where it fits (last, then first, then middle), and a bracket name longer than the plot wraps.
- Other run rules (2 of 3 beyond 2 sigma, trends) are not applied: each one adds false alarms.

## Knobs

Options: `chart` (`'individuals'` or `'p'`), `baseline` `[from, to]` (two `at` values; freezes the first limits), `rebase` `[{ at, reason, to? }]` (new limits from `at`, frozen over `at` to `to` if given), `runLength`, `spec` `{ lo?, hi? }` (specification limits, drawn and counted apart), `stale`, `asOf`, `title`, `unit`, `digits`, `format`, `height`.

CSS: `--control-chart-signal`, `--control-chart-limit`, `--control-chart-line`, `--control-chart-point`, `--control-chart-spec`.

## Accessibility and motion

The finding is printed first, with its state and date. The plot is one slider: arrow keys, Page Up, Page Down, Home and End read each row with its limits and any rule. A "Data" table holds every value and limit. Flagged readings are squares, limits solid or dashed, specification long-dashed, so nothing rests on colour. Nothing moves.

## Not covered

Subgroup charts with a range panel, the moving-range chart itself, c and u charts, EWMA.

## Source

[NIST individuals charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm), [NIST on run rules and frozen limits](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm), [Mohammed et al., Plotting basic control charts](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf).
