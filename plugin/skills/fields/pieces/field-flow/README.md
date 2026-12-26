# field-flow

Arrows drawn from a real vector field: wind, current, drift, commuter flow. Longer and heavier means faster; at or above `strong` an arrow gets a second barb and the accent. One station is a 1x1 grid. It draws nothing without data: use another field if you only want texture.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-flow/field-flow.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-flow.js"></script>

<field-flow pause-button style="height: 18rem" unit="kn" strong="16" max="22" aria-label="Harbor wind"
  vectors="[[[4,4],[8,5],[11,3]],[[6,6],[12,6],[18,2]]]"></field-flow>
```

## Knobs

- `--field-flow-stroke` (`--ink-3`), `--field-flow-strong` (`--accent`), `--field-intensity` 0.8.
- `vectors` (property or JSON attribute): rows, north first, of `[east, north]` pairs giving where the flow goes, up to 10,000. For a meteorological "wind from `d` degrees at speed `s`", `east = -s * sin(d)`, `north = -s * cos(d)`.
- `max` (speed of a full-length arrow, default the fastest value), `strong`, `unit`, `spacing` (34 px, at least 16).
- As a card backdrop behind text, mask it or set `--field-intensity` to 0.3 or less.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- Visually hidden text gives the fastest reading with its compass direction, and a table of every vector up to 300.
- Fast arrows differ by a second barb and weight, not only color.

## Versions

`field-flow.v1.js` was a decorative lattice of hairline strokes turned by noise, steered by one heading. It was close to invisible on light themes and its variation was invented. v2 draws only the data it is given, with arrowheads and weights that read at a glance.

## Source

Written for this kit.
