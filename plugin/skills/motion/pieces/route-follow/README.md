# Route follow

Puts something on an SVG path at a given fraction of its length, or moves it along at constant speed, turned to the direction of travel. Use it for a delivery or a job with a known share done, or a slow ambient loop around a diagram. Do not use it to suggest movement where nothing changes, or to orbit dots around a logo. For drawing the lines of a diagram once, use `draw-in`.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/route-follow/route-follow.js` and `route-follow.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="route-follow.css">
<route-follow progress="0.4" trail>
  <svg viewBox="0 0 200 80">
    <path data-route d="M10 60C60 0 120 100 190 30" fill="none" stroke="currentColor"/>
    <text data-at="0" data-place="Depot" x="4" y="76" fill="currentColor">Depot</text>
    <text data-at="1" data-place="Yard" x="170" y="20" fill="currentColor">Yard</text>
    <path data-subject d="M9 0L-7 -6V6Z" fill="currentColor"/>
  </svg>
</route-follow>
<script src="route-follow.js"></script>
```

`[data-route]` is the path. `[data-subject]` is what moves: draw it around 0,0 pointing right, in the same coordinates as the route (no transforms between them).

## Knobs

- `progress` (0..1): data. Set the attribute or `el.progress`; the change eases over `--dur-4`. `el.place(p)` moves without easing.
- `duration` (seconds for the whole route): time, at constant speed. It settles after 5 s; `pause-button` adds a control and keeps it going, `endless` keeps it going when the page has its own control wired to `paused`. `loop` starts again at the end.
- `trail`: draws the part covered, in `--route-follow-trail` (accent) at `--route-follow-trail-width` (4px). Not for a path with `vector-effect="non-scaling-stroke"`.
- `bank` (speed in metres per second) with `metres-per-unit`: sets `--route-follow-bank` on the subject to atan(v² / gr), signed, clamped to `bank-max` (35) degrees. The script does not rotate anything with it; the subject decides, for instance `transform: scaleY(cos(var(--route-follow-bank)))` on the wings of a top view. Side views should not bank.
- `[data-at][data-place]` on any element inside: named places, with `data-at` as the fraction of the route.
- `el.describe()`: "62% of the way, between Reading and Newbury".
- `routeFollow.table(points)`, `.locate(table, distance)`, `.lean(table, distance, options)`, `.describe(progress, places)` work without the element.

## Accessibility and motion

The element adds a visually hidden sentence with the position in words, unless it sits inside `aria-hidden="true"`, where the page is expected to say it. It is not announced on change. Give the SVG its own `<title>` if the drawing itself needs a name.

The drawing is yours, and SVG paint is not replaced in forced colours: set its `fill` and `stroke` to `CanvasText` and `Canvas` there. The trail and button are handled.

Under reduced motion and in a theme with no motion (brutalist) a `progress` route jumps straight to its value, and a timed one is a still at `progress`, or at the end of the route if there is none, with no pause button. It pauses offscreen and on hidden tabs.

## Source

Moving by length because a curve's parameter is not distance: [Pomax, tracing at fixed distances](https://pomax.github.io/bezierinfo/#tracing). Point on a path: [`getPointAtLength`](https://developer.mozilla.org/en-US/docs/Web/API/SVGGeometryElement/getPointAtLength). Lean angle: [bicycle and motorcycle dynamics](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics#Leaning).
