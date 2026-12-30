# Lake view

A far shore of spruces, oaks and one dead snag, a peak behind them, their reflection in still water and two clumps of reeds, drawn as an engraved plate. Wind breaks the reflection into level dashes and bends the reeds. Reach for it on a landing hero, a 404 or an empty state, and on a weather, sailing-club or field-station page that has a wind reading.

Its one data input is `wind`, which sets how broken the water is. Nobody can read a speed back from broken water, so the caption prints it. Without a reading the piece is decoration.

It is built as stage flats on an orthographic camera: distances and the reeds' size are not to scale with each other, and the peak is no real mountain.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; `${CLAUDE_SKILL_DIR}/assets/tree-geom.js`; and `${CLAUDE_SKILL_DIR}/pieces/lake-view/lake-view.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="tree-geom.js"></script>
<script src="lake-view.js"></script>

<lake-view wind="1.6" style="max-width: 56rem"></lake-view>
<lake-view style="max-width: 36rem"></lake-view>
```

## Knobs

| Attribute | Accepted | Default |
| --- | --- | --- |
| `wind` | m/s, 0 to 200. Up to 1 is a mirror; 14 and above is fully broken | none: a mirror, "no wind reading" |
| `exposure` | 0 to 1, the share of the wind that reaches the water | 1 |

Anything else throws a `RangeError`. The drawing uses the shared creature runtime, so its styling knobs are `--creature-*`: `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-speed` 1 (0 holds the still), `--creature-scale` 1, `--creature-light` -38 degrees, `--creature-line` (stroke spacing in px), `--creature-aspect`. The `paused` attribute freezes it. The accent is not used.

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it: the scene, the wind speed and a word for the water ("glassy", "lightly broken", "reflection broken", "reflection mostly gone"), and whether a gust is crossing.
- At rest the breaks drift downwind and the reed tips sway. "Send a gust", or hovering the drawing, raises the wind to 4 m/s for about five seconds; a stronger reading stays as it is. "Pause motion" stops it. Both buttons have a visible focus ring.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion, it is a still plate at the given wind, with no buttons.
- Forced colours use `CanvasText` and `Canvas`. It stops offscreen and on hidden tabs. Needs WebGL2.

## Source

- A reflected height is `(z - z of the object) * tan(pitch)`, from the [law of reflection](https://en.wikipedia.org/wiki/Reflection_(physics)).
- Ripples already form at light winds ([Beaufort scale](https://en.wikipedia.org/wiki/Beaufort_scale)); the mirror up to 1 m/s and the ripple rule are design values chosen by render.
- Why the throw is mostly vertical: a [glitter path](https://psl.noaa.gov/outreach/education/science/glitter) is longer than wide at a low angle.
- Reeds: common reed reaches 4 m ([USDA plant guide](https://plants.sc.egov.usda.gov/DocumentLibrary/plantguide/pdf/pg_phau7.pdf)), cattail 1.5 to 3 m ([NC State](https://plants.ces.ncsu.edu/plants/typha-latifolia/)). The plate draws them 2.5 times taller.
- Trees: see the engraved tree's sources; the shore mix and sizes are design values.
