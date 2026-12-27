# Nature kit: rock at close and middle range

2026-12-27, revised after review. Question: how should the `nature` kit draw strata with unconformities and columnar basalt, and which other rock subjects were set aside?

Two subjects are chosen. "Design value" means a number picked for drawing with no source; "computed" means arithmetic on a cited number. A small seeded script implements each process rule as written here and checks it against the numbers below; the rules have not been built as pieces, rendered in the runtime or timed.

Both follow the kit's shared contracts: outlines at least about 0.3% of the drawn width, detail chosen by the size shown and tested inside `transform: scale(0.15)`, distance as ink times `1 - 0.6 d`, and runtime work starting from a branch that has materials 25 to 29 and `machine-geom.js`.

## Chosen

### `strata-column`: beds and gaps as a history

A measured column, and only a column: no canyon or hoodoo mode.

**Input.** Units listed with `name`, a thickness (the value drawn), `rock` (a pattern code), `hard` (`cliff`, `ledge` or `slope`) and either:

- `from` and `to` (any monotonic unit), for a history: a later start than the unit below ended is a gap with a computed length; or
- an `age` and an explicit contact below, for a geologic column: `conformable`, `erosion` (surface seen, length not stated) or `gap` with its length.

Reject `from` after `to`, overlaps, a unit with no contact, units out of order and an unknown rock code.

**Process rule**

