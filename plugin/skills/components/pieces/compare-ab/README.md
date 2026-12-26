# Compare A and B

Two states of one form. Switch between them, copy the one on screen onto the other, reset it, and read a list of what differs. For alert thresholds, chart settings and estimates where a change is weighed before it is saved. It does not save; read `get(side)` when the user does. Not for file or password fields, which it ignores, along with hidden fields and `<output>`.

## Use

Copy `compare-ab.css`, `compare-ab.js` and `view-switch.css` from the `view-switch` piece.

```html
<link rel="stylesheet" href="view-switch.css">
<link rel="stylesheet" href="compare-ab.css">
<compare-ab id="alert" label="Latency alert"><form>
  <label>p99 limit, ms <input type="number" name="p99" value="250" data-unit="ms"></label>
  <label><input type="checkbox" name="night" checked> Also at night</label>
</form></compare-ab>
<script src="compare-ab.js"></script>
<script>
  document.getElementById('alert').set('b', { p99: '400' });
</script>
```

Load the script after the markup. Each field needs a `name` and a label; a radio or checkbox group takes its name in the list from its `<legend>`. `data-unit` is printed after the value.

## Knobs

- `label` names the group.
- `active`, `use(side)`, `copy()`, `reset()`, `get(side)`, `set(side, values)`, `differences`. `set` with an unknown name throws.
- Values are strings, a boolean for a single checkbox, and an array for a checkbox group or multiple select.
- Switching and reset fire `input` and `change` on every control that changes, so your preview code needs no special case. The element fires `compare-ab` with `{ active, differences }`.
- CSS: the A and B control takes `--view-switch-marker`.

## Accessibility and motion

A and B are native radios, so arrows switch. The buttons name what they will do ("Copy A to B"). Switching, copying and resetting are announced with the number of differences. The differences are a description list in text. No animation of its own.

## Source

[Device A/B comparison in Ableton Live](https://www.ableton.com/en/live-manual/12/working-with-instruments-and-effects/).
