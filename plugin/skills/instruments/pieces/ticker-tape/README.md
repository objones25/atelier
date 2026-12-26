# Ticker tape

A slow horizontal tape of short events or prices, for ambient awareness in a header or on a wall screen. Do not put anything there that must be read: use a list or an alarm.

## Use

Copy `assets/instrument.js`, `pieces/ticker-tape/ticker-tape.js` and `pieces/ticker-tape/ticker-tape.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="ticker-tape.css">
<ticker-tape id="tape" label="Deploy events"></ticker-tape>
<script src="instrument.js"></script>
<script src="ticker-tape.js"></script>
<script>
  const tape = document.getElementById('tape');
  tape.items = [{ text: '13:02 api shipped', value: '41f2' }];
  tape.push({ text: '13:10 billing rolled back', tone: 'down' });
</script>
```

## Knobs

- `el.items` (replaces), `el.push({text, value, tone})`, tone `up`, `down` or `warn`.
- `speed` (pixels per second, default 35), `max` (items kept, default 30), `label`.
- `--ticker-tape-paper`, `--ticker-tape-gap`.
- The tape moves only when its items are wider than its box.

## Accessibility and motion

The items are a real list; the looping copy is `aria-hidden`. Hover or focus pauses the tape, and a Pause button holds it for touch users ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). Pushed items are announced at most every 8 s, latest wins. Tone is a glyph with a name, plus colour. Under reduced motion the tape is a wrapped static list. Themes with no motion (brutalist) are treated like reduced motion.

## Source

[Ticker tape](https://en.wikipedia.org/wiki/Ticker_tape).