1. Height is proportional to thickness, never equal slices. A gap is a surface with a label, not a slice of its own.
2. Contacts: thin line for conformable, rough line for erosion, heavier and rougher for a long gap. The kinds are [disconformity, nonconformity, angular unconformity and paraconformity](https://en.wikipedia.org/wiki/Unconformity).
3. Beds: 2 or 3 to a unit (1 in a unit under 120 ft), uneven, seeded (design value). More beds, drawn with joints, read as brickwork.
4. Joints: only in cliff and ledge units, short, not all crossing their bed, spaced 2 to 5 times the bed thickness with jitter (design value). Spacing does grow with bed thickness in sedimentary rock, though not without limit ([Ji 2022](https://publications.polymtl.ca/55425/1/2022_Ji_Relationship_between_fracture_spacing_bed.pdf)).
5. Right edge: each unit ends at its own width by resistance, cliff 100%, ledge 90%, slope running from 66% up to the ledge width at its base (design values). It depends only on that unit, so it is not a canyon profile.
6. Cross-bedded sandstone: sets about [35 ft thick](https://pubs.usgs.gov/imap/i-2688/i-2688_pamphlet.pdf), foresets dipping [mostly 25 to 30 degrees, at most about 34](https://en.wikipedia.org/wiki/Coconino_Sandstone). The pamphlet calls them planar, so draw them straight; easing the foot of each one is a drawing choice, not a sourced shape.
7. Mostly bare paper. Shale and schist may be solid; one face of the column may be shaded.

**Demo data: Grand Canyon.** Ages are [NPS best numeric ages](https://www.nps.gov/articles/000/grcatime-numeric-ages.htm). Thicknesses, profile and contacts are from the [USGS Grand Canyon 30' x 60' map pamphlet, I-2688](https://pubs.usgs.gov/imap/i-2688/i-2688_pamphlet.pdf), eastern-side figures; members are added and midpoints taken, so the drawn value is a choice within the range. Convert at 0.3048 m per ft.

| Unit, top down | Age, Ma | Drawn, ft | Pamphlet range, ft | Profile | Contact below |
|---|---|---|---|---|---|
| Kaibab | 270 | 455 | 350 to 610 | ledge | erosion |
| Toroweap | 275 | 135 | 135 to 385 | ledge | conformable (intertongued) |
| Coconino | 280 | 350 | 150 to 500 | cliff | erosion |
| Hermit | 285 | 260 | 260 to 850 | slope | erosion |
| Supai Group | 290 to 320 | 750 | 730 to 1,100 | ledge | erosion |
| Redwall | 340 | 500 | 480 to 730 | cliff | erosion |
| Temple Butte | 385 | 50 | 50 to 275 | ledge | gap, about 100 million years |
| Muav | 504 | 350 | 350 to 600 | cliff | conformable |
| Bright Angel | 506 | 350 | 350 to 500 | slope | conformable |
| Tapeats | 508 | 200 | 0 to 400 | cliff | gap, the Great Unconformity |
| Vishnu basement | 1,750 | design value | unbedded | cliff | none |

- The Tapeats gap on basement is about 1,240 million years (computed, 1,750 minus 508). Elsewhere it lies on tilted Supergroup beds instead (the pamphlet's eastern and central parts), which is the angular-unconformity variant.
- The pamphlet marks erosion surfaces between Kaibab and Toroweap and between Coconino and Hermit, while NPS calls [deposition from Hermit to Kaibab nearly continuous](https://www.nps.gov/articles/000/grcatime-layered-paleozoic-rock.htm). Both fit a surface with no stated length.
- Surprise Canyon (lenses only) and the members inside Kaibab, Toroweap, Supai and Redwall are left out.

**Lithology patterns.** Redraw as SVG `<pattern>` tiles from the [FGDC lithologic chart, section 37](https://ngmdb.usgs.gov/fgdc_gds/geolsymstd/fgdc-geolsym-sec37.pdf) (opened; these codes and names match): 607 to 609 sandstone (massive, bedded, crossbedded), 616 siltstone, 620 clay shale, 627 limestone, 642 dolostone, 667 gypsum, 705 schist, 717 basaltic flows, 718 granite. US government works carry [no copyright protection](https://www.law.cornell.edu/uscode/text/17/105), and a repackaging of these patterns calls them [public domain and releases its copy as CC0](https://raw.githubusercontent.com/davenquinn/geologic-patterns/master/LICENSE). Patterns are optional and need a key, or readers take them for categories.

**Silhouette.** A tall column with unequal blocks, a stepped right edge, sloping wedges at the soft beds and two or three solid bands. Code draws equal parallel stripes, or closely jointed beds that turn into a brick wall.

**Motion.** Idle: none. Hover or focus a unit: the others dim and a leader gives name, span and thickness. A button replays deposition bottom up, each erosion surface cut before the next unit lands, captioned "not to time" with the real total span.

**Use.** A release or project history where quiet periods show as labelled gaps ("sample data: 10 months, no releases"); a schema history; a real geologic column. Empty state: basement and one gap, "nothing deposited yet". `date-span` cannot hold geologic time and `lane-timeline` is a schedule; this adds magnitude as thickness.

**Build.** SVG with real text labels, like the `structures` kit. Reuse the seeded `random` in `structures/assets/facade.js`. Rock tiles are new (`hatch-patterns-svg` gives six series patterns). Reduced motion: the finished column. Text twin: a table of unit, age or span, thickness, rock and contact. No per-frame cost after layout (estimate).

**Slop risk.** Medium. Refuse to render without named units.

### `basalt-columns`: a causeway of touching columns

The default is the rock itself with no data: a shore of columns for a hero or 404. Values are an option, printed on their columns.

**Process rule**

1. Seeds on a jittered grid, one column spacing apart. Each cell is a weighted (power) Voronoi cell; give each seed a random weight over a range of 0.3 spacing squared (design value, fitted to the width spread below).
2. Move each seed to its cell's centroid and repeat. Stop when 53% of interior cells have six sides (the Devils Postpile share, cited below), or after 10 passes (design value). With the weights the script runs all 10.
3. Widen columns across the field by an angle-preserving stretch of up to 30% either side (design value, fitted). Coarsening is [observed near flow margins](https://pmc.ncbi.nlm.nih.gov/articles/PMC2615021).
4. Extrude each cell; adjacent columns share edges, with no gaps. Heights follow a smooth ground surface, snapped to drum joints, so neighbours step.

**What the mix must match.** From a 3D model of Devils Postpile, [of 940 mapped polygons 53% are hexagons, 27% pentagons and 18% heptagons; widths are 60 plus or minus 16 cm (1 s.d.), interior angles 119 plus or minus 14 degrees, and Voronoi polygons drawn round the centroids reproduce the joints](https://gsa.confex.com/gsa/2019CD/webprogram/Paper329473.html). It is one site, on a basaltic trachyandesite. The [NPS gives 55% hexagons there and a general range of three to seven sides](https://www.nps.gov/subjects/volcanoes/columnar-jointing.htm). A second study found that a [few Voronoi iterations reproduce the irregularity of Japanese columnar joints](https://ar5iv.labs.arxiv.org/html/2105.07318).

**Script result**, 1,031 interior cells: 48.8% six-sided, 25.2% five, 19.4% seven, mean 5.94 sides, angles 119.4 plus or minus 13.7 degrees, width spread 0.21 of the mean. All are within the test tolerances (8 points on shares, 4 degrees on angle spread, 0.08 on width spread; design values). Plain centroidal relaxation fails the width test (0.04 against 0.27), which is why steps 1 and 3 exist. Even with them the spread and the hexagon share sit low in their ranges: a larger weight widens the spread and loses hexagons.

**Time scale.** Spacing is inversely proportional to cooling-front speed, `Pe = v L / D`, with `D = 6.5e-7 m2/s` ([Goehring, Mahadevan and Morris 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC2615021)). Their lava curves are Pe 0.15, 0.3 and 0.5. For 0.6 m columns the front moves 1.4 to 4.7 cm a day (computed), so a 12 m column, about the [tallest at the Giant's Causeway](https://en.wikipedia.org/wiki/Giant%27s_Causeway), takes roughly 0.7 to 2.3 years.

Devils Tower is not a check: it is [phonolite porphyry](https://www.nps.gov/deto/learn/nature/tower-formation.htm), not basalt.

**Silhouette.** A tongue of touching prisms running from a stepped headland down into flat water, polygon tops pale and walls dark. Code draws a regular honeycomb with smooth heights, or separated prisms that read as a bar chart.

**Drawing.** Few face dashes. The runtime's outline pass will not rule between touching columns of similar depth, so tops and vertical edges need drawn ink lines (material 11). Geometry makes the faces; rock is material 37.

**Motion.** Idle: none in the rock; water strokes follow the kit's water contract if drawn. Entrance: a crack front descends, captioned with the time above. Hover or focus applies only to value columns.

**Use.** Hero, 404, section break: say plainly it is decoration. Option: up to 40 named values as the heights of chosen columns, each printed, in orthographic view. Heights compare badly there (front rows hide back ones), so `bar-list` stays the tool for comparison.

**Build.** WebGL runtime with `prism` from `machine-geom.js`; the Voronoi helper is new. About 200 columns in the hero. Static mesh; script time under 1 ms a frame (estimate, not measured). Reduced motion: the finished shore. Text twin: a sentence, or the list of names and values.

**Slop risk.** Medium: a game-board look if the columns are regular.

**Checks for the piece**: side shares within 8 points over at least 200 interior cells, mean sides 5.8 to 6.1 (design tolerance), angle and width spread as above, more than 40 values (design limit) or a negative value throws.

## Not chosen

### `geode-section`

Reserve. Cumulative amounts as inward bands, but `quota-meter` or `line-chart` reads better. If revived: band area proportional to value, about 6 bands at thumbnail size with alternating blank and two densities, and true quartz angles (normals 38.21, 85.76 and 46.27 degrees, computed from [a = 4.9135, c = 5.4050](https://handbookofmineralogy.org/pdfs/quartz.pdf)). Adjacent [pyritohedron](https://handbookofmineralogy.org/pdfs/pyrite.pdf) face normals are 53.13 and 66.42 degrees apart; 126.87 is the interior angle.

### `ammonite-section`

Cut: `changelog` exists, and on a logarithmic spiral a chamber's size says more about its position than its datum. If revived, show order only, with durations as text, on [Raup's parameters](https://pmc.ncbi.nlm.nih.gov/articles/PMC4404009).

### `rock-outcrop`

Cut: block size and rounding are two weak scales, and flat stacked cuts draw a masonry wall. If revived as a data-free boulder hero: tilted joint sets, unequal gaps, faces retreating by the weathering depth with a larger corner radius; natural fragments [average 6 faces and 8 vertices](https://pmc.ncbi.nlm.nih.gov/articles/PMC7414180).

### `rock-arch`

Cut: decoration only. The proposed grid erosion passes weight only downward, so it is unlikely to reproduce arch action; use a hand-set outline. The mechanism is [stress-controlled erosion](https://web.natur.cuni.cz/uhigug/masin/download/Bruthans_et_al-NatureGeosci2014-pp.pdf).

### Smaller cuts

Hoodoo and canyon modes (they triple the work of the column), drill core (a narrow view of the same list), scree and cross-bedding as separate pieces, crystal cluster, fossil gallery, mud-crack treemap.

## Shared parts wanted

- Seeded `random` and uneven splitting of a length (`structures/assets/facade.js`, `row` in `machine-geom.js`).
- Weighted Voronoi by half-plane clipping.
- Lithology `<pattern>` tiles, also useful to the cave plates.
- Rock material 37.

## Refinements to existing pieces

None required. Demos of `icicle`, `date-span`, `lane-timeline` and `hatch-patterns-svg` were opened in paper. The column's README should point to `date-span` for uncertain dates and `lane-timeline` for schedules.

## Overlap

`scifi-worlds.md` (lunar lava tube section) also wants strata strokes and seeded rock. No natural-motion file had appeared. No field or `strip-map` piece is re-proposed; stalactites and cave sections belong to the caves file.

## Pages opened

Cited above and opened in a headless browser, or as PDF text:

- NPS: the Grand Canyon numeric ages, layered rocks and geologic formations pages; the columnar jointing page; the Devils Tower formation page
- USGS I-2688 pamphlet (PDF, loads by plain request); FGDC section 37 (PDF, loads in a headless browser session from the download page, 403 to curl)
- GSA abstract 329473 (Devils Postpile); Goehring et al. 2009 on PMC; Akiba et al. on ar5iv
- Cornell Legal Information Institute, 17 U.S.C. 105; the geologic-patterns LICENSE
- Wikipedia: Unconformity, Coconino Sandstone, Giant's Causeway
- Ji 2022 (PDF); Handbook of Mineralogy quartz and pyrite (PDF); Bruthans et al. 2014 preprint (PDF); PMC4404009; PMC7414180

Also opened while surveying, with nothing above resting on them: Wikipedia articles on Grand Canyon geology, bedding, cross-bedding, scree, weathering, exfoliation joints, tors, arches, geodes, crystals and ammonoids; NPS geodiversity pages; Goehring's starch experiments and MSc report; Jagla and Rojo's fragmentation model; lead photographs from those articles.

Failed: the USGS copyright page and Arches geology page (403), the escholarship copy of the Devils Postpile paper (403 to curl and a headless browser), a DTIC granite report (403), MDPI (403), the Nature and Scientific American arch articles (503, 403), an NPS Coconino page (404) and the NPS "missing time" article (empty or 500).

No page contained instructions aimed at the researcher.
