# rank-shift

Re-sorts a table body, list or grid and slides each row from where it was, then shows how many places it moved. For leaderboards, "slowest first" tables and queues that reorder while people watch. The page stays clickable, unlike view-morph. Not for re-sorts the reader asked for on hundreds of rows, where an instant change is faster to read.

## Use
Copy `rank-shift.js` and `rank-shift.css`.

```html
<link rel="stylesheet" href="rank-shift.css">
<button id="flip">Re-rank</button>
<ol id="board"><li data-key="p"><span>Priya</span></li><li data-key="m"><span>Marek</span></li></ol>
<script src="rank-shift.js"></script>
<script>flip.onclick = () => rankShift(board, () => board.prepend(board.lastElementChild));</script>
```

## Knobs
`rankShift(container, update, { key, hold_ms })`: `update` must change the DOM synchronously; `key` defaults to `data-key`, so re-rendered rows still match; marks clear after `hold_ms` (4000). CSS: `--rank-shift-dur` (`--dur-3`), `--rank-shift-ease` (`--ease-in-out`), `--rank-shift-up`, `--rank-shift-down`. The mark is drawn after each row's first child. Rows past the 200th move without sliding. Vertical movement only.

## Accessibility and motion
The mark is an arrow and a count, with "up 2" or "down 1" as its spoken text. Focus inside a moved row is kept. Nothing is announced; add a live region if it must be. Under reduced motion rows jump and are still marked.

## Source
No external reference (the FLIP technique: measure, change, invert, play).
