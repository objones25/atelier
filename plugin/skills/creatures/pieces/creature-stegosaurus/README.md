# Stegosaurus

A Stegosaurus grazing: the head browses from side to side close to the ground, the tail swings slowly, and a drifting light moves across the two staggered rows of plates. Hover, focus or "Disturb it" and it lifts its head and swings the spikes on its tail. Reach for it as the subject of an exhibit, a collection or natural-history page, or a calm empty state. It does not walk. Not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-stegosaurus/creature-stegosaurus.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-stegosaurus.js"></script>

<creature-stegosaurus></creature-stegosaurus>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`: a faint tint on the plates).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (8.6 / 4.15). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it. There is no sound.
- Disturb it and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (head down, plates lit from the front quarter) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Limb lengths and plate heights and lengths, in femurs (femur 868 mm, NHMUK PV R36730): Maidment et al. 2015 (https://pmc.ncbi.nlm.nih.gov/articles/PMC4605687/). Plates 1 and 14, and the lengths of 13 and 16, are interpolated.
- Two staggered rows: https://pmc.ncbi.nlm.nih.gov/articles/PMC4406738
- No published gait was found. The browse, tail swing and light timing, the outline, the spikes and the hide are design values drawn by eye.
