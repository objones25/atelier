# Digit readout

One number that should be read from across the room: a build clock, queue depth, p95. `segment` draws seven-segment digits with the unlit segments faintly visible; `nixie` draws glass tubes with every digit stacked and one lit. Do not use it for prose or for a table of many numbers.

## Use

Copy `assets/instrument.js`, `pieces/digit-readout/digit-readout.js` and `pieces/digit-readout/digit-readout.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="digit-readout.css">
<digit-readout id="p95" digits="4" value="218" unit="ms" label="p95 latency"></digit-readout>
<digit-readout kind="nixie" digits="4" value="04:12" label="Build time"></digit-readout>
<script src="instrument.js"></script>
<script src="digit-readout.js"></script>
<script>document.getElementById('p95').value = 231;</script>
```

## Knobs

- `el.value`: finite number or a string of digits, space, `-`, `.`, `:`. Anything else throws `RangeError`. Format decimals before assigning.
- `digits`: tube count (a `-` takes one). A value that does not fit shows dashes.
- `kind`: `segment` (default) or `nixie`. `unit`, `label`, `announce-ms` (default 5000).
- `--digit-readout-size`, `--digit-readout-lit`, `--digit-readout-unlit`, `--digit-readout-glow` (off in light themes).

## Accessibility and motion

Glyphs are `aria-hidden`; label, value and unit are real hidden text, announced on change at most every 5 s. An overflow is read as "over range" with the true value. Digits fade briefly; under reduced motion they swap.

## Source

[Seven-segment display](https://en.wikipedia.org/wiki/Seven-segment_display), [Nixie tube](https://en.wikipedia.org/wiki/Nixie_tube). Segments are drawn here as SVG, so no font is needed.
