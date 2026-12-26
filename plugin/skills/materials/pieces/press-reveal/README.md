# Press reveal

Scroll-driven registration: two color plates slide into place under the black plate as a heading or card scrolls into view. For section openers in a long article or report. Use it on a few landmarks, not on every block.

## Use
Copy `press-reveal.css` and load after `tokens.css`.

```html
<link rel="stylesheet" href="press-reveal.css">
<h2 class="press-reveal" data-text="Who keeps the ferry" style="width:fit-content">Who keeps the ferry</h2>
<article class="press-reveal press-reveal--block" style="background:var(--surface);padding:var(--space-5)">Night shift log.</article>
```

## Knobs
- `--press-reveal-a: var(--viz-1)`, `--press-reveal-b: var(--viz-2)` plate colors.
- `--press-reveal-ease: linear` timing along the scroll; `steps(6, end)` for a ratcheting feel.
- `--press-reveal-distance: 22px` starting offset.
- `--press-reveal-end: cover 35%` where the plates meet, as an `animation-range` end.
- `.press-reveal--block` frames instead of text. `.press-reveal--end` for the last block on a page, which may never scroll as far as `cover 35%`.

Make text elements `width: fit-content` or keep them to one block of text, so the copies wrap the same way. Uses `::before` and `::after`.

## Accessibility and motion
The real text never moves and is always readable; the copies have empty alt text. With reduced motion, or in a browser without `animation-timeline: view()`, the element is simply in register with no plates.

## Source
Plates snapping into register, from https://jonathanstephens.us/play/riso/
