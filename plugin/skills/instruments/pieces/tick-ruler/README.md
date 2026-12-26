# Tick ruler

A horizontal ruler of hairline ticks under a fixed needle, for picking a time, version or step. It shows where you are in the whole and how far apart the events are, which a bare slider hides. Use it when the ticks stand for real units. Without units it is decoration; for a range or a rough amount use `<input type="range">`.

## Use

Copy `tick-ruler.css` and `tick-ruler.js`.

```html
<link rel="stylesheet" href="tick-ruler.css">
<tick-ruler id="hours" label="Hour of replay" min="0" max="48" value="18" major="6"></tick-ruler>
<script src="tick-ruler.js"></script>
<script>
  hours.format = (h) => `${h} h`;
  hours.marks = [{ value: 21, label: 'rain began' }];
  hours.addEventListener('input', () => console.log(hours.value));
</script>
```

## Knobs

- Attributes: `label`, `min` (0), `max` (100), `step` (1), `value`, `major` (every 5th tick is tall and labelled). At most 500 ticks.
- `value` (read and write), `format(value)`, `marks` (`[{ value, label }]`). `input` fires as the value changes under the needle, `change` when it settles. Setting `value` fires neither.
- CSS: `--tick-ruler-gap` (10px between ticks; keep `gap × major` wider than a label: a label like `Tue 12:00` needs about 14px at `major` 6), `--tick-ruler-needle`, `--tick-ruler-mark`.

## Accessibility and motion

One tab stop with `role="slider"`: arrows move one tick, Page Up and Down one major, Home and End to the ends. `aria-valuetext` is the formatted value, plus the mark's label when the needle is on one, and the same text is printed above. Touch and trackpad use native scrolling and momentum; a mouse can drag. Keys jump with no animation. Clicking a tick scrolls to it, or jumps under reduced motion. Marks differ by height, weight and a foot, not only colour.

## Source

The rendered ruler prototype on [rauno.me/craft/minimap](https://rauno.me/craft/minimap).
