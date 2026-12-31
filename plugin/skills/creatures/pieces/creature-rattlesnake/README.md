# Rattlesnake

A coiled western diamondback drawn as an engraved plate. It breathes, flicks its tongue and every ten seconds raises its head and rattles; hover, focus or the Rattle button makes it rattle now. Reach for it as the subject of a hero, a field guide, a warning or an empty state about wild places. Not as a jump scare (it never strikes), and not smaller than about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-rattlesnake/creature-rattlesnake.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-rattlesnake.js"></script>

<creature-rattlesnake style="max-width: 44rem"></creature-rattlesnake>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`: eye and tongue).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (1.34 / 1). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the snake is doing, and the same line is shown under it. Nothing depends on colour or sound; there is no sound.
- Rattle and Pause motion are buttons with a visible focus ring.
- About 50 rattles a second cannot be drawn on a 60 fps screen (it aliases to a slow 10 Hz wobble), so the tail is shown whipping 12 times a second: five frames a cycle, each one sharp. The shiver fades and lags back down the body, two thin arcs mark the sweep, and the line under the drawing gives both numbers.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, head raised with the tail caught mid-swing, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

Rattle rate (about 50 Hz, up to about 90) from https://en.wikipedia.org/wiki/Rattlesnake and https://en.wikipedia.org/wiki/Tail_vibration. Body proportions, rattle length, coil, shown shake rate and timing are design values, drawn by eye. The look follows cross-hatching in surface coordinates (https://gfx.cs.princeton.edu/proj/hatching); the code is new.
