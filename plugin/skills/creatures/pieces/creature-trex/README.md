# Tyrannosaurus

A full-grown Tyrannosaurus walking in place at its published pace, drawn as an engraved plate: spine level, tail held out as the counterweight, head carried steady while the hips rise and fall. Hover, focus or "Stop and look" and it finishes its step, turns its head and parts its jaws. Reach for it as the subject of an exhibit, a natural-history story, a launch about something very old or a 404. It is wide and needs room: not under about 480 px, and not as decoration.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-trex/creature-trex.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-trex.js"></script>

<creature-trex></creature-trex>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (2.2 / 1). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it with its speed. There is no sound.
- Stop and look, and Pause motion, are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still mid-stride pose and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Walk: step 1.94 m, 0.66 steps a second, 1.28 m/s, and the tail bobbing once a step, from van Bijlert et al. 2021 (https://pmc.ncbi.nlm.nih.gov/articles/PMC8059583).
- Lengths in femurs (femur 1.312 m, "Sue"): Hutchinson et al. 2011 (https://pmc.ncbi.nlm.nih.gov/articles/PMC3192160/).
- The share of the cycle each foot is planted (0.65), the outline, the muscle shapes and the hide are design values drawn by eye, not measurements of a skeleton.
