# Peek swap

A tile that crossfades to a second view (in use, from behind, a detail) on hover or keyboard focus. Use it when the second picture answers a question the first cannot. A zoomed copy of the first is not worth it. To compare two states point for point, use `compare-wipe`. Looks best today in paper, swiss and kinari.

## Use

Copy `peek-swap.css` and `peek-swap.js`.

```html
<link rel="stylesheet" href="peek-swap.css">
<figure class="peek-swap">
  <div class="peek-swap__stage">
    <img src="coat-front.jpg" alt="Long grey coat, front">
    <img src="coat-back.jpg" alt="The coat from behind, with a half belt">
    <button type="button" class="peek-swap__button" aria-pressed="false" aria-label="Second view of Fell coat">Second view</button>
  </div>
  <figcaption><a href="/coats/fell">Fell coat</a><span>€ 640</span></figcaption>
</figure>
<script src="peek-swap.js"></script>
```

The stage takes the first view, then the second, then the button. Views can be `<img>`, `<picture>` or `<svg>`.

On screens with hover the button is hidden until a keyboard reaches it. On touch screens it is always shown.

## Knobs

- `--peek-swap-ratio` (4 / 5), `--peek-swap-plate` (`--surface-2`).

## Accessibility and motion

Both pictures are in the accessibility tree, so both need alt text that says what differs. The button is a toggle with `aria-pressed`; give it an `aria-label` naming the item when a page has several. Under reduced motion the views swap with no crossfade.

## Source

The first tile of the [Lemaire bags page](https://www.lemaire.fr/collections/women-bags).
