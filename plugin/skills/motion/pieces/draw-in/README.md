# draw-in

Draws the lines of an inline SVG once, when it scrolls into view, in the order you give. For a diagram, plan or signature where the order explains something. Do not put it on icons or decoration.

## Use
Copy `draw-in.js` and `draw-in.css`.

```html
<link rel="stylesheet" href="draw-in.css">
<draw-in speed="300" replay-button>
  <svg viewBox="0 0 200 60" role="img" style="fill:none;stroke:currentColor">
    <title>The route: along the corridor, then out</title>
    <path data-step="0" d="M10 10H190"/>
    <path data-step="1" d="M190 10V50"/>
  </svg>
</draw-in>
<script src="draw-in.js"></script>
```

## Knobs
- `speed`: CSS px of line per second (400). Time follows length.
- `replay-button`: adds "Draw again". `el.play()` and `el.finish()` do the same from script.
- `data-step` on a shape or group: a step's shapes draw together, steps in ascending order. Without it each stroked shape takes its turn in DOM order.
- Filled shapes, text and already-dashed lines are not traced. They fade in at their `data-step`, or are there from the start if they have none.
- `--draw-in-total` caps the whole drawing (4s). Gaps use `--dur-1`, fades `--dur-2`, easing `--ease-in-out`. Over 200 shapes it warns and shows the drawing finished.
- `vector-effect="non-scaling-stroke"` is safe, including on a stretched SVG: the dash is measured in screen pixels. Resizing during the few seconds of drawing is not re-measured.

## Accessibility and motion
The SVG keeps its own `<title>`; nothing is hidden from screen readers. The finished drawing is the SVG as written, so without script, in print, under reduced motion and in a theme with no motion (brutalist) it is simply there, with no replay button.

## Source
The dash-offset technique as described on [CSS-Tricks](https://css-tricks.com/svg-line-animation-works/); ordering pen strokes, [Stockio](https://stockio.com/blog/svg-line-drawing-stroke-animation).
