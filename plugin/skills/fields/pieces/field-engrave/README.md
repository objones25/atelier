# field-engrave

Parallel cut lines that bend and swell over a hidden relief, like the engraving on a banknote. For certificates, membership or billing cards, report covers, and thin section dividers. Put text on a solid plate inside it, or mask it. Not for live dashboards, and keep it to a few per page (each is its own WebGL context).

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-engrave/field-engrave.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-engrave.js"></script>

<field-engrave pause-button style="padding: var(--space-6)">
  <div style="background: var(--bg); padding: var(--space-6); max-width: 32rem; margin: auto">
    <h1>Certificate of deposit</h1>
    <p>40 seeds of Hidatsa Red bean.</p>
  </div>
</field-engrave>
```

## Knobs

- `--field-engrave-ink` (`--ink`; `--ink-3` in dark themes), `--field-intensity` 0.3 (0.22 in dark themes).
- `spacing` (7 px, at least 3), `angle` (12 degrees), `relief` (70 px of line displacement), `zoom` (260).

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- Needs WebGL. Without it the element throws and your content shows on its plain background.

## Source

Hatching over warped noise, after https://tympanus.net/codrops/2026/12/03/procedural-organic-texture/ (the code here is new GLSL, not a port).
