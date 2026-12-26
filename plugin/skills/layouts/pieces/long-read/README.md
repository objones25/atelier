# Editorial long-read

A report or article: title block, a text measure, sidenotes in the margin, figures that break out of the measure, and footnotes. Use it for something read once, top to bottom. From 58rem of width, notes move to the margin; below that they sit inline with a rule on the left. Write each sidenote right after the paragraph it belongs to, or it will not share that paragraph's row. A note much taller than its paragraph leaves a gap, so keep notes short.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/long-read/long-read.css`. The page needs `tokens.css`, one theme file, and `<meta name="viewport" content="width=device-width,initial-scale=1">`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="long-read.css">
<article class="long-read">
  <header class="long-read__head">
    <h1>Route 14 was late most often after it left the bridge</h1>
    <p class="long-read__standfirst">A year of arrival times shows where the night bus loses its schedule.</p>
    <p class="long-read__byline">Transit desk, 24 December 2026</p>
  </header>
  <div class="long-read__body">
    <p>South of the bridge, barely one bus in two is on time.<sup><a href="#fn1" id="ref1" aria-label="Footnote 1">1</a></sup></p>
    <aside class="long-read__note">On time means no more than three minutes late.</aside>
    <h2>Four stops, one pattern</h2>
    <figure class="long-read__wide"><!-- wider than the text --><figcaption>Minutes late by month.</figcaption></figure>
    <figure class="long-read__full"><!-- edge to edge --><figcaption>Very late runs per day.</figcaption></figure>
  </div>
  <footer class="long-read__foot">
    <ol><li id="fn1">From the on-board log. <a href="#ref1" aria-label="Back to text">&#8617;</a></li></ol>
  </footer>
</article>
```

## Knobs

- `--long-read-measure` (34rem), `--long-read-note` (15rem), `--long-read-gap` (`--space-6`).
- Body children: plain elements take the measure; `__note`, `__wide`, `__full` move out of it.
- For entrance effects and a reading bar, add stagger-in from the motion kit.

## Accessibility and motion

Notes are `aside` elements in reading order, so they are heard next to their paragraph. Footnotes are linked both ways and the target is tinted. The layout does not animate.

## Versions

Single version.

## Source

[Tufte CSS](https://edwardtufte.github.io/tufte-css/) for sidenotes beside the text.
