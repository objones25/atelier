# Scale bar

A bar with a round length (1, 2 or 5 × 10ⁿ) that stays true while the drawing it measures is resized. Use it under plans, sections, maps, micrographs and screenshots. A written ratio such as "1:100" is wrong as soon as the figure changes size. Do not add one to a picture with no real scale.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/scale-bar/scale-bar.css` and `scale-bar.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="scale-bar.css">
<svg id="plan" viewBox="0 0 800 260" width="100%" role="img" aria-label="Weir section"><path d="M0 200H250L300 70H360L640 200H800" fill="none" stroke="currentColor"/></svg>
<scale-bar for="plan" per-unit="15" unit="mm"></scale-bar>
<script src="scale-bar.js"></script>
```

## Knobs

- `for` with `per-unit`: the id of an `<svg>` with a `viewBox` (real length of one viewBox unit) or an `<img>` (of one natural pixel).
- `per-px`, without `for`: real length of one CSS pixel. Use it for a canvas or a zoomable view and set it when the zoom changes.
- `unit`: printed after the number. No conversion is done, so choose a unit that gives readable numbers.
- `--scale-bar-max` (10rem), `--scale-bar-color`.
- `el.update()` after a CSS transform, which `ResizeObserver` does not report. `scaleBar.pick(units_per_px, max_px)` returns `{ value, px }`.

A drawing stretched unevenly throws, because one bar could not be true both ways. A drawing with no size hides the bar.

## Accessibility and motion

The element is an image named "Scale: this bar is 2,000 mm", with the same length printed under it. It is not announced when it changes. The two segments are borders, so forced colours keep them. Nothing animates.

## Source

[Ordnance Survey guidance on scale](https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/scale).
