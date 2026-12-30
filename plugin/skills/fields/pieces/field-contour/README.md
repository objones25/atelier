# field-contour

Topographic contour lines. With no data it is a slowly shifting backdrop, every fifth line heavier, and the pointer raises a small hill. With `elevation` it maps your own grid (terrain, snow depth, load by hour and weekday): still, tinted by height, index contours labelled with their value. The backdrop shows no real terrain; say so if a reader might think it does.

With `arrival` it maps when something reached each place: a flood, smoke, heat, an outage spreading across a floor. A front crosses the map once, leaves a numbered line at each interval, and whatever it never reached is hatched. Lines are times, not heights: crowded lines mean it moved slowly, wide spacing means it moved fast. Use it only for grids with real adjacency (a map, a floor plan, a rack layout), never for hosts, countries or teams arranged in rows, where a line between neighbours would describe a place that does not exist.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-contour/field-contour.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-contour.js"></script>

<field-contour pause-button style="min-height: 16rem; padding: var(--space-6); --field-mask: linear-gradient(90deg, transparent 64%, black 86%)">
  <h1>Upper Tamarack watershed</h1>
</field-contour>

<field-contour style="height: 16rem" unit="cm" aria-label="Snow depth survey"
  elevation="[[62,70,81,88],[75,97,131,156],[73,94,126,149],[58,69,78,90]]"></field-contour>

<field-contour style="width: 100%; max-width: 40rem; aspect-ratio: 4 / 3" unit="h" interval="1" aria-label="Flood arrival map"
  arrival="[[1.4,1.1,1.7,2.9,4.2],[0.6,0.4,1.0,2.2,3.6],[0,0.5,1.3,null,null],[0.8,1.0,2.0,3.4,null]]"
  origin='[0, 2, "gate failed 02:10"]' unreached="stayed dry"></field-contour>
```

For `arrival`, give the element the grid's own aspect ratio, `(columns - 1) / (rows - 1)`, or the map is stretched and speeds along one axis look wrong.

Walls, rivers, rooms: what was there before anything happened is your content, not the piece's. A field paints behind its children, so draw it as an SVG child that covers the element, with the grid as its `viewBox`. It shows from the first frame, and the front bends round something the reader can see. Give the wall `null` samples and draw it no further than half a sample round them: line numbers stay off that ground. The hatching caption does not know about your wall, so here, where the wall is the only `null` ground, `unreached` is empty. Fill it solid, so it cannot be mistaken for the hatched ground, which is an outcome and appears last. SVG paint is not replaced in forced colours, so set it there too.

```html
<style>
  .plan { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; fill: var(--ink-2); }
  @media (forced-colors: active) { .plan { fill: CanvasText; } }
</style>
<field-contour style="width: 100%; max-width: 40rem; aspect-ratio: 8 / 4" unit="min" interval="2" unreached="" aria-label="Machine room heating map"
  arrival="[[2.8,2,2.8,4.5,null,12.9,13.7,14.9,16.4],
    [2,0,2,4,null,11,12.1,13.7,15.4],
    [2.8,2,2.8,4.5,null,9.2,11,12.9,14.9],
    [4.5,4,4.5,5.7,7.2,8.9,11,12.9,14.9],
    [6.3,6,6.3,7.2,8.5,10,11.7,13.4,15.2]]" origin="[1, 1]">
  <svg class="plan" viewBox="0 0 8 4" preserveAspectRatio="none" aria-hidden="true"><rect x="3.5" y="0" width="1" height="2.5"/></svg>
