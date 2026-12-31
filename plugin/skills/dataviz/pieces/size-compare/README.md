# Size compare

Silhouettes side by side on one ground line, all at one true scale, each with its measurement printed under it. Use it when a length means little until it stands beside something familiar: a product beside a bank card, a vehicle or building beside a person. Not for exact differences (use a bar chart). When one thing is over about 100 times another, the small one shrinks to a speck, so choose a nearer reference.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/size-compare/size-compare.css` and `size-compare.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="size-compare.css">
<size-compare unit="mm"><ul>
  <li data-height="118" data-subject><svg viewBox="0 0 62 118"><path d="M0 0H62V118H0z"/></svg>Recorder</li>
  <li data-width="85.6"><svg viewBox="0 0 85.6 54"><path d="M0 0H85.6V54H0z"/></svg>Bank card</li>
</ul></size-compare>
<script src="size-compare.js"></script>
```

Each item needs an inline `<svg>` of filled shapes and exactly one of `data-length`, `data-width` or `data-height`, a plain number in `unit`. The number is printed as "118 mm tall" ("long", "wide" for the others), so don't repeat it in the name. If a size varies, draw one figure and say which in the name: "Great blue heron, largest".

The drawing is measured by the outline of its shapes, so empty space in the `viewBox` doesn't count. Strokes are not measured: draw limbs and struts as filled shapes. The other dimension follows from the drawing's proportions, so those have to be right too.

A missing, zero or unreadable size throws and names the item, because a guessed silhouette would be a false claim.

## Knobs

- `data-subject` on the item the page is about: accent fill and a heavier label.
- `--size-compare-subject` (`--accent`), `--size-compare-fill` (`--ink-3`).
- `--size-compare-height` (20rem): the tallest drawing allowed. This and the column take a length, not a percentage.
- `--size-compare-column` (7rem): the narrowest column a label may have; a wider size label widens it. When the columns don't fit side by side, the items stack from a common left edge, still at one scale.
- `el.update()` after changing an item. If an item is bad it throws and leaves the last good picture. It refits by itself when its width changes.
- `sizeCompare.fit({ widths, heights, column_px, room_px, height_px })` returns `{ px_per_unit, stacked }`.

## Accessibility and motion

Screen readers get a list with each name and its size; the drawings are hidden from them. The subject has a heavier label as well as a colour. In forced colours every shape takes the system's text colour, so the label alone marks the subject. Nothing is interactive and nothing animates.

## Source

- The idea: the "Relative Size" box on [All About Birds](https://www.allaboutbirds.org/guide/Great_Blue_Heron/id) and [Size of Life](https://neal.fun/size-of-life/).
- Sizes in the demo: [lunar module](https://en.wikipedia.org/wiki/Apollo_Lunar_Module), [R160 data sheet](https://www.nycsubway.org/img/cars/sheet-r160.jpg), [bank card](https://en.wikipedia.org/wiki/ISO/IEC_7810), [AA cell](https://en.wikipedia.org/wiki/AA_battery) at its largest allowed length. The adult is a chosen 1.75 m. Outlines are simplified, and apart from the card and the cell their proportions are estimates.
