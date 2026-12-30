# Running water for the nature kit

Researched 2026-12-27, revised the same day after review. Question: which subjects from streams, rapids, waterfalls, meanders, braids, deltas and river basins should the `nature` kit build, what rule makes each shape, and which of them can real data drive?

Two subjects are chosen: `river-gauge`, the only one a live number moves, and `mountain-stream`, one scenic plate with no data.

## Before building either

- `mountain-stream` needs the WebGL engraving runtime with materials 25 to 29 and `machine-geom.js`. Both are unmerged work and are absent from the branch this was researched on. Start from a branch that has them. `river-gauge` is SVG and needs neither.
- Flowing water is material 38, defined in [nature-shared.md](nature-shared.md). It was found in a scratch trial that drew the whole plate as stills. Material 30 is only for the still lake.
- Distance fades ink by `1 − 0.6d`, `d` from 0 near to 1 far. Outlines are at least 0.3% of the drawn width. Pick detail by the size shown and test inside `transform: scale(0.15)`.

## Chosen

### `river-gauge`: the river in section at one gauge

**What it does.** Draws the channel cut across, water at the measured stage, a staff gauge standing against one bank, flood categories as ruled levels, past crests as dated marks and the forecast stage as a dashed level.

**Why.** `bullet-chart` can show a value against thresholds. It cannot show that 4.4 ft is a low river in a deep channel while 49.6 ft is water far up the bank, against a named flood.

**Inputs.** `stage` (required), `forecast`, `flow`, `levels` (`action`, `minor`, `moderate`, `major`), `crests` (`[date, stage, flow]`), `lows` (record low stages), `datum-min`, `datum-max`, `bankfull`, `bed` (`[offset, elevation]` pairs).

