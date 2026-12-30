# Excavator

A 20 tonne crawler excavator as an engraved plate, at the proportions of Cat's 320 side view. It digs a trench and piles the spoil on a 20 second cycle: load, swing about 65 degrees, dump, swing back. Its motion comes from the cylinders. Boom, stick and bucket angles are worked out from three ram lengths through the pins and the bucket's four-bar, so the rams and links meet their pins in every frame. Resting the pointer on it, focus or "Track back" starts tucking the arm and, a moment later, tracks away from the trench at up to 5.7 km/h, shoes staying where they touch the ground, then returns. That behaviour was chosen over a cutaway ram because the whole machine moves and it still reads at phone width. Use it for job progress, a maintenance page or a 404. It is not a chart: the heap shows progress roughly, so keep the number in text.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js`, `creature-base.js` and `turntable.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/excavator/excavator.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="vehicle-geom.js"></script>
<script src="creature-base.js"></script>
<script src="turntable.js"></script>
<script src="excavator.js"></script>

<crawler-excavator progress="0.4" style="max-width: 60rem"></crawler-excavator>
```

## Knobs

- `progress` attribute: 0 to 1, how much of the job is dug and piled. It sets the trench's depth and length and the heap's size, and changes them at once. Anything else throws a `RangeError`. Without it the cycle runs and the pile grows a load at a time until the twelfth.
- `turn` attribute: degrees round from the side view. A sideways drag, the "Turn" slider and "Rest view" set it. Turned or tracked back, the frame is fitted to the angle so the arm and the site stay in it.
- The renderer's own: `--creature-ink`, `--creature-paper`, `--creature-accent` (the beacon), `--creature-speed` (time scale; 0 holds the still), `--creature-scale`, `--creature-light`, `--creature-line`. The `paused` attribute freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the machine is doing, the boom angle, the share of the job done and the side it is seen from. The same line is shown under it.
- "Track back", "Pause motion" and "Rest view" are buttons and "Turn" is a range input, all with a visible focus ring; turning needs no drag.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion, it draws one still (mid-swing, bucket full, two clods falling from the teeth) and hides both buttons. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- Dimensions, cylinder sizes, working range, swing and travel speed, and the side view the pins and outlines are estimated from (p.4): Cat 320 technical specifications, https://www.zeppelin.cz/fileadmin/helios_files/JPG/ToM/HEXMD/320/320-07E_AEXQ2214-05_Tech_Specs.pdf.
- Cycle time: Caterpillar Performance Handbook, edition 50, pp. 5-24 and 5-25, https://wheelercat.com/wp-content/uploads/2025/03/Cat-Performance-Handbook-Edition-50-June-2022.pdf.
- The bucket is pinned straight to the stick, without the quick coupler the side view shows, so that its 1.57 m tip radius matches the published working range.
- Design values: every width across the machine, the closed length of each ram, the boom ram's hidden base pin, the dig path and the timing within the cycle, the trench with its soil layers, stones and roots, the heap and the loose soil, the views turned or tracked back, and how the arm tucks for travel.
