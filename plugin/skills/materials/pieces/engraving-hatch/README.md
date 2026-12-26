# Engraving hatch

Six ruled patterns that tell chart series apart without color, and a card shadow drawn in strokes instead of blur. For stacked bars, legends, printed reports and e-ink. Past six series, group them.

## Use
Copy `engraving-hatch.css` and load them after `tokens.css`.

```html
<link rel="stylesheet" href="engraving-hatch.css">
<article class="engraving-hatch-shadow" style="background:var(--surface);padding:var(--space-5);margin:var(--space-5)">
  <div style="display:flex;gap:2px;height:2rem" role="img" aria-label="Study 6, Archive 9">
    <span class="engraving-hatch engraving-hatch--1" style="flex:6"></span>
    <span class="engraving-hatch engraving-hatch--2" style="flex:9"></span>
  </div>
  <p>
    <span class="engraving-hatch engraving-hatch--1" style="display:inline-block;width:1.4em;height:1em"></span> Study 6
    <span class="engraving-hatch engraving-hatch--2" style="display:inline-block;width:1.4em;height:1em"></span> Archive 9
  </p>
</article>
```

## Knobs
- `.engraving-hatch--1` to `--6`: diagonal, horizontal, cross, vertical bars, back diagonal, solid.
- `--engraving-hatch-ink: var(--ink)`, `--engraving-hatch-gap: 6px`, `--engraving-hatch-weight: 1.25px`.
- `.engraving-hatch-shadow` with `--engraving-hatch-depth: 10px`. Leave that much room around the card; give the card its own background. Uses `::before`.

HTML elements only: SVG shapes ignore CSS backgrounds and need an SVG `<pattern>`.

## Accessibility and motion
Give the chart an `aria-label` with the numbers and a visible key next to it. Nothing moves. In forced colors the strokes use the system text color.

## Source
Hatched shading as a print convention; the animated etching in https://tympanus.net/codrops/2026/12/03/procedural-organic-texture/ is the heavier shader version.
