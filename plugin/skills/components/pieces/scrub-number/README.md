# Scrub number

A number inside a sentence that the reader drags or arrows to change, with the values that depend on it recomputed. For capacity, cost and recipe explanations. Do not use it for a setting that saves, or in a form; use an input there.

## Use

Copy `scrub-number.css` and `scrub-number.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="scrub-number.css">
<p id="cost">With <scrub-number name="replicas" value="12" min="1" max="64" step="1" label="Replicas">12</scrub-number> replicas the tier costs <span data-out="month">$788</span> a month.</p>
<script src="scrub-number.js"></script>
<script>
scrubNumber.bind(document.getElementById('cost'), ({ replicas }) => ({ month: '$' + Math.round(replicas * 0.09 * 730) }));
</script>
```

Attributes: `value`, `min`, `max`, `step`, `label` (all required), `name` (for `bind`), `unit`, `prefix`. Put the starting text inside the element so the sentence reads without script. The element has a `value` property and fires `input`. `scrubNumber.bind(root, compute)` calls `compute(values)` on every change, writes the result into `[data-out]` elements and returns `{ destroy() }`; a missing key throws.

## Knobs

`--scrub-number-ink`, `--scrub-number-bg`, `--scrub-number-px-per-step` (drag distance for one step, default 4).

## Accessibility and motion

A `spinbutton`: Up, Down, Left and Right move one step, Page Up and Page Down ten, Home and End go to the limits, Backspace returns to the `value` the page was written with. While dragging, Shift moves ten steps per tick, Alt needs four times the distance per step, and Escape puts back the value from before the drag. Enter or a double click opens a text box; Escape cancels, and Enter on something that is not a number marks the box invalid. Changed sentences are announced politely once input pauses. The tinted, dotted underline shows which numbers move. Vertical touch scrolling still works over them. Nothing animates.

## Versions

Single version.

## Source

[The dragged number in Red Blob Games' note on draggables](https://www.redblobgames.com/making-of/draggable/).
