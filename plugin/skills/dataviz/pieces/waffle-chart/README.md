# Waffle chart

A share of a whole as 100 squares a reader can count. Good for test results or quota use. Four parts at most; do not use it to compare several wholes (use bullet rows).

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `waffle-chart.js`, `waffle-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="waffle-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="waffle-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.waffleChart({
  title: 'Storage quota', total: 500, unit: 'GB', restLabel: 'Free',
  parts: [{ label: 'Model checkpoints', value: 212 }, { label: 'Logs', value: 31 }],
}));
</script>
```

Signature: `atelierViz.waffleChart(options) -> HTMLElement`.

Options: `parts: [{ label, value }]` (1 to 4, values 0 or more), `total` (default the sum; the difference becomes an empty "rest"), `restLabel`, `title`, `unit`, `digits`, `format`, `size` (px, default 168). Squares are assigned by largest remainder.

## Knobs

CSS: `--waffle-1` to `--waffle-4` (default `--viz-1` to `--viz-4`).

## Accessibility and motion

Parts differ by fill texture (solid, hatch, dots, cross) as well as color, and the legend lists value and share for each. A part too small for one square says so. One tab stop; arrows move between parts. A data table is under "Data". Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[eagereyes on square pie charts](https://eagereyes.org/blog/2008/engaging-readers-with-square-pie-waffle-charts).
