# Split plates

Two or three full-bleed figures side by side, each with a small caption set inside a corner. Use it to open a page without hero copy, or to lay a before and after next to each other. Below the stack width all plates stack together. Not for more than three, or for pictures that need a paragraph each. Looks best today in paper, swiss and kinari.

## Use

Copy `split-plates.css`. No script.

```html
<link rel="stylesheet" href="split-plates.css">
<div class="split-plates">
  <figure class="split-plates__plate">
    <img src="coat.jpg" alt="Long grey coat, front">
    <figcaption class="split-plates__caption"><a href="/coats">Coats, winter</a></figcaption>
  </figure>
  <figure class="split-plates__plate">
    <img src="chair.jpg" alt="Spindle-back chair">
    <figcaption class="split-plates__caption"><a href="/objects">Objects for the hall</a></figcaption>
  </figure>
</div>
```

The caption sits on a solid chip in the page colour, because text over a photograph cannot be contrast-checked. `data-chip="none"` on a plate removes it; then you are responsible for the contrast.

## Knobs

- `--split-plates-gap` (0). Plates that share a plate colour merge at 0; give them a gap or a different `--split-plates-plate`.
- `--split-plates-ratio` (4 / 5).
- `--split-plates-stack` (40rem): narrower than this, the plates stack.
- `--split-plates-plate` (`--surface-2`), settable per plate.

## Accessibility and motion

Real `figure` and `figcaption`. Alt text is required. Captions keep their chip in forced colours. Nothing moves.

## Source

The opening screens of [Toteme](https://toteme.com/en-us), [Studio Nicholson](https://studionicholson.com) and [Our Legacy](https://www.ourlegacy.com).
