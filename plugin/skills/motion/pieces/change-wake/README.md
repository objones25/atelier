# change-wake

Whatever text just changed inside a region stays highlighted and underlined, then fades over a few seconds. For live dashboards, logs and config views where "what moved?" is the question. It uses the CSS Custom Highlight API, so your framework's DOM is never wrapped or classed. Not for regions where most text changes every tick.

## Use
Copy `change-wake.js` and `change-wake.css`.

```html
<link rel="stylesheet" href="change-wake.css">
<div class="change-wake" id="board"><p><span id="riders">18402</span> riders today</p></div>
<script src="change-wake.js"></script>
<script>
  changeWake(board);
  setTimeout(() => riders.textContent = '18455', 1000);
</script>
```

## Knobs
`changeWake(root, { life_ms: 2400 })` returns `destroy()`. CSS: `--change-wake-fill` (`--accent-soft`), `--change-wake-line` (`--accent`). A changed run widens to whole words, so a number lights up entire. At most 300 marks; the oldest goes first. A list that re-creates all its nodes on every update will mark all of them.

## Accessibility and motion
The DOM is untouched, so screen readers hear nothing extra and nothing is announced; add your own `aria-live` where needed. The underline is the non-color cue. Under reduced motion the mark does not fade: it holds, then disappears. Where the API is missing it does nothing.

## Source
[CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API).
