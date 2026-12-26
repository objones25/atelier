# Dial knob

A rotary knob over a native range input. Use it for a few settings adjusted by feel, such as gain or temperature. When the exact number matters most, use a number field or scrub-number.

## Use

Copy `dial-knob.css` and `dial-knob.js`.

```html
<link rel="stylesheet" href="dial-knob.css">
<label class="dial-knob" data-unit="dB">
  <span class="dial-knob__label">Gain</span>
  <input type="range" min="-12" max="12" step="3" value="0">
</label>
<script src="dial-knob.js"></script>
<script>document.querySelectorAll('.dial-knob').forEach((el) => dialKnob(el));</script>
```

## Knobs

- `data-unit`: written after the number.
- `--dial-knob-size` (6rem), `--dial-knob-fill`, `--dial-knob-pointer`.
- 200px of vertical drag covers the whole range. It fires the input's own `input` and `change` events. Call the returned `paint()` after setting the value from script.

## Accessibility and motion

The native slider stays in the page, so arrows, Page keys, Home, End, form submission and screen readers work as usual, with `aria-valuetext` carrying the unit. The focus ring is drawn on the knob. Reduced motion removes the pointer easing.

## Source

[`input type="range"`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range).
