# Signal stack

Up to eight unlike signals on one time axis, each with its own readings, unit, scale and normal range, and events ruled through every row. Pick an event and each row marks its first exit from the normal range and the lag. Reach for it after an incident, or whenever the question is which quantity moved first. It is made for a wide screen. It shows order in time and nothing about cause. For several series in one unit use `line-chart`; for one live signal use `strip-chart`.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js` and `viz-core.css`, `signal-stack.js` and `signal-stack.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own).

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="signal-stack.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="signal-stack.js"></script>
<script>
document.getElementById('slot').append(atelierViz.signalStack([
  { name: 'Error rate', unit: '%', normal: [0, 0.5], times: ['09:00', '09:02', '09:04', '09:06'], values: [0.2, 0.3, 2.1, 2.4] },
  { name: 'Latency', unit: 'ms', normal: [100, 400], times: ['09:00', '09:03', '09:06'], values: [240, 260, 900] },
], { zone: 'UTC', gapAfter: 3, events: [{ at: '09:01', label: 'Deploy 412' }] }));
</script>
```

Signature: `atelierViz.signalStack(signals, options) -> HTMLElement`.

`signals`: 1 to 8 of `{ name, unit, times, values, normal?, gapAfter?, log? }`. `times` are `"HH:MM"` in order, read as on `lane-timeline` (hours to 47, so `"25:00"` is 1 am the next day). `values` has one finite number or `null` per time, 5000 at most. `normal` is `[lo, hi]`, both ends included.

Options: `zone` (required, printed with every time), `gapAfter` (minutes of silence that count as no signal; required here or on each signal), `events` (`[{ at, label }]`, 12 at most), `pin` (event index, or `null` to measure from the start; default 0), `from`, `to`, `now`, `title`. There is no wall clock: pass `now` if the window is still open.

The calculation is available without a page: `atelierViz.signalModel(signals, options)` returns the rows, their exits and the finding, and `atelierViz.signalExit(points, { at, end, gapAfter, normal })` answers one row.

`signalModel` returns `{ zone, from, to, end, now, events: [{ label, at }], pin, since, rows, finding: { state, text, asOf } }`. Every time in it is in minutes after midnight (09:00 is 540). Each row is `{ name, unit, normal, log, gapAfter, points, gaps, silent, exit }`: `points` are `[minute, value | null]`, `gaps` the `[from, to]` stretches with no signal, `silent` true when nothing was read in the window. `exit` is `null` without a `normal`, else `{ status, at, lag, value, gap }`:

| `status` | Meaning | `at`, `lag`, `value` | `gap` |
|---|---|---|---|
| `exit` | first left the range after `since` | the reading that shows it, minutes from `since`, its value | the first silence before it, or `null`; with one, `lag` is a latest time |
| `already` | outside when the event happened | the reading's time and value, `lag` `null` | `null` |
| `none` | covered to `end` and never left | `null` | `null` |
| `unknown` | no exit seen, and a silence could hide one | `null` | that silence |

## When nobody has given the normal ranges

`normal` decides which rows count as having left, when, and so in what order. A range you chose yourself is an assumption: say on the page which ranges were assumed and why, then run `signalModel` again with another plausible range. If the order or the first row changes, say that too, and do not report the order as found.

How an exit is read:

- A row whose latest reading at the event is current and outside says it was already outside.
- Otherwise the first reading outside after the event is the exit.
- A `null`, or more than `gapAfter` between readings, before an exit makes its lag a latest time ("by +30 min"), on the row and in the finding. With no exit found, such a row is unknown, never in range.
- A row with nothing read in the window is drawn as "no signal" and named, and the finding is not quiet.
- The finding names the first three rows to leave and counts the rest. A gap is named there when it is the first row's, or when it opened before the first exit, in which case that row may have left first and the order is uncertain.
- When every row is silent at `now`, the finding is "cannot tell".

## Knobs

CSS: `--signal-stack-row` (row height, default 5.25rem), `--signal-stack-label` (label column, default 13rem), `--signal-stack-pin` (pinned event rule).

## Accessibility and motion

Events are toggle buttons, and pressing the pinned one again measures from the start of the window. The finding is a polite live region, so pinning another event is read out. The rows share one cursor: each plot is a slider, left and right move through the reading times, Home and End jump, up and down change row, and the value text reads the time and every row. A "Data" table holds every reading. A stretch outside the normal range is drawn heavier as well as in the warning colour, and the normal range is a shaded band. Nothing animates.

## Limits

Times are to the minute, within one 48-hour stretch. Scales cannot be fixed by hand, and limits that change over time are not supported.

## Source

One time axis with a scale per signal, as in the overview panel of the [SWPC space weather dashboard](https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard). A value read against its normal range follows the [ISA article on high-performance HMI](https://www.isa.org/web/acom/article/the-high-performance-hmi). No published worked example of first exits and lags was found, so the tests use hand cases.
