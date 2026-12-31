---
name: dataviz
description: Small, dense, accessible SVG charts as dependency-free vanilla JS (KPI tile with sparkline, bullet chart, horizon chart, calendar heatmap, waffle, uptime strip, small multiples, ridgeline, Marey timetable for pipelines, interval plot, slope chart, sparkline table, line and fan charts with notes, a forecast shown against its earlier versions, quantile dot plot, quota meter, signal stack, limit bank, train formation by platform sector, inline sparkline, uncertain date spans, scale bar, true-scale size comparison, ranked category scale). Use when building or restyling a dashboard, status page, ops or lab monitor, or report in plain HTML, or when a page needs a compact chart without a chart library. Not for working out whether a change is real, which units differ or whether a target will be met (the evidence kit), large exploratory charts, zoom and pan, or thousands of marks per view.
---

# atelier dataviz

Most pieces are functions on `window.atelierViz` that take plain data and return a `<figure>` holding SVG, HTML labels, tooltips and a data table (chart-notes annotates one; inline-spark, scale-bar, size-compare, lane-timeline, threshold-curve and limit-bank are custom elements; limit-bank also has a function form; rank-scale is CSS on two lists). They size themselves with percentages and take every color from tokens, so resizing and theme changes need no redraw and there is nothing to destroy. To update data, build a new element and `replaceWith` the old one.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Pieces

| piece | answers | call |
|---|---|---|
| kpi-tile | what is it now, is that normal | `kpiTile({label, values, previous, good, range})` |
| bullet-chart | are we at target | `bulletChart(rows)` |
| horizon-chart | which of many series is busy, and when | `horizonChart(series)` |
| calendar-heatmap | what is the daily rhythm | `calendarHeatmap(days)` |
| waffle-chart | how much of the whole | `waffleChart({parts, total})` |
| uptime-strip | which days went wrong | `uptimeStrip(services)` |
| small-multiples | how do entities differ over time | `smallMultiples(series)` |
| ridgeline | how are values spread in each group | `ridgeline(rows)` |
| marey-chart | where do runs wait or slow down | `mareyChart(runs, {stages})` |
| string-timetable | when and where do services in both directions pass | `stringTimetable(trips, {stops})` |
| lane-timeline | what is on when, across lanes, and what is on now | `<lane-timeline from to scale>` around nested lists |
| threshold-curve | when is a quantity above or below a limit | `<threshold-curve points threshold>` |
| interval-plot | is the difference real | `intervalPlot(rows, {interval, baseline})` |
| slope-chart | who moved between two dates | `slopeChart(items, {labels})` |
| sparkline-table | many trends beside their numbers | `sparklineTable(rows, {times})` |
| line-chart | how do several series move, named at the line end | `lineChart(series, {times})` |
| line-chart with `revisions` | how has the forecast moved | `lineChart([measured], {times, revisions, target, every})`, then `.revise(next)` |
| chart-notes | what happened here (notes on line, fan or slope charts) | `chartNotes(figure, notes)` |
| fan-chart | where is it heading, and how sure | `fanChart({history, forecast}, {method})` |
| quantile-dots | what are the chances of missing a threshold | `quantileDots(samples, {method, threshold})` |
| quota-meter | when does the allowance run out | `quotaMeter({label, used, limit, periodStart, periodEnd, asOf})` |
| inline-spark | what shape is the number in this sentence | `<inline-spark>` |
| date-span | when, with dates that are uncertain or open | `dateSpan(rows)` |
| scale-bar | how long is this on a plan or image | `<scale-bar>` |
| size-compare | how big is this beside something familiar | `<size-compare unit>` around a list of silhouettes |
| rank-scale | which named step is this, and what lies either side | `class="rank-scale"` (CSS only) |
| signal-stack | when did each of up to 8 unlike signals leave its normal range | `signalStack(signals, {zone, events})` |
| limit-bank | which of many readings needs me, and is each current | `<limit-bank>` or `limitBank(readings)` |
| train-formation | where does each coach stop on the platform, and which has room | `trainFormation({label, sectors, coaches})` |

