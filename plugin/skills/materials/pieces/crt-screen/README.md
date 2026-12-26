# CRT screen

Scanlines, tube vignette and phosphor bloom on one panel: a terminal, a log tail, a big readout. Use it on a single element in a page, inside `data-theme="phosphor"`: the panel paints itself with that theme's `--bg` and `--ink`, so on a light theme without it you get faint stripes, not a tube. Not on forms or long reading.

## Use
Copy `crt-screen.css` (and `themes/phosphor.css` for the green tube) and load them after `tokens.css`.

```html
<link rel="stylesheet" href="themes/phosphor.css">
<link rel="stylesheet" href="crt-screen.css">
<section class="crt-screen crt-screen--sweep" data-theme="phosphor">
  <pre tabindex="0" aria-label="Deploy queue output">$ deployctl queue
4182  billing-api  ok  live</pre>
</section>
```

## Knobs
- `--crt-screen-scanline: 40%` scanline strength.
- `--crt-screen-vignette: 45%` edge darkening.
- `--crt-screen-bloom` glow strength: 60% in phosphor, 0% elsewhere.
- `.crt-screen--sweep` slow refresh band, `--crt-screen-sweep-time: 7s`.

Uses `::before` and `::after`, and clips overflow.

## Accessibility and motion
Overlays ignore pointer events. There is no flicker. Reduced motion removes the sweep and keeps the still scanlines. More-contrast, print and forced colors remove the overlay and glow.

## Source
CRT overlay technique, without its flicker: https://aleclownes.com/2017/02/01/crt-display.html
