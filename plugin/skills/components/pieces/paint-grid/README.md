# Paint grid

An on/off grid of rows by slots that you paint by dragging: quiet hours, maintenance windows, on-call cover, a step sequencer. It states the selection in words underneath. For named flags that are not contiguous, such as features by environment, use `punch-card`.

## Use

Copy `paint-grid.css` and `paint-grid.js`.

```html
<link rel="stylesheet" href="paint-grid.css">
<paint-grid id="quiet" label="Quiet hours" rows="Mon,Tue" columns="20:00,21:00,22:00,23:00" end="24:00"></paint-grid>
<script src="paint-grid.js"></script>
<script>
  const grid = document.getElementById('quiet');
  grid.value = { Mon: ['22:00', '23:00'] };
  grid.addEventListener('change', () => console.log(grid.value));
</script>
```

## Knobs

- Attributes: `label`, `rows`, `columns` (comma-separated, required), `end` (the time after the last column; with it the summary reads "09:00 to 17:00", without it "1, 3 to 5"), `tick` (print every nth column heading).
- `value`: `{ row: [columns that are on] }`. Setting replaces the rows you name, fires nothing, and throws on an unknown row or column.
- `change` fires once per key press or drag that altered something.
- CSS: `--paint-grid-on` (`--accent`), `--paint-grid-cell` (1.5rem; keep it at least 24px for touch), `--paint-grid-surface` (`--surface`, the backing of the sticky row headings; set it to whatever the grid sits on).

## Accessibility and motion

`role="grid"` with one tab stop. Arrows move, Home and End go to the row ends (with Ctrl or Command, to the grid's corners), Space toggles, and Shift with a movement key paints the current cell's state across everything it passes, so start on a filled cell to fill and on an empty one to clear. Cells are named "Mon, 09:00" with `aria-selected`. On is filled, off is outlined. A wide grid scrolls sideways; on touch, dragging on cells paints, so scroll by the headings. No animation.

## Source

[APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/), [Learning Music's beat grid](https://learningmusic.ableton.com/make-beats/make-beats.html) and the [OP-1 pattern sequencer](https://teenage.engineering/guides/op-1/original/sequencers).
