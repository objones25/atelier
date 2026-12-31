# Sling strider

An invented animal of a light world, drawn as an engraved plate: three long legs with the knees high over a heavy body slung between them, and no eyes. Its front is a throat that opens in three thick petals round a dark gullet and two fine feeler threads, the only colour on it. At rest it stands on three staggered feet, holds its throat toward you and sways in its sling. Hover, focus or "Walk on" and it lifts and opens the throat, then walks one leg at a time, two feet always down, the body swinging a little behind the hips and the rear foot sweeping round outside the flank. It walks in place: the grit on the ground goes past at the walking speed, so a planted foot stays on its spot. Reach for it for space, research or field-notes pages, or a search that is still looking. It is fiction, so don't use it as a picture of a real animal. It reads best at 400 px wide or more.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-sling-strider/creature-sling-strider.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-sling-strider.js"></script>

<creature-sling-strider></creature-sling-strider>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the two threads).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (6.1 / 3.9). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons. `helmet` puts a glass dome round the throat.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it. There is no sound.
- Walk on, and Pause motion, are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, a foot raised and the petals open, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- One relation is sourced: the Froude number, Fr = v²/gL, which compares gaits across sizes and gravities (https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/).
- Everything it is fed is a design value: Fr 0.25, hips 1.5 m high and a sixth of Earth's gravity, which give 0.78 m/s. So are the 0.9 s swing and 2.7 s cycle, the 5 s sway, the body's lag, the leg lengths and thicknesses, the throat and the outline.
- The animal is invented. Its three-fold plan has a distant precedent in Tribrachidium, a small Ediacaran fossil (https://en.wikipedia.org/wiki/Tribrachidium); the legs and throat do not.
