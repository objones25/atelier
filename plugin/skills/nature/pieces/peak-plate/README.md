# Peak plate

An engraved view of a real mountain from a real place: the skyline and faces come from U.S. Geological Survey elevation data, drawn at true angular scale, and the light comes from where the sun stands at the date and hour you give. Three peaks: Grand Teton from the Snake River, Half Dome from Washburn Point and Mount Shasta from the north. Reach for it on a hero or a 404 for a hut, race, field station or park page. It is not a chart or a route map, and it has no cast shadows: a face is shaded by its own slope and direction only, so a slope in the shadow of another ridge still shows as lit.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `${CLAUDE_SKILL_DIR}/assets/solar.js` and `${CLAUDE_SKILL_DIR}/assets/dem-grid.js`; and `peaks.js`, `peak-plate.js` and `peak-plate.css` from `${CLAUDE_SKILL_DIR}/pieces/peak-plate/`. The page also needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="peak-plate.css">
<script src="atelier.js"></script>
<script src="solar.js"></script>
<script src="dem-grid.js"></script>
<script src="peaks.js"></script>
<script src="peak-plate.js"></script>

<peak-plate peak="grand-teton" date="2026-06-21" time="14:00"></peak-plate>
```

Stations are your own places, one list item each. Give real coordinates only.

```html
<peak-plate peak="grand-teton">
  <ul>
    <li data-lat="43.7412" data-lon="-110.8024" aria-current="true">Summit</li>
  </ul>
</peak-plate>
```

## Knobs

| Attribute | Accepted | Default |
| --- | --- | --- |
| `peak` | `grand-teton`, `half-dome`, `mount-shasta` | `grand-teton` |
| `time` | `HH:MM`, solar time (12:00 is the sun at its highest, not the clock on the wall) | `09:00` |
| `date` | `YYYY-MM-DD` | today, UTC |

Anything else throws a `RangeError`. The list is read when the plate loads. CSS: `--peak-plate-ink` (`--ink`), `--peak-plate-paper` (`--surface`), `--peak-plate-accent` (`--accent`, the current station), `--peak-plate-line` (stroke spacing in px; by default 3 to 4.6 by the size the plate is shown at). Call `restyle()` if you theme by something other than `data-theme`.

## Accessibility and motion

- The canvas is hidden from screen readers. The caption says the peak, viewpoint, distance, hour and the sun's height and direction, and the station list gives each name and height, with "hidden from here" when nearer ground covers it.
- A plate shows its skyline and main crests as soon as its data loads, then the rock arrives in one step, about half a second later for a full-width plate. A plate more than half a screen outside the viewport is not drawn until it comes near, so its `ready` promise waits until then. A new theme or size keeps the old drawing until the new one is done.
- "Run the day" (or pointing at the plate with a mouse) plays 24 hours in 12 seconds, 7,200 times real speed, and ends on the hour it started. It stops offscreen and on hidden tabs. Nothing else moves.
- Under reduced motion, or a theme with no motion, there is one still and no button.
- Forced colours draw in `CanvasText` on `Canvas`.

## Data and credit

3DEP data courtesy of the U.S. Geological Survey. Data available from U.S. Geological Survey, National Geospatial Program. Heights were resampled from [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) into a grid of 225 directions by 128 distances for each view, in 4 m steps. The caption under the plate carries this credit; keep it.

## Source

- Tile format and attribution: [formats](https://github.com/tilezen/joerd/blob/master/docs/formats.md), [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md); the [National Map terms](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map).
- Sun position: [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).
- Published heights: [Grand Teton](https://en.wikipedia.org/wiki/Grand_Teton), [Half Dome](https://en.wikipedia.org/wiki/Half_Dome), [Mount Shasta](https://en.wikipedia.org/wiki/Mount_Shasta).
- Faces, gullies and ridges are worked out from the same heights: gullies are where water would run off the grid, ridges where it would part.
- Refraction (0.13), stroke weights, the crops (19, 25 and 17 degrees wide) and turning the Shasta view 2 degrees toward Shastina are design values.
