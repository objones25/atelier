# Courier beetle

A flower beetle (Mecynorhina torquata) with a radio backpack, drawn as an engraved plate: domed pronotum, ridged wing cases, clear veined hind wings, a forked horn, jointed legs with claws, and on its back a small board over a cell, a whip antenna and two fine wires into the thorax. It waits on a round bough, fanning its antennae. Hover, focus or "Take off and turn" and it lifts its wing cases a little, slides its hind wings out from the sides still folded, opens them, lifts off and forward, banks right and lands again. Reach for it for a courier, a background job, an empty queue or a field-station report. One framing holds the whole flight, so nothing zooms. Give it at least 320 px of width; under that the eye and the board's parts close up, and at icon size a flying beetle reads as a fly.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/courier-beetle/courier-beetle.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="courier-beetle.js"></script>

<courier-beetle></courier-beetle>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`: the backpack's lamp only).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38, `--creature-line` (stroke spacing in px, at least 3).
- `--creature-aspect` (1.00). The `paused` attribute or property freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the beetle is doing, and the same line is shown under it. There is no sound.
- "Take off and turn" and "Pause motion" are buttons with a visible focus ring. One flight lasts 3.5 s.
- The wings are drawn slowed, at 8 beats a second, sharp in every frame. The wingbeat of this species is not known to the author, so no true rate is given.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion, it draws one still pose, mid lift-off with the wings out at the top of the stroke, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- The animal (about 6 cm, 8 g), the 1.2 g backpack, and the response (stimulating one wing-folding muscle shrinks that side's stroke, so it turns that way): Sato et al. 2015, https://people.eecs.berkeley.edu/~pabbeel/papers/2015-CurrentBiology-Steering.pdf.
- The wing cases stay all but shut in flight, and the hind wings come out at the sides, as many flower chafers fly: https://en.wikipedia.org/wiki/Cetoniinae, and in photographs of *Cetonia aurata* (https://commons.wikimedia.org/wiki/File:Cetonia_aurata_in_flight_01_05172009.jpg). The flight photograph in the paper's graphical abstract appears to show the same in this species.
- How long the hind wing is, about one body length out from the midline: estimated from a spread specimen of *Cetonia aurata*, where it reads about 1.1; this drawing is a little shorter, https://commons.wikimedia.org/wiki/File:C%C3%A9toine_dor%C3%A9e_vol.jpg.
- Outline drawn after looking at photographs of the species on Wikimedia Commons; no artwork was copied. The proportions, the angles, the timing, the way the hind wing folds and the size of the board are design values.
