# Calendar heatmap

One cell per day, weeks as columns. Shows weekly rhythm and gaps in daily counts such as publishes, runs or incidents. It is poor for reading exact differences; that is what the tooltip and table are for. Values must be 0 or more.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `calendar-heatmap.js`, `calendar-heatmap.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="calendar-heatmap.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="calendar-heatmap.js"></script>
<script>
document.getElementById('slot').append(atelierViz.calendarHeatmap(
  [{ date: '2026-12-01', value: 14 }, { date: '2026-12-02', value: 0 }, { date: '2026-12-03', value: 31 }],
  { title: 'Stories published', noun: 'stories' }));
</script>
```

Signature: `atelierViz.calendarHeatmap(days, options) -> HTMLElement`.

`days`: `[{ date: 'YYYY-MM-DD', value: number|null }]`, spanning up to about three years; dates you leave out are shown as no data. Options: `title`, `noun` (unit word), `steps` (bins, default 5), `max` (top of the last bin; larger values go in it), `weekStart` (0 Sunday, 1 Monday default), `cell` (px, default 12), `digits`, `format`.

## Knobs

CSS: `--calendar-lo`, `--calendar-hi`. A narrow container scrolls the weeks, opens on the latest ones and keeps the weekday names in place.

## Accessibility and motion

The key gives the upper bound of each bin. Zero is an empty outline, no data a dashed one, the peak has a dot. One tab stop; arrows move by day (up, down) and week (left, right). A data table is under "Data". Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[D3 calendar](https://observablehq.com/@d3/calendar/2).
