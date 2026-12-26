# Receipt-printer run log

A run log that prints like a till receipt: steps, durations, costs and a total, with paper feeding up out of a slot. Good for agent runs, eval jobs and publish logs. For high-volume logs or searching, use a real log view.

## Use

Copy `assets/instrument.js`, `pieces/receipt-log/receipt-log.js` and `pieces/receipt-log/receipt-log.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="receipt-log.css">
<receipt-log id="run" heading="NIGHTLY EVAL #214"></receipt-log>
<script src="instrument.js"></script>
<script src="receipt-log.js"></script>
<script>
  const run = document.getElementById('run');
  run.push({ text: 'build image', right: '1:52' });
  run.push({ text: 'TOTAL', right: '$3.62', kind: 'total' });
</script>
```

## Knobs

- `el.push(string | {text, right, kind})`, kind `item` (default), `note`, `rule`, `total`, `warn`, `bad`; `el.clear()`.
- `heading`, `max` (lines kept, default 200, oldest dropped).
- `--receipt-log-width`, `--receipt-log-height`, `--receipt-log-paper`, `--receipt-log-ink`.
- Printing the page prints the receipt 72 mm wide at full length. Hide your other page content in your own print CSS.

## Accessibility and motion

An ordered list in a focusable, scrollable group. New lines are announced at most every 3 s as a count plus the latest. Warnings carry a triangle, failures the word FAIL and inverted paper. Lines print left to right in steps; under reduced motion they appear at once. It follows the newest line unless you have scrolled up.

## Source

[receiptline](https://github.com/receiptline/receiptline), for layout conventions.
