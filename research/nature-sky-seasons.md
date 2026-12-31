# Sky, weather and seasons

2026-12-30. Question: the nature research so far covers trees, water, rock, mountains and caves. What do weather, sun, season and field-science pages do that the library can't yet, and which of it is useful beyond nature sites?

Not re-proposed here: the five subjects still unbuilt in [nature-plan.md](nature-plan.md) (`strata-column`, `cave-survey`, `basalt-columns`, `stand-profile`, `ring-section`).

Every page was rendered in headless Chromium and read from screenshots; a few facts come from the rendered text. Pieces marked "also outside nature" are the reason for the rank.

Rules for all of them: tokens only; series and classes told apart by shade, pattern and label, never colour alone (the sources below mostly fail this); SVG with a data table; nothing animates, so reduced motion needs only a no-op branch; arrow keys move one reading at a time behind one tab stop.

## Proposed pieces, ranked

### 1. `severity-area`: how much was in each ordered class, over time

- **Kit:** dataviz.
- **What:** stacked areas of 3 to 6 ordered classes, worst at the baseline, so "how much was bad or worse" is a height you can read.
- **Seen:** the [U.S. Drought Monitor time series](https://droughtmonitor.unl.edu/DmData/TimeSeries.aspx), main chart: percent area in categories D0 to D4, 2000 to now.
- **Why:** open tickets by priority, vulnerabilities by severity, hosts by health and fleet by age all have this shape, and no piece draws a stacked area (`flow-bands` is a network, `uptime-strip` one state per slot). Also outside nature.
- **Build:** input `[{date, D0, D1, ...}]` and an ordered class list with labels. Fill is `color-mix` of `--bad` toward `--surface`, plus a hatch step per class so it survives forced colours. Knob `--severity-area-hue`. End-of-line labels, not a legend. Cursor reads each class and the "this or worse" total. Text twin: table. A gap stays a gap.
- **Slop risk:** low. The source's yellow-to-red ramp is the trap.

### 2. `anomaly-bars`: each period against a stated baseline

- **Kit:** dataviz.
- **What:** bars above and below zero, where zero is a named reference period's mean, with a compact stripe form for tiles.
- **Seen:** [NCEI Climate at a Glance](https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/global/time-series), the chart under the form (departures against a 1901 to 2000 base period); [Show Your Stripes](https://showyourstripes.info/l/globe), "labelled stripes" and the "bars with scale" tab.
- **Why:** month against budget, latency against last quarter, sales against the five-year mean. No piece mentions diverging bars. The baseline is printed, which most dashboard "vs average" charts leave out. Also outside nature.
- **Build:** `{rows, baseline: {from, to} or value}`. `--anomaly-bars-above: var(--viz-1)`, `-below: var(--viz-2)`; below-zero bars also outlined or hatched. Baseline label on the zero rule. Stripe form keeps the table and prints first, last and extreme values, since stripes alone carry no numbers.
- **Slop risk:** medium for stripes, which become wallpaper. Ship them only inside a sized tile with their labels, never as a page background.

### 3. `raster-year`: two cycles at once

- **Kit:** dataviz.
- **What:** a heat raster with day of year across and years down, or hour of day across and days down.
- **Seen:** [Hydrograph](https://en.wikipedia.org/wiki/Hydrograph), "Raster hydrograph" section, describing USGS WaterWatch: years on one axis, days on the other, plotted as value, percentile or class.
- **Why:** shows a daily or yearly rhythm drifting, such as a nightly job creeping later or traffic moving with the season. `calendar-heatmap` is one year as weeks by weekday; `horizon-chart` loses the phase. Also outside nature.
- **Build:** canvas cells with an SVG axis layer; `--viz-seq-lo`/`-hi`; missing is a hatch, distinct from zero. Cell cap stated (40 rows by 366). Arrows move by cell; the readout and a per-row summary table are the text twin.
- **Slop risk:** low. The kit must say when `calendar-heatmap` is the better one.

### 4. `wind-rose`: how often from each direction, and how strong

- **Kit:** nature (usable from dataviz).
- **What:** 8 or 16 spokes whose length is frequency, split into speed bands, with calms printed in the centre.
- **Seen:** [IEM wind roses](https://mesonet.agron.iastate.edu/sites/windrose.phtml?station=DSM&network=IA_ASOS), "Yearly Climatology"; [Wind rose](https://en.wikipedia.org/wiki/Wind_rose), lead figure and first section.
- **Why:** direction is cyclic, so a bar chart cuts it at an arbitrary north. Sites for sailing, air quality, events, solar and smoke need it.
- **Build:** SVG wedges. Frequency maps to radius as on the source, with labelled rings; say in the README that outer wedges look larger than their share. Bands are shade steps of `--viz-1` with a key. Compass labels, not degrees. Table of direction by band.
- **Slop risk:** medium: a polar chart of non-directional data is decoration. Accept compass input only.

### 5. `daylight-year`: a year of dawn, day and dusk for one place

- **Kit:** nature.
- **What:** months across, clock hours down, bands for night, the three twilights and day, today marked, with optional events (a shift, a launch, on-call hours) laid on top.
- **Seen:** [timeanddate Oslo](https://www.timeanddate.com/sun/norway/oslo), "Sun Graph"; [WeatherSpark](https://weatherspark.com/y/53/Average-Weather-in-Pago-Pago-American-Samoa-Year-Round), "Hours of Daylight and Twilight".
- **Why:** answers "is it light when we open, run or land", which a list of sunrise times does not. It can reuse `nature/assets/solar.js`, already shipped for `peak-plate`.
- **Build:** `latitude`, `longitude`, `utc_offset`, `year`, `events`. SVG paths from the solar function; bands are `--ink` mixes, labelled in place. Polar day and night must draw, and get tests at 70 and -70 degrees. Time zone and daylight saving are inputs, never guessed. Table: one row per month.
- **Slop risk:** low if no sky gradient is painted.

### 6. `onset-chart`: the day something first happened, year after year

- **Kit:** evidence.
- **What:** one dot per year at the day of year of an event, with the median and spread of the years before the latest.
- **Seen:** [Phenology](https://en.wikipedia.org/wiki/Phenology), "Records" figure: first bloom index by year with a fitted curve and error band.
- **Why:** first frost, peak sales day, the day the annual budget ran out, the first report after each release. `season-envelope` plots values through a year, not dates of events. Also outside nature.
- **Build:** `[{year, date or null}]`; "did not happen" and "not recorded" are separate marks. Y axis in dates, not day numbers. No fitted curve: print median, range and n, and refuse a band under 10 years, as `season-envelope` does.
- **Slop risk:** low. Do not draw a trend line that invites a claim.

### 7. `hazard-scale`: an ordered public rating, by place and period

- **Kit:** components.
- **What:** a five-step scale with the current step shown by number, shape and name, its advice text, and a small grid for several zones or elevations.
- **Seen:** [Avalanche.org danger scale](https://avalanche.org/avalanche-encyclopedia/human/resources/north-american-public-avalanche-danger-scale/), the scale table; [EAWS](https://www.avalanches.org/standards/avalanche-danger-scale/), its five levels; [CAIC](https://avalanche.state.co.us/), map legend; [NOAA planetary K index](https://www.spaceweather.gov/products/planetary-k-index), the G1 to G5 strip under the chart.
- **Why:** `status-tag` names states with no order. Incident severity, fire or heat risk and support priority need the whole scale visible so "3" means something.
- **Build:** `levels` is the caller's data (names, advice); the piece ships no avalanche wording or diamonds. Current step is filled and outlined, others outlined. An unreadable level shows as unknown, never as 1. Ordered list plus table is the markup itself.
- **Slop risk:** low. Safety risk: a README line that the piece shows a rating someone issued and never computes one.

### 8. `drum-plot`: a day of signal, one line per hour

- **Kit:** instruments.
- **What:** 24 traces stacked, one per hour, so a burst can be found by time without zooming.
- **Seen:** [USGS real-time seismograms](https://earthquake.usgs.gov/monitoring/seismograms) states that each plot is 24 hours from one station. The station plot itself did not load, so the layout is unverified and the hourly-line form is my proposal.
- **Why:** request rate, vibration or audio level over a day keeps its spikes; `strip-chart` scrolls them away.
- **Build:** samples reduced to min and max per pixel column in one canvas; `--drum-plot-ink`; clipped spikes marked, not hidden. Text twin lists the hours ranked by peak.
- **Slop risk:** medium: it looks scientific with any noise in it. The demo must end in a finding.

### 9. `ternary-plot`: three parts that add to 100

- **Kit:** dataviz.
- **What:** points in a triangle, with optional named regions.
- **Seen:** [Soil texture](https://en.wikipedia.org/wiki/Soil_texture): the USDA triangle and its twelve classes.
- **Why:** time split across three kinds of work, a three-way traffic mix, alloy or recipe blends. `waffle-chart` compares one whole, not 60 of them.
- **Build:** SVG; inputs that don't sum to 100 (with a stated tolerance) throw. Hover or focus draws the three guide lines and reads all three values, which is what makes the axes readable. Regions are caller polygons; the soil classes are not hand-copied into the piece.
- **Slop risk:** medium: most readers have never read one. The README says to use bars below about 8 points.

### 10. `station-glyph`: one site's conditions in one mark

- **Kit:** nature.
- **What:** an inline SVG with a wind barb, a cloud-cover circle and two or three numbers in fixed corners.
- **Seen:** [Station model](https://en.wikipedia.org/wiki/Station_model), lead diagram; the barbs along the foot of the [yr.no graph](https://www.yr.no/en/forecast/graph/1-72837/Norway/Oslo/Oslo/Oslo) are arrows doing the same job.
- **Why:** puts several readings on a map or in a table cell. Narrow audience, but nothing else in the library does it.
- **Build:** `direction`, `speed`, `cover`, `temperature`, `dew_point`; missing values leave their slot empty. `aria-label` says them all in words. A key component ships with it.
- **Slop risk:** low; unreadable without the key.

### 11. `track-cone`: a forecast position and its uncertainty

- **Kit:** evidence.
- **What:** observed positions, forecast positions, and an envelope of circles whose radius comes from past error.
- **Seen:** [Tropical cyclone track forecasting](https://en.wikipedia.org/wiki/Tropical_cyclone_track_forecasting), cone of uncertainty section: radius covers two-thirds of the past five years' errors. A [Commons search](https://commons.wikimedia.org/w/index.php?search=NHC+forecast+cone) shows the graphic.
- **Why:** the plane version of `fan-chart`, for a delivery, vehicle or two metrics moving together.
- **Build:** the caller gives the radii; the piece prints what share they cover and draws every third circle so the envelope is not read as the object's size.
- **Slop risk:** high for safety: a cone is widely read as the area affected. Build last, and never demo it as a live storm.

Considered and left out: a sowing or bloom calendar (`lane-timeline` covers it), a tide curve (`threshold-curve` already interpolates highs and lows), a moon-phase glyph (decoration on most pages), a climate spiral (effect without a reading), a live sky map (its one source refused to load).

## Refinements to existing pieces

Each demo was opened in paper at 1280, first screen.

| Piece | Problem | Change | Source that does it |
|---|---|---|---|
| `threshold-curve` | with `extremes`, the demo's curve turns at its highs and lows without printing their time or height | label each turning point, and drop labels that collide | [NOAA tide predictions](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290): values on the curve and a high/low table beside it |
| `season-envelope` | the year starts in January (no start option found in README or source), which splits a winter, water year or fiscal year | a `start` month option that moves axis, weeks and year names | [NSIDC Charctic](https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph): "Start month" select |
| `signal-stack` | the README lists no kind for totals, so rain or error counts draw as a line between samples | `kind: 'total'` draws bars over each interval | [yr.no graph](https://www.yr.no/en/forecast/graph/1-72837/Norway/Oslo/Oslo/Oslo): precipitation bars under temperature and wind lines |
| `river-gauge` | one stage and a forecast, with nothing saying whether the river is rising | optional `previous` reading with its time: print "rising 0.3 ft in 6 h" and add it to the text twin | [NOAA tide predictions](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290) shows level against the current time |
| `peak-plate` | takes a date and solar hour but names no sunrise or sunset (no such string in `peak-plate.js`), so a visitor tries hours to find first light | print both in the caption, from `solar.js`, labelled as solar time and ignoring the skyline | [timeanddate Oslo](https://www.timeanddate.com/sun/norway/oslo), top block |

## Pages opened

Loaded and used:

- https://www.yr.no/en/forecast/graph/1-72837/Norway/Oslo/Oslo/Oslo
- https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9414290
- https://www.timeanddate.com/sun/norway/oslo
- https://weatherspark.com/y/53/Average-Weather-in-Pago-Pago-American-Samoa-Year-Round
- https://showyourstripes.info/l/globe
- https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/global/time-series
- https://droughtmonitor.unl.edu/DmData/TimeSeries.aspx
- https://mesonet.agron.iastate.edu/sites/windrose.phtml?station=DSM&network=IA_ASOS
- https://en.wikipedia.org/wiki/Wind_rose
- https://en.wikipedia.org/wiki/Hydrograph
- https://en.wikipedia.org/wiki/Phenology
- https://en.wikipedia.org/wiki/Soil_texture
- https://en.wikipedia.org/wiki/Station_model
- https://en.wikipedia.org/wiki/Tropical_cyclone_track_forecasting
- https://commons.wikimedia.org/w/index.php?search=NHC+forecast+cone
- https://avalanche.org/avalanche-encyclopedia/human/resources/north-american-public-avalanche-danger-scale/
- https://www.avalanches.org/standards/avalanche-danger-scale/
- https://avalanche.state.co.us/
- https://www.spaceweather.gov/products/planetary-k-index
- https://earthquake.usgs.gov/monitoring/seismograms
- https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph

Loaded, not cited by a proposal:

- https://www.suncalc.org/
- https://science.nasa.gov/moon/moon-phases/
- https://gml.noaa.gov/ccgg/trends/
- https://www.weather.gov/forecastmaps/
- https://en.wikipedia.org/wiki/Meteogram
- https://en.wikipedia.org/wiki/Beaufort_scale
- https://en.wikipedia.org/wiki/Rule_of_twelfths
- https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/
- https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/about-the-avalanche-bulletin/interpretation-guide/
- https://www.rhs.org.uk/plants/1457/araucaria-bidwillii/details (cookie banner left unanswered)
- https://www.gardenersworld.com/plants/acer-palmatum/ (mostly behind a consent wall, left unanswered)
- https://climate-adapt.eea.europa.eu/en

Failed, nothing taken from them:

- 403 or bot check: nhc.noaa.gov (Milton graphics archive), nrcs.usda.gov (soil texture calculator), snowpilot.org, meteoblue.com, utahavalanchecenter.org, woodlandtrust.org.uk, waterdata.usgs.gov, usgs.gov (Kilauea webicorders), in-the-sky.org, ebird.org
- 404: volcanoes.usgs.gov webicorders, one USGS station seismogram, varsom.no forecasts, one CAIC forecast page, one Wikipedia title
- Other: usanpn.org (503), nwac.us (spinner, no forecast), forecast.weather.gov graph (server error), solardat.uoregon.edu (no DNS)

Injection attempts: none seen in the screenshots or in the text passages searched; the full page text was not read.
