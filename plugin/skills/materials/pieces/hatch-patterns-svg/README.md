# Hatch patterns for SVG

The six engraving hatches as SVG fills, so bars and areas in an SVG chart stay readable without color. Numbers 1 to 6 match the `.engraving-hatch--N` CSS classes, so an HTML legend can use those. Past six series, group them.

## Use
Copy `hatch-patterns-svg.js` and load after `tokens.css`.

```html
<script src="hatch-patterns-svg.js"></script>
<svg id="c" viewBox="0 0 200 80" width="200" role="img" aria-label="River 40, wells 14">
  <rect id="a" width="60" height="80" stroke="currentColor"/>
  <rect id="b" x="70" y="52" width="60" height="28" stroke="currentColor"/>
</svg>
<script>
  const fill = hatchPatterns(document.getElementById('c'));
  document.getElementById('a').setAttribute('fill', fill(1));
  document.getElementById('b').setAttribute('fill', fill(3));
</script>
```

## Knobs
- `hatchPatterns(svg, { gap: 6, weight: 1.25 })` returns `fill(n)`, `n` from 1 to 6. Sizes are in the SVG's user units, so they scale with the viewBox.
- `--engraving-hatch-ink: var(--ink)`, set on the `svg` or an ancestor.

The defs are added once per `svg` (repeat calls return the same function, and their options are ignored). A pattern takes its colors from where it is defined, so one copy per document would not follow themed sections. If your code clears the `svg` on redraw, create a new `svg` element instead, or the defs go with it. A `preserveAspectRatio="none"` chart stretches the hatches.

## Accessibility and motion
Give the chart an `aria-label` or `<title>` with the numbers, and a key or direct labels. Outline each shape. Theme changes apply without redrawing. Nothing moves.

## Source
SVG `<pattern>` element; same patterns as the `engraving-hatch` piece.
