# type-tester

A foundry-style specimen tester: your own words in a face the theme loads, with size, leading, tracking, weight, width and OpenType features. Use it to choose a theme or to check a headline before committing to it. `type-specimen` shows a whole theme's type; this one is for trying a line. It is a design tool, not a page component.

Controls follow the face. Weight and width sliders appear when the loaded font declares a range, a weight list when it ships separate cuts, and a feature toggle only when it changes the width of a test string.

## Use
Copy `type-tester.js` and `type-tester.css`. The fonts must be loaded by the page.

```html
<link rel="stylesheet" href="type-tester.css">
<type-tester label="Headline" size="72">Ferry times change on the 3rd of March</type-tester>
<script src="type-tester.js"></script>
```

## Knobs
Attributes: `label`, `face` (`display`, `body`, `mono`), `size` (px, 12 to 160), `axes` for axes the browser cannot report, as `"opsz 9 144, GRAD -50 100"` (an `opsz` slider shows only if it changes widths in the current face; other declared axes always show), `features` (tags to show even if the width test misses them: `liga dlig kern tnum onum zero frac case ss01`). CSS: `--type-tester-rule` (2px). Initial text is the element's content.

Limits: a feature that redraws a glyph at the same width (many slashed zeros) is missed unless listed. Fonts served by Google Fonts often omit features, so a face may show few toggles. Browsers stop applying ligatures when tracking is not zero.

## Accessibility and motion
The sample is a labelled textarea that grows with its text. All controls are native sliders, selects and checkboxes; slider values are written beside them and announced with their units. A line under the controls names the family and what it offers. Nothing animates. Without script the element shows its text as written.

## Source
Tester blocks: [Pangram Pangram, Neue Montreal](https://pangrampangram.com/products/neue-montreal) and [GT America specimen](https://www.grillitype.com/typeface/gt-america).
