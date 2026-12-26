# Tally counter

A mechanical counter whose wheels roll over with a carry, for a count that people like watching go up: visitors, deploys, days since. For rates or large changing values, use a readout.

## Use

Copy `assets/instrument.js`, `pieces/tally-counter/tally-counter.js` and `pieces/tally-counter/tally-counter.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="tally-counter.css">
<tally-counter id="door" label="Visitors today" digits="4" value="197" button="Count a visitor" sound></tally-counter>
<script src="instrument.js"></script>
<script src="tally-counter.js"></script>
<script>
  const door = document.getElementById('door');
  door.increment();
  door.addEventListener('change', (e) => console.log(e.detail.value));
</script>
```

## Knobs

- `el.value` (integer), `el.increment(n)`. A value that is negative, fractional or too big for the wheels throws `RangeError`.
- `digits` (4), `label`, `button` (adds a press-to-count button with that text), `sound` (an audible click on `increment`, off by default).
- `--tally-counter-size`, `--tally-counter-wheel`, `--tally-counter-ink`.
- The `change` event fires for button presses only. The count is not persisted.

## Accessibility and motion

The wheels are `aria-hidden`; the label and number are real hidden text, announced at most every 3 s. Under reduced motion, or in a theme with no motion, digits change in place and there is no dip and no click. Browsers block sound until the person has interacted with the page.

## Source

[Tally counter](https://en.wikipedia.org/wiki/Tally_counter).
