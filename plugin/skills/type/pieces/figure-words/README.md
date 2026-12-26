# figure-words

Words in the prose are keyed to parts of a figure, so the reader never goes to a legend and back. Each key is a colour and a line style, on the word's underline and on the mark. Pointing at or focusing either one thickens it and fades the other lines. Use it for an explanation that walks through a chart or diagram, with four named parts at most; a fifth throws. Do not key every noun.

## Use
Copy `figure-words.js` and `figure-words.css`. Put the same `data-part` on the word and on the mark. A mark is anything with `data-part` inside an `<svg>` or a `[data-figure]` box. Label the lines in the drawing as well, so the key works on paper.

```html
<link rel="stylesheet" href="figure-words.css">
<figure-words>
  <p><span data-part="p95">p95 latency</span> rose while the <span data-part="p50">median</span> held.</p>
  <svg viewBox="0 0 300 80" role="group" aria-label="Latency, 11:00 to 17:00">
    <g data-part="p95" data-label="p95 latency, the solid line, rises from 210 to 376 ms"><path class="figure-words__hit" d="M0 60L150 55L250 15"/><path d="M0 60L150 55L250 15"/></g>
    <g data-part="p50" data-label="Median latency, the dashed line, stays near 93 ms"><path class="figure-words__hit" d="M0 72L250 71"/><path d="M0 72L250 71"/></g>
  </svg>
</figure-words>
<script src="figure-words.js"></script>
```

Give the SVG `role="group"`, not `role="img"`: its marks take focus. `.figure-words__hit` is an optional wide invisible copy of a thin line. The four styles are solid, dashed, dotted and double (dash-dot on lines). Styles for marks cover `path`, `line` and `polyline`; for filled areas add your own pattern.

## Knobs
`--figure-words-dim` (0.35: opacity of the other lines), `--figure-words-mark` (`--accent-soft`: fill behind the active word), `--figure-words-rule` (3px underline). Colours come from `--viz-1` to `--viz-4`.

## Accessibility and motion
Each word is a tab stop described by its mark's `data-label`, so a screen reader hears what the line does. Each mark is a tab stop with the same label. Escape clears the highlight. Words are never dimmed and keep the ink colour. Without script the text and figure read as normal, unkeyed, so keep direct labels in the drawing. The fade is instant under reduced motion. Forced colors keeps the line styles.

## Source
Coloured terms matching the diagram: [Bartosz Ciechanowski, Mechanical Watch](https://ciechanow.ski/mechanical-watch/) and [Red Blob Games, the little things](https://www.redblobgames.com/making-of/little-things/).
