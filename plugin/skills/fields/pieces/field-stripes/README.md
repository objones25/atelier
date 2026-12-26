# field-stripes

One vertical band per period, tinted by how far its value sits from a neutral point, behind a report cover or a section head. A long series reads as one shape. It has no axis, so always say what the series is and print the key figures beside it: without that caption it is only a gradient. Not for short series or for values that must be read off.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-stripes/field-stripes.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-stripes.js"></script>

<field-stripes mid="240" unit="tickets" label="Support tickets per week" values="[182,205,236,251,281,302,327,214,176]"
  style="min-height: 10rem; padding: var(--space-4)">
  <h2>Support tickets, week by week</h2>
</field-stripes>
<p>Neutral is 240 a week. Highest 327, lowest 176.</p>
```

## Knobs

- `--field-stripes-low` (`--viz-2`), `--field-stripes-mid` (`--surface`), `--field-stripes-high` (`--viz-1`). `--field-intensity` 1.
- `--field-stripes-backing` (`--bg`): the solid plate behind each of your direct children. Put a heading and its text in one wrapper to get one plate.
- `values` (property or JSON attribute, 2 to 2,000 finite numbers, oldest first), `mid` (the neutral value, default the mean), `periods` (JSON list, one name per value, for the text twin), `label`, `unit`. To change the number of values, remove `periods` first: a mismatch throws.

Both sides of `mid` share one scale, so equal distances look equally strong. With more values than the canvas has pixel columns, each column shows the mean of its values.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`). Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one.

## Accessibility and motion

- The canvas is `aria-hidden`. Visually hidden text gives the count, first, last, lowest and highest values and the neutral point, with a table of every value up to 600. Above 600 only the summary is given, so link the data.
- Above and below the neutral point differ by hue only (the canvas has no second channel). Print the figures that matter in the page.
- It never animates, so reduced motion shows the same picture. Forced colors leaves the canvas as drawn and restyles your text.

## Source

The idea of annual bands with no axis is Ed Hawkins' [Show Your Stripes](https://showyourstripes.info/s/globe), published there under a Creative Commons attribution licence; credit him if you draw climate data this way. The code is written for this kit. It mixes each side from `--surface` toward the theme's two contrasting series hues, because in several themes `--viz-seq-lo` is close to the surface colour.