**Rule.**
- **Stage is height above an arbitrary datum, not depth, and it can be negative.** The sample gauge's record lows run to -6.2 ft ([NWPS EADM7](https://api.water.noaa.gov/nwps/v1/gauges/EADM7), `flood.lowWaters.historic`). `datum-min` must be below the lowest of stage, forecast and lows, and `datum-max` at or above the highest of them, the levels and the crests. Defaults add 10% of that span at each end (design value). A `datum-min` that fails this throws. Caption: "stage is not depth".
- `y` is linear in stage. The water is a level line at `y(stage)` that ends where it meets the bed, so width follows from the section.
- Without a surveyed `bed`, draw a schematic: a thalweg off centre, a steep cut bank on one side and a gentle bank on the other ([Wikipedia](https://en.wikipedia.org/wiki/Meander)), each side monotone so a water line crosses the section exactly twice. Caption: "Schematic channel; levels to scale".
- The floodplain shelf appears only when `bankfull` is given, and is left off at a walled or leveed site (a drawing choice; the service can still define a bankfull stage there from the vegetation line). Bankfull is not necessarily flood stage ([NWS terms](https://www.weather.gov/aprfc/terminology)).
- Draw only the levels given. Action is where the service starts preparing, flood stage is where rising water becomes a hazard, and minor, moderate and major are set per gauge ([NWS terms](https://www.weather.gov/aprfc/terminology)). A level lower than the one before it throws.
- `-9999` in a response means absent. So does a flow of 0 on the 1785 crest.
- Labels sit in a column, keep their order, stay at least 24 px apart and get leader lines; the build raised this from 14 px because each crest label is a button and needs a 24 px target. At 390 px wide the sample's closest two are 7 px apart before this step (computed). If the labels cannot fit, list them under the plate.
- A compact tile (240 px and under, design value) draws the section, water, staff and unlabelled level ticks, and leaves the values to the text.
- Hatch a band along the bed and banks only. A hatched whole bank reads as wallpaper.

**Sample data** (read 2026-12-27 from [NWPS](https://api.water.noaa.gov/nwps/v1/gauges/EADM7), Mississippi at St. Louis): stage 4.44 ft, 142 kcfs; forecast 5.6 ft; action 28, minor 30, moderate 35, major 40 ft; crests 49.58 ft (August 1993), 46.02 ft (June 2019), 43.23 ft (April 1973); record low -6.2 ft.

**Silhouette.** Two solid banks holding a level water surface, and a tall white staff gauge with alternating E-shaped blocks, a pattern seen on boards in [photographs of staff gauges](https://commons.wikimedia.org/w/index.php?search=staff+gauge+river&title=Special%3AMediaSearch&type=image). Code usually draws a tank that fills, topped by a sine wave.

**Motion.**
- No idle motion. The build removed the drifting dashes: in a cross-section the river flows into the page, so a sideways drift reads as a cross-current. Flow is given as a figure.
- Focus or hover on a crest mark: the water rises to it over 1.2 s (design), holds and returns. The date and flood rule change when the water arrives. The caption says the rise is not at real speed.

**Use.** A flood or field-station dashboard tile. Empty state: a dry staff and "no reading", never a zero stage. It is for water; do not dress another threshold as a flood.

**Build.** SVG. `random` and `hachures` are in `skills/nature/assets/nature-plate.js`. `facade.js` is not reused: a kit does not load another kit's `assets/` ([nature-shared.md](nature-shared.md)), and its `hatch` fills a rectangle, not a band along a line. Knobs `--river-gauge-ink`, `--river-gauge-water`. Status is the category name in text plus a heavier rule. Crest marks are buttons; arrows move between them. Text twin: "Mississippi River at St. Louis, 4.4 ft, 23.6 ft below action stage", plus a table of levels and crests. Reduced motion: crest selection jumps. Forced colours: fill and stroke from `CanvasText` and `Canvas`. Cost under 1 ms per frame (estimate).

**Data handling.** The piece takes values and never fetches. The demo ships the sample above, labelled as sample. The README shows the calls with a timeout and prints the reading's time and approval status:

- [NWPS gauge](https://api.water.noaa.gov/nwps/v1/gauges/EADM7): stages, categories, crests, forecast. Answered with `access-control-allow-origin: *`.
- [USGS latest-continuous](https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-07010000): parameter 00065 gage height, 00060 discharge, marked "Provisional". Same open CORS header. An API key buys higher limits ([docs](https://api.waterdata.usgs.gov/docs/ogcapi/)); the keyless limit is unknown.
- Do not build on `waterservices.usgs.gov`: its own [front page](https://waterservices.usgs.gov/) says it shuts down on 22 February 2027, and a [USGS bulletin](https://content.govdelivery.com/accounts/USDOIGS/bulletins/42b03d7) says the same.

**Slop risk.** Low. Invented flood levels on a KPI would make it decoration.

### `mountain-stream`: boulders, one small drop, a pool

**What it does.** One 20 m reach (design value) seen from above and downstream: a boulder run, a ledge with a narrow dark tongue through it, a ragged pile of foam at the foot, a quiet pool, and a shallow tail with standing waves.

**Data.** None. It is a hero, 404 or loading plate for pages about rivers, paddling or the outdoors, and the README says so.

**Depth profile.** Discharge per metre of width `q = 1.0 m²/s` (design). Velocity is `V = q/h` and Froude number `Fr = V/sqrt(g·h)`; above 1 the flow is supercritical ([Wikipedia](https://en.wikipedia.org/wiki/Froude_number)). `x` runs downstream. Bed and depth values are design unless marked computed. Between rows, depth and total head are linear and the bed follows from them, `bed = head - depth - V²/2g`; it departs from a straight line by at most 0.13 m (computed). Interpolating the bed instead makes the water gain energy between rows. The jump is the exception: keep its bed flat.

| x (m) | Stretch | Bed (m) | Depth (m) | V (m/s) | Fr | What is drawn |
|---|---|---|---|---|---|---|
| 0 to 5 | boulder run | 0 | 0.60 | 1.67 | 0.69 | emergent boulder with a pillow and eddy |
| 6.5 | brink | 0 | 0.47 (computed, critical) | 2.14 | 1.00 | tongue gathers, ledge rocks either side |
| 8 | foot of the drop | -0.45 | 0.25 | 4.00 | 2.55 | the tongue's point |
| 8 to 11.2 | jump | -0.45 | to 0.79 (computed) | to 1.27 | crosses 1 | foam, then patches |
| 12 to 13.5 | pool | -1.1 | 1.29 | 0.78 | 0.22 | bare paper, bank reflections |
| 15 to 20 | tail run | -0.75 | 0.55 | 1.82 | 0.78 | wave train, two boulders |

**Rule.**
- Total head `bed + depth + V²/2g` must never rise downstream (Bernoulli). Here it goes 0.74, 0.70, 0.62, 0.42, 0.22, -0.03 m at the rows, checked every centimetre outside the jump. Inside the jump the flow is a roller, not a uniform section, so only its two ends are compared.
- The jump's depth is `y2 = y1/2·(sqrt(1 + 8F²) − 1)` and its length 4 to 6.2 times `y2`; `F = 2.55` falls in the oscillating class, 2.5 to 4.5 ([Wikipedia](https://en.wikipedia.org/wiki/Hydraulic_jump)). Length here is 3.2 m, 4.1 `y2`.
- A standing wave holds still where its phase speed equals the current, in water of that depth: `V² = (g/k)·tanh(kh)` ([dispersion](https://en.wikipedia.org/wiki/Dispersion_(water_waves))). In the tail this gives a wavelength of 2.35 m; the deep-water formula would give 2.12 m. **Where `Fr ≥ 1` there is no solution and no train**, so solve by bounded bisection and return nothing.
- Wave height 0.15 m (design), checked against the breaking limit `H/λ ≤ 0.142·tanh(2πh/λ)` ([Miche criterion](https://en.wikipedia.org/wiki/Miche_criterion)), which allows 0.30 m here.
- Pillow height upstream of an emergent rock is about `V²/2g`, 0.14 m in the run ([stagnation](https://en.wikipedia.org/wiki/Stagnation_pressure), derived).
- Behind each rock is a steady recirculating eddy, one to two diameters long (design). Do not animate alternate vortex shedding: no source opened supports a shedding rate for a rock that breaks the surface.
- Plan shape (design, a drawing choice): half-width grows from 1.7 m at the far end to 6.3 m at the near end with one swing, which stands in for perspective under an orthographic camera. The depth profile keeps one `q` throughout.

**What photographs show.** A [small stream jump](https://commons.wikimedia.org/wiki/File:Hydraulic_jump_on_Naramatagawa_River%27s_stream.JPG): glassy water running up to a ragged white lobe, tallest near the middle, breaking into patches. [A ledge at Spokane](https://commons.wikimedia.org/wiki/File:Hydraulic-Jump-on-Upper-Spokane-Falls.jpg): smooth dark sheets over the rock, white starting along slanted lines. [A wave on the Isar](https://commons.wikimedia.org/wiki/File:Plattling-Isarwelle.jpg): short irregular ridges across the flow, none running bank to bank. [The Eisbach wave](https://commons.wikimedia.org/wiki/File:Eisbach_Surfer3.JPG): a foam pile and broken water behind a surfer. [Boulder rapids](https://commons.wikimedia.org/w/index.php?title=Special%3AMediaSearch&type=image&search=rapids+boulder+river): white mostly near rocks and drops, with a few breaking crests in open water.

**Silhouette.** Banks edged with faceted boulders narrowing into the distance, a dark V through a line of rocks, a lobed white pile at its point, and a few crescent ridges below. Much of the water is bare paper. Code usually draws parallel sine lines, equally busy everywhere, sliding downstream.

**Motion.**
- Idle, at real speed: dashes follow streamlines at `V` from the table; the foam boils in place and its upstream edge shifts a few tenths of a metre (design, after the oscillating class); wave crests stay where they are while dashes pass through them; eddy dashes circle slowly.
- Button or focus: one leaf rides the middle streamline from the far end to the near end at `V`, about 13 s (computed from the table), dipping at the drop.

**Build.** WebGL2 runtime (`skills/creatures/assets/creature-base.js`).
- Water: a grid whose `v` is the streamline coordinate. Its inputs, the foam and the boulders' shape are under material 38 in [nature-shared.md](nature-shared.md). The trial used a camera pitch of 30 degrees, a view 19 x 12.67 m, and spruces at the far end; where it differs from this section, follow the trial. Dashes only where something darkens the water: banks, rocks, the tongue. The stream is seen end on, so `v` runs across the screen and spacing needs no foreshortening factor.
- Rock: material 37, faces made by the geometry. Material 10 is not for rock.
- Spray at the foam: material 28.
- Banks and boulders are static and frozen with `append`; only the water is rebuilt, about 100 × 50 vertices (design value).
- Reduced motion: one still with the leaf in the pool.
- `describe()`: "A mountain stream: water runs between boulders, drops 0.8 m through a gap, foams, settles in a pool and leaves in standing waves."
- Keyboard: the one button. Cost 2 to 3 ms per frame (estimate, not measured).

**Slop risk.** Medium to high. If the still features go (rocks, tongue, crests that do not move), it is wavy-line water.

## Not chosen

**`meander-belt`** (a Fisk-style plate of a river's past courses). The course is invented, and in the engraving check the overlaid courses read as a ball of string. Keep, if revived: at most three filled stages, never outlined over each other; the sine-generated centreline `θ = ω sin(2πs/M)` ([USDA ARS](https://www.ars.usda.gov/ARSUserFiles/6112/meanderShapeAndTheDesign.pdf)); a scratch migration rule that gave wavelengths of 8.5 to 14.4 widths with a decay length of 1.7 widths. Claim stage order only: band width does not track duration, because migration rate varies with curvature and later courses overwrite earlier ones. The reference is [Fisk's sheet 7](https://commons.wikimedia.org/wiki/File:Ancient_Courses_Mississippi_River_Meander_Belt,_Plate_22_Sheet_07.jpg).

**`catchment`** (a tree drawn as a river basin). `icicle` reads the same data better and the drawing passes for a winter tree. Keep, if revived: a basin outline and an outlet into water; width as `Q^0.5` going downstream (PP 252); Strahler order rises only when two or more children share the highest order ([Wikipedia](https://en.wikipedia.org/wiki/Strahler_number)); the 72° junction angle comes from groundwater-fed networks in a humid place ([Devauchelle et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3529043)) and is not universal.

**`boulder-run` and `falls-plate` as two pieces.** Merged into `mountain-stream`. A tall fall would need its own piece: a narrow white stem fraying downward, lip-to-pool offset at most a quarter of the height ([Wikipedia](https://en.wikipedia.org/wiki/Waterfall)), and water that accelerates and then holds a speed, because free fall overstates it.

**Braided river.** Thresholds say when a river braids, not where the threads go ([Wikipedia](https://en.wikipedia.org/wiki/Braided_river)). Revive only with a bedload model.

**Delta.** As data it is `flow-bands` with one source. The [Lena delta](https://commons.wikimedia.org/wiki/File:Lena_River_Delta_-_Landsat_2000.jpg) is the shape to study.

**Width as flow on one river line.** At a station width grows as `Q^0.26` (PP 252), so the change is nearly invisible.

**Stream background, rating curve, weir diagram.** The first has no rule behind it; `line-chart` and `strip-chart` do the second; the third has a small audience.

## Shared parts wanted

- Material 38, for this piece only so far.
- Seeded random: `random` in `facade.js` for SVG.

## Refinements to existing pieces

- `strip-map` (layouts). In the [demo](../plugin/skills/layouts/pieces/strip-map/demo.html), each river crossing is two parallel repeated arcs (the `wave` path in `strip-map.js`), which is the wavy-line water this kit avoids. Change: two gently bending banks crossing at the stated mile, with one or two short flow strokes, seeded by the river's name.

## Overlap

No river subject exists in the `fields` kit, `strip-map` or the science-fiction worlds file. `river-gauge` shares a hatched-section look with any lake-level plate. No natural-motion file was in the motion research folder.

## Pages opened

Data and official: NWPS gauge and [API page](https://api.water.noaa.gov/nwps/v1/docs/), the USGS OGC API and its docs, `waterservices.usgs.gov`, three USGS newsletters on govdelivery, [NWS terms](https://www.weather.gov/aprfc/terminology), [NPS Yosemite](https://www.nps.gov/yose/planyourvisit/waterfalls.htm), NLDI.

Papers: Leopold and Maddock (PP 252, Alaska library copy), [Leopold and Wolman 1960](https://bpb-us-e1.wpmucdn.com/blogs.uoregon.edu/dist/5/10896/files/2015/04/Leopold_Wolman_1960-1wypmnk.pdf), [Leopold and Langbein 1966](https://facultyweb.kennesaw.edu/jdirnber/docs/Leopold%20Riv%20Meand%201966.pdf), Hagerman and Williams, Devauchelle et al.

Wikipedia: Froude number, Hydraulic jump, Dispersion (water waves), Miche criterion (read as source text), Stagnation pressure, Stokes wave, Antidune, Meander, Waterfall, Strahler number, Braided river and the other river landform pages.

Looked at in a headless browser: the four wave and jump photographs above, the Commons categories for hydraulic jumps and river standing waves, staff gauge, waterfall, braided, meander, delta and rapid photographs, Fisk's sheet, and the `strip-map`, `flow-bands` and `field-flow` demos.

Failed: `waterdata.usgs.gov/blog/api-waterservices-decom` and `www.usgs.gov` returned 403 on rechecking; `pubs.usgs.gov` returned 403 for PP 422-H, 282-B, 294-B and 252; a core.ac.uk paper and a USGS Water Science page returned 403; an NPS Colorado River page and a Washington DNR page returned 404; a USBR jet report was too large.

Injection attempts: none seen.
