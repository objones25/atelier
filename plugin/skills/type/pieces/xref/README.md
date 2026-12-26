# xref

Numbers the figures, tables and sections of a report or doc, and writes "Figure 3" into each reference from its target, so adding a figure cannot leave a wrong number behind. For documents that refer to their own parts. A page with one figure does not need it.

## Use
Copy `xref.js` and `xref.css`. Mark each target with `data-xref="figure"` (or `table`, `section`, `equation`, any one word) and each reference with `data-xref-to="id"`. The words already in the link are what readers without script see.

```html
<link rel="stylesheet" href="xref.css">
<p>See <a data-xref-to="fig-load" href="#fig-load">the load chart</a>.</p>
<figure id="fig-load" data-xref="figure">
  <svg viewBox="0 0 200 40" role="img" aria-label="Load rising"><path d="M0 35L200 5" fill="none" stroke="currentColor"/></svg>
  <figcaption>Load by hour.</figcaption>
</figure>
<script src="xref.js"></script>
<script>xref();</script>
```

The number goes at the start of the target's own `figcaption`, `caption` or heading, or of an element marked `data-xref-label`; a target with none of these throws. So does a reference to a missing id, a repeated id or an empty `data-xref`, before the page is changed.

`xref(root = document)` numbers from 1 inside `root`, in document order, one count per kind, and returns `{ destroy() }`. References must point inside the same root. Call it again after adding targets, after `destroy()`. Numbers are flat (no 2.1), and the word is the kind capitalised, in English.

## Knobs
`--xref-link` (accent mixed toward ink, so small text stays readable): reference colour and the mark on a followed target.

## Accessibility and motion
References are ordinary links whose text is the number, "Figure 3". Each target gets `tabindex="-1"`, so following a reference moves focus to it, and its caption is underlined while it is the page's target. The number is real text in the caption, so it is read and copied with it. Nothing animates.

## Source
[Quarto cross-references](https://quarto.org/docs/authoring/cross-references.html).
