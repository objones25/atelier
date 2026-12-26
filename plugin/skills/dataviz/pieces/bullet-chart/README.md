# Bullet chart

One measure against a target over three qualitative bands, a row each. It replaces gauges and progress bars for budgets, coverage and service objectives. Values start at zero; it does not draw negative measures.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `bullet-chart.js`, `bullet-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="bullet-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="bullet-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.bulletChart([
  { label: 'Checkout p95 latency', value: 412, target: 350, bands: [300, 450, 700], unit: 'ms', good: 'down' },
]));
</script>
```

Signature: `atelierViz.bulletChart(rows, { title?, bandNames? }) -> HTMLElement`.

Row: `{ label, value, target, bands: [a, b, max], good?: 'up'|'down', previous?, unit?, digits?, format? }`. `bands` are rising upper edges. `good: 'down'` puts the poor (darkest) band at the high end. `bandNames` defaults to `['poor', 'fair', 'good']`.

## Knobs

CSS: `--bullet-bar`, `--bullet-target`, `--bullet-band`. Under 26rem the bar takes a full row.

## Accessibility and motion

Each row says "meets" or "misses target" with a glyph and the target number; the hollow dot on a bar is the previous value, also written in the row. Bands are shades of one ink. One tab stop; up and down move between rows. A data table is under "Data". Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[Few, bullet graph design specification](https://www.perceptualedge.com/articles/misc/Bullet_Graph_Design_Spec.pdf).
