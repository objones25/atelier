# Train formation

A train drawn coach by coach against the platform's lettered sectors, with each coach's class, facilities and how full it is. A sentence above it says which coach has most room and where that coach stops. Use it on a departure page, a platform screen or a trip page. For a list of departures use `departure-list` (instruments), and for a train as a picture `subway-car` (vehicles).

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `train-formation.js`, `train-formation.css`. The page needs `tokens.css` and a theme, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="train-formation.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="train-formation.js"></script>
<script>
document.getElementById('slot').append(atelierViz.trainFormation({
  label: 'Platform 7, 14:32 to Geneva', asOf: '14:26', sectors: ['A', 'B', 'C'],
  coaches: [ // front of the train first
    { label: '1', sector: 'A', class: '1', occupancy: 'MANY_SEATS_AVAILABLE', facilities: ['Quiet zone'] },
    { label: '2', sector: ['A', 'B'], class: '2', occupancy: 'FULL' },
    { label: '3', sector: 'B', class: '2', occupancy: 'FEW_SEATS_AVAILABLE', facilities: ['Bikes'] },
  ],
}));
</script>
```

## Knobs

- `label`: names the figure. `asOf`: printed after the sentence.
- `sectors`: the platform's sector names, left to right on the drawing. Leave it out to show the order alone. Sectors at either end with no coach keep a dotted place.
- `coaches`: 1 to 40, front of the train first, the order GTFS uses for `carriage_sequence`.
  - `label` (required).
  - `sector`: a name, or two neighbouring names for a coach across the boundary. A missing one is filled in only when the coaches on both sides leave one answer; otherwise the ruler shows "?".
  - `class`: `'1'`, `'2'`, `'1/2'` for a mixed coach, or your own word. Each class gets its own answer.
  - `facilities`: short words, shown as given.
  - `occupancy`: a GTFS Realtime `OccupancyStatus`, such as `'FEW_SEATS_AVAILABLE'`.
  - `percentage`: share of capacity, which may pass 100; `-1` is no data. It wins over `occupancy` in the drawing, except that a closed coach stays closed.
- `front`: `'left'` or `'right'`. The sectors usually show it. It is required when every coach is in one sector.
- The platform keeps its left and right on a right-to-left page.
- An impossible formation throws: sectors out of order, a gap in the train, or a sector that is not on the platform. An occupancy value that can't be read is drawn as "Unreadable" and counted as no data.
- `atelierViz.formationPlan(options)` returns the layout and the sentence without drawing.
- `--train-formation-coach-min` (6.25rem), `--train-formation-coach-max` (10rem), `--train-formation-fill`, `--train-formation-first` (the roof line of first class).

GTFS says its statuses are not on a linear scale, so they are drawn as five separate windows. Only a percentage gets a continuous bar. Coaches with one kind are not ranked against coaches with the other, and the sentence says so.

## Accessibility and motion

The coaches are one tab stop; arrow keys move between them in screen order, and each reads out its sector, class, occupancy and facilities. A table under "Data" has the same values. Occupancy, class and closed coaches are always words as well as marks. On a narrow page the train scrolls inside its figure. Nothing animates.

## Versions

Single version.

## Source

[Swiss train formation data](https://opentransportdata.swiss/de/cookbook/realtime-prediction-cookbook/formationsdaten/), [Wagenstandanzeiger](https://de.wikipedia.org/wiki/Wagenstandanzeiger), [GTFS Realtime](https://gtfs.org/documentation/realtime/reference/).
