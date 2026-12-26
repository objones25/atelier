# Catalogue grid

A dense grid of tall tiles on a tonal plate, each with a name left, a value right on the same line and a quiet second line. Use it for things people pick by looking: products, projects, reports, assets. It scans like a table while showing pictures. Not for records people compare column by column; use a table. Looks best today in paper, swiss and kinari.

## Use

Copy `catalogue-grid.css`. No script. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="catalogue-grid.css">
<ul class="catalogue-grid">
  <li class="catalogue-grid__tile">
    <div class="catalogue-grid__plate"><img src="fell-coat.jpg" alt="Long grey coat with notched lapels"></div>
    <div class="catalogue-grid__caption">
      <a class="catalogue-grid__name" href="/coats/fell">Fell coat</a>
      <span class="catalogue-grid__value">€ 640</span>
      <span class="catalogue-grid__note">Boiled wool, ash</span>
    </div>
  </li>
</ul>
```

The plate takes an `<img>`, `<picture>` or `<svg>` and holds its shape before the file arrives. Every picture needs alt text. The name is the only link and covers the whole tile, so put no other control inside a tile.

The demo's drawings are in `demo-figures.js`. It is sample art shared by several demos, not part of the piece.

## Knobs

- `--catalogue-grid-min` (14rem): narrowest tile. A phone still gets two columns.
- `--catalogue-grid-ratio` (4 / 5): plate shape.
- `--catalogue-grid-gap` (`--space-1`).
- `--catalogue-grid-plate` (`--surface-2`).

## Accessibility and motion

A list, so a screen reader gives the count. One tab stop per tile; focus outlines the whole tile. In forced colours the plates get a border. Nothing moves.

## Source

The product grids of [Lemaire](https://www.lemaire.fr/collections/women-bags) and [Acne Studios](https://www.acnestudios.com/us/en/bags/).
