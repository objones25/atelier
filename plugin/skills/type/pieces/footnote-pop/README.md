# footnote-pop

A footnote marker opens its note beside it, so the reader does not jump to the end and back. The end list stays as the record, with its back-links. For long reading with a few notes. If the page has room for margin notes, the sidenotes in `editorial` are better: nothing to open.

## Use
Copy `footnote-pop.js` and `footnote-pop.css`. Write ordinary end notes, mark each reference with `data-footnote` and each back-link with `data-footnote-back` (it is left out of the popover copy).

```html
<link rel="stylesheet" href="footnote-pop.css">
<p>Readings began in 1883.<sup><a data-footnote href="#fn1" id="ref1">1</a></sup></p>
<ol>
  <li id="fn1">The mark was re-cut in 1921. <a data-footnote-back href="#ref1" aria-label="Back to the text, note 1">↩</a></li>
</ol>
<script src="footnote-pop.js"></script>
<script>footnotePop();</script>
```

`footnotePop(root = document)` returns `{ destroy() }`, which puts the links back. A reference to a missing id throws. The note is copied when this runs, so call it after the text is in place.

## Knobs
`--footnote-pop-width` (20rem), `--footnote-pop-color` (`--accent`: markers).

## Accessibility and motion
Each marker becomes a button named "Footnote 1" that reports whether it is expanded. It uses the native `popover` attribute: Enter or Space opens, Escape or a click elsewhere closes, focus stays on the marker and Tab moves into any link in the note. The button keeps the link's id, so the list's back-links still return to it. Without script, or without popover support, the markers stay links to the list. Printing shows the list. Nothing animates.

## Source
Pop-in notes: [Gwern, sidenotes](https://gwern.net/sidenote) and [Tufte CSS](https://edwardtufte.github.io/tufte-css/).
