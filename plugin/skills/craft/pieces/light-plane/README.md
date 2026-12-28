# Light plane

A Cessna 172R in flight, drawn as an engraved plate and moved by its control surfaces. At rest it cruises in light air, rocking about 2 degrees while the ailerons and rudder correct. Hover, focus or "Fly a turn" and it flies a standard-rate turn to the left: aileron and rudder roll it in, it holds 18.5 degrees of bank at 3 degrees a second, and opposite aileron and rudder roll it out. A turn was chosen over a control check because the surfaces move and the aircraft then answers them. The front left is the view at rest; drag the picture sideways and the camera goes all the way round, and stays where it was left. Reach for it on a course or documentation hero, or an empty state. It is not a flight simulator or a progress bar, and the detail closes up under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js`, `creature-base.js` and `turntable.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and `${CLAUDE_SKILL_DIR}/pieces/light-plane/light-plane.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="vehicle-geom.js"></script>
<script src="creature-base.js"></script>
<script src="turntable.js"></script>
<script src="light-plane.js"></script>

<light-plane flaps="10" style="max-width: 60rem"></light-plane>
```

## Knobs

- `flaps`: 0 to 30 degrees. A change eases over at 6 degrees a second. Anything else throws a `RangeError`.
- `turn`: the starting view, in degrees round from the front-left rest view. Dragging and the "Turn" slider set the same attribute. The camera looks down 13 degrees, and comes down to 3 or 4 as it nears dead side or dead astern, so the wing stays clear of the cabin and the fin. The frame opens a little as the view leaves rest. "Front view" sets it to 0.
- `paused`: freezes it. It can still be turned.
- The drawing uses the shared creature runtime: `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, the beacon on the fin only), `--creature-speed` 1 (0 holds the still), `--creature-scale` 1, `--creature-light` -38 degrees, `--creature-line` (stroke spacing in px), `--creature-aspect` (10.2 / 5.5).

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it: the phase, the bank, each control surface, the side it is seen from, the flaps and both propeller rates.
- "Fly a turn" and "Pause motion" are buttons with a visible focus ring. A turn once started runs to the end, about 14 s. The pointer flies it after resting on the picture for 0.4 s; a press or a drag does not, until the pointer has left and come back. A tap flies it.
- Turning needs no drag: the "Turn" slider takes the arrow, Page, Home and End keys and a click on its track, says the side in its value, and "Front view" resets it. Upward swipes still scroll the page.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion, it is a still in level flight with flaps at 20 degrees (or the `flaps` setting) and one blade upright. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- Shape: Figure 1-1 of the [172R handbook](https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf), side view levelled; sizes read off it are estimates.
- Surface ranges: [type certificate data sheet](https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660).
- Turn sequence: [FAA Airplane Flying Handbook, chapter 3](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/04_afh_ch3.pdf). Rate and bank: [standard rate turn](https://en.wikipedia.org/wiki/Standard_rate_turn). Cruise speed 122 kn: [Cessna 172](https://en.wikipedia.org/wiki/Cessna_172).
- Design values, not measured: the deflections (aileron 18 up and 13 down, rudder 14, elevator 10, drawn large so they read), roll rate 6 degrees a second, the light-air rocking, the propeller's shown rate, the air strokes (9 m/s, far below true airspeed), the camera, the pause before hover flies, the section shape, the cowl's nose, the inlets' depth, intake, exhaust, aerials, lights and the highlight band.
