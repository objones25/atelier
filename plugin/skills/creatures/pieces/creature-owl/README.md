# Barn owl

A barn owl on a fence post, drawn as an engraved plate: a heart-shaped facial disc with a dark-edged ruff, small black eyes, a smooth spotted breast, a mottled back and long feathered legs. Left alone it looks about, turning its head as far as over its own shoulder, and blinks. It turns its face to the pointer. "Flush it", or keyboard focus on that button, puts it up off the post for two seconds before it settles again. Reach for it on a night-job report, a search with no results or a 404. Not as a mascot for cleverness, and not under about 360 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-owl/creature-owl.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-owl.js"></script>

<creature-owl style="max-width: 36rem"></creature-owl>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (2.9 / 2.75). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

The view draws back while the owl is in the air, so that the open wings fit.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the owl is doing and where it is looking; the same line is shown under it. There is no sound.
- Flush it, and Pause motion, are buttons with a visible focus ring. Following the pointer adds nothing that the idle looking does not show.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (perched, wings folded, face to the viewer) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Length 33 to 35 cm, wingspan 80 to 95 cm, short square tail, feathered legs, pale heart-shaped disc, black eyes: https://en.wikipedia.org/wiki/Western_barn_owl
- The head and neck turn as much as 270 degrees: https://en.wikipedia.org/wiki/Owl
- The 6 Hz beat is an **Australian boobook** figure, in a wind tunnel at 8 m/s (Lawley et al. 2019, https://doi.org/10.1093/iob/obz001); no barn owl wingbeat was found.
- Posture and markings were drawn by eye from photographs: https://commons.wikimedia.org/wiki/File:Barn_Owl,_Lancashire.jpg and https://commons.wikimedia.org/wiki/File:Tyto_alba_affinis,_Oshana_Region,_Namibia.jpg
- The downstroke share of 0.55, the take-off path, the looking and blinking and the 220 degrees a second head turn are design values.
