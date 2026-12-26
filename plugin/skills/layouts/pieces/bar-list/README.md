# Bar list

An index of full-width ruled rows: a large title with a small picture set among the words, an arrow, then dates or other facts. A title too long for its row slides on hover. For a project index, a docs home, a programme or a report's contents. Not for data with several columns (`data-table`).

## Use

Copy `bar-list.css` and `bar-list.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="bar-list.css">
<ol class="bar-list">
  <li><a class="bar-list__row" href="/low-water">
    <span class="bar-list__title"><span class="bar-list__strip">Ines Marrowby <img class="bar-list__thumb" src="low-water.jpg" alt="" width="150" height="100"> Low water</span></span>
    <svg class="bar-list__arrow" viewBox="0 0 48 12" aria-hidden="true"><path d="M0 6h47M42 1l5 5-5 5"/></svg>
    <span class="bar-list__meta">Through 24 Jan</span>
  </a></li>
</ol>
<script src="bar-list.js"></script>
<script>barList(document.querySelector('.bar-list'));</script>
```

The thumbnail is decorative here (`alt=""`): the title says what the row is. `<picture>` works too.

## Knobs

- `--bar-list-size`, `--bar-list-case` (`uppercase`; set `none` for sentence case), `--bar-list-rule`, `--bar-list-hover`, `--bar-list-arrow` (width), `--bar-list-thumb-width` (1.23em, height is 0.82em).
- `barList(list, { speed: 220 })`: slide speed in px per second; the slide takes 0.6 to 8 s. Returns `{ measure, destroy }`. Call `measure()` after changing a title's text without changing its width.

## Accessibility and motion

Each row is one link whose name holds the full title once. Keyboard focus wraps the title so all of it is visible at once, without motion. Titles also wrap without script, on touch screens, under reduced motion and in themes with no motion (brutalist). Nothing moves by itself.

## Versions

Single version.

## Source

"Now at the Stedelijk" rows on [Stedelijk, What's on](https://www.stedelijk.nl/en/whats-on).
