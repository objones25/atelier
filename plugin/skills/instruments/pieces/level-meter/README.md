# Level meter

Bars with fast attack, slow release and a held peak, for levels that jitter: audio, CPU, GPU, IO. The peak marker shows a spike that was too short to see. For a value that changes rarely, use a plain meter or the dial gauge. It is a display of numbers you give it, not an audio analyser or a calibrated VU meter.

## Use

Copy `assets/instrument.js`, `pieces/level-meter/level-meter.js` and `pieces/level-meter/level-meter.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="level-meter.css">
<level-meter id="host" label="gpu-node-3" channels="CPU,GPU" warn="70" bad="90" unit="%"></level-meter>
<script src="instrument.js"></script>
<script src="level-meter.js"></script>
<script>document.getElementById('host').value = [38, 93];</script>
```

## Knobs

- `el.value`: one number per channel (a bare number for one channel). Anything else throws.
- `channels` (comma-separated names), `min` (0), `max` (100), `warn`, `bad` (thresholds), `unit`, `label`.
- `--level-meter-height`, `--level-meter-fill`.
- Ballistics: attack time constant 20 ms, release 300 ms, peak held 1.5 s and then falling a third of the range per second.

## Accessibility and motion

Each channel is `role="meter"` with a value text that includes the peak; the number and the word "high" or "over" are visible. Only crossing into the bad zone is announced, at most every 5 s. The warn zone is a narrow stripe and the bad zone a full bar, so they differ without colour. Under reduced motion, or in a theme with no motion, there are no ballistics: the bar shows the latest value, repainted at most twice a second, with the highest value so far as the peak. If your feed updates continuously, give people a way to pause it ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).

## Source

[VU meter](https://en.wikipedia.org/wiki/VU_meter), [Peak programme meter](https://en.wikipedia.org/wiki/Peak_programme_meter).
