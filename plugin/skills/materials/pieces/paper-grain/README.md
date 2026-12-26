# Paper grain

Film or paper speckle over (or under) a surface. Use it on covers, heroes and editorial cards to take the flatness off large fills. Skip it on dense tables of small numbers, or use `--under`.

## Use
Copy `paper-grain.css` and load them after `tokens.css`.

```html
<link rel="stylesheet" href="paper-grain.css">
<header class="paper-grain">
  <h1>The ferry runs again Friday</h1>
</header>
<section class="paper-grain paper-grain--under">Grain below the text.</section>
```

## Knobs
- `--grain-opacity` (theme token): 0 turns the effect off, as in swiss.
- `--paper-grain-strength: 1.6` multiplies the token.
- `--paper-grain-color: var(--ink)` speckle color.
- `--paper-grain-size: 180px` noise tile.
- `.paper-grain--tint` heavier accent speckle for covers; on dark themes and e-ink it stays close to plain grain. `--paper-grain-tint-strength: 3.5`.
- `.paper-grain--under` puts the noise behind the content.

It uses `::after`, so don't combine it with another class that uses `::after` on the same element; wrap one in the other.

## Accessibility and motion
The layer is a pseudo-element with no content and `pointer-events: none`. Nothing moves. The default over-content layer lowers text contrast a little; use `--under` for small text or strength above 2.

## Versions
`paper-grain.v1.css` multiplied a grey noise image over the surface. Multiply can only darken, so on dark themes there was almost nothing to see: on a flat 100px patch the pixel standard deviation was 0.09 in phosphor and 0.01 in nocturne (measured in Chromium). It also could not be tinted. v2 uses the noise as a mask filled with `--ink`, which speckles light on dark stock and dark on light: 9.7 and 6.3 on the same patches.

## Source
SVG `feTurbulence` grain: https://css-tricks.com/grainy-gradients/