</field-contour>
```

## Knobs

- `--field-contour-line` (`--line-strong`), `--field-contour-major` (`--accent`), `--field-intensity` 0.6 (1 with data).
- `--field-contour-tint` (`--viz-seq-hi`), `--field-contour-label` (`--ink`), used with data.
- Backdrop: `levels` (16, 3 to 40), `zoom` (230, hill size in CSS px).
- Data: `elevation` (property or JSON attribute; rows of finite numbers, first row at the top, 2x2 up to 40,000 cells; anything else throws), `interval` (contour step, default a 1, 2 or 5 step giving about 12 lines), `unit`, `rows` and `columns` (JSON name lists for the text twin).
- Arrival: `arrival` (property or JSON attribute; a rectangle of times counted from the start, 0 or more, `null` where it never arrived, 2x2 to 40,000 cells; setting it together with `elevation` throws), `origin` (`[column, row]` or `[column, row, label]`, zero-based), `unit` as above, `interval` (a positive number needing no more than 60 lines, never adjusted: anything else throws; default as above), `unreached` (caption on the hatching, default `not reached`, empty for none). `replay()` plays it again. The origin belongs to the grid on show: replacing `arrival` with one too small to hold it throws and keeps the old map, so set `origin = null` (or the new one) first. A refused value always throws. Refused data leaves a good map on show; with none to show, or when a new `interval` is refused on a live map, the element draws nothing (never the backdrop, which could pass for a map) until it gets a good value. `--field-contour-front` (`--accent`) colours the front and the origin, `--field-contour-major` (`--ink` here) every fifth line.
- Values between samples are interpolated with a Catmull-Rom spline, so a line can bend slightly past its neighbours. Arrival times use the same spline, only from reached samples and never outside the times of the four around a point. Every sample is a drawing point, so a wall one sample wide holds at any grid size, and smoothing moves a line by at most a twentieth of a sample; the edge of the never-reached ground runs about halfway between a reached sample and a `null` one. It is a picture of the shape; read exact values from the table.
- Real arrival times are smooth and cheap to draw. A very noisy large grid is slow to play, because every level breaks into thousands of pieces: 200 by 200 of random values took about 85 ms a frame on a loaded laptop, against under 1 ms for smooth data of the same size.

Lines never belong behind words. Set the mask's transparent stop past the widest line of text, and on a narrow screen fade from the top instead (`linear-gradient(transparent 68%, black 92%)`) with padding under the text for the lines to show in.

Shared by every field: `--field-intensity` (canvas opacity), `--field-mask` (any CSS `mask-image`, to clear the area under text), attributes `speed` (default 1), `seed` (default 7), `paused` (also a property), `pause-button`, `endless`. Knobs can be set on the element or on any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`. The element has no height of its own: give it one, or content and padding.

## Accessibility and motion

- The canvas is `aria-hidden`. Your children are ordinary DOM above it.
- It draws one still frame and runs no loop under `prefers-reduced-motion`, with `paused`, with `speed="0"`, or in a theme whose durations are 0 (brutalist). It also stops offscreen and on hidden tabs.
- Motion settles into a still frame after 5 s and wakes on pointer movement (WCAG 2.2.2). `pause-button` adds a Pause/Play control and keeps it moving; on an arrival map the same button becomes Replay when the front has finished. `endless` keeps it moving with no control: then the page must offer one, through the `paused` attribute or property.
- Themes whose easing is `steps()` (phosphor, eink) redraw at 4 fps.
- Arrival plays once, when about half of the map is on screen (nearly all there is room for, in a window or scroll panel smaller than the map; `replay()` plays it however much shows): the origin alone for 0.3 s, the front crossing in 3.5 s at a constant rate in data time, then 0.2 s of fade before the hatching appears. It takes 4 s, ignores `speed` except `speed="0"`, and does not replay on hover or on new data. Offscreen it waits. Under reduced motion, a theme with no motion, `speed="0"`, a `paused` start or printing, the finished map is shown at once.
- Arrival's text twin gives the earliest and latest time, the number of cells never reached and the origin, with the same 600-cell table limit. A line number or the hatching caption is left off where it has no room, common on a phone, so say what the hatching means in your own text too.
- In forced colours the arrival map is painted with `CanvasText` and `Highlight`. The elevation map does not do this yet.
- With data, visually hidden text states the size, range and highest point, and a table lists every value up to 600 cells. Above 600 cells only the summary is given, so link the data.
- Axis titles are yours to add in HTML.

## Source

Marching squares over value noise or your grid; written for this kit. The arrival rest frame follows [NOAA's Tohoku 2011 tsunami page](https://nctr.pmel.noaa.gov/honshu20110311/), whose map numbers its contours ("Black contours show computed tsunami arrival time"). The linear, uneased front follows [NOAA's Chile 2010 propagation video](https://commons.wikimedia.org/wiki/File:Chile-tsunami-20100227-NCTR-wave-propagation.ogv), whose clock advances at a constant 24 minutes of event per second. The 0.3 s, 3.5 s and 0.2 s timings are our own design values. Segments are joined into whole lines, smoothed and drawn as curves through their midpoints, after [Tyler Hobbs on flow fields](https://www.tylerxhobbs.com/words/flow-fields) (steps small enough to show no sharp points).
