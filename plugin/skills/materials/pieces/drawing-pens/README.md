# drawing-pens

Four stroke weights (cut, edge, detail, hatch) and three line types (hidden, centre, dimension) as classes for SVG, so a diagram reads by depth without colour.

## Use
Copy `drawing-pens.css`.

```html
<link rel="stylesheet" href="drawing-pens.css">
<svg viewBox="0 0 120 60" role="img" aria-label="A block in section with a hidden hole">
  <path class="drawing-pens drawing-pens--cut" d="M10 10H110V50H10Z"/>
  <path class="drawing-pens drawing-pens--hidden" d="M54 10V50M66 10V50"/>
  <path class="drawing-pens drawing-pens--centre" d="M60 4V56"/>
</svg>
```

## Knobs
- `--drawing-pens-unit`: the base width, `--border-w` held between 1px and 1.5px. The pens are 3, 2, 1.25 and 0.75 of it.
- `--drawing-pens-color` (`--ink`), `--drawing-pens-dimension` (`--ink-2`).
- `drawing-pens__label` styles SVG text.
- Widths are screen pixels whatever the `viewBox`.

## Accessibility and motion
Weight must not be the only carrier: name cut and hidden parts in labels or the SVG's `aria-label`. Forced colours use the text colour. Nothing moves.

## Source
Line weights and types as used in architectural drawing: [Life of an Architect](https://www.lifeofanarchitect.com/architectural-graphics-101-line-weight/) and [First in Architecture](https://www.firstinarchitecture.co.uk/architectural-line-weights-and-line-types/), read from search excerpts only.
