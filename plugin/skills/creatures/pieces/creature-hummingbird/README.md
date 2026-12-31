# Ruby-throated hummingbird

A ruby-throated hummingbird hovering beside a trumpet flower, drawn as an engraved plate, with the accent on its throat. Head and body hold dead still while the wings row forward and back in a figure eight and turn over at each end. The real 42 beats a second cannot be shown on a screen, so they are drawn at 7.5, eight crisp poses a beat, and the caption gives both. Hover, focus or "Feed" and it moves to the flower and puts its tongue in. Reach for it on a garden, nature or pollinator page, or an empty state. Not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-hummingbird/creature-hummingbird.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-hummingbird.js"></script>

<creature-hummingbird style="max-width: 48rem"></creature-hummingbird>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the throat, and nothing else).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (2.85 / 1.85). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it. There is no sound.
- Feed and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (body tilted about 45 degrees, wings at the forward end of the stroke) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Wingbeat 42 Hz (model input; 43 ± 2 Hz was measured in rufous hummingbirds), stroke amplitude 114 degrees, stroke plane 12 degrees, wing 44.7 mm, mean chord 11.7 mm: https://pmc.ncbi.nlm.nih.gov/articles/PMC4233705/
- Figure-eight wingtip path: https://en.wikipedia.org/wiki/Hummingbird. Bill up to 2 cm: https://en.wikipedia.org/wiki/Ruby-throated_hummingbird
- The 8 cm body length, the 7.5 Hz display rate, the feeding dart, the flower and the outline are design values.
