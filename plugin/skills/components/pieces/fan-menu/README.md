# Fan menu

A round button whose actions spring out along an arc. Use it for three to five frequent "add" or "share" actions on a touch screen or canvas. It is a disclosure of ordinary buttons, so it is not the place for a long list.

## Use

Copy `fan-menu.css` and `fan-menu.js`.

```html
<link rel="stylesheet" href="fan-menu.css">
<div class="fan-menu" data-from="180" data-to="270">
  <button type="button" class="fan-menu__toggle">Add</button>
  <ul class="fan-menu__items" aria-label="Add to the notebook">
    <li><button type="button">Sketch</button></li>
    <li><button type="button">Photo</button></li>
    <li><button type="button">Note</button></li>
  </ul>
</div>
<script src="fan-menu.js"></script>
<script>document.querySelectorAll('.fan-menu').forEach((el) => fanMenu(el));</script>
```

## Knobs

- `data-from`, `data-to`: the arc's ends in degrees, clockwise from 3 o'clock (default 180 to 270).
- `--fan-menu-radius` (9.5rem), `--fan-menu-toggle` (4rem).
- Leave room around the button: the items are positioned outside its box.

## Accessibility and motion

The toggle carries `aria-expanded`; closed items are hidden from the tab order. Arrows move between items, Esc closes and returns focus, choosing, clicking away or tabbing out closes. Reduced motion shows the items in place.

## Source

CSS [`cos()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/cos) and `sin()` place the items.
