# Limit bank

Up to 100 readings against their own limits. Each row is rescaled so that every normal range falls on one vertical corridor and every alarm limit on one of two lines beside it, so a reading that is out sticks out and one in alarm has visibly crossed a line. Use it to find which readings need you and whether each one is current. The scale is piecewise: distance is comparable within a zone of one row, not across units, so each row prints its own limits. A side with no alarm limit keeps the normal range's own scale.

It is a status display, not an alarm system. It does not latch, acknowledge, log, escalate or make a sound, it says nothing while the page is closed or hidden, and it must not be the thing that protects people or plant.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js` and `viz-core.css`, `limit-bank.js` and `limit-bank.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own).

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="limit-bank.css">
<limit-bank id="bank" zone="UTC" sort="attention" label="Pump house"></limit-bank>
<script src="viz-core.js"></script>
<script src="limit-bank.js"></script>
<script>
document.getElementById('bank').readings = [
  { name: 'Discharge temp', unit: '°C', value: 71, at: new Date().toISOString(), expiresAfter_s: 30, normal: [40, 65], alarm: [20, 85] },
  { name: 'Seal pressure', unit: 'bar', value: null, expiresAfter_s: 30, normal: [2, 3] },
];
</script>
```

Element: `<limit-bank>` with the `readings` property (or a JSON attribute), `zone`, `sort="attention"` and `label`. It runs one timer to age and expire readings, stopped offscreen, in a hidden tab and on removal. Set `.clock` to a function returning milliseconds to use a server's clock or a test's. To report a new value, change `value`, `at` or `quality` on the objects you passed and the next tick reads them; set `.readings` again to replace the set.

Setting `.readings` refuses bad input by throwing. A change made in place cannot be refused, so a reading that no longer checks shows "cannot tell" with the reason, the finding names it and is not quiet, the other rows stay live, and the error is reported once (`window.onerror`). If the whole update fails (the clock returns nonsense, readings were added or removed), every row reads "not current", the finding says since when, and `figure.update` throws; the element carries on trying.

Function, for a snapshot: `atelierViz.limitBank(readings, { now?, zone?, sort?, title? }) -> HTMLElement`, redrawn by `figure.update(now_ms)`. Calculation: `atelierViz.limitSummary(readings, now_ms, { sort, zone })` and `atelierViz.limitState(reading, now_ms)`.

`readings`: `{ name, unit, value, at, expiresAfter_s, normal, alarm?, quality?, note? }`. `at` is an ISO time with a zone. `normal` is `[lo, hi]` with `lo < hi`; for a quantity with one limit, give its physical floor as the other. `alarm` is `[lo, hi]` around the normal range, either end `null`. `note` is text printed on the row and in the table, for a handover or a known fault; it is read when `.readings` is set.

| State | When |
|---|---|
| in range | inside `normal`, limits included |
| outside normal | past `normal`, up to and including the alarm limit |
| in alarm | past an alarm limit |
| stale | older than `expiresAfter_s`, whatever the value |
| no data | `value` is `null` |
| bad quality | `quality: 'bad'`, or `at` is further ahead of the clock than `expiresAfter_s` |
| cannot tell | changed in place to something that does not check |

The finding gives the counts and names up to four readings, those in alarm first, then those outside. The finding reads "act" with any alarm, else "look" with anything outside, else "cannot tell" with anything not reporting, else "quiet".

## Knobs

CSS: `--limit-bank-corridor` (corridor fill), `--limit-bank-row` (row height, default 2.5rem).

## Accessibility and motion

Every row is text: name, limits, value, state word and age, with a glyph for each state besides in range, and a different pointer shape for each. A polite live region announces state changes only, never ticking ages. A "Data" table holds the same values in the order given. Nothing animates. At narrow widths each row stacks and keeps the corridor.

## Not covered

Trends, deadbands, delays before a limit counts, and limits that depend on operating mode.

## Source

Bar with ranges and a pointer as in the [Ignition moving analog indicator](https://docs.inductiveautomation.com/docs/7.9/appendix/components/display/moving-analog-indicator). Colour for abnormal states only, from the [ISA article on high-performance HMI](https://www.isa.org/web/acom/article/the-high-performance-hmi). Acquisition state kept apart from the limit result, and expired values kept with their time, as in the [Yamcs API](https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/). The test reading is from [Environment Agency station 7058](https://check-for-flooding.service.gov.uk/station/7058).
