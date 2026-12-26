# Letterpress deboss

Type, wells and toggle keys pressed into the stock, with shadow and highlight derived from the background color. For a masthead, a few big figures, or a row of filter keys. Not for body text: the impression muddies small letters.

## Use
Copy `letterpress-deboss.css` and load after `tokens.css`.

```html
<link rel="stylesheet" href="letterpress-deboss.css">
<h1 class="letterpress-deboss">Seed library</h1>
<div class="letterpress-deboss-well" style="padding:var(--space-4)">2,406 packets</div>
<button type="button" class="letterpress-deboss-key" aria-pressed="true">Herbs</button>
```

## Knobs
- `--letterpress-deboss-stock: var(--bg)` the color being pressed. Set it to `--surface` or `--surface-2` when the element sits on one.
- `--letterpress-deboss-ink: var(--ink)`, `--letterpress-deboss-depth: 0.022em`.
- `.letterpress-deboss--blind` impression without ink.

Needs relative color syntax (`oklch(from ...)`). On very dark stock the effect is subtle, because shadow has little room below the background.

## Accessibility and motion
`--blind` is deliberately low contrast: use it only for decoration and add `aria-hidden`. Keys are real buttons with a focus ring; state the toggle with `aria-pressed`. The sink also shows the pressed state without color. Reduced motion removes the transition. Forced colors removes the shadows.

## Source
Letterpress impression as a print convention.
