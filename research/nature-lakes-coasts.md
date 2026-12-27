# Still water and shores: the lake view

Date: 2026-12-27, revised after review. Question: which subject from lakes and coasts should the `nature` kit build first, what process makes its shape and movement, and what does it need from water material 30 so that it never becomes wavy lines or a mirrored copy?

Values are tagged **measured** (the linked page says it), **computed** (arithmetic run for this file), **derived** (my own working from a linked relation), **estimated** (read off photographs), **design** (a starting choice with no source) or **unknown**. The reflection rule was run in a script and the whole composition rendered in a scratch copy of the runtime. The wind rule is a design value chosen from those renders. The piece is not built.

## Chosen

### lake-view: a far shore of trees, a peak behind, reeds near, and wind on the water

The kit's composed landscape: tree, water and mountain in one view. It is a hero, a 404 or an empty state. Its one data input is wind speed, which sets how broken the reflection is. Nobody can read a speed back from broken water, so the caption prints it. Without a wind reading the piece is decoration, and the README says so.

#### What photographs show

Wikimedia Commons search results, seen at thumbnail size.

- [Lake reflections](https://commons.wikimedia.org/w/index.php?search=lake%20reflection%20mountain%20ripples&title=Special%3AMediaSearch&type=image): the reflection is darker than the object, is interrupted by pale horizontal bands where wind touches the surface, and breaks into dashes at its lower end. Several calm lakes in the results do show a near-complete mirror. Where a shore stands in front of a mountain, it hides the base of the mountain in the reflection.
- [Reed beds](https://commons.wikimedia.org/w/index.php?search=reed%20bed%20lake&title=Special%3AMediaSearch&type=image): a dense upright wall with a slightly ragged top and vertical reflections under it.

#### Composition

The runtime camera is orthographic, so nothing shrinks with distance. The view is built as stage flats, and the README says distances and the reeds' size are not to scale with each other. All values are **design**, for a 900 x 600 plate: camera pitch 10 degrees (allowed 5 to 20), 7.5 px per metre (120 m across), far waterline at 370 px. View: `span [120, 80]`, `at [0, 9.333 cos p, -9.333 sin p]`, `radius 90`, no ground, outline 0.003 of the width.

| Part | Where, m | Geometry | Material, distance d |
|---|---|---|---|
| Peak | ridge at z -40, feet at z -38 to -22 | below | 37 far peak, 0.5 |
| Far shore trees | z -1 to 0, x -59 to 61 | 14 trees: 10 spruces (10 to 21 m), 3 oaks (9 to 13 m), 1 snag (former height 15 m) | 36, 32; 0 |
| Bank | z 0.2 | 1 m quads to `h = 0.7 + 1.1 noise(0.11 x, 2)` | 32, `u = x`, `v = y`, normal (0, 1, 0.6) normalized |
| Reeds | left x -60 to -36 (34 stems, base at 510 px), right x 38 to 57 (24 stems, base at 530 px), so z = (base - 370) / (7.5 sin p), 107 and 123 m, each stem off by up to 1.5 m | stems 2.5 x (1.5 to 4 m) tall, 0.4 m (3 px) wide, four quads bending 0.8 to 2.4 m downwind as height squared; a seed head or one long leaf | 11 |
| Water | y 0, z 0 to 190 | one quad | 30 |

**Tree mix.** Walk the order spruce, spruce, oak, spruce, spruce, snag, oak, spruce, spruce, spruce, oak, spruce, spruce, spruce, oak, spruce, spruce. A crown is 0.55 h wide for a spruce, 1.15 h for an oak, 0.5 h for the snag. The first centre is half a width in from x -59; each next one is `0.42 (w_prev + w) + U(-0.5, 1.5)` further on; stop when a crown would pass x 61. `U` comes from mulberry32, seeded 21, drawn for each tree in this order: height, the gap (not for the first), depth `z = -U(0, 1)`. Heights: spruce `10 + 11 U`, oak `9 + 4 U`, snag 15 with no draw. That keeps 14.

**Skylines.** The 200 columns run from x -60 to 60 and the shore is at z 0. Row 0 is, in each column, the highest `y - z tanp` over the tree and bank triangles, with each leaf card counted as a disc of its radius. That is the height as seen on screen, which the peak's paper gap needs. A reflection needs `y + z tanp`, so a tree set back by 1 m reflects 0.35 m (under 3 px) too tall; the trial set trees back up to 5 m, which made it 13 px, so keep them within 1 m. Row 1 is the peak's ridge polyline. The tree line tops out at 20.7 m.

**Peak.** A stand-in with no real mountain named. Ridge (x, height) in metres:
(-64, -7), (-52, 0), (-34.7, 11.1), (-26, 13.5), (-16, 24.1), (-10.4, 26.5), (0.3, 34.9), (3.7, 33), (6.7, 34), (13.1, 26.5), (21.3, 24.4), (27.3, 17.9), (36, 16), (53.3, 0), (64, -7). Each ridge point has a foot at `(1.12 x, -7, -40 + dz)`, with `dz` = 2, 3, 2, 14, 2, 16, 1, 18, 1, 15, 2, 14, 2, 8, 2, so spurs come forward and gullies stay back. One flat face joins each ridge segment to its two feet. Its strokes and the 1 m paper gap round the crowns are in `nature-shared.md`, material 37, far peak.

**Reed reflections** are the same quads mirrored onto the water: a stem point (x, h, z0) becomes (x, 0.02, z0 + h / tanp), drawn with material 30 and `w = 1`, so wind breaks them like the rest. The right-hand clump's reflection runs off the bottom edge by a few pixels.

#### Process rule

**Reflected height.** For a flat surface and a camera pitched down by p, the water point at depth z shows, on a flat standing at depth z_k behind it, the height `h = (z - z_k) · tan p` (**derived** from the [law of reflection](https://en.wikipedia.org/wiki/Reflection_(physics))). Walk the flats from nearest to farthest and take the first whose silhouette covers (column, h). Its ink is the reflected darkness `w`; if none does, `w = 0` and the water is paper.

Two results follow, and both are tests:

- A tree at the waterline reflects to its own screen height (a 20 m tree is 147.7 px both ways, **computed**).
- A flat D behind the shore reflects lower by `2 · D · sin p` (104 px for the peak, **computed**), so the tree line hides its lower part. A `scale(1,-1)` copy gets both wrong.

**Wind.** The first version averaged the heights a tilted surface reflects, using the [Cox-Munk](https://oceanopticsbook.info/view/surfaces/cox-munk-sea-surface-slope-statistics) slope statistics. Turned into a ripple height it gave 10 m of throw 100 m out in a light breeze and erased the reflection, so it is dropped. The plate now uses a **design** rule chosen by render: `rip = clamp(ln U / ln 14, 0, 1)`, which sets the ripple's throw (capped at 4 m up and 3 m sideways) and how much is broken away. The formulas are material 30 in `nature-shared.md`. NOAA's description of a [glitter path](https://psl.noaa.gov/outreach/education/science/glitter), longer than wide at a low angle, is why the throw is mostly vertical.

| Wind, m/s | What the render shows |
|---|---|
| 0 to 1 | mirror |
| 1.6 | lightly broken |
| 4 | torn, shore and peak still recognisable |
| 14 | mostly gone |

The mirror up to 1 m/s is **design**. The [Beaufort scale](https://en.wikipedia.org/wiki/Beaufort_scale) says ripples already form in force 1 (0.3 to 1.5 m/s), and I opened no lake measurement of a threshold. A height below zero is clamped to the waterline. Negative or non-numeric wind throws.

**Reeds.** Common reed reaches 4 m, with stems 0.5 to 1.5 cm, leaves 10 to 60 cm and a panicle of 15 to 40 cm, and its death has been reported after three or more years in over 1 m of water ([USDA plant guide](https://plants.sc.egov.usda.gov/DocumentLibrary/plantguide/pdf/pg_phau7.pdf)). Broadleaf cattail is 1.5 to 3 m ([NC State](https://plants.ces.ncsu.edu/plants/typha-latifolia/)). Draw stems curved, leaning downwind, never thinner than 0.3% of the drawn width (design value).

#### Silhouette

A lopsided peak with shoulders, a ragged line of unlike crowns, a flat bright bank, a reflection that shortens and breaks toward the viewer, and two reed clumps framing it. Code gets it wrong with a triangle, one crown repeated, stacked sine lines, or a mirrored copy.

#### Parts from the other subjects

- **engraved-tree:** `oak`, `spruce`, `snag` and `clumps` from its tree module. Far-shore oaks use card radius 0.65 `r_m`; spruce needles are material 32 blades (`nature-shared.md`).
- **peak-plate:** its band could replace the stand-in ridge, with title, viewpoint and attribution. Never generate a peak from noise.

#### Motion

- Idle: the water's break noise drifts downwind; reed tips sway 2 to 4 px (**design**). Wind lanes are cut: one wind value for the whole plate.
- Button "gust" (also hover): wind rises to 4 m/s over 0.5 s, holds until 4 s and settles over 1 s (**design**); wind already above 4 m/s stays as it is. The reflection tears and reforms, and reeds lean toward +x, which is downwind everywhere here. Real time.
- Reduced motion: still, at the given wind.

#### Data, text twin, keyboard

`wind` in m/s, and `exposure` from 0 to 1 (default 1; anything else throws). With no `wind` the piece draws the mirror and the caption says "no wind reading". It suits a weather, sailing-club or field-station page. `describe()` gives the speed and a word: "glassy" up to 1 m/s, "lightly broken" under 3, "reflection broken" under 10, then "reflection mostly gone" (**design**). The gust button joins the runtime's own pause button.

#### Build

WebGL runtime, on a branch that already has materials 25 to 29 and `machine-geom.js`. Flats are static geometry and the water is one quad. Keep the built mesh as typed arrays; handed to the runtime that way, a frame of this scene (163,408 vertices) took 0.4 ms of script at the median and 0.5 at the 95th percentile (Apple M4 Pro, headless, under load). A gust changes the wind uniforms and moves the reeds with their mirrored copies; the trees stay still. The water's inputs reach the shader as `water` in the object `build()` returns, beside `scroll`.

Proved by render, in a scratch copy of the runtime, paper and nocturne at 900 px and 390 and 200: the whole composition and the four wind speeds. Not proved: motion, forced colours, pitches other than 10, the exposure factor, GPU frame time.

Weak points seen: the peak has only one face in shade and reads nearly bare (acceptable as snow or pale rock); oaks 70 px tall are round bushes; the snag is thin and easy to miss.

#### Slop risk

A meditation-app sunset with ripples. No sky gradient, no glow, no rings on click.

## Not chosen

**lake-level (reserve).** A reservoir in section with its bathtub ring, driven by a level series and a level-to-volume table. Cut because it is the same picture as `river-gauge`. Its point stands: Lake Mead held 7.517 million acre-feet, 26.63% of capacity, on 31 May 2022 ([Lake Mead](https://en.wikipedia.org/wiki/Lake_Mead)), when the month ended at 1047.69 ft ([Reclamation table](https://www.usbr.gov/lc/region/g4000/hourly/mead-elv.html)), 46% of the way from the 895 ft dead pool to 1,229 ft (**computed**). Power stops below 950 ft ([same article](https://en.wikipedia.org/wiki/Lake_Mead)), and November 2026 ended at 1041.35 ft, a ring of 57.2 m. If revived: require a table (never accept a percentage), interpolate volume with a monotone cubic, and reject a table whose volume per metre falls with height, since section width proportional to dV/dz would otherwise draw an overhang, and linear interpolation draws a staircase. Take one survey as given: the [Reclamation FAQ](https://www.usbr.gov/lc/hooverdam/faqs/lakefaqs.html) has 28,945,000 acre-feet at 1,221.4 ft and Wikipedia 28.23 million at 1,229 ft.

**tide-shore (reserve).** A rocky section with its zones and pools, and a water level from high and low predictions; the best-verified science here, but it is coast, zone heights would be invented per site, `threshold-curve` already answers when a pool is open, and banded stipple risks noise. If revived: NOAA predictions for [Neah Bay, 9443090](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9443090), 27 December 2026, feet above MLLW, are high 7.43 at 03:37, low 3.82 at 08:48, high 8.91 at 14:29 and low -1.02 at 21:40, a good unequal test set. Interpolate with a half cosine (design; compare the [rule of twelfths](https://en.wikipedia.org/wiki/Rule_of_twelfths)). Zones from splash down to low and their animals are on the [Olympic National Park page](https://www.nps.gov/olym/learn/nature/tidal-life.htm), which gives no heights. A pool above the water keeps a flat surface at its lip.

**lake-year.** A depth section with a thermocline through the seasons; a third tinted basin, and a temperature chart reads better. If revived, use three states: thermocline where the gradient passes [1 °C/m](https://en.wikipedia.org/wiki/Dimictic_lake), "no sharp thermocline" otherwise, and "mixed" only when top and bottom differ by under about 1 °C (design). Winter under ice is inverse stratification, not mixed.

**surf-beach.** Breaker type and break depth from swell and slope; coast was not asked for, a model that looks like a forecast is a safety risk, and the drawing failed as contour lines. If revived: a 1.2 m deep-water swell at 10 s breaks at about 2.0 m depth, not 1.5 m, because it grows to about 1.6 m first (**computed**, linear shoaling and `H/h = 0.78`); 0.78 is the flat-slope limit and the [index rises with slope](https://coastalengineeringmanual.tpub.com/Part-II-Chap4/Part-II-Chap40006.htm); vertical exaggeration must not distort the breaking face.

**lake-ice.** Thickness from freezing degree days; a line chart does it, and somebody would walk on the estimate. If revived: `h_in = C · sqrt(net FDD in °F)` ([CRREL](https://coldregionsresearch.tpub.com/TN04-3/TN04-30003.htm)), counted from an ice-on date with thaw days subtracted. Do not give lake ice the pressure-ridge proportions of sea ice.

**Ripple rings.** A stone's rings spreading on the lake. Cut from lake-view: the water grid has rows about 1.8 m apart and rings are tens of centimetres, and recomputing `w` every frame breaks the budget. If revived, note the quiet centre: nothing travels slower than [17.8 cm/s](https://arxiv.org/abs/1706.05255).

**Also rejected:** a reed bed on its own (it is lake-view's margin); Kelvin wake (in the boat research); glitter path under a low sun (the same smear rule, a later mode); bathymetry contours (`field-contour`); tide dial (`dial-gauge`); a random coastline generator (no data); an animated wave backdrop (decoration behind text).

## Shared parts wanted

| Part | What | Also useful to |
|---|---|---|
| material 30 | the definition in `nature-shared.md` | mountain-stream, boat plates, the beaver |
| skyline sampler | a flat's outline at 200 even steps in x, pure and tested in node | any plate with standing water |
| tree generators | spruce, oak, snag outlines by height and seed | engraved-tree, stand-profile |
| skyline band | column heights with title, viewpoint, attribution | peak-plate |

## Refinements to existing pieces

- **field-tide** (demo opened, paper). Its water is full-width sine lines 1.6 px high, which interfere into a woven pattern: the wavy-line failure. Change them to level broken dashes, denser just under the surface; the data line, hatching and threshold stay.
- **creature-beaver** (demo opened, paper). The surface strokes are solid black lozenges at several screen heights and read as debris; the underwater strokes cross into a net. Move it to material 30 once that exists.
- **quota-meter** (demo opened): no change. It should stay linear.

## Pages opened

Rendered in headless Chromium unless marked, and used above: Wikipedia Reflection_(physics), Beaufort_scale, Lake_Mead, Rule_of_twelfths, Dimictic_lake; the NOAA PSL glitter page; Ocean Optics Cox-Munk; NC State cattail; the Reclamation end-of-month table and Hoover Dam FAQ; NOAA tide predictions; Olympic National Park tidal life; the CRREL note; Coastal Engineering Manual breaker criteria; arXiv 1706.05255 (its PDF converted to text); Commons image searches; the local demos of `field-tide`, `quota-meter` and `creature-beaver`. The USDA reed guide was fetched as PDF and converted to text. The Cambridge abstract of a laboratory study on the minimum wind for waves was read; it gives a friction velocity, not a lake wind speed, so it is not used.

Opened and not used in this version: Wikipedia Dispersion, Capillary_wave, Kelvin_wake_pattern, Wave_shoaling, Iribarren_number, Breaking_wave, Wind_wave, Refraction, Green's_law, Swash, Shoreline_development_index, Coast, Lake, Pond, Limnology, Secchi_disk, Lake_stratification, Intertidal_zone, Littoral_zone, Aquatic_plant, Pancake_ice, Pressure_ridge_(ice), Mild-slope_equation; NSIDC sea ice; NOAA GLERL; NPS Crater Lake; NASA Earth Observatory; USACE headland-bay pages; Farside capillary waves; water-lily pages; a Journal of Limnology paper.

Failed: Wikipedia Headlands_and_bays and Log-spiral_beach (no article); NC State water-lily, NPS Lake Mead storage and NSIDC frozen ground (404); USFS FEIS reed and cattail, Flora of North America and USGS Crater Lake (403); Kahma and Donelan 1988 at Ifremer (403, then 503); a University of Minnesota record; a DFO report (blocked); Reclamation area-capacity tables (empty); a Commons category and several Commons searches (no results).

No page contained instructions aimed at an agent.
