# field-rain

Rain whose density and pace follow a live number, such as requests per second, with failed requests falling as crosses. For a status panel or a service list where one glance should say quiet or busy. It is an impression, so print the number too.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-rain/field-rain.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-rain.js"></script>

<field-rain pause-button value="1240" max="3000" errors="0.012" label="Edge requests" unit="req/s" style="min-height: 16rem; padding: var(--space-6); --field-mask: linear-gradient(90deg, transparent 20%, black 75%)">
  <h2>Edge traffic</h2>
  <p>1,240 req/s, 1.2% errors</p>
</field-rain>
```

## Knobs

- `--field-rain-drop` (`--ink-3`), `--field-rain-error` (`--bad`), `--field-intensity` 0.85.
- `--field-rain-backing` (`--bg`): the solid fill behind each of your direct children, so no streak runs through text. Set it to your card color, or `transparent` if you mask instead.
- `value`, `max` (1000; values above it draw as full), `errors` (share 0 to 1), `label`, `unit`. Update the attributes to change the rain.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- Visually hidden text reads label, value and error percentage. It is not a live region, so frequent updates are not announced.
- Failures differ by shape, not only color.
- The still frame keeps the density and the crosses.

## Source

Written for this kit.
