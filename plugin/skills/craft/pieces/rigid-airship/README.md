# Rigid airship

A Zeppelin of the LZ 129 type, drawn as an engraved plate, with its cover opened right through to show the rings, wires and gas cells. The `filled` value inflates the 16 cells from the stern forward, so it works as a storage or capacity gauge; with no value the cover is opened over three bays only, for a documentation hero or a 404. Hover, focus or "Steer to port" and the rudders go hard over while the ship answers slowly, then turns back to its course; a turn was chosen over opening the cover because the value already needs the cover open. It carries no insignia, name or registration. It is wide (about 4 to 1) and its detail closes up under about 600 px.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js`, `creature-base.js` and `turntable.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and `${CLAUDE_SKILL_DIR}/pieces/rigid-airship/rigid-airship.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="vehicle-geom.js"></script>
<script src="creature-base.js"></script>
<script src="turntable.js"></script>
<script src="rigid-airship.js"></script>

<rigid-airship filled="12" style="max-width: 80rem"></rigid-airship>
```

## Knobs

- `filled`: 0 to 16 cells, fractions allowed; a part-full cell holds its gas at the top. A change eases at 4 cells a second. Anything else throws a `RangeError`. It counts cells because cells are what is drawn: they are far from equal (cell 1 holds 0.7% of the gas, cell 10 about 10%), so a page with a share of 0 to 1 multiplies by 16, and the caption also gives the share by volume.
- `turn`: the starting view, in degrees round from the rest view off the starboard bow. Dragging and the "Turn" slider set it. Toward bow-on and stern-on the cover closes by degrees and its lines thin, the camera levels and the frame draws in.
- `paused`: freezes it. It can still be turned.
- Below 600 px of drawing width the engine cars and windows are drawn as fewer, larger solid marks and the cover has half its seams.
- "Steer to port": the rudders go over first and darken against the fins; the ship begins to answer after 5 seconds.
- The shared creature runtime's `--creature-ink`, `--creature-paper`, `--creature-accent` (the part-full cell, nothing else; none when `filled` is a whole number), `--creature-speed`, `--creature-scale`, `--creature-light`, `--creature-line` and `--creature-aspect` (254 / 65).

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it: what the ship is doing, the cells filled and their share of the gas, the side it is seen from, and both propeller rates. Seen end-on with no `filled`, the line says the cover shows no opening.
- "Steer to port" and "Pause motion" are buttons; "Turn" is a slider that names the side. All have a visible focus ring.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion, it is a still with the rudders over and the ship a few degrees round; when motion returns it cruises back to its course and turns only when asked. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`; the cell count stays in the caption. Needs WebGL2.

## Source

- Shape: [David Fowler's drawings of LZ 129](https://voyagerglobal.us/wp-content/uploads/2021/08/Hindenburg-LZ-129-Detailed-Technical-Drawings-High-Resolution-by-David-Fowler.pdf): hull diameters as printed on the last sheet; fins, cars, windows and ring stations read off the other sheets (estimated). No linework is copied.
- 245 m by 41.2 m: [size and speed](https://www.airships.net/hindenburg/size-speed/). 16 cells, 36 longitudinals, engine cars and 6 m four-blade propellers: [design](https://www.airships.net/hindenburg/hindenburg-design-technology/). Pitch and control travel: [flight operations](https://www.airships.net/hindenburg/flight-operations-procedures/).
- Propeller speed: the sources give 625 and 675 rpm; 675 is used and drawn at 120 rpm.
- Cell volumes are computed from the hull between main rings and scaled to 200,000 m³, a total seen only in a search result for [Hindenburg-class airship](https://en.wikipedia.org/wiki/Hindenburg-class_airship).
- Design values: the turn rate (1 degree a second at full rudder), how fast the ship answers, control speeds, pitch drift of half a degree, camera, the shape and slant of the cell fabric, and the highlight band.
