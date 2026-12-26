# digit-roll

An odometer for KPI values: digits roll to the new number, units stay aligned when the number grows. Use it for a handful of headline values that change while someone watches. Not for table columns or anything updating more than about once a second.

## Use
Copy `digit-roll.js` and `digit-roll.css`.

```html
<link rel="stylesheet" href="digit-roll.css">
<p>Requests today <digit-roll id="served" value="1284907" locale="en-US"></digit-roll></p>
<script src="digit-roll.js"></script>
<script>served.value = 1290211;</script>
```

## Knobs
Attributes: `value`, `locale`, `format` (`Intl.NumberFormat` options as JSON). CSS: `--digit-roll-cell` (1.25em), `--digit-roll-dur` (`--dur-4`), `--digit-roll-ease` (`--ease-spring`), `--digit-roll-stagger`, `--digit-roll-color`. A non-numeric `value` throws.

## Fit
The number stays on one line and shrinks to the width of its container, so a long value never spills into the next card. It can only do that where the container's width does not depend on the number: a block, a fixed or `minmax(12rem, 1fr)` grid track, a flex item. In a `1fr` track or a table cell the column grows instead; give it `minmax(0, 1fr)` if it must not.

## Accessibility and motion
Screen readers get the formatted number as text; the rolling digits are `aria-hidden`. It is not a live region, so add `aria-live` on a wrapper only if changes must be announced. Under reduced motion digits change at once.

## Source
No external reference.
