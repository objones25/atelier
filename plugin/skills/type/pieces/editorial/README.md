# editorial

Long-reading details as one stylesheet: drop cap, small caps for acronyms, a pull quote with its opening mark hung in the margin, numbered figure captions, and sidenotes that sit beside the text when there is room and drop inline when there is not. For articles, incident accounts and annual reports. Not for interface copy or anything scanned.

## Use
Copy `editorial.css`. No script.

```html
<link rel="stylesheet" href="editorial.css">
<article class="editorial">
  <p class="editorial__dropcap">Every autumn a cage at the weir fills with eels, and somebody from <abbr title="Lower Arle Rivers Trust">LART</abbr> counts them.<span class="editorial__ref"></span><span class="editorial__note">The trust has counted here since 1994.</span></p>
  <blockquote class="editorial__quote"><p>You check the scale anyway.</p><footer>Ines Varela, warden</footer></blockquote>
  <figure class="editorial__figure"><img src="weekly.svg" alt="Weekly count, peaking at 41 in week four"><figcaption><b>Figure 1.</b>Eels per week, 2026.</figcaption></figure>
</article>
```

Sidenotes need the article to be at least 50rem wide; give it that room, since the text column itself stays at `--editorial-measure`.

## Knobs
`--editorial-size`, `--editorial-measure` (34em), `--editorial-margin` (13em, sidenote width), `--editorial-gutter` (2.5em), `--editorial-cap-color` (`--accent`: cap, quote marks, note numbers).

## Accessibility and motion
Sidenotes are inline in the source, so they are read where they are cited. The quote marks are generated with empty alternative text. Keep real words in `abbr` in mixed case or capitals; the styling only changes their look. Nothing animates.

## Source
Sidenotes beside the text: [Tufte CSS](https://edwardtufte.github.io/tufte-css/). Measure and line spacing: [Butterick](https://practicaltypography.com/summary-of-key-rules.html).
