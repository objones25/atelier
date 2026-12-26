# kinetic-line

One sentence that inks in word by word as the reader scrolls it up the screen. Use it once on a page, for the line you would otherwise set as a pull quote. Not for body text, and not on a line that is already on screen when the page loads near the top of its scroll range.

## Use
Copy `kinetic-line.js` and `kinetic-line.css`.

```html
<link rel="stylesheet" href="kinetic-line.css">
<p data-kinetic>We fixed every one of our <strong>14 mistakes</strong> before breakfast.</p>
<script src="kinetic-line.js"></script>
```

For content added later, call `kineticLine(element)`.

## Knobs
`--kinetic-line-size` (`--text-2xl`), `--kinetic-line-faint` (`--line-strong`, the colour before a word is reached).

## Accessibility and motion
The words stay as real text in order, with the spaces between them and any inline elements kept. The animation is CSS scroll-driven; browsers without `animation-timeline`, reduced-motion users and the brutalist theme get the sentence in full ink. Before a word is reached it uses a colour that may be only 3:1 against the background, which is enough for large text and is why this is for display sizes only.

## Source
No external reference.
