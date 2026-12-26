# field-tide

A card or divider whose backdrop is its own history: the series fills from the bottom as ruled water, with an optional dashed threshold and hatching above it. For capacity, storage, budget burn or water level. It is a sketch of the trend with no axis; use a chart when values must be read off.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-tide/field-tide.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-tide.js"></script>

<field-tide pause-button values="[52,55,61,60,73,78,84,87]" max="100" threshold="80" label="Disk used" unit="%"
  style="min-height: 17rem; padding: var(--space-5)">
  <h2>db-primary disk</h2>
  <p>87%</p>
</field-tide>
```

## Knobs

- `--field-tide-water` (`--ink-3`), `--field-tide-over` (`--bad`), `--field-intensity` 0.75.
- `--field-tide-backing` (`--bg`): the solid fill behind each of your direct children, so text never sits on the lines. Set it to your card color, or `transparent` if you mask instead.
- A mask can hide the data. With `max="100"` and `threshold="80"` the line sits about a quarter of the way down, so a mask that clears the top half erases it. Check that the line shows, or use no mask and keep the backing.
- `values` (property or JSON attribute, 2 to 2,000 finite numbers, oldest first), `min` (0), `max` (default the largest value), `threshold`, `label`, `unit`.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- Visually hidden text gives the latest value, range, count of readings and how many are above the threshold.
- Above the threshold differs by hatching and a dashed line, not only color.
- Only the ruled texture moves; the surface line is data and stays put.

## Source

Written for this kit.
