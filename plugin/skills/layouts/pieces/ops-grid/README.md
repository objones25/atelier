# Ops dashboard grid

A dashboard with a fixed reading order: a KPI row, one hero instrument, one main chart and a side log. Use it when one thing matters most and the rest explains it. If every panel is equally important, use small multiples. At 76rem and up, hero, chart and log sit side by side; from 44rem the chart drops to its own row; below that everything stacks in DOM order.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/ops-grid/ops-grid.css`. The page needs `tokens.css`, one theme file, and `<meta name="viewport" content="width=device-width,initial-scale=1">`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="ops-grid.css">
<div class="ops-grid" data-density="compact">
  <div class="ops-grid__areas">
    <header class="ops-grid__head"><h1>Sample storage, Building C</h1><!-- density control --></header>
    <section class="ops-grid__kpis" aria-label="Key figures">
      <div><!-- kpi tile --></div><div><!-- kpi tile --></div><div><!-- kpi tile --></div><div><!-- kpi tile --></div>
    </section>
    <section class="ops-grid__hero" aria-label="Incubator 2"><!-- dial gauge, strip chart --></section>
    <section class="ops-grid__chart"><h2>Compressor load, last 12 hours</h2><!-- horizon chart --></section>
    <section class="ops-grid__log" aria-label="Events"><!-- log tail --></section>
  </div>
</div>
```

## Knobs

- `data-density`: `compact`, `roomy`, or leave empty. Density changes gaps, padding, KPI width, KPI value size and log height.
- `--ops-grid-gap`, `--ops-grid-pad`, `--ops-grid-hero` (18rem), `--ops-grid-log` (23rem), `--ops-grid-kpi-min` (14rem).

## Accessibility and motion

Each region is a labelled section. Order in the DOM is KPIs, hero, chart, log, which is also the stacked order. In the two-column layout the log sits beside the hero, so keyboard order goes hero, chart, log there. Nothing animates.

## Versions

`ops-grid.v1.css` makes every panel an equal auto-fit card. It reflows without breakpoints, but the order of importance is lost: the gauge and the chart get the same width, the chart is squeezed into one column, and a row's height is set by its tallest neighbour. The current version names the regions, gives the hero and log fixed widths and the chart what is left, and adds density modes.

## Source

[CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container).
