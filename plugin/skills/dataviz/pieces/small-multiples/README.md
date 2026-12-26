# Small multiples

One small line panel per entity on one shared y scale, with the average of all panels dashed behind each. Use it where overlaid lines would tangle. For more than about thirty rows, use the horizon chart.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `small-multiples.js`, `small-multiples.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="small-multiples.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="small-multiples.js"></script>
<script>
document.getElementById('slot').append(atelierViz.smallMultiples([
  { name: 'Wet lab', values: [430, 610, 900, 640] },
  { name: 'Dry lab', values: [420, 480, 520, 500] },
], { times: ['09:00', '12:00', '15:00', '18:00'], unit: 'ppm' }));
</script>
```

Signature: `atelierViz.smallMultiples(series, options) -> HTMLElement`.

`series`: `[{ name, values: (number|null)[] }]`, 1 to 100, equal lengths. Options: `times`, `title`, `unit`, `digits`, `format`, `panelHeight` (px, default 56), `sort` (order panels by latest value). The scale always includes zero.

## Knobs

CSS: `--multiples-stroke`, `--multiples-ghost`, `--multiples-panel` (minimum panel width).

## Accessibility and motion

The shared scale is written above the grid. Each panel is a slider and moves a cursor in all panels; up and down change panel. DOM order equals visual order. A data table is under "Data". Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[Datawrapper, small multiple line charts](https://academy.datawrapper.de/article/77-how-to-create-small-multiple-line-charts).
