# field-contour

Topographic contour lines. With no data it is a slowly shifting backdrop, every fifth line heavier, and the pointer raises a small hill. With `elevation` it maps your own grid (terrain, snow depth, load by hour and weekday): still, tinted by height, index contours labelled with their value. The backdrop shows no real terrain; say so if a reader might think it does.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-contour/field-contour.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-contour.js"></script>

<field-contour pause-button style="min-height: 16rem; padding: var(--space-6); --field-mask: linear-gradient(90deg, transparent 64%, black 86%)">
  <h1>Upper Tamarack watershed</h1>
</field-contour>

<field-contour style="height: 16rem" unit="cm" aria-label="Snow depth survey"
  elevation="[[62,70,81,88],[75,97,131,156],[73,94,126,149],[58,69,78,90]]"></field-contour>
```

## Knobs

- `--field-contour-line` (`--line-strong`), `--field-contour-major` (`--accent`), `--field-intensity` 0.6 (1 with data).
- `--field-contour-tint` (`--viz-seq-hi`), `--field-contour-label` (`--ink`), used with data.
- Backdrop: `levels` (16, 3 to 40), `zoom` (230, hill size in CSS px).
- Data: `elevation` (property or JSON attribute; rows of finite numbers, first row at the top, 2x2 up to 40,000 cells; anything else throws), `interval` (contour step, default a 1, 2 or 5 step giving about 12 lines), `unit`, `rows` and `columns` (JSON name lists for the text twin).
- Values between samples are interpolated with a Catmull-Rom spline, so a line can bend slightly past its neighbours. It is a picture of the shape; read exact values from the table.

Lines never belong behind words. Set the mask's transparent stop past the widest line of text, and on a narrow screen fade from the top instead (`linear-gradient(transparent 68%, black 92%)`) with padding under the text for the lines to show in.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- With data, visually hidden text states the size, range and highest point, and a table lists every value up to 600 cells. Above 600 cells only the summary is given, so link the data.
- Axis titles are yours to add in HTML.

## Source

Marching squares over value noise or your grid; written for this kit. Segments are joined into whole lines, smoothed and drawn as curves through their midpoints, after [Tyler Hobbs on flow fields](https://www.tylerxhobbs.com/words/flow-fields) (steps small enough to show no sharp points).
