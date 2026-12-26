# Halftone fill

A 45 degree dot screen whose inked area follows a number from 0 to 1. Heatmap cells that survive greyscale, or a hero background that dissolves toward the headline. For photographs use `tone-screen`.

## Use
Copy `halftone-fill.css` and load them after `tokens.css`.

```html
<link rel="stylesheet" href="halftone-fill.css">
<header class="halftone-fill halftone-fill--fade" style="--halftone-fill-cell:11px;--halftone-fill-coverage:.45">
  <h1>Tide tables</h1>
</header>
<span class="halftone-fill" style="--halftone-fill-coverage:.7;display:inline-block;padding:.5em"><b style="background:var(--surface);padding:0 .3em">14</b></span>
```

## Knobs
- `--halftone-fill-coverage: 0.3` share of the area inked, 0 to 1 (approximate near 1, where dots overlap).
- `--halftone-fill-cell: 7px` dot pitch.
- `--halftone-fill-ink: var(--accent)`.
- `.halftone-fill--fade` with `--halftone-fill-angle: 90deg` clears the start 40% for text. Below 40rem wide it runs top to bottom instead and adds bottom padding.

Uses `::before`. Needs CSS `sqrt()` and `mask-composite`.

## Accessibility and motion
Dots are decorative: put the value in text on the cell, on a `--surface` chip so dots don't cross the digits. Nothing moves. Removed in forced colors. Keep text off the dense part of a screen.

## Source
Dot screens with `radial-gradient` and mask: https://jonathanstephens.us/play/riso/
