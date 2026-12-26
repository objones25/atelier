# field-units

One dot per thing, with a marked subset drawn as crosses: 4,810 requests, 312 failed. It shows the size of a count that a percentage hides. Use it only where one dot really is one thing, and say so in the caption. For shares of 100 use a waffle chart; above 20,000 units use a number.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-units/field-units.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-units.js"></script>

<field-units total="4810" marked="312" unit="requests" marked-label="failed" label="Checkout requests, last hour">
  <h2>312 of 4,810 requests failed</h2>
  <p>One mark is one request. Failed requests are crosses.</p>
</field-units>
```

## Knobs

- `--field-units-dot` (`--line-strong`), `--field-units-marked` (`--bad`), `--field-intensity` 1.
- `--field-units-height` (`12rem`): the height of the dot area, added below your content. It grows when the dots would be less than 5px apart, so 20,000 units in a phone-wide card make a tall card. Do not fix the element's height.
- `total` (whole number, 0 to 20,000; more throws, nothing is sampled), `marked` (0 to `total`), `unit`, `label`, `marked-label` (the word for the subset, default "marked").

The marked units fill the end of the grid as one block, so the order means nothing. If `total` can drop below `marked` in a live view, set `marked` first.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`). Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The canvas is `aria-hidden`. Visually hidden text gives the label, both counts and the share. It is not a live region.
- The subset differs by shape (cross against dot) as well as colour.
- Dots sit below your content, never behind it.
- It never animates, so reduced motion shows the same picture.

## Source

[Dot distribution map](https://en.wikipedia.org/wiki/Dot_distribution_map), the one-to-one kind. Written for this kit.
