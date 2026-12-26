# iso-stack

An ordered list beside an exploded isometric line drawing of it: plates, boxes or discs, one highlighted. For architecture layers, hardware from top to bottom, storage tiers. Every layer needs a label; for a sequence in time use `line-diagram`.

## Use
Copy `iso-stack.js` and `iso-stack.css`.

```html
<link rel="stylesheet" href="iso-stack.css">
<iso-stack shape="plate">
  <ol>
    <li>Solar panel <span>20 W</span></li>
    <li data-highlight>Data logger <span>Replacement due January</span></li>
    <li>Snow pillow</li>
  </ol>
</iso-stack>
<script src="iso-stack.js"></script>
```

## Knobs
- `shape`: `plate` (default), `box`, `disc`. First item is the top. Up to 24.
- `data-highlight` on an item. A `<span>` in an item is its note. A link or button in an item thickens its layer while focused or hovered.
- `--iso-stack-pitch` (56px, the least height of a row), `--iso-stack-line` (`--ink`), `--iso-stack-width` (`--border-w`), `--iso-stack-accent` (`--accent`).
- `--iso-stack-fill` (`--bg`): set it to the surface colour if the stack sits in a panel, or the hidden-line fill shows.

## Accessibility and motion
The list is the content; the drawing is `aria-hidden`. The highlighted item is also bold. Forced colours use system colours. Without script it is a plain numbered list. Nothing animates.

## Source
The projection (diamond height 0.577 of its width, page-coloured fills to hide back lines) from [Overflow Design on isometric line art](https://www.overflow.design/blog/isometric-line-art-figma/).
