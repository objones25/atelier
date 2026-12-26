# Uptime strip

One tick per day per service with the uptime percentage. A healthy day is a short tick, so trouble is what stands out. Also fits cron runs and test history. With 90 days, each day is about 3px wide on a phone, so there the incidents are read from the table.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `uptime-strip.js`, `uptime-strip.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="uptime-strip.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="uptime-strip.js"></script>
<script>
document.getElementById('slot').append(atelierViz.uptimeStrip([{ name: 'Search', days: [
  { date: '2026-12-21', status: 'ok' },
  { date: '2026-12-22', status: 'degraded', downtime_min: 41, note: 'Index rebuild' },
  { date: '2026-12-23', status: 'down', downtime_min: 94 },
] }]));
</script>
```

Signature: `atelierViz.uptimeStrip(services, { title?, formatDate? }) -> HTMLElement`. The dates under each strip read "25 December"; pass `formatDate(date)` for another form, or if `date` is not one `new Date` can read. A `title` over a single service stands in for its name.

`services`: `[{ name, days: [{ date, status: 'ok'|'degraded'|'down'|'none', downtime_min?, note? }] }]`, oldest first, up to 400 days. Uptime is 1 minus downtime divided by the minutes in days that have data, rounded down to two decimals.

## Knobs

CSS: `--uptime-ok`, `--uptime-degraded`, `--uptime-down`.

## Accessibility and motion

Status is carried by height and hatching as well as color, and counted in words above each strip. One tab stop; left and right move by day, up and down by service. Incident days and notes are in the data table. Nothing animates, so reduced motion shows the same chart.

## Versions

Single version.

## Source

[Statuspage, historical uptime](https://support.atlassian.com/statuspage/docs/display-historical-uptime-of-components/).
