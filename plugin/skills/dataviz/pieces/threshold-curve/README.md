# Threshold curve

One quantity over time against a limit, with the windows where it is met shaded and written out as times. For tide over a bar, a river against its flood mark, temperature against a frost line: the question is "when can I", and the answer is a set of intervals. For several series, or no limit, use `line-chart`.

With `extremes`, the points are successive highs and lows and the curve between them is a half cosine. The chart says it is interpolated. It is an approximation and not for navigation.

## Use

Copy `viz-core.js`, `viz-core.css`, `threshold-curve.js` and `threshold-curve.css`. The page needs `tokens.css` and a theme, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="threshold-curve.css">
<threshold-curve label="Depth over the bar" unit="m" threshold="1.5" extremes from="06:00" to="20:00" now="11:20"
  points='[["03:05", 3.2], ["09:20", 0.6], ["15:35", 3.4], ["21:50", 0.4]]'></threshold-curve>
<script src="viz-core.js"></script>
<script src="threshold-curve.js"></script>
```

Attributes:

| Attribute | Value |
| --- | --- |
| `points` | JSON `[[time, value], ...]`, 2 to 2000, in time order. Also a property: `el.points = [...]` |
| `threshold` | the limit, a number (required) |
| `side` | `above` (default) or `below`: which side of the limit is shaded |
| `scale` | `clock` (default, `18:30`; past midnight `25:00`), `elapsed` (`m:ss`) or `year` (`03` or `03-09`; may run past December once) |
| `from`, `to` | ends of the axis; default to the first and last point. The points must cover them. In the year scale `to` includes its month or day |
| `now` | a time on the same scale, or `off`. Without it the line follows the wall clock once a minute (`clock` and `year`; `elapsed` draws none) |
| `projected-from` | a time on the same scale (option `projectedFrom`): points after it are a projection. The curve is dashed from there, ends after it are worded "projected", and their table rows are marked |
| `extremes` | points are highs and lows; interpolate a half cosine. They must alternate |
| `unit`, `label`, `digits` | unit after each number; chart title; decimals |

The year scale has 365 days, and 29 February sits with 1 March, so daily points cannot list both. `from="02-29" to="02-29"` is one day, and on a wall clock of 29 February the now line reads 28 Feb. Without `to`, the axis includes the last point's day.

Window ends are rounded inward to the minute, second or day, so a printed window is never wider than the computed one. A reading that only touches the limit is a window of that instant ("at 12:00", "on 2 Mar"), shaded as a sliver. Bad input, at first draw or on a later change, throws and leaves nothing drawn. A change of `now` alone moves the line without redrawing, so focus stays put.

### Stacking with lanes

These attributes read the same way on `lane-timeline`. Give this chart and the lanes above or below it the same `from`, `to`, `now` and `scale`, and the same width. The time axis starts `--threshold-curve-label` from the left edge and ends at the right edge, which defaults to `--lane-timeline-label` (8rem). Under 576px wide it is 4.5rem, where the lanes show as a list.

## Knobs

`--threshold-curve-height` (12rem), `--threshold-curve-label` (the lanes' label width), `--threshold-curve-window` (shading), `--threshold-curve-curve`, `--threshold-curve-limit`, `--threshold-curve-now`.

## Accessibility and motion

The windows are written as a sentence under the chart. One tab stop: left and right step through time and read the value and whether the limit is met. A "Data" table lists the points. The limit is dashed and labelled, the now line is upright and labelled, and shaded windows repeat as a bordered strip, so nothing rests on color. In forced colors the lines are drawn in the system text color and windows are outlined. The only movement is the now line stepping once a minute, and only when `now` is not given.

## Source

The curve and now line follow [NOAA tide predictions](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290) and [Admiralty EasyTide](https://easytide.admiralty.co.uk/?PortID=0089). Neither draws a limit line; that is what this piece adds.
