# Pulse ship

A ship driven by small nuclear charges bursting behind a thick plate, drawn as an engraved plate. It is drawn after General Atomic's Project Orion, a study of the 1960s that was never flown; if it looks familiar, that is why. At rest it coasts with its shock absorbers folded and its magazines slowly turning. Start the engine and the gas-filled tori inflate, the ship stands up, oil sprays onto the plate, and six charges go off one by one: the plate jumps, the tori squash and ring, the pistons stroke, and the hull follows late and softly. Reach for it for a release, a launch, or a queue that works through items in beats. Give it at least 360 px of width. It is not meant for icon sizes: shrunk to 64 px it reads as a syringe.

The shock absorbers' movement is drawn 1.6 times larger than life: at true size the squash and stroke are a few percent of the ship and barely show.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/pulse-ship/pulse-ship.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="pulse-ship.js"></script>

<pulse-ship style="max-width: 44rem"></pulse-ship>
```

The engine starts on hover, keyboard focus of the button, or a press of "Start the engine". It always fires six charges and then coasts again. The element dispatches `pulse` after each charge, with `event.detail` `{ fired, of }`. `el.fired` is the number of charges gone off in the current run.

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`: only the charge in flight).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer), `--creature-line` (stroke spacing in px, at least 3).
- `--creature-aspect` (36.2 / 34.2). The `paused` attribute or property freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the engine is doing, and the same line is shown under it. It credits the Orion study. There is no sound.
- "Start the engine" and "Pause motion" are buttons with a visible focus ring.
- The burst is a small ruled star under the plate, about 1.2 a second for six bursts, never a full-canvas flash.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (tori squashed, pistons short, one burst) and hides both buttons, so no `pulse` events fire. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

Project Orion: General Atomic, Nuclear Pulse Space Vehicle Study, vol. III (https://www.classe.cornell.edu/~seb/celestia/orion/files/19770085619_1977085619.pdf), with background at https://en.wikipedia.org/wiki/Project_Orion_(nuclear_propulsion).

- From the study: 10 m plate, 21 m basic module with the absorbers neutral, a charge every 0.86 s, gas-filled concentric tori then one ring of six double-acting pistons, 4.5 and 0.5 oscillations per pulse, tori travel about 0.4 of their height, coast with the tori at about a third inside a skirt, oil sprayed on the plate.
- Estimated from the study's Fig. 2.15, about 1 m either way: torus height 2.3 m, hull and magazine widths, the 36 m overall length.
- `DRAW_SCALE` (1.6) enlarges every movement of the plate, bags, pistons and hull on the way to the screen; `atelierCreature.pulseShip.state()` keeps the true figures. Twice would have flattened the bags to nothing. The stand-up from coast is drawn true.
- Design values: the 2 m piston stroke, the start-up timings, the six-charge run, the hull's heave and lag, the tube, the drum count, and every surface detail. The tori travel is read as the largest squash from neutral.
