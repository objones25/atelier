# Bald eagle

A bald eagle soaring, drawn as an engraved plate: contour feathers on the body and wing, flight feathers as separate vanes with six splayed fingers at each tip, white head and tail, dark everything else. It soars for 8 seconds, flaps four times, and soars again. Hover, focus or "Call it in" for three deep flaps, after which its legs swing down as for a catch. Reach for it on a wildlife, survey or outdoor page, or a 404. Not as a national emblem, and not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-eagle/creature-eagle.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-eagle.js"></script>

<creature-eagle style="max-width: 48rem"></creature-eagle>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (4.5 / 4.05: room for the wings at both ends of a deep beat). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it. There is no sound.
- Call it in and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (a banked soar, wings flat, fingers spread, legs tucked) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Span about 2.4 and tail 0.35 of body length (computed from 2.05 m, 30 cm and 85 cm), dark brown with white head and tail: https://en.wikipedia.org/wiki/Bald_eagle
- The 2.5 Hz flap is a **golden eagle** figure (Gupta et al., https://arxiv.org/pdf/2412.00231); no bald eagle wingbeat was found.
- The 8 second soar and four flaps, the downstroke share of 0.55, six fingers, the outline and the feather layout are design values.
