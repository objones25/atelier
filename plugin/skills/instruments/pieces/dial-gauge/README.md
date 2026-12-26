# Dial gauge

An analog meter with a damped needle and labelled zones, for one bounded value where "which band is it in" matters more than the digits. For many values side by side, a bullet chart is denser; for progress or unbounded counts, use something else.

## Use

Copy `assets/instrument.js`, `pieces/dial-gauge/dial-gauge.js` and `pieces/dial-gauge/dial-gauge.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="dial-gauge.css">
<dial-gauge id="inc" min="30" max="45" value="37" unit="°C" label="Incubator 2"
  zones="30:warn:cold,36.5:good:ok,37.5:warn:warm,39:bad:too hot"></dial-gauge>
<script src="instrument.js"></script>
<script src="dial-gauge.js"></script>
<script>document.getElementById('inc').value = 38.2;</script>
```

## Knobs

- `el.value`, attributes `min`, `max`, `unit`, `label`.
- `zones`: ascending `from:tone:word` entries, tone `good|warn|bad`. A bad entry throws.
- `--dial-gauge-size`, `--dial-gauge-rim`, `--dial-gauge-face`, `--dial-gauge-needle`.

## Accessibility and motion

`role="meter"` with `aria-valuetext` such as "41 °C, too hot". Only a change of zone is announced. Zones differ by stroke weight and dashing as well as colour, and the zone word sits under the dial. The needle has spring physics and a stop pin, steps in 3 degree jumps in phosphor and eink, and jumps straight to the value under reduced motion. Themes with no motion (brutalist) are treated like reduced motion.

## Versions

`dial-gauge.v1.js` / `.v1.css`: a conic-gradient ring with a CSS-transitioned line. In screenshots it had no scale or numbers, the zones were told apart by colour only (nearly identical greys-browns in eink), the number had no unit or state, and the ring read as a donut chart.

The current version adds a scale, weighted and dashed zones, state words, meter semantics and a needle with velocity, so a new value mid-swing does not restart an easing curve.

## Source

[MDN meter role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/meter_role).
