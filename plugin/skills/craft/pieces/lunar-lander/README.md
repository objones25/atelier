# Lunar lander

The Apollo lunar module, drawn as an engraved plate: an eight-sided descent stage in crinkled foil on four trussed legs with dished pads and three sensing probes, and above it the lopsided ascent stage with its triangular windows, thruster quads and dishes. At rest it holds a hover, trimming its attitude with puffs from opposite thrusters. Hover, focus or "Land it" and it plays the Apollo 11 powered descent 25 times fast: seen side on and tipped on its back to brake while craters stream under it, pitching upright, then down until a probe touches, the contact light comes on and the dust stops. Reach for it on a release or "we have landed" page, or an empty state. It is a picture with a fixed script, not a progress bar, and it is not for drawings under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and `${CLAUDE_SKILL_DIR}/pieces/lunar-lander/lunar-lander.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="lunar-lander.js"></script>

<lunar-lander style="max-width: 52rem"></lunar-lander>
```

## Knobs

The drawing uses the shared creature runtime, so its knobs are `--creature-*`:

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, the contact light only).
- `--creature-speed` 1 (0 holds the still), `--creature-scale` 1, `--creature-light` -38 degrees, `--creature-line` (stroke spacing in px).
- `--creature-aspect` (14.2 / 12.4). The `paused` attribute or property freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it: the phase, the attitude and the time into the descent.
- "Land it" and "Pause motion" are buttons with a visible focus ring. A landing once started runs to the end (about 30 s) and then lifts back to the hover.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion, it is a still 1.7 m above the surface: probes touching, dust out, contact light on. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- Sizes: [Apollo Lunar Module](https://en.wikipedia.org/wiki/Apollo_Lunar_Module). Footpad 0.91 m and probes 1.73 m: [Rogers 1973](https://ntrs.nasa.gov/api/citations/19730010151/downloads/19730010151.pdf).
- Braking 386 s, approach 229 s, final 140 s: [Apollo 11 timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm).
- Layout read off NASA's [landing configuration](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad002.gif) diagram.
- Design values, not measured: the attitude at each time, the height as drawn (compressed far up, to scale at the end), the altitude that decides when dust starts (10 m), the camera, the craters, the plume, the dust, and every part's size that is not listed above.
