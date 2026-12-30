---
name: fields
description: Theme-aware backdrops and data fields as custom elements with no dependencies (contour maps from noise or a real grid, arrival times spreading across a map or floor plan, ink-drop marbling of who contributed and in what order, wind and current arrows, traffic rain, history-as-water cards, a dot matrix that spells words, banknote engraving, a long series as colour stripes, one dot per thing). Use when a hero, status panel, stat tile, empty state, certificate, login panel or divider needs texture that carries meaning and text can sit on, or for a terrain, heatmap or vector-field picture. Not for charts that must be read precisely.
---

# atelier fields

Each field is a block element that paints a canvas behind its own children, so wrapping content is the whole integration.

| Element | What it looks like | Data it takes | Best for |
| --- | --- | --- | --- |
| `<field-contour>` | survey-map contour lines; with `arrival`, a front that crosses a map once and leaves a line per interval | optional `elevation` grid, or an `arrival` grid of times | dashboards, terrain, load by hour and day; flood, smoke, heat or outage spread on a map or floor plan |
| `<field-marbled>` | ink drops, area = amount, each pushing the earlier ones aside, with a key | `drops` (label, value, group, date) | sponsors and funding, year in review, who contributed and in what order |
| `<field-flow>` | arrows, double barb when strong | `vectors` grid (required) | wind, current, station panel |
| `<field-rain>` | falling streaks, crosses for failures | `value`, `errors` | live traffic, service list |
| `<field-tide>` | history as ruled water with a threshold | `values` series | capacity tile, section divider |
| `<field-dots>` | dot matrix that spells a `word` | `word` | release hero, stat sign, empty state |
| `<field-engrave>` | banknote engraving (WebGL) | none | certificate, billing card, divider |
| `<field-stripes>` | one band per period, tinted by value | `values`, `mid` | report cover, section head |
| `<field-units>` | one dot per thing, crosses for a subset | `total`, `marked` | incident report, capacity count |

Use `arrival` when you have the time something first reached each cell of a real spatial grid (map, floor plan, rack layout) and the reader should see the order and where it was slow or fast: an incident postmortem, a flood, smoke or heat spread, travel time from a depot around barriers. Don't use it for hosts, countries or teams arranged in rows, or for values that are not times. Lines are times, not heights. Give the element the grid's aspect ratio, and say in page text what the hatching means. Draw walls and other things known beforehand as your own SVG child of the field.

`<field-marbled>` is a figure with its own key, not a backdrop. Use it when the order of arrival is part of the story (donors, releases, contributions by area). Not for comparing amounts precisely (use a bar list), not on daily dashboards, and not with data that has no order.

Files per piece: `${CLAUDE_SKILL_DIR}/pieces/<name>/<name>.js`, plus `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js` for all.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Install

1. Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and the pieces you use into the project's static folder.
2. Load them as classic scripts in that order.
3. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css`, or define on your root the ones the fields read: `--bg --surface --ink --ink-3 --line-strong --accent --bad --viz-1 --viz-2 --viz-seq-hi --space-1 --space-3 --font-display --font-mono --ease-out --dur-3`, mapped to the project's own variables.
4. Wrap content in the element, give it padding and a height, and add `overflow: hidden` if it has rounded corners.

In React or another framework, render the tag after the scripts have loaded. The element prepends its own canvas, so do not let the framework replace all of its children with `innerHTML`.

## Taste rules

- One moving field per view. Repeated cards get `paused`, or no field.
- Motion settles after 5 s on its own. To keep it moving, add `pause-button`; use `endless` only when the page already has a pause control wired to `paused`.
- Prefer a field that shows something real. If nothing about the subject fits, use no field.
- Text belongs where the field is faint: set `--field-mask` to fade it out under headings and copy, or put the text on a solid plate. A line or mark directly behind small text can drop it below 4.5:1. With no mask, keep `--field-intensity` at 0.3 or less and check the darkest theme you ship.
- Recolor only with tokens. One hue per field; `--bad` is for failures and limits.
- Never put a field behind a table or a chart.

