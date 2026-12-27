# String timetable

The graphical railway timetable: stops spaced by distance, time across, one line per trip in both directions. Slope is speed, a flat run is a wait, and two vehicles pass where their lines cross, none of which a column timetable shows. Use it for a ferry, a branch line, a shuttle or any route worked both ways. For runs through ordered stages in one direction use `marey-chart`; for one trip's stops use a line or strip map. It reads poorly past about 40 trips on a sheet.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `string-timetable.js`, `string-timetable.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), loaded once, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="string-timetable.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="string-timetable.js"></script>
<script>
document.getElementById('slot').append(atelierViz.stringTimetable([
  { name: 'Tern', calls: [{ stop: 'Portavar', depart: 450 }, { stop: 'Calf Pier', arrive: 464, depart: 470 }, { stop: 'Innisvar', arrive: 502 }] },
  { name: 'Skua', calls: [{ stop: 'Innisvar', depart: 420 }, { stop: 'Portavar', arrive: 470 }] },
], { stops: [{ name: 'Portavar', at: 0 }, { name: 'Calf Pier', at: 4 }, { name: 'Innisvar', at: 14 }], now: 445, unit: 'km' }));
</script>
```

Signature: `atelierViz.stringTimetable(trips, options) -> HTMLElement`.

`trips`: `[{ name, calls: [{ stop, arrive?, depart? }] }]`, 1 to 200. Times are minutes after midnight, or `"HH:MM"` strings as `lane-timeline` and `threshold-curve` take them, and may pass midnight (1440, or `"25:00"`) for a service that runs late. The two forms can be mixed. The first call needs `depart`, the last has `arrive` only, and a call between them with one of the two is a stop with no wait. Calls run one way along the line, so a turn back is a second trip. Direction comes from that order. Unknown stops and calls out of time order throw, and so does a sheet of more than 16 days from the earliest time (or `now`) to the latest, which usually means `now` and the calls are not in the same unit.

Options: `stops` (`[{ name, at }]`, required, `at` is a distance or running time and must increase), `now` (minutes or `"HH:MM"`; draws the line and writes the next departure), `tick(min)` (formats times, default `HH:MM`), `unit` (of `at`, printed in the table headings), `title`, `height` (of the diagram in px; default 240, or 18 for each stop when that is more). An explicit `height` too small to give every stop name its own 18px row throws and names the minimum.

## Knobs

CSS: `--string-timetable-out` (viz-1), `--string-timetable-back` (viz-2), `--string-timetable-width` (narrowest the hours are drawn before they scroll; default 3.75rem for each gap between time labels).

## Accessibility and motion

The way back is dashed as well as a second colour. With `now`, a sentence above the chart names the next departure. One tab stop: left and right move between trips in one direction, up and down change direction, and the pointed or focused trip lists its calls while the others thin out. There is one table per direction, stops in travel order. On narrow screens the hours scroll and the stop names stay; the scroller opens with `now` in view, however long after it was built the chart is added to the page. Nothing animates, so reduced motion shows the same chart. Forced colours draw every line in the text colour, with the dash keeping the two directions apart.

## Source

[Tufte, graphical timetables](https://www.edwardtufte.com/notebook/graphical-timetables/) and the [MBTA train visualisation](https://mbtaviz.github.io/).
