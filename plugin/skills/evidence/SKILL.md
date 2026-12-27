---
name: evidence
description: Figures that work a finding out of raw data and print it in words, or say they cannot tell, as dependency-free vanilla JS and SVG. Use when someone asks "is this change real or noise", "which sites, stores or clinics are really different", "were our forecasts right", "do customers stay", "how long until it fails or they leave", "what moved the total", "will we hit the target", "is this week unusual for the time of year", "can the new measurement replace the old one" or "which combinations occur together" (control chart, funnel plot, forecast track record, cohort retention, Kaplan-Meier, waterfall bridge, target pace, season envelope, Bland-Altman, UpSet set matrix). Also for a dashboard or report that must lead with one honest top line. Not for just drawing values (line, bar, sparkline, KPI tile, heatmap, fan chart), which is atelier's dataviz kit.
---

# atelier evidence

Each piece is a function on `window.atelierViz` that takes raw data, does the arithmetic, and returns a `<figure>` with the finding printed above the drawing and the real values in a data table. The finding also sits on `figure.finding` as `{ state, text, asOf? }`. Bad input throws; a missing value is a gap, never zero.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); it is not substituted in files you open.

## Pieces

| piece | the question | data it needs | not when |
|---|---|---|---|
| control-chart | is this change a signal or ordinary noise, and since when | `[{at, value}]`, or `[{at, count, n}]` for a share; limits need 10 baseline readings, and under 20 are called provisional | the limit is already known (`threshold-curve` or a `chart-notes` line); you need subgroup, c, u or EWMA charts |
| funnel-limits | which units differ by more than chance, given their size | per unit `{name, events, n}`, or `{name, observed, expected}` | rates need case-mix adjustment (bring your own expected counts); you want change over time or a reason |
| season-envelope | where does this week sit among past years | `[{date, value}]`, daily or weekly; bands need 10 past years | monthly data; a forecast (`fan-chart`) or a trend test |
| survival-steps | how long until it happens, when some cases are unfinished | 1 to 4 groups of `[time, happened]` rows | every case has finished; another outcome can remove a case for good; you must show two groups differ (it runs no test) |
| cohort-grid | do newer cohorts stay longer, and what hit them all at once | per cohort `{start, size, retained: [...]}`, unfinished periods marked | there is one cohort (a line chart or `survival-steps`); you need raw events turned into retention, or a test between cohorts |
| bridge-chart | what moved the total from A to B | a start, signed steps and an end that your analysis already split | quantities move between stages (`flow-bands`); you need the price, volume and mix split computed, or the cause |
| forecast-record | how good were our past forecasts | outcomes, and each forecast with its issue date, target and horizon; 3 scored per horizon | one forecast looking forward (`fan-chart`); you need probability scoring or a test between forecasters |
| target-path | is the pace enough to reach the target in time | dated actuals and a target value and date | there is no date (`bullet-chart`); an allowance used within one period (`quota-meter`); you need a forecast |
| agreement-plot | can the new measurement replace the old one | pairs `[a, b]` in the same units, and the difference you could live with; 10 pairs | repeated readings of one item, or three or more methods |
| set-matrix | which combinations of sets occur together, and how often | items `{sets: [...]}` or counts `{sets, count}`, up to 20 sets | only pairwise links matter (`adjacency-matrix`); you need to know whether an overlap beats chance |

Each piece is `${CLAUDE_SKILL_DIR}/pieces/<name>/<name>.js` and `.css`. Signatures, options and exact rules are in each README; read it before calling.

## Install

1. Copy `viz-core.js` and `viz-core.css` from `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/`, plus the `.js` and `.css` of the pieces you use. The core lives in the dataviz kit and is not duplicated here.
2. Load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or map the project's variables onto the contract (the dataviz `SKILL.md` lists the ones these figures read). The page must be UTF-8.
3. Load `viz-core.js` before any piece, then `append()` the returned element.

## One top line

`atelierViz.headline([figA, figB, figC])` returns the worst finding among the figures: act, then look, then cannot-tell, and among equals the first in the list, so put the figure that answers the page's question first. Print it with `atelierViz.finding(element, result)`. A figure that cannot tell blocks "Nothing needs you."

cohort-grid, forecast-record, set-matrix, survival-steps and an agreement-plot without `acceptable` never give a verdict (`info`, or `cannot-tell`). A page made only of them has judged nothing, so `headline` returns the first one's finding with the state `info`, never "Nothing needs you."

## Rules

- Keep the finding's limits in your own headings. A point inside limits has not been shown to be the same, and the piece does not say what caused anything.
- Name the method where the reader meets it, and label invented data as sample data.
- Read at a glance: control-chart, funnel-limits, season-envelope, bridge-chart, target-path. Read closely, in a report: survival-steps, cohort-grid, forecast-record, agreement-plot, set-matrix.
