# Mistakes this repository has made

Each one shipped or reached review here at least once. Check a change against them.

## State and lifecycle

- New data, a theme switch or a resize must not drop keyboard focus or the chosen view. `river-gauge`, `threshold-curve` and `lane-timeline` lost focus, and `lane-timeline` also left its List view.
- An element added with a bad attribute has to start once the value is put right. Several models stayed blank for good, and logged the same error on every frame.
- An element can be moved in the page, first shown inside a hidden panel, or changed while hidden. Models stopped drawing, or kept showing the old state.
- A canvas can lose its WebGL context and get it back. The drawing came back blank because its buffers were never rebuilt.
- Two attributes set one after the other pass through a state that is briefly invalid. Moving `lane-timeline`'s window that way left it blank.
- Two copies on one page must not share state. Excavators shared a trench, and airships a cached cover.
- A value that updates often must still be followed. `lift-span` restarted its motion on each update and froze.
- `pause()` from a script must do what the pause button does, and setting the same value while paused must move nothing.

## Numbers, dates and data

- Rounding must not change the meaning: a small value printed as 0, 99.6% as 100%, `-0`, or a value printed as equal to a limit it hasn't reached.
- A feed that has stopped is not live. `strip-chart` went on drawing a line for a dead sensor.
- Totals, status and verdicts count only what was tested or shown, and name what was left out. `control-chart` counted readings it had not tested.
- Dates: 29 February, impossible dates, a range of one day, and whether the last day is included. Each has been wrong in a schedule piece.
- An estimate is called an estimate in the text too, and a difference between two percentages is in points.

## Layout

- An element that grows on hover or focus must not cover its neighbour's click target. In the atlas that left a strip 7 px wide.
