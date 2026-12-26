# Run status

Turns a start and end date into where the run stands: "Opens 30 Jan", "Now open, through 24 Jan", "Through 24 Jan", "Last chance, through 24 Jan", "Closed 24 Jan". For exhibitions, offers, calls for papers, maintenance windows and licences. For the age of one event use `date-phrase`.

## Use

Copy `run-status.css` and `run-status.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="run-status.css">
<p>Low water: <run-status><time datetime="2026-11-25">25 November 2026</time> to <time datetime="2027-01-24">24 January 2027</time></run-status></p>
<script src="run-status.js"></script>
```

Dates are calendar days written `YYYY-MM-DD`, and both ends count. One `<time>` means no end date. An invalid date, or an end before the start, throws.

## Knobs

- `last-days` (14): "Last chance" when fewer than this many days are left after today; the closing day says "closes today".
- `new-days` (7): "Now open" for this many days from the opening.
- A run that opens and closes on one day says "Today only".
- `time-zone`: the venue's IANA zone, for example `Europe/London`. Default is the reader's.
- `keep-dates`: show the authored dates under the status.
- `--run-status-soon` (accent mixed with ink), `--run-status-closed` (`--ink-3`).
- `runStatus.group(items, today)` sorts `{start, end}` objects into `current` (closing soonest first), `upcoming` and `past` (latest first). Also `runStatus.classify`, `runStatus.phrase` and `runStatus.todayIn(now_ms, timeZone)`.
- Words are English; dates follow the nearest `lang` attribute.

## Accessibility and motion

The state is words; colour and weight only repeat it. The authored dates stay available to screen readers even when hidden on screen. Without script the authored dates show. The text is repainted every 15 minutes and when the tab returns, with no live region. Nothing animates.

## Versions

Single version.

## Source

The status lines on the [Whitney](https://whitney.org/exhibitions), [MoMA](https://www.moma.org/calendar/exhibitions) and [Serpentine](https://www.serpentinegalleries.org/whats-on/) listings.
