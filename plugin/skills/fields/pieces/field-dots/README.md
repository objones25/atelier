# field-dots

A dot matrix that breathes, and swells around the pointer. Give it a `word` (a version number, a latency, a count) and the matrix spells it in the accent using the theme display face: a release hero or a stat sign with no image. Keep words to a few characters, and keep body text off the letters. Below 40rem, an element with content puts the word in its own band under that content.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-dots/field-dots.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-dots.js"></script>

<field-dots pause-button word="4.2" word-align="right" gap="11" style="min-height: 18rem; padding: var(--space-6)">
  <h1>Release 4.2 is live</h1>
</field-dots>
```

## Knobs

- `--field-dots-dot` (`--line-strong`), `--field-dots-hot` (`--accent`), `--field-intensity` 0.7.
- `word`, `word-align` (`left`, `center`, `right`), `gap` (14 px, at least 6).

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- `word` is repeated in visually hidden text. If it needs context ("p95 latency"), add a heading.
- The pointer lens is decoration only and is off in the still state.

## Source

Written for this kit.
