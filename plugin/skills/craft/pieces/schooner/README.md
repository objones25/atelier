# Schooner

The three-masted lumber schooner C.A. Thayer (1895) under sail, as an engraved plate: the hull lofted from her table of offsets, six sails on their real corners, standing and running rigging, and a moving sea with her wake. The wind from port sets everything. It heels her to starboard, eases the booms, bellies the canvas, and sets her speed, which sets the spacing of the waves in her wake. Hover, focus or "Send a gust" for a squall and the recovery. Reach for it as the hero of a docs or portfolio page, or with `progress` for a job of a few steps, one sail to a step. It is not for drawings under about 480 px wide, where the rigging closes up.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and `${CLAUDE_SKILL_DIR}/pieces/schooner/schooner.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="vehicle-geom.js"></script>
<script src="creature-base.js"></script>
<script src="schooner.js"></script>

<lumber-schooner style="max-width: 72rem"></lumber-schooner>
<lumber-schooner progress="0.5" style="max-width: 44rem"></lumber-schooner>
```

## Knobs

- `progress`, 0 to 1: the sails go up in turn (foresail, mainsail, mizzen, fore staysail, inner jib, outer jib), a sixth to each. Absent, all sail is set. Anything else throws.
- The shared runtime's `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, the masthead pennant only), `--creature-speed` (0 holds the still), `--creature-scale` and `--creature-light`. The `paused` attribute freezes it.

## Accessibility and motion

- The drawing is `role="img"`, and the line under it says which sails are set, the heel and the speed in knots.
- "Send a gust" and "Pause motion" are buttons with a visible focus ring.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion it is a still: heeled 8 degrees, bow lifted, and a changed `progress` shows at once, as it does while paused. It stops offscreen and on hidden tabs.
- Forced colors use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- HAER CA-61, Library of Congress: [sheet 4](https://www.loc.gov/resource/hhh.ca1506.sheet/?sp=4) (table of offsets), [sheet 5](https://www.loc.gov/resource/hhh.ca1506.sheet/?sp=5) and [sheet 6](https://www.loc.gov/resource/hhh.ca1506.sheet/?sp=6) (outboard profile). Sheet 5's list of principal characteristics gives the builder and place (Hans Bendixsen, Fairhaven, California), the year and the capacity of 575,000 board feet of lumber. Masts, spars and sail corners are estimated from sheets 5 and 6; the masts are placed from their drawn edges, measured from midway between the two marked perpendiculars.
- [C.A. Thayer](https://en.wikipedia.org/wiki/C.A._Thayer_(1895)), [running rigging](https://en.wikipedia.org/wiki/Running_rigging), [the Kelvin wake](https://en.wikipedia.org/wiki/Kelvin_wake_pattern) and [deep-water waves](https://en.wikipedia.org/wiki/Dispersion_(water_waves)).
- Design values, not measured: the wind, heel, speed, roll period and damping, sea and swell, boom angles and belly, how fast a sail goes up, the breadth of the transom, the thickness of spars and rope, the sizes of the deck fittings, the cloth width drawn between seams, how far the seams bow, where the shade lies on the cloth (drawn to show the belly, not worked out from the sun), the sizes of the anchors and the scroll, and the camera.
- At rest she heels 5 degrees, a modest figure for a loaded schooner, and the camera, 31 degrees off her beam toward the bow, shows about half of it. It reads in a gust.
