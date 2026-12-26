# Nav sheet

A top-level menu button that opens a full-width panel with a link column and one or two captioned figures, veiling the page. Use it to show what is in a section before the click. It is a modal dialog, not a hover menu. For a short list of actions use `anchor-menu`; with no real figures, use `column-nav`. Looks best today in paper, swiss and kinari.

## Use

Copy `nav-sheet.css` and `nav-sheet.js`.

```html
<link rel="stylesheet" href="nav-sheet.css">
<nav aria-label="Shop">
  <nav-sheet class="nav-sheet">
    <button type="button" class="nav-sheet__trigger">Collection</button>
    <dialog class="nav-sheet__panel" aria-label="Collection">
      <div class="nav-sheet__body">
        <div class="nav-sheet__head"><p>Collection</p><button type="button" class="nav-sheet__close">Close</button></div>
        <ul class="nav-sheet__links"><li><a href="/coats">Coats</a></li><li><a href="/knit">Knitwear</a></li></ul>
        <figure class="nav-sheet__figure"><img src="coat.jpg" alt="Long grey coat"><figcaption>Fell coat, new this week</figcaption></figure>
      </div>
    </dialog>
  </nav-sheet>
</nav>
<script src="nav-sheet.js"></script>
```

The links are inside a closed dialog, so without the script they cannot be reached. Repeat them elsewhere (a footer, a section page) if that matters.

## Knobs

- `--nav-sheet-bg` (`--bg`), `--nav-sheet-veil` (half-opaque `--bg`), `--nav-sheet-height-max` (90dvh), `--nav-sheet-figure-width` (15rem).

## Accessibility and motion

A `dialog` opened with `showModal()`: the page behind is inert, Tab stays inside, Escape closes, and focus returns to the button, which carries `aria-expanded`. A click on the veil or on a link closes it. It fades in over `--dur-2`; browsers without `overlay` transitions close it at once. No fade under reduced motion.

## Source

The "Women" menu on [Toteme](https://toteme.com/en-us).
