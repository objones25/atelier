# Mountains: peak plates from real elevation data

Research date 2026-12-27. Question: what should the `nature` kit draw for mountains, so that the shapes come from real elevation data instead of noise?

Labels: **measured** (a number from a linked source, or computed from linked public data), **computed** (arithmetic on sourced values), **design value** (a starting choice with no source), **unverified**.

## Chosen

### `peak-plate`

An engraved view of a named peak from a named place: real skyline, real faces, light from the real sun. A hero for a mountain hut, a race, a field station or a park page, with optional marks for stations on a real route or a snow station. It is not a chart, and it does not put funnel stages or other invented positions on a real ridge.

#### The four peaks

Ship three: Grand Teton, Half Dome and Mount Shasta. Mount Hood is held back, because in flat black three viewers saw only a generic volcano; it returns if the snow-station use is built, since the station is there.

All four come from USGS 3DEP elevation, so one licence and one credit line cover them. Each silhouette was drawn from the shipped grid and compared by eye with a photograph taken from about the same direction. The photographers' exact positions are unknown.

| Peak | Summit lat, lon | Eye lat, lon | Zoom | View | Grid, base64 bytes | Photograph | Judgement |
|---|---|---|---|---|---|---|---|
| Grand Teton | 43.7412, −110.8024 | 43.7540, −110.6240 (Snake River) | 13 | 14.4 km, looking 264° | 14,424 | [from Snake River Overlook](https://commons.wikimedia.org/wiki/File:Grand_Teton_from_the_Snake_River_Overlook.jpg) | strong, the best of the four |
| Half Dome | 37.7460, −119.5332 | 37.7196, −119.5720 (Washburn Point) | 13 | 4.5 km, looking 49° | 9,616 | [from Washburn Point](https://commons.wikimedia.org/wiki/File:View_of_Half_Dome_from_Washburn_Point,_Yosemite_National_Park.jpg) | strong |
| Mount Shasta | 41.4092, −122.1949 | 41.5900, −122.2500 (north) | 12 | 20.5 km, looking 167° | 12,056 | [north side, with Shastina](https://commons.wikimedia.org/wiki/File:Mount_Shasta_and_Shastina_north_side.jpg) | fair: Shastina identifies it |
| Mount Hood | 45.3735, −121.6959 | 45.2670, −121.7370 (Trillium Lake) | 12 | 12.3 km, looking 15° | 10,592 | [from Trillium Lake](https://commons.wikimedia.org/wiki/File:Mt_Hood_from_Trillium_Lake.jpg) | matches, but reads as a generic snow volcano in flat black |

Published heights, against the highest sample in the data (**measured**): [Grand Teton](https://en.wikipedia.org/wiki/Grand_Teton) 4,199 and 4,193 m; [Half Dome](https://en.wikipedia.org/wiki/Half_Dome) 2,696 and 2,694 m; [Shasta](https://en.wikipedia.org/wiki/Mount_Shasta) 4,322 and 4,307 m; [Hood](https://en.wikipedia.org/wiki/Mount_Hood) 3,429 and 3,418 m. A new peak is refused if the two differ by more than 40 m (design value), or if a tile's source is not one whose licence has been read.

Two peaks were dropped:
- **Matterhorn**: the highest sample is 4,354 m against [4,478 m](https://en.wikipedia.org/wiki/Matterhorn), and the horn draws as a rounded bulb. Its tile is EU-DEM. A revival needs swisstopo's own elevation model ([terms](https://www.swisstopo.admin.ch/en/free-geodata-ogd): free use, source named; untested).
- **Fuji**: the silhouette is excellent, but its tiles are SRTM and GMTED2010, and the [attribution page](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) that calls SRTM public domain also prints an old clause asserting copyright on products distributed outside the United States. It can return if someone settles that.

#### Licence and credit

- The [National Map terms FAQ](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map) says its data is "free and in the public domain" and asks for an acknowledgement; for downloaded data it is "Data available from U.S. Geological Survey, National Geospatial Program."
- The tiles are [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) built by Joerd, whose [attribution page](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) gives the credit for 3DEP: "3DEP data courtesy of the U.S. Geological Survey."
- Print both on the plate (or in its caption) and in the README, with the peak, the viewpoint and "true angular scale". Say that the data was resampled.
- Each tile names its source in the `x-amz-meta-x-imagery-sources` response header. All tiles read for these four views were `ned` or `ned13`. Check it at build time.

#### Build-time step: tiles to a view grid

A fixed viewpoint needs only an azimuth by distance grid, so ship that, not a map grid. A 96×96 map grid over 18 km has 188 m cells and no foreground; this one spends its samples where the eye looks.

1. Tiles: `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`, Web Mercator, 256 px; height in metres is `red*256 + green + blue/256 − 32768` ([format](https://github.com/tilezen/joerd/blob/master/docs/formats.md)). Sample bilinearly.
2. Summit: the highest sample on a 10 m lattice within 300 m of the listed coordinates.
3. Eye: ground height plus 2 m. Centre azimuth: the bearing from eye to summit. Positions on a local plane (R = 6,371,000 m).
4. (Steps 4 and 5 use design values throughout.) Columns: 225 azimuths across 25°. Rows: 32 distances spaced geometrically from 100 m to `from`, then 96 spaced evenly from `from` to `dist + 1500`, where `from = max(dist / 2, dist − 5000)`.
5. Encode: heights in 4 m steps; predict each as `left + up − upleft` (missing neighbours are 0); write the residual as one signed byte, or −128 followed by a 16-bit big-endian residual; deflate-raw; base64. The browser inflates it with `DecompressionStream('deflate-raw')`.

Checks, all passing for the four peaks: grid at most 24,000 bytes; skyline from the shipped grid within 0.1° RMS of a grid with twice the columns and four times the rows (design values; measured 0.008 to 0.052° RMS, worst single column 0.35°); skyline relief 3 to 14° inside the 16.7° frame. The row rule in step 4 exists because evenly spaced rows from 600 m failed the skyline check on Half Dome's cliff.

#### Drawing

One 2D canvas, `aria-hidden`, at 3:2, with stations as real HTML over it. Canvas rather than SVG because the faces are reshaded when the sun moves.

- **Projection.** For row distance `s` and height `h`: `angle = atan((h − eye − s²(1 − 0.13) / 2R) / s)` (0.13 is the refraction coefficient, design value). Screen x is the column, y is the angle, with the same pixels per radian both ways. The frame is 25° wide and 16.7° tall, with the highest skyline point 1.7° below the top. No vertical exaggeration.
- **Visibility.** Walk each column from near to far; a cell shows only if its angle exceeds every nearer one.
- **Light.** For each visible cell take slope and aspect from its four neighbours (radial and across-view differences, rotated into east and north), and shade by the cosine of incidence: `sin(slope) sin(aspect) e + sin(slope) cos(aspect) n + cos(slope) u`, where `(e, n, u)` points at the sun; 0 if the sun is down. At Grand Teton's latitude a 30° north face is lit 0.64 at June noon and not at all at December noon (computed), which azimuth alone cannot tell apart. There are **no cast shadows**; say so in the README.
- **Sun.** [NOAA's equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Test: noon elevation equals `90 − latitude + declination`; at Grand Teton that is 69.7°, 46.3° and 22.8° at the June solstice, equinox and December solstice (computed).
- **Strokes.** Follow `research/nature-engraving.md`: short strokes down the fall line on rock, denser as the cosine falls, one stroke angle to a face, lit faces mostly paper, no noise-driven direction. Ink falls with distance as `1 − 0.6 d` (design value), d from 0 near to 1 at the far edge of the grid; use stroke weight and spacing, never blur.
- **Outlines.** Each ridge that hides something behind it gets an outline; the skyline is at least 0.3 % of the drawn width (design value). Choose detail by the size the plate is shown at, and test it inside `transform: scale(0.15)`, which fires no ResizeObserver.
- **Sky.** Leave it bare near the summit. Rule it only low down and at night. In dark themes a ruled "night" sky inverts to a bright one, so darkness there is fewer light strokes: map tone to paper explicitly and check every theme.
- **Snow** (optional, drawn, not measured): `snowline(aspect) = base − A cos(aspect)` with A clamped to 35 to 160 m, half of the [commonly 70 to 320 m](https://www.cambridge.org/core/journals/journal-of-glaciology/article/global-variations-of-local-asymmetry-in-glacier-altitude-separation-of-northsouth-and-eastwest-components/5D2ED8339D5855F73DA9AF15CA7F653C) difference in altitude between north- and south-facing glaciers (northern hemisphere; applying it to seasonal snow is unverified). No snow on slopes over 50° (design value). Snow is bare paper with sparse fall-line strokes.
- **Colour and forced colours.** Tokens only; accent on the current station. Forced colours: `CanvasText` strokes on `Canvas`, redrawn on change.

#### Motion, keyboard and text

- Idle: none, or the real clock at one redraw a minute.
- Hover, focus or a "run the day" button: 24 h in 12 s (design value, ×7,200, stated in the caption). As the sun goes from east through south to west, shade moves from the west-facing faces to the east-facing ones. It stops at the starting hour.
- Reduced motion: one still at the current hour, or 09:00 in a static sample.
- Button and stations are reachable by keyboard with `:focus-visible`.
- `describe()`: "Grand Teton from the Snake River, 14 kilometres away to the west. 09:00, sun 38 degrees up in the east." (sample values). Stations are an ordered list with name and height.

#### Data uses

- **Stations on a real route**: each given as latitude, longitude and name, projected with the same formula, and marked "hidden from here" when nearer ground covers it. Route history can carry dates, as Whymper's route diagrams in [Scrambles amongst the Alps](https://www.gutenberg.org/files/41234/41234-h/41234-h.htm) do.
- **Snow station** on the Hood plate: [Mt Hood Test Site, SNOTEL 651](https://wcc.sc.egov.usda.gov/nwcc/site?sitenum=651), 45°19' N, 121°43' W, 5,380 ft (1,640 m). Water year 2024 peaked at 51.5 in of snow water equivalent (1,308 mm) on 8 May and was gone on 4 July ([daily CSV](https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customSingleStationReport/daily/651:OR:SNTL/2023-10-01,2024-09-30/WTEQ::value)); the [1991 to 2020 median](https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customSingleStationReport/daily/651:OR:SNTL/2023-10-01,2024-09-30/WTEQ::median_1991) peaks at 57.4 in (1,458 mm) on 25 April and ends 30 June. That year reached 90 % of the median peak (computed). NRCS marks the data subject to revision. The position is given only to the minute, so draw a mark with a leader, not a point on a named slope; whether the spot is visible from the eye is unverified. One station does not give a snowline.
- Without data it is a hero or 404 plate: decoration, though of a specific place.

#### Cost and slop risk

Static between redraws, so no frame loop at rest. One redraw covers 28,800 cells; estimated under 16 ms, not measured, so the day run should redraw at 10 fps or cache 24 hourly frames. Slop: a gradient sunset behind the ridge, parallax, an unnamed peak, stations that mean nothing, exaggerated height.

## Not chosen

**`glacier-tongue`** (a glacier in plan whose length is a series). A line chart shows the same retreat at once, and borrowing a glacier for business data is absurd. The moraine idea was also wrong as stated: a later larger advance erases a moraine, so only record extents not since exceeded survive, and the sample series would show one. To revive it as a park or climate page: [USGS Open-File Report 83-541](https://pubs.usgs.gov/of/1983/0541/report.pdf) has Nisqually's terminus from 1857 to 1979 and a thickening wave that ran down the ice between 1944 and 1964.

**`cinder-cone`** (a running total as beds). A line chart reads far better, and a reader sees a cone as a volume when only the section area is to scale. The shape rule is sound if wanted as scenery: height 0.18 and crater 0.40 of basal width, flanks near 31° ([Wood 1980](https://people.wou.edu/~taylors/g407/wood_1980.pdf)).

**`trail-section`** (an engraved elevation profile). It carries what a line chart carries; a numeric x axis and a fill belong in `dataviz`. Keep the rule that vertical exaggeration is printed.

**`barchan-field`** (moving crescent dunes). Deserts were not asked for and it has no data. To revive: width `8.8 + 8.6 H`, length `10.8 + 5.5 H`, speed `Q / (H0 + H)` with Q and H0 taken as fitted pairs, such as 85 m²/year with 1.8 m ([Andreotti and others](https://arxiv.org/pdf/cond-mat/0201103)); never draw two dunes passing through each other.

**Generated mountain range.** My two quick stream-power prototypes rendered as fine-grained noise. The published method is [Cordonnier and others](https://www.cs.purdue.edu/homes/bbenes/papers/Cordonier16CGF.pdf): on a graph of random points, `h_i ← (h_i + Δt U + f h_receiver) / (1 + f)` with `f = k A^0.5 Δt / distance`, U = 5×10⁻⁴ m/year, k = 5.61×10⁻⁷ per year, Δt = 2.5×10⁵ years, a 30° talus cap, about 200 steps over 50×50 km. A new attempt needs true random points with Delaunay links and must pass an eye test against a real range first.

**Cirque and horn builder, filling snowpack mountain, mountain-shaped charts, eruptions and avalanches.** A geology diagram with no data; one station cannot fill a mountain; triangle areas lie about values; spectacle without data.

## Shared parts wanted

- A build script for the view grid and its short decoder, with the source-header check, credit line and summit check written into the output. Pure functions, tested in node.
- Solar position from the NOAA equations, pure; any scene that follows the clock can use it.
- Fall-line hatching on a 2D canvas, shared with any other canvas landscape.
- No new material: nothing here uses the WebGL runtime.

## Refinements to existing pieces

- `field-contour` (demo opened): both data examples use invented grids. A real massif from the same tiles, with its credit line, would let a reader judge the contours. No change to the piece.

## Overlap

`lake-view` puts a peak behind its far shore and can take one of these skylines. `strip-map` and `route-follow` own route order and movement. Stroke rules belong to `research/nature-engraving.md`.

## Pages opened

Read with headless Playwright, except the two USGS pages marked "fetcher", which refused the browser (403) and were read with a plain page fetcher.

- Data and licence: [Terrain Tiles registry](https://registry.opendata.aws/terrain-tiles/), Joerd [formats](https://github.com/tilezen/joerd/blob/master/docs/formats.md), [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [data sources](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md), the terrain tiles themselves (held in memory, not saved), [National Map terms](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map) (fetcher), [USGS copyrights and credits](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) (fetcher), [swisstopo open data](https://www.swisstopo.admin.ch/en/free-geodata-ogd) and [terms](https://www.swisstopo.admin.ch/en/terms-and-conditions)
- Peaks and photographs: the Wikipedia articles and Commons files linked above, Commons image searches, [Whymper](https://www.gutenberg.org/files/41234/41234-h/41234-h.htm)
- Light, snow, not-chosen subjects: [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), [Evans and Cox abstract](https://www.cambridge.org/core/journals/journal-of-glaciology/article/global-variations-of-local-asymmetry-in-glacier-altitude-separation-of-northsouth-and-eastwest-components/5D2ED8339D5855F73DA9AF15CA7F653C), the SNOTEL site page and CSV reports above, [OFR 83-541](https://pubs.usgs.gov/of/1983/0541/report.pdf), [Wood 1980](https://people.wou.edu/~taylors/g407/wood_1980.pdf), [Andreotti and others](https://arxiv.org/pdf/cond-mat/0201103), [Cordonnier](https://www.cs.purdue.edu/homes/bbenes/papers/Cordonier16CGF.pdf)

**Failed.** A NASA Earthdata data-use page returned 403 to the browser and was not read.

**Injection attempts.** None seen.
