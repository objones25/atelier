# River gauge

A river cut across at one gauge: the water at its measured stage, a staff gauge on the bank, the flood levels, past crests and the forecast. Reach for it on a flood or field-station page, where a glance should say whether the river is low in its channel or up the banks. It is for water; don't dress another threshold as a flood.

Stage is height above the gauge's datum, not depth, and it can be negative. Without a surveyed `bed` the channel is schematic: a steep cut bank, a gentle bank and a thalweg off centre, with the levels to scale.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/nature-plate.js`, `${CLAUDE_SKILL_DIR}/pieces/river-gauge/river-gauge.js` and `river-gauge.css`. The page also needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="river-gauge.css">
<script src="atelier.js"></script>
<script src="nature-plate.js"></script>
<script src="river-gauge.js"></script>

<!-- sample: Mississippi River at St. Louis, read 27 December 2026 -->
<river-gauge name="Mississippi River at St. Louis" stage="4.44" forecast="5.6" flow="142000" lows="[-6.2]"
  levels='{"action":28,"minor":30,"moderate":35,"major":40}'
  crests='[["1993-08",49.58],["2019-06",46.02],["1973-04",43.23]]'
  note="Sample, read 27 December 2026."></river-gauge>
```

The piece takes values and never fetches. To feed it, call the service with a timeout and print the reading's time and approval status in `note`:

```js
const res = await fetch('https://api.water.noaa.gov/nwps/v1/gauges/EADM7', { signal: AbortSignal.timeout(10000) });
if (!res.ok) throw new Error(`NWPS answered ${res.status}`);
const gauge = await res.json(); // map its stages, categories, crests and forecast onto the attributes
```

## Knobs

| Attribute | Accepted | Default |
| --- | --- | --- |
| `stage` | feet on the gauge | none: a dry staff and "No reading" |
| `forecast`, `bankfull` | feet; `bankfull` adds a floodplain shelf to the schematic channel | left out |
| `flow` | ft³/s, printed in the caption and the table | left out |
| `levels` | JSON object with any of `action`, `minor`, `moderate`, `major`; each at or above the one before | none |
| `crests` | JSON `[["YYYY-MM", stage, flow], ...]`, at most 12; flow optional | none |
| `lows` | JSON array of record low stages | none |
| `datum-min`, `datum-max` | the plate's range in feet | 10% of the span beyond the lowest and highest value |
| `bed` | JSON `[[offset, elevation], ...]`, offsets rising, 3 to 500 pairs | schematic |
| `name`, `note` | text for the heading and the end of the caption | "River gauge", none |
| `seed` | integer; which schematic channel, hatching and dashes | 1 |

`-9999`, the service's mark for a missing value, is read as absent, and so is a flow of 0. Anything else that is wrong, such as a `datum-min` that is not below the lowest stage, throws a `RangeError` and leaves the element empty.

CSS: `--river-gauge-ink` (`--ink`), `--river-gauge-water` (`--viz-2`), `--river-gauge-paper` (`--bg`; set it to the colour behind the element). The accent marks one thing, the pointer at the water line.

At 240 px wide and under it is a tile: section, water, staff and level ticks, with the reading and its standing in words above.

## Accessibility and motion

- The drawing is `role="img"`, labelled by `describe()`, for example "Mississippi River at St. Louis, 4.4 ft, 23.6 ft below action stage. Forecast 5.6 ft." A table of levels and crests is there for screen readers.
- A reached flood category is named in words and its rule is drawn heavier.
- The water is still. A river in cross-section flows into the page, so nothing drifts sideways, and no animation frame runs at rest.
- Each crest label is a button. Hover, focus or press it: it shows as pressed at once and the water rises to that stage over 1.2 s. When the water arrives, the heading gives the date and stage, the reached flood rule turns heavy and screen readers hear it once. After 2.5 s the water goes back, and the heading with it. The rise is not at real speed. Arrow keys, Home and End move between crests; the group is one tab stop.
- Under reduced motion, or a theme with no motion, the water, heading and rule change together.
- With a surveyed `bed` the staff stands at its deepest point.
- Forced colours use `CanvasText`, `Canvas` and `Highlight`.

## Source

- Stages, flood categories, crests and record lows of the sample: [NWPS gauge EADM7](https://api.water.noaa.gov/nwps/v1/gauges/EADM7).
- What action stage, flood stage and bankfull mean: [NWS terms](https://www.weather.gov/aprfc/terminology).
- A cut bank and a gentle inner bank: [meander](https://en.wikipedia.org/wiki/Meander).
