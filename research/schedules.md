# Schedules: time to scale across parallel lanes, with a "now" line

2026-12-26. Which pieces would let a page draw a timetable, programme or season to scale, instead of building the diagram by hand?

Six audit pages built their centrepiece by hand: bakery oven board, ferry timetable with tides, MRI visit guide, heirloom tomato picking seasons, festival room-by-hour programme and jazz trio set lengths. The three pieces below cover all six requests. Existing pieces checked: `marey-chart` (ordered stages, one direction), `date-span` (years), `calendar-heatmap` and `uptime-strip` (one cell per day), `strip-chart`, `flight-strip`, `departure-list`, `line-diagram`, `strip-map`. None draws blocks of clock time in parallel lanes.

## Proposed pieces, ranked

### 1. `lane-timeline` (dataviz)

**What it does.** Draws named lanes of blocks on one shared time axis, with gaps left blank and an optional "now" line, from nested lists that already read as a schedule without script.

**Where seen.**

- [Radio Times listings](https://www.radiotimes.com/tv/tv-listings/), the grid: channel column stays put, hour ruler with minor ticks, block width follows programme length, a vertical line marks now, and a "Now" button returns to it. Very short programmes are cut to one letter.
- [NASA Artemis II overview timeline](https://www.nasa.gov/wp-content/uploads/2026/01/artemis-ii-overview-timeline-public-final.pdf), page 1: each flight day is a band of Crew, Attitude and Phase lanes; long blocks print their length ("Sleep (8.5 hrs)"), narrow ones turn the label vertical, and point events are listed under the band.
- [FOSDEM Janson room](https://archive.fosdem.org/2025/schedule/room/janson/), the small table above "Events": one to-scale strip per day in table rows under a shared hour header, with the full table below.
- [FOSDEM Saturday grid](https://archive.fosdem.org/2025/schedule/day/saturday/): rooms as columns, time running down, empty time left empty.
- [fMRI block design figure](https://pmc.ncbi.nlm.nih.gov/articles/PMC6302720/figure/lio2185-fig-0001/): grey and white blocks show sound on and off on a seconds axis.
- [WWF school garden calendar](https://www.wwf.org.uk/sites/default/files/2016-10/Plant2Plate_Calendar.pdf) and [Good Food seasonal calendar](https://www.bbcgoodfood.com/howto/guide/seasonal-calendar): months as columns, one row per crop or per activity (sow, plant, harvest). Good Food marks "coming into season" with a half mark.
- [Priestley's Chart of Biography](https://commons.wikimedia.org/wiki/File:PriestleyChart.gif): many spans packed into ruled lanes on one scale.

**Why it is good.** Length is read as width, clashes and free time as alignment, and "what is on now" as whatever the line crosses. The same scale works for a full grid and for one row in a table.

**How to build it.**

- A custom element around `ol > li` (lane) `> ol > li` (block) with `data-start` and `data-end`; script sets two custom properties per block and CSS places it. No canvas.
- `from`, `to` and a `scale` of `clock` (`18:30`, past midnight as `25:00`), `elapsed` (`m:ss`, for sets and scan sequences) or `year` (month or `MM-DD`, with a season allowed to wrap past December).
- `inline` draws one lane with no label column, for a table cell. Cells with the same `from` and `to` line up.
- `data-kind` picks fill, hatch or outline, so on/off, sow/harvest and break/session differ without colour. Lanes may print a total, for set lengths.
- `now` as an attribute for replays, otherwise the clock, updated once a minute and paused when hidden.
- Tokens `--surface-2`, `--line`, `--accent` (now line), `--viz-1..6`. Knobs `--lane-timeline-row`, `--lane-timeline-label`, `--lane-timeline-now`, `--lane-timeline-px-per-hour` (sets the scroll width).
- Reduced motion: nothing moves; the line jumps once a minute. Forced colours: blocks keep borders.
- Keyboard: the scroller is focusable; linked blocks are in tab order. A button scrolls to now.
- Text twin: the source list, visually hidden when drawn, shown under a "List" disclosure, with "on now" and "next" in words. Below about 36rem the list is the view, in time order per lane.
- A block too narrow for its name gets a number that keys into the list. Never clip to one letter.

**Slop risk.** A rainbow of rounded pills with no ruler. Colour only for a stated category, square ends at true times, and no drag handles or dependency arrows (this is not a project-planning tool).

Would have replaced the hand-built centrepiece on: bakery oven board, MRI visit guide, heirloom tomato picking seasons, festival room-by-hour programme, jazz trio set lengths.

### 2. `threshold-curve` (dataviz)

**What it does.** Draws one quantity over time with a limit line, shades the windows where the value is above (or below) it, and writes those windows out as times.

**Where seen.**

- [NOAA tide predictions, San Francisco](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290), the plot: two days of tide curve with a vertical "Current Time" line, a "next tide" box and a high/low table beside it.
- [Admiralty EasyTide, Dover](https://easytide.admiralty.co.uk/?PortID=0089), right panel: high and low water as a table, then the curve with its sampled points, heights above chart datum.
- [Tide-forecast, Dover](https://www.tide-forecast.com/locations/Dover-England/tides/latest), the "Live Tide" card: time until the next high and low in words.
- [fMRI block design figure](https://pmc.ncbi.nlm.nih.gov/articles/PMC6302720/figure/lio2185-fig-0001/): a curve drawn over on/off blocks on the same time axis, so the two read together.

**Why it is good.** The reader's question is "when can I", and the answer is a set of intervals. A table of highs and lows does not give it. NOAA and EasyTide, as rendered, draw no limit line; adding one is the piece's job.

**How to build it.**

- SVG, taking `points: [[time, value]]`. An `extremes: true` option interpolates a half cosine between successive highs and lows and labels the curve "interpolated", since it is an approximation and not for navigation.
- `threshold`, `side: 'above' | 'below'`, `from`, `to`, `now`, with the same time scale and attribute names as `lane-timeline`, so a curve sits directly over or under the lanes and the now line runs through both.
- Below the plot, the windows repeat as an on/off strip with printed start and end.
- Tokens `--viz-1` (curve), `--accent` (limit), `--accent-soft` (windows), `--line`. Knobs `--threshold-curve-height`, `--threshold-curve-window`. SVG strokes set to `CanvasText` under forced colours.
- Nothing animates. One tab stop; left and right step through time and read value and state.
- Text twin: "Above 3.0 m from 09:40 to 14:10 and from 22:05" plus a data table.

**Slop risk.** A soft gradient wave with no axis or units. Ruled axis, unit on every number, flat shading only inside the windows.

Would have replaced the hand-built centrepiece on: ferry timetable with tides (the tide half).

### 3. `string-timetable` (dataviz)

**What it does.** A two-way graphical timetable: stops spaced by distance, time across, one line per trip in either direction, so crossings and waits show as shapes.

**Where seen.**

- [Tufte, graphical timetables](https://www.edwardtufte.com/notebook/graphical-timetables/), the Paris to Lyon plate: stations spaced unevenly, both directions, hours printed along the top and bottom.
- [Ibry's train graph, found through Commons](https://commons.wikimedia.org/w/index.php?search=graphical+timetable&title=Special%3AMediaSearch&type=image): the same search shows an 1894 Lausanne to Bercher service sheet drawn this way, and a modern control-room screen.
- [MBTA visualisation](https://mbtaviz.github.io/), "The Trains": a full day of trips in both directions with time running down, with notes beside the hours they explain.

**Why it is good.** A column timetable hides where two boats pass and which crossing is slow. `marey-chart` cannot show it: its stages are evenly spaced and every run goes through them in one order.

**How to build it.**

- SVG on `viz-core`. `stops: [{ name, at }]` (distance or minutes), `trips: [{ name, calls: [{ stop, arrive?, depart? }] }]`, `now`, `tick`. A dwell is a flat run. A call out of time order throws.
- Trips in the two directions differ by dash pattern as well as `--viz-1` and `--viz-2`. Knobs `--string-timetable-out`, `--string-timetable-back`, `--string-timetable-row`.
- Hover or arrow keys pick one trip and print its calls; the others thin out. No animation.
- Text twin: one table per direction, and a sentence naming the next departure after `now`.
- Narrow screens: horizontal scroll with stop names kept in place.

**Slop risk.** Low as a diagram; high as decoration if every line is a different colour. Two directions, two treatments.

Would have replaced the hand-built centrepiece on: ferry timetable with tides (the Marey half).

## Refinements to existing pieces

| Piece | Problem | Change | Better source |
| --- | --- | --- | --- |
| `marey-chart` | `now` only measures running stages; no line is drawn, so the demo's "open" ends have nothing to end on. | Draw a labelled vertical line when `now` is given. | [NOAA plot](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290) |
| `marey-chart` | Times are printed only under the plot, far from the top stages on a tall chart. | Repeat the time labels along the top. | [Paris to Lyon plate](https://www.edwardtufte.com/notebook/graphical-timetables/) |
| `date-span` | The demo's 150-odd years carry two labelled ticks (1900, 1950), so other dates are hard to place. | Add unlabelled minor ticks between the labelled ones. | [Priestley's chart](https://commons.wikimedia.org/wiki/File:PriestleyChart.gif) |

The demos of `marey-chart`, `date-span` and `departure-list` were opened in the paper theme at 1280 wide.

## Pages opened

Rendered in headless Chromium (Playwright) at 1280 by 900. No cookie banner was accepted. Status is from `curl -sIL -o /dev/null -w '%{http_code}'`.

| Status | Page |
| --- | --- |
| 200 | https://www.radiotimes.com/tv/tv-listings/ |
| 200 | https://www.nasa.gov/wp-content/uploads/2026/01/artemis-ii-overview-timeline-public-final.pdf |
| 200 | https://archive.fosdem.org/2025/schedule/room/janson/ |
| 200 | https://archive.fosdem.org/2025/schedule/day/saturday/ |
| 200 | https://pmc.ncbi.nlm.nih.gov/articles/PMC6302720/figure/lio2185-fig-0001/ |
| 200 | https://www.wwf.org.uk/sites/default/files/2016-10/Plant2Plate_Calendar.pdf |
| 200 | https://www.bbcgoodfood.com/howto/guide/seasonal-calendar |
| 200 | https://commons.wikimedia.org/wiki/File:PriestleyChart.gif |
| 200 | https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290 |
| 200 | https://easytide.admiralty.co.uk/?PortID=0089 |
| 200 | https://www.tide-forecast.com/locations/Dover-England/tides/latest |
| 200 | https://www.edwardtufte.com/notebook/graphical-timetables/ |
| 200 | https://commons.wikimedia.org/w/index.php?search=graphical+timetable&title=Special%3AMediaSearch&type=image |
| 200 | https://mbtaviz.github.io/ |
| 200 | https://www.nhs.uk/tests-and-treatments/mri-scan/ (says a scan usually takes 15 minutes to 1 hour; no diagram) |
| 200 | https://glastonburyfestivals.co.uk/line-up/line-up-2025/?artist_name&stage=pyramid-stage (a list by stage, not a grid) |
| 200 | https://en.wikipedia.org/wiki/TV_listings |
| 200 | https://en.wikipedia.org/wiki/Gantt_chart |
| 200 | https://en.wikipedia.org/wiki/Daily_call_sheet (text only) |
| 200 | https://mermaid.js.org/syntax/gantt.html (has a "today marker") |
| 200 | https://eyes.nasa.gov/apps/dsn-now/dsn.html (live status, not a time axis; not used) |

Failed, not described above: `clashfinder.com/s/g2025/` (bot check), `frappe.io/gantt` (403, bot check), `wilko.com` vegetable calendar (403, bot check), the European Commission fruit and vegetables calendar (429), a `sandrarendgen.wordpress.com` article (404), `tvguide.com/listings` (timed out).

Gaps: no working festival clash-finder grid was seen, and no source drawn specifically for a music set list. The set-length case rests on the to-scale duration sources under `lane-timeline`.

No injection attempts seen.
