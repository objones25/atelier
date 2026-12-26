# margin-marks

A circle, underline, bracket or arrow drawn on a phrase in running text, with an optional short note. For the one number in a report that the reader must leave with. Use one or two on a screen; more and nothing is marked. Charts have `chart-notes`.

## Use
Copy `margin-marks.js`, `margin-marks.css` and `${CLAUDE_PLUGIN_ROOT}/skills/materials/pieces/pen-stroke/pen-stroke.js`.

```html
<link rel="stylesheet" href="margin-marks.css">
<div class="margin-mark-gutter">
  <p>Picture book loans rose <margin-mark kind="circle" note="Up from 4% the year before"><mark>11%</mark></margin-mark> on last year.</p>
</div>
<script src="pen-stroke.js"></script>
<script src="margin-marks.js"></script>
```

## Knobs
- `kind`: `underline` (default), `circle`, `bracket`, `arrow`. `note`: short text. `seed`: changes the hand (default: the words). `draw`: draws once on load.
- `--margin-marks-color` (`--accent`), `--margin-marks-width` (1.5 times `--border-w`), `--margin-marks-gutter` (13rem).
- Inside `.margin-mark-gutter` at 40rem or wider, notes sit in a right column beside their line; otherwise they follow the phrase in brackets. The class narrows its direct children.
- `arrow` puts its note under the phrase and keeps the phrase on one line, so keep it short and give the paragraph loose leading.

## Accessibility and motion
The words are a real `<mark>` and the note is real text after them; the drawing is `aria-hidden`. Forced colours draw it in the text colour. Under reduced motion and in print it is complete. Without script, CSS stands in (underline, ring, side rules) and the note follows in brackets.

## Source
No component reference. On an opinionated line as a way of saying something, [The New Yorker on Saul Steinberg](https://www.newyorker.com/books/page-turner/saul-steinbergs-masterful-language-of-lines).
