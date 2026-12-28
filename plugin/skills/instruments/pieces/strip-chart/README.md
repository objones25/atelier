# Strip-chart recorder

A pen writing a live signal onto paper that keeps moving, with dated annotations. Better than a redrawing line chart for "what just happened": the moment a door opened or a deploy landed stays on the paper. Not for long history or comparing several series.

A source that stops sending is shown as stopped: the trace ends at the last sample, the pen lifts, and the readout says `no signal since 11:39:02, last 7 °C`. An outage stays blank after the signal returns.

## Use

Copy `assets/instrument.js`, `pieces/strip-chart/strip-chart.js` and `pieces/strip-chart/strip-chart.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="strip-chart.css">
<strip-chart id="fridge" label="Fridge 2 probe" unit="°C" min="0" max="12" seconds="60"></strip-chart>
<script src="instrument.js"></script>
<script src="strip-chart.js"></script>
<script>
  const chart = document.getElementById('fridge');
  setInterval(() => chart.push(4 + Math.random()), 500); // your real reading here
  chart.mark('door open');
</script>
```

## Knobs

- `el.push(value, at_ms?)`, `el.mark(text, at_ms?)`. Times are `performance.now()` milliseconds, in ascending order. A non-finite value throws.
- `expires="seconds"`: how old the last sample may get before the source counts as silent. Without it, the limit is five times the median gap between the last 20 samples, and never under 5 seconds, so a probe that reports every 30 seconds is given 150. Until there are two samples there is no interval to judge by: nothing is called silent and no line is drawn on from the single reading. Set it yourself for a feed that only sends on change (its heartbeat interval, or `Infinity` to hold the last value for good), and after backfilling history at a different rate from the live feed.
- `min`, `max` (fixed scale; values outside sit on the edge), `seconds` (paper width, default 60), `unit`, `label`.
- `--strip-chart-ink`, `--strip-chart-height`, `--strip-chart-paper`.
- Keeps 3000 samples and 40 marks; raise `SAMPLES_MAX` if `seconds` times your sample rate exceeds it.
- Add `atelier.js` to redraw immediately on a theme change while paused.

## Accessibility and motion

The canvas is `aria-hidden`. The latest value is visible text; a live region speaks changes at most every 10 s, including the change to "no signal since", which the "Readings" table also carries as its caption. A "Readings" disclosure under the paper gives the window as a table of low, high and marks. "Pause paper" holds the trace, the value and the announcements while samples keep recording. The paper stops drawing offscreen. Under reduced motion it redraws once a second; in phosphor and eink it advances in quarter-second ticks. Themes with no motion (brutalist) are treated like reduced motion.

## Source

[Chart recorder](https://en.wikipedia.org/wiki/Chart_recorder).
