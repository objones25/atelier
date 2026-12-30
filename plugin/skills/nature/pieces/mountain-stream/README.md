# Mountain stream

One 20 m reach of a mountain stream drawn as an engraved plate and seen from above and downstream: a run between boulders, a ledge with a narrow tongue of water through it, a ragged pile of foam at its foot, a quiet pool and a shallow tail with standing waves. The water travels at the speed the reach gives it while the wave crests keep their place. Reach for it as a hero, 404 or loading plate on pages about rivers, paddling or the outdoors.

It carries no data. It is not a map or a gauge of any river, and the leaf, about a metre long, is far larger than a real one so the eye can follow it.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; `${CLAUDE_SKILL_DIR}/assets/tree-geom.js`; and `${CLAUDE_SKILL_DIR}/pieces/mountain-stream/mountain-stream.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="tree-geom.js"></script>
<script src="mountain-stream.js"></script>

<mountain-stream style="max-width: 56rem"></mountain-stream>
```

## Knobs

A plate under 520 px wide draws fewer rocks, trees and strokes. It takes no attributes of its own. The drawing uses the shared creature runtime, so its styling knobs are `--creature-*`: `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, the leaf), `--creature-speed` 1 (0 holds the still), `--creature-scale` 1, `--creature-light` -38 degrees, `--creature-line` (stroke spacing in px), `--creature-aspect`. The `paused` attribute freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it, with a sentence for where the leaf is.
- At rest the water runs, the foam boils in place and sheds flecks. "Float a leaf", or hovering the drawing, sets a leaf down at the far end; it rides the reach in about 13 s. "Pause motion" stops everything. Both buttons have a visible focus ring.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion, it is a still plate with the leaf in the pool and no buttons.
- Forced colours use `CanvasText` and `Canvas`. It stops offscreen and on hidden tabs. Needs WebGL2.

## Source

- Speed is discharge over depth, and the flow is critical where the [Froude number](https://en.wikipedia.org/wiki/Froude_number) is 1.
- The depth after the foam is the conjugate depth of a [hydraulic jump](https://en.wikipedia.org/wiki/Hydraulic_jump).
- A standing wave holds still where its speed matches the current ([dispersion of water waves](https://en.wikipedia.org/wiki/Dispersion_(water_waves))), which gives a 2.35 m wavelength in the tail.
- The pillow upstream of a rock is about the [stagnation](https://en.wikipedia.org/wiki/Stagnation_pressure) height.
- The depth profile, discharge, plan shape, rocks, trees and camera are design values.
