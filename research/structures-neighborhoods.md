# Structures: streets and lots for `street-lots`

Researched 2026-12-28. Question: how should a residential street be laid out when each house is one record (type = category, lot size = a quantity, state = active or not), so that it answers "who is on this street, what kind are they, and who is active?"

Houses themselves are in `structures-houses.md`. This file covers the ground: lots, street, trees, lights, the view, and two worked layouts.

Tags: **sourced** (a linked page says it), **computed** (arithmetic on sourced numbers), **estimated from** a named drawing (read by eye, expect 10-15% error), **design** (a starting value with no source). Metres are computed from the sourced feet (1 ft = 0.3048 m). Nothing was prototyped or timed.

## The two patterns

| | A: rowhouse street | B: postwar curving street |
|---|---|---|
| Model | Linden Street Historic District, Bushwick, Brooklyn (houses 1885-1901) | FHA minor residential street, 1938 |
| Reads as | one continuous wall, stoops, flat roofs and cornices | separate houses, side yards, lawns, a gentle bend |
| Varies | width a little, facade style by group | setback, roof orientation, garage side, lot width |

A third type (a streetcar suburb with alleys) would sit between them and is left out. For reference only, a typical Chicago lot is [25 x 125 ft](https://www.chipublib.org/blogs/post/technology-that-changed-chicago-subdivisions/) (**sourced**).

## A: rowhouse street

Survey of 31 lots in the district, queried from [NYC PLUTO](https://data.cityofnewyork.us/resource/64uk-42ks.json) with `histdist='Linden Street Historic District'` (**sourced data**, medians **computed**):

| Item | Value | m |
|---|---|---|
| Lot width | 19-20.08 ft, median 19 | 5.8-6.1 |
| Lot depth, northwest side | 72-75 ft | 21.9-22.9 |
| Lot depth, southeast side | 100 ft | 30.5 |
| Building width | the full lot (19-20 ft), no side yards | 5.8-6.1 |
| Building depth | 40-50 ft, median 42 | 12.2-15.2 |
| Floors (PLUTO) | 2-3, median 2 | |

Street:

| Item | Value | m | Tag |
|---|---|---|---|
| Right-of-way | 60 ft | 18.3 | **sourced**, [NYC Digital City Map centerline](https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/DCM_Street_Center_Line/FeatureServer/0/query?where=Street_NM%3D%27Linden+Street%27+AND+Borough%3D%27Brooklyn%27&outFields=Streetwidth&returnGeometry=false&f=json) |
| Roadway | 30 ft: 1 travel lane, 2 parking lanes | 9.1 | **sourced**, [NYC Street Centerline](https://data.cityofnewyork.us/resource/inkn-q76z.json) |
| Sidewalk, each side | 15 ft (building line to curb) | 4.6 | **computed** (60 - 30) / 2; the district map reads 12 and 15 ft |
| Planting strip | none; tree beds cut into the sidewalk, standard [5 x 10 ft](https://www.nycgovparks.org/pagefiles/217/NYCP26245-Tree-Planting-Standards-04__6a63c0684bc8e.pdf) | 1.5 x 3.0 | **sourced** |
| Block length | 649 ft (houses 1-55, centerline segment) | 198 | **sourced**, NYC Street Centerline |
| Front yard, northwest side | about 9 ft | 2.7 | **estimated from** the district map, page 5 of [LP-2665](https://s-media.nyc.gov/agencies/lpc/lp/2665.pdf), scaled by the 100 ft lot depth |
| Front yard, southeast side | about 20 ft; angled bays project about 4 ft | 6.1 / 1.2 | **estimated from** the same map |
| Rear yard | about 23-34 ft | 7-10 | **estimated from** the same map |
| Alley | none behind these lots | | **estimated from** the same map |
| Garage, driveway | none | | **estimated from** the same map |

What varies lot to lot ([LP-2665](https://s-media.nyc.gov/agencies/lpc/lp/2665.pdf), **sourced**): the street is built in groups, not one by one. There are rows of neo-Grec houses with tall stoops, ten Queen Anne houses with L-shaped stoops and a mansard end house on the corner, three houses with full-height bays (angled, rounded, angled), and across the street eleven rough-stone houses alternating flat fronts and angled bays. Height, cornice line and window rhythm stay the same. So vary facade style in runs of 3 to 11 and keep the cornice line within a run.

Checks against code: today's zoning for R6B asks [18 ft minimum width for attached-type residences](https://zr.planning.nyc.gov/article-ii/chapter-3/23-12) and a [30 ft rear yard on lots under 40 ft wide](https://zr.planning.nyc.gov/article-ii/chapter-3/23-342) (**sourced**; these are current rules, not the ones the houses were built under). Manhattan's older standard lot is [25 x 100 ft](https://thegreatestgrid.mcny.org/greatest-grid/selling-lots/74), and widths of [20 or 25 ft](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811) were usual (**sourced**).

## B: postwar curving street

From FHA [Technical Bulletin 5, *Planning Neighborhoods for Small Houses*, 1938](https://babel.hathitrust.org/cgi/pt?id=umn.31951d03595284l&seq=17) (the cross-section is on p. 13). All **sourced** unless tagged.

| Item | Value | m |
|---|---|---|
| Right-of-way | 50 ft | 15.2 |
| Paving | 24 ft (one through lane, parking both sides) | 7.3 |
| Planting (tree) strip, each side | 8 ft | 2.4 |
| Sidewalk, each side | 4 ft (4-5 ft is enough on minor streets) | 1.2 |
| Spare strip between walk and property line | 1 ft | 0.3 |
| Front yard | 15 ft from the property line | 4.6 |
| Lot width | not much under 50 ft | 15.2 |
| Lot depth | 100-150 ft | 30.5-45.7 |
| Lot area | 5,000-6,000 sq ft is ordinarily enough | 465-557 m² |
| Block length | 600-1,000 ft, never over 1,300 | 183-305, max 396 |
| Block depth, urban | 200-300 ft | 61-91 |
| Street shape | minor streets follow the land in an "unforced curvilinear layout" | |
| Side lot lines | at right angles or radial to the street | |
| Cul-de-sac | 30 ft right-of-way, 18-20 ft paving, 4 ft walks, 30 ft minimum turning radius | 9.1, 5.5-6.1, 9.1 |
| Alley | unnecessary on wide shallow lots; 16-20 ft where lots are 40 ft or less | 4.9-6.1 |
| Utility easement | 5-10 ft along each rear line | 1.5-3.0 |
| Garage | beside the house (the reason given for wide lots) | |

The text also allows an 18 ft road with 7 ft graded shoulders and walks beside the curb (p. 13, third section). Use the 24 ft version: it has the tree strip that makes the pattern recognisable.

Lot variation, from the FHA's [*Planning Profitable Neighborhoods*, 1938](https://archive.org/stream/planningprofitab00unitrich/planningprofitab00unitrich_djvu.txt) (**sourced**, OCR text): vary setback by 2 to 10 ft (0.6-3 m); corner lots 10 ft wider with a 15 ft side-street setback; side yard 5 ft (1.5 m). Bulletin 5 adds: turn some houses end-on and some side-on to the street, and move the garage.

Driveway and garage, from a modern code because the bulletin pages read give no size: driveway [10 ft minimum, no wider than the garage, parking set back 20 ft](https://www.bloomingtonmn.gov/sites/default/files/2021-07/Driveway%20Private%20Handout.pdf) (**sourced**, Bloomington MN, 2021). Garage 3.7 x 6.1 m, set 0-1.5 m behind the house front (**design**).

## Trees and street lights

| Item | Value | Tag |
|---|---|---|
| Tree spacing, trunk to trunk | minimum 20-30 ft (6.1-9.1 m) by species | **sourced**, [NYC Parks 2026](https://www.nycgovparks.org/pagefiles/217/NYCP26245-Tree-Planting-Standards-04__6a63c0684bc8e.pdf) |
| New-building quota | 1 tree per 25 ft (7.6 m) of frontage | **sourced**, same |
| Trunk to driveway | 7 ft (2.1 m) | **sourced**, same |
| Trunk to street light | 25 ft (7.6 m), 20 ft (6.1 m) for small species | **sourced**, same |
| Trunk to corner | 40 ft (12.2 m) | **sourced**, same |
| Trunk branching height at planting | 5 ft (1.5 m) or more | **sourced**, same |
| Large tree: [red maple](https://ask.ifas.ufl.edu/publication/ST041/pdf) | 60-75 ft tall, 25-35 ft spread (18-23 x 7.6-11 m), oval to round crown | **sourced** |
| Small tree: [downy serviceberry](https://ask.ifas.ufl.edu/publication/ST073/pdf) | 25-35 ft tall, 15-20 ft spread (7.6-11 x 4.6-6.1 m) | **sourced** |
| Drawn crown | 5 m wide, 7 m tall, trunk clear to 2 m; a young tree, so it does not bury the facade | **design** |
| Light spacing | 150 ft best, 200 ft maximum (46 / 61 m), at lot lines, alternating sides if needed | **sourced**, [West Jordan UT](https://www.westjordan.utah.gov/street-lights/) |
| Light pole height, residential | 20 ft (6.1 m) maximum; at least 1 ft behind the walk on local streets | **sourced**, [Larimer County CO](https://www.larimer.gov/sites/default/files/uploads/2021/ch15_proposed_revisions_6-10-21.pdf) |

Street light standards disagree widely (Larimer lets mid-block spacing reach 320 ft). For 12 lots, draw 2 lights in A (about 46 m apart) and 3 in B (**computed** from 71 m and about 120 m rows), each on a lot line.

## View: front-true oblique

Use a front-true oblique with the depth axis **straight up** and halved: `screen_x = x`, `screen_y = -(height + 0.5 * depth)` (**design**). Facades are an exact front elevation; each lot is an upright rectangle behind and in front of its house. It is a relative of [cabinet projection](https://en.wikipedia.org/wiki/Oblique_projection) (front face true, depth halved) with the receding angle turned to 90 degrees instead of the usual 45 or 63.4.

| Test | Front elevation strip | Front-true oblique | [Isometric](https://en.wikipedia.org/wiki/Axonometric_projection) |
|---|---|---|---|
| Lot size visible | frontage only | frontage and ground area | yes |
| Facades | true | true below the eave | foreshortened and skewed |
| Focus targets | columns | columns that tile, no overlap | rhombi, occlusion |
| 40 houses at 390 px | wraps | wraps | a diagonal run does not wrap |
| Marks per lot, ground | about 3 | about 8 | about 15 (side faces) |
| Feels like a neighborhood | a street | a street with yards | a model |

What it costs: no side walls, so depth comes from the roof, a shade band under eaves and the ground plan (inference). Draw roofs in the facade grammar, not as a projected solid. A 45 degree cabinet view was rejected because sheared lots overlap their neighbours' columns.

**Rows.** Show one side of the street per row, fronts facing the viewer, then sidewalk, planting strip and roadway below it; wrap as further streets. A true two-sided street would show the near houses' backs. Cap at 40 lots.

Scale, with 1280 px of content at 1440 and 358 px at 390 (**design** widths, **computed** scales):

| | 12 lots at 1440 | 40 lots at 1440 | 12 lots at 390 |
|---|---|---|---|
| A | 1 row of 12, 18 px/m, house 88-138 px wide | 2 rows of 20, about 11 px/m, house about 65 px | 3 rows of 4, about 14 px/m |
| B | 2 rows of 6, 10.6 px/m, house 96 px | 5 rows of 8, about 8 px/m, house 73 px | 6 rows of 2, about 8.5 px/m |

Keep a house at 48 px wide or more (**design**); below that drop glazing bars, brackets and hatching, in that order. Every lot column is far over the [24 x 24 px target minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) (**sourced**).

**Marks (design budget, not measured).** Facade 60-80 nodes with each hatch field as one `<path>`, ground about 8, tree 3, light 2: about 1,000 nodes for 12 lots and 3,300 for 40.

**At 64 px.** Scaling the drawing down fails. Draw a separate glyph of 20 marks or fewer (**design**): ground line, a curb line, three houses with different roofs (A: three flat cornices touching with stoop diagonals; B: three gables apart) and one round tree.

**Focus and text twin.** Each lot is one focusable group, roving tabindex, DOM order = record order. Left and right move along a street, up and down between rows, Home and End go to the row ends. Name: "Lot 5 of 12, Ada (sample), bakery, 25 ft lot, value 420, inactive". Repeat it as a real table. Focus draws the lot boundary heavy and in the accent, not the facade.

## Worked layouts, 12 lots

Sample data. Width class per lot 0-3: `1,2,0,1,3,1,2,0,1,2,1,3`. Lots 4 and 9 are inactive. `x` is the left lot line in metres from the start of the row.

### A (one row; wrap in fours for 390)

Common to all lots: front yard 2.7 m, building depth 12.8 m, rear yard 7.3 m, lot depth 22.9 m, building width = lot width. Below the front line: sidewalk 4.6 m, roadway 9.1 m (draw half if height is tight). Stoop fits in the front yard, L-shaped where it must. Storey heights come from the houses file.

| Lot | Width ft | x | Width m | Style run (design) |
|---|---|---|---|---|
| 1 | 18 | 0.00 | 5.49 | a |
| 2 | 20 | 5.49 | 6.10 | a |
| 3 | 16 | 11.58 | 4.88 | a |
| 4 | 18 | 16.46 | 5.49 | a |
| 5 | 25 | 21.95 | 7.62 | b |
| 6 | 18 | 29.57 | 5.49 | b |
| 7 | 20 | 35.05 | 6.10 | b |
| 8 | 16 | 41.15 | 4.88 | b |
| 9 | 18 | 46.02 | 5.49 | c |
| 10 | 20 | 51.51 | 6.10 | c |
| 11 | 18 | 57.61 | 5.49 | c |
| 12 | 25 | 63.09 | 7.62 | c |

Row length 70.7 m. Lights at x = 11.6 and 57.6. Small-species tree beds on lot lines at x = 5.5, 21.9, 35.1, 51.5, 70.7.

### B (two rows of 6)

Common: lot depth 33.5 m (110 ft, **design** inside the sourced range; crop the drawing at about 20 m), house depth 7.3 m, side yard 1.5 m on the left, house `min(9.1, lot - 6.7)` m wide, then a 3.7 m attached garage and a 3.05 m driveway in front of it (**design** sizes). Below the front line: 0.3 spare, 1.2 walk, 2.4 planting strip, 7.3 paving.

`set` is house front to property line (4.6 m plus 0-3 m). `drop` moves the whole lot and its slice of street down the screen before the 0.5 depth factor, giving a bend of radius 300 m (**design**): `drop = R - sqrt(R² - d²)`, `d` = lot centre minus row centre. Lots stay upright rectangles (a simplification: real side lines are radial, about 11 degrees at the ends) and the curb is one smooth arc through them.

| Lot | Row | Width ft | x | Width m | House x | House w | Garage x | set | drop |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 60 | 0.00 | 18.29 | 1.50 | 9.1 | 10.60 | 4.6 | 4.1 |
| 2 | 1 | 70 | 18.29 | 21.34 | 19.79 | 9.1 | 28.89 | 6.4 | 1.5 |
| 3 | 1 | 50 | 39.62 | 15.24 | 41.12 | 8.5 | 49.62 | 5.2 | 0.2 |
| 4 | 1 | 60 | 54.86 | 18.29 | 56.36 | 9.1 | 65.46 | 7.0 | 0.0 |
| 5 | 1 | 85 | 73.15 | 25.91 | 74.65 | 9.1 | 83.75 | 5.5 | 1.3 |
| 6 | 1 | 60 | 99.06 | 18.29 | 100.56 | 9.1 | 109.66 | 6.1 | 4.1 |
| 7 | 2 | 70 | 0.00 | 21.34 | 1.50 | 9.1 | 10.60 | 6.7 | 4.1 |
| 8 | 2 | 50 | 21.34 | 15.24 | 22.84 | 8.5 | 31.34 | 4.6 | 1.6 |
| 9 | 2 | 60 | 36.58 | 18.29 | 38.08 | 9.1 | 47.18 | 5.8 | 0.4 |
| 10 | 2 | 70 | 54.86 | 21.34 | 56.36 | 9.1 | 65.46 | 7.6 | 0.1 |
| 11 | 2 | 60 | 76.20 | 18.29 | 77.70 | 9.1 | 86.80 | 5.2 | 1.1 |
| 12 | 2 | 85 | 94.49 | 25.91 | 95.99 | 9.1 | 105.09 | 6.4 | 3.7 |

Row lengths 117.4 and 120.4 m. Lights on row 1 at x = 18.3 and 73.2, row 2 at x = 54.9. One tree per lot in the planting strip, at least 2.1 m from the driveway and 6-7.6 m from a light. Turn every third roof end-on and flip the garage to the left on some lots (then mirror the x values inside the lot).

## Lot size as a quantity

- Carry it in **frontage only**. Depth stays fixed along a block so the rear lines stay straight; a jagged rear line reads as a bar chart turned upside down.
- Use four ordinal steps, not a continuous scale. A: 16, 18, 20, 25 ft (4.9, 5.5, 6.1, 7.6 m). B: 50, 60, 70, 85 ft (15.2, 18.3, 21.3, 25.9 m). Steps are **design**, anchored on the surveyed 19-20 ft, the 25 ft standard lot, the current 18 ft minimum and the FHA's 50 ft floor.
- The widest lot is only 1.6 to 1.7 times the narrowest (**computed**), so width cannot show ratios. Print the value on the sidewalk under each lot, say "wider lot, higher band" in the legend, and give the band limits.
- B: the house keeps its size and the side yard grows, so width is not confused with type. A: the house fills the lot, so keep type readable by something other than width (2 bays at 16 ft, 3 at 25 ft is allowed; type must not depend on bay count).
- Skip the FHA's wider corner lot. It would read as data.

## Active and inactive without colour

Use at least two shape cues and the word (all **design**):

- Active: windows with visible panes, door leaf ajar, porch lamp drawn with three short rays; B also a car in the driveway.
- Inactive: shutters closed (horizontal slats across every window), door shut, no lamp, empty drive. Keep the same line weight and ink. Do not board windows, break anything or grow weeds: an inactive user is away, not condemned.
- At every size: a house-number plate on the sidewalk with a filled disc (active) or an open ring (inactive). It survives when shutters are too small to see.
- Legend, accessible name and table say "active" or "inactive". In forced colours, plate and shutters use `CanvasText`.
- The accent marks focus or selection, never state.

Do not use lit and unlit windows as the only cue: [structures.md](structures.md) draws lit windows as a tone change, which fails as a state signal on its own and inverts by theme.

## How these drawings usually fail

- One house repeated with a different tint, or random variation on every lot. Real rows vary in runs; real tracts vary a few things from a few plans.
- Houses floating on a single ground line with no lot, walk, curb or road.
- Every setback equal in B, or setbacks jittered in A.
- Gaps between rowhouses, or suburban houses touching.
- Trees as identical lollipops at equal spacing, standing in driveways or covering doors. Full-grown maples that hide the row.
- Doors, storeys and cars at different scales. Check a door against the car and a storey against the light pole.
- A curve made by rotating houses until text and hit areas tilt, or a sine wave instead of one gentle arc.
- Lot size encoded by scaling the whole house, which reads as distance or as importance.
- State shown by fading the house out (reads as disabled, and fails contrast) or by colour alone.
- Isometric toy town: pastel blocks, tiny faceless people, floating pins.
- Uniform stroke width, so road, lot line, eave and glazing bar all compete. Use the weights in [structures.md](structures.md).

## Weakest numbers

- A's front and rear yards: read from a small district map.
- B's garage, house footprint, lot depth and bend radius: design. The footprint should yield to `structures-houses.md`.
- Street light spacing and height: one city each, and standards disagree.
- Mature tree sizes come from a Florida extension service and are applied to northern streets.
- Mark counts and the 48 px floor: untested.

## Pages opened

Read in full or in part:

- https://babel.hathitrust.org/cgi/pt?id=umn.31951d03595284l (text-only view, pages scattered between scan 16 and 34; cross-section page rendered in Chrome)
- https://catalog.hathitrust.org/Record/100710825
- https://archive.org/stream/planningprofitab00unitrich/planningprofitab00unitrich_djvu.txt
- https://s-media.nyc.gov/agencies/lpc/lp/2665.pdf (pages 5-14; page 5 map rendered)
- https://data.cityofnewyork.us/resource/64uk-42ks.json and https://data.cityofnewyork.us/resource/inkn-q76z.json
- https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/DCM_Street_Center_Line/FeatureServer/0/query
- https://zr.planning.nyc.gov/article-ii/chapter-3/23-12 and https://zr.planning.nyc.gov/article-ii/chapter-3/23-342
- https://thegreatestgrid.mcny.org/greatest-grid/selling-lots/74 and https://thegreatestgrid.mcny.org/greatest-grid/sidewalks/328 (no dimensions)
- https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811
- https://www.nycgovparks.org/pagefiles/217/NYCP26245-Tree-Planting-Standards-04__6a63c0684bc8e.pdf
- https://ask.ifas.ufl.edu/publication/ST041/pdf and https://ask.ifas.ufl.edu/publication/ST073/pdf
- https://www.westjordan.utah.gov/street-lights/
- https://www.larimer.gov/sites/default/files/uploads/2021/ch15_proposed_revisions_6-10-21.pdf
- https://www.bloomingtonmn.gov/sites/default/files/2021-07/Driveway%20Private%20Handout.pdf
- https://www.chipublib.org/blogs/post/technology-that-changed-chicago-subdivisions/
- https://en.wikipedia.org/wiki/Oblique_projection and https://en.wikipedia.org/wiki/Axonometric_projection
- https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html

Failed or unusable:

- https://nacto.org/publication/urban-street-design-guide/street-design-elements/sidewalks/ (403 to the fetcher; Chrome showed the intro, the dimension sections were collapsed and not read, so no NACTO number is used)
- https://yolocounty.gov/home/showpublisheddocument/40672/636217138487100000 (403)
- https://encinitasca.gov/home/showpublisheddocument/8140/638314156997070000 (403)
- https://www.phoenix.gov/streetssite/Documents/City%20Of%20Phoenix%20Streetlighting%20Layout%20Guidelines%20Jul%202023.pdf (404)
- https://cityofirvine.org/cmis/views/49728b6a-dbef-4e08-93e5-875d0e6ad888%253B1.0 (redirects to the home page)
- https://www.nyc.gov/assets/lpc/downloads/pdf/lp_rhmanual.pdf (over the fetch size limit, so no stoop dimensions)
- London planetree fact sheets at ask.ifas.ufl.edu (ST487, ST48800: redirect loop)

No instructions aimed at an AI were seen in any page.
