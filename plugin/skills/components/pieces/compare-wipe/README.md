# Compare wipe

Before and after on top of each other with a divider you drag, or both in full side by side. Use it for redesigns, visual regressions and retouched pictures that line up. For text changes use `diff-view`; if the two do not share a layout, show them side by side.

## Use

Copy `compare-wipe.css` and `compare-wipe.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="compare-wipe.css">
<figure class="compare-wipe" id="sign">
  <div class="compare-wipe__stage">
    <div data-compare="before"><img src="sign-old.png" alt="Old sign: six lines of text"></div>
    <div data-compare="after"><img src="sign-new.png" alt="New sign: three destinations with arrows"></div>
  </div>
  <figcaption>Old sign left of the divider, new sign right of it.</figcaption>
</figure>
<script src="compare-wipe.js"></script>
<script>compareWipe(document.getElementById('sign'), { label: 'Station sign' });</script>
```

The layers can be any elements. Give both the same size, and put "Before" and "After" in words on the layers or in the caption.

## Knobs

- `compareWipe(figure, { label, start = 50 })` returns `{ destroy() }`.
- `--compare-wipe-at`: the divider position, kept current by the script.
- `--compare-wipe-line` (`--accent`), `--compare-wipe-min` (16rem): the width under which the side by side view stacks.
- The stage covers its layers with the slider, so links or buttons inside them work only side by side.

## Accessibility and motion

The divider is a native range input: a slider named "label: divider", moved by arrows, Home, End and Page keys (10 at a time), with value text such as "60% before, 40% after". "Side by side" is a toggle button that shows both without the overlap. Both layers are always read by screen readers. Without script they are side by side. Nothing moves by itself.

## Versions

Single version.

## Source

[Emil Kowalski, The Magic of Clip Path](https://emilkowal.ski/ui/the-magic-of-clip-path), [APG slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/).
