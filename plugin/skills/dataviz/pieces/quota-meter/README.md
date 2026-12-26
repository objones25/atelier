# Quota meter

Usage against an allowance, with the date it runs out if the pace holds. It answers "when do we get cut off or start paying". `bullet-chart` answers "are we at target", and `level-meter` shows a live level that jitters.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `quota-meter.js`, `quota-meter.css`. The page needs `tokens.css` and a theme, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="quota-meter.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="quota-meter.js"></script>
<script>
document.getElementById('slot').append(atelierViz.quotaMeter({
  label: 'Build minutes', unit: 'min', used: 2240, limit: 3000,
  periodStart: '2026-12-01', periodEnd: '2027-01-01', asOf: '2026-12-21',
}));
</script>
```

## Knobs

- Options: `label`, `used`, `limit`, `unit`, `digits` (0), `periodStart`, `periodEnd` (the reset), `asOf`, `warnAt` (0.8). Dates are `YYYY-MM-DD`, or a date and time ending in `Z` or an offset such as `+01:00`; a time without a zone or an impossible date throws. They are shown in UTC.
- `atelierViz.quotaProjection(options)` returns `{ state, rate_per_day, atReset, runout }`.
- `state` is `limit` at or over the allowance, `warning` from `warnAt` or when the projection runs out before the reset, else `ok`.
- The projection is a straight line: `used` divided by the days since `periodStart`. With less than a day of data there is none. It does not know about weekends or bursts.
- `--quota-height`, `--quota-fill`, `--quota-warn`, `--quota-limit`.

## Accessibility and motion

The bar is a `role="meter"` whose value text gives the amounts and the state. `aria-valuenow` stops at the limit, so overage is in the text. The state is a glyph and words with a rule beside them, never color alone; projected use and overage are hatched. The method behind the date is written under it. Nothing animates.

## Versions

Single version.

## Source

[PostHog pricing](https://posthog.com/pricing), [APG meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/).
