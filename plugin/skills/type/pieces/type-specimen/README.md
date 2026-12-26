# type-specimen

A specimen sheet of whatever theme the element sits in: the three faces with their loaded weights, the type scale with rendered pixel sizes, the three weight tokens, tabular against proportional figures, and a paragraph at the measure with its characters per line. A Japanese line appears when the theme's fonts declare kana. Use it to choose or present a theme, or to check a project's own font mapping. It is a design tool, not a page component. To try your own words in one face, with size, spacing and OpenType features, use `type-tester`.

The sheet measures, so it tells you when a face cannot line digits up even with `tabular-nums`. In the files Google Fonts served on 2026-12-24 that was so for Fraunces, Instrument Serif and Libre Franklin among the theme faces.

## Use
Copy `type-specimen.js` and `type-specimen.css`. The theme's fonts must already be loaded (each theme file names its Google Fonts URL in its first comment).

```html
<link rel="stylesheet" href="type-specimen.css">
<type-specimen sample="Night shift log"></type-specimen>
<div data-theme="kinari"><type-specimen compact label="kinari"></type-specimen></div>
<script src="type-specimen.js"></script>
```

## Knobs
Attributes: `sample` (scale line), `paragraph` (measure text), `compact` (faces only, one column), `label` (heading of a compact sheet). CSS: `--type-specimen-measure` (31em), `--type-specimen-rule` (2px).

## Accessibility and motion
Real text in sections with `h3` headings. The measured results are written out in words, not signalled by color. Nothing animates.

## Source
Line length of 45-90 characters and line spacing of 120-145% come from [Butterick's summary of key rules](https://practicaltypography.com/summary-of-key-rules.html). Figure variants: [MDN font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variant-numeric).