Use `revisions` when one quantity was forecast several times and the slippage is the point: a finish date or burn-down re-estimated in a project report, a yearly budget estimate redone each quarter. It needs the date and values of each forecast over the same times. Not for uncertainty ahead (fan-chart), several measured series (plain line-chart) or corrections to measured history.

Each piece is `${CLAUDE_SKILL_DIR}/pieces/<name>/<name>.js` and `.css` (rank-scale has no `.js`). Signatures and options are in each README.

Options worth knowing: interval-plot takes `scale: 'log'` for ratios, a `domain` whose overruns end in an arrow, and a `pooled` row. line-chart takes `breaks` (no line is joined across) and `provisionalFrom`. kpi-tile takes `asOf` and `expires`, and goes stale by itself. threshold-curve takes `projected-from` and dashes the projection.

`viz-core.js` also serves hand-built figures and the `evidence` kit: `v.scale` and `v.frame` (numeric axes, optionally log), `v.scrub` (a shared cursor), `v.places` (decimals to print), `v.finding` (a printed verdict on `figure.finding`) and `v.headline` (the worst of several).

## Install

1. Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `${CLAUDE_SKILL_DIR}/assets/viz-core.css`, and the `.js` and `.css` of the pieces you use. fan-chart also needs `line-chart.{js,css}`. scale-bar, size-compare, rank-scale and lane-timeline need no core. lane-timeline and threshold-curve take the same `from`, `to`, `now` and `scale`, so one stacks over the other on a shared time axis.
2. Load the `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` (and a theme), or map the project's own variables onto the ones used here:

```css
:root {
  --ink: ...; --ink-2: ...; --ink-3: ...; --bg: ...; --surface: ...;
  --line: ...; --line-strong: ...; --accent: ...; --accent-soft: ...; --focus: ...;
  --good: ...; --warn: ...; --bad: ...;
  --viz-1: ...; --viz-2: ...; --viz-3: ...; --viz-4: ...; --viz-seq-lo: ...; --viz-seq-hi: ...;
  --font-body: ...; --font-display: ...; --font-mono: ...;
  --weight-body: 400; --weight-strong: 600; --weight-display: 500; --tracking-display: -0.01em;
  --text-xs: .75rem; --text-s: .875rem; --text-xl: 1.5rem; --text-2xl: 2rem;
  --space-1: .25rem; --space-2: .5rem; --space-3: .75rem; --space-4: 1rem;
  --radius-s: 3px; --border-w: 1px;
}
```

3. Load `viz-core.js` before any piece, then `append()` the returned element.
4. If a chart sits on something other than `--surface`, set `--viz-surface` to that color on the container. It colors the gaps, rings and texture cuts.

Bad input (NaN, strings, unequal lengths, out of range) throws. Pass `null` for a missing sample; do not send 0 or the previous value.

## Taste rules

- Say which way is good (`good: 'down'` for latency, errors, cost). Name the comparison period.
- Give a normal range or a target whenever one exists. A number alone says little.
- One measure, one scale. Keep shared scales in multiples and horizon rows.
- One accent per tile; history is ink. Status colors only for status, always with a word or glyph.
- Put charts on quiet panels: a border or surface step, no gradients, glows or icons beside the number.
- Show the interval when a decision depends on a difference. Say what kind of interval it is.
- Do not remove the data table or the focus styles to save space.
- Charts sit on `--surface` with a `--frame` border. Do not draw them on the theme `--backdrop`: grids and scanlines read as data.
- Use `--viz-1` to `--viz-6` in order. In the atelier themes neighbouring slots pass a colorblind and normal-vision check, except eink, which is greyscale: its greys cannot meet the lightness and chroma limits, so give every series a label, texture or line style. Keep the waffle chart's textures in every theme.

