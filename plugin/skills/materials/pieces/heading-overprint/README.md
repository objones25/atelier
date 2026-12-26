# Heading overprint

A second ink slightly out of register behind a heading, driven by the `--heading-overprint` token so a theme decides whether headings print that way. For h1 and h2; smaller text reads as blurred.

## Use
Copy `heading-overprint.css` (and the riso theme file for the two-ink look) and load after `tokens.css`.

```html
<link rel="stylesheet" href="heading-overprint.css">
<h1 class="heading-overprint--on">Allotment notes</h1>
<section data-theme="riso"><h2 class="heading-overprint">Seed swap</h2></section>
```

## Knobs
- `.heading-overprint` reads `--heading-overprint`, any `text-shadow` value; it shows nothing where the theme leaves it unset.
- `.heading-overprint--on` prints in any theme: `--heading-overprint-x: 0.045em`, `--heading-overprint-y: 0.03em`, `--heading-overprint-ink: var(--viz-2)`.

## Accessibility and motion
It is a text shadow, so screen readers get the heading once. Nothing moves. Removed in print and forced colors.

## Source
Riso misregistration: https://en.wikipedia.org/wiki/Risograph
