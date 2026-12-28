# Mended manta

A manta ray with one living wing and one rebuilt as an open mechanical frame, bolted to a collar along its side. Both wings are built on the same travelling wave, so they beat in step. The frame is a leading spar, a trailing beam and five fin rays of two beams each; the two outer bays are left open so they stay legible when small. Hover, focus or "Bank right" and it banks toward the frame: the struts close up, that wing's stroke falls to half while the living one keeps beating, and it comes level again in 4.5 seconds. A turn under way finishes before another starts. Reach for it on a page about tracking, repair or recovery: a telemetry hero, or a restored service. Not under about 340 px wide, where the frame turns to noise, and not as a small icon. It is an invented animal, so don't use it where a reader expects a field drawing.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/creature-geom.js`, `machine-geom.js` and `creature-base.js` from the same folder, and `${CLAUDE_SKILL_DIR}/pieces/mended-manta/mended-manta.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="mended-manta.js"></script>

<mended-manta style="max-width: 44rem"></mended-manta>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, used only for the transponder on the collar).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer), `--creature-line` (stroke spacing in px, at least 3).
- `--creature-aspect` (3.57 / 2.76). The `paused` attribute or property freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the manta is doing, and the same line is shown under it.
- Bank right and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion, it draws one still at the top of the stroke and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- Forced colours use `CanvasText` and `Canvas`, so the transponder is told apart by its shape and ring, not by colour.
- Needs WebGL2.

## Source

- Fish et al. 2016, filmed manta rays (https://wordpress.lehigh.edu/kwm213/files/2017/01/Fish_2016-1smh7sk.pdf): fin span 3.50 m on a body length of 1.85 m, stroke frequency 0.189 + 0.223 U Hz (U in body lengths a second), fin-tip travel 0.824 +/- 0.225 body lengths peak to peak, and a 30 degree twist at three quarters of the half span, estimated there from one photograph.
- Drawn at U = 0.36, one of the speeds in that paper and not a stated cruising speed: 0.27 Hz.
- Forward-facing mouth between two horn-shaped head fins: https://en.wikipedia.org/wiki/Manta_ray. Drawn by eye from photographs: the shoulder patch and wingtip crescent from https://commons.wikimedia.org/wiki/File:Manta_birostris-Thailand3.jpg, the flat rolled head fins from https://commons.wikimedia.org/wiki/File:Giant_oceanic_manta_ray.jpg, and the eye's place from https://commons.wikimedia.org/wiki/File:Manta_alfredi_cruising_-_journal.pone.0046170.g002A.jpg. The patch is on the living side only; the other went with the wing.
- A frame that bends like a fin ray, two beams joined by a core: https://pmc.ncbi.nlm.nih.gov/articles/PMC2359861.
- Design values, not from any source: the wave's lag along the span (0.15 of a cycle at the tip) and from front to back (0.17 of a cycle per metre, chosen to give the cited twist), the banked turn and its timing, the outline, the frame layout, the splay of each ray's two beams, and the tail's length (0.6 body lengths) and curve.
