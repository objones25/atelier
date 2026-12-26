# Split-flap board

A departure board for a few rows of status that change rarely: deploys, departures, an embargo line. The flip pulls the eye to the cell that changed. Do not use it for values that change every few seconds or for long text.

## Use

Copy `assets/instrument.js`, `pieces/split-flap/split-flap.js` and `pieces/split-flap/split-flap.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="split-flap.css">
<split-flap id="board" cols="24" label="Deploy queue" value="14:02 API  BOARDING|14:10 WEB  QUEUED"></split-flap>
<script src="instrument.js"></script>
<script src="split-flap.js"></script>
<script>document.getElementById('board').value = ['14:02 API  DEPARTED', '14:10 WEB  BOARDING'];</script>
```

## Knobs

- `el.value`: array of row strings, or one string split on newlines. In the attribute, rows are split on `|`. Text is uppercased on the board.
- `cols`: cells per row (default: longest row). When the parent is narrower, tiles shrink to fit, down to 8.5px type; below that an entry wraps onto indented lines. The text twin keeps it whole. Give the board a parent with a definite width.
- `label`: group name.
- `--split-flap-size`, `--split-flap-speed` (ms per flip, unitless), `--split-flap-tile`, `--split-flap-ink`.
- A change runs at most 7 flips per cell.

## Accessibility and motion

The tiles are `aria-hidden`; the rows are real hidden text, and changed rows are announced at most every 3 s. Under reduced motion, or while offscreen, cells jump to the new text. Status is written as words. Themes with no motion (brutalist) are treated like reduced motion.

## Source

Idea from [Clicktorelease split-flap](https://www.clicktorelease.com/blog/split-flap-display/); code is new.
