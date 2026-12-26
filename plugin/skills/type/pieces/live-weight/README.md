# live-weight

A number whose font weight follows its value, so the loaded rows of a fleet table stand out before anyone reads a digit. The second part, `.live-weight-hover`, thickens a nav link on hover, focus and `aria-current` without moving its neighbours. Weight is a weak channel: keep the digits, set `warn` for anything that needs action, and do not use it to compare close values.

## Use
Copy `live-weight.js` and `live-weight.css`. For a smooth axis, load a weight range (`wght@300..800`), not single weights.

```html
<link rel="stylesheet" href="live-weight.css">
<p>Fleet CPU <live-weight id="cpu" value="41" warn="85" suffix="%"></live-weight></p>
<nav><a class="live-weight-hover" href="#alerts" data-text="Alerts"><span>Alerts</span></a></nav>
<script src="live-weight.js"></script>
<script>document.getElementById('cpu').value = 93;</script>
```

## Knobs
Attributes: `value`, `min` (0), `max` (100), `warn` (adds a triangle at or above it), `suffix`, `digits` (decimal places). CSS: `--live-weight-min` (300), `--live-weight-max` (800), `--live-weight-font` (`--font-display`), `--live-weight-color`, `--live-weight-align` (`end`; `start` for a free-standing figure). A value that is not a number, or `max` not above `min`, throws.

The box reserves the width of the longest reading at the heaviest weight, so it holds still even in faces without tabular figures. Faces with single weights step instead of sliding: kinari's display serif, Space Mono and brutalist's system Times. Nocturne switches to its body face because its display serif has one weight.

## Accessibility and motion
Screen readers get the number and suffix as text; the width ghost is `aria-hidden`. The warning triangle is a shape, not only a color, and is read with the value. Add `aria-live` on a wrapper only if changes must be announced. Under reduced motion weight changes at once.

## Source
Variable axes per family: [Google Fonts metadata](https://fonts.google.com/metadata/fonts).
