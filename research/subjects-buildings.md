# Subjects: buildings the skyline lacks

Researched 2026-12-27. Question: which building types should join the `structures` kit, and what proportions and motion does a builder need to draw each one without guessing?

Nothing was prototyped or timed. Drawings were looked at in Chrome; no code or art was copied. Every number is tagged **sourced** (a linked page says it), **computed** (arithmetic on sourced numbers), **estimated from** a named drawing or photo (read by eye; expect 10-15% error) or **design** (a starting value with no source). Engraving rules already set in [structures.md](structures.md) (line weight follows depth, one sun, shade under lintels, one accent) apply to every subject and are not repeated. Mechanical subjects in [machines.md](machines.md) are not re-proposed.

Eight subjects, ranked by how convincing and useful each can be. Seven differ in silhouette and in what moves: a tapered shaft with a turning light, sails, a rotating hemisphere, stacked square eaves, a glass barrel, stacked gables, a twin-tower stone screen, a long concrete grid.

## Shared decisions

- Renderer: things that turn or are round go on the runtime ([`creature-base.js`](../plugin/skills/creatures/assets/creature-base.js)); front-on flat architecture goes in SVG beside [`facade.js`](../plugin/skills/structures/assets/facade.js). `facade.js` is a palazzo grammar (quoins, pediments, sashes), so the two SVG subjects need their own grammar module that reuses `split`, `hatch` and the mark/stage model.
- What exists in [`creature-geom.js`](../plugin/skills/creatures/assets/creature-geom.js): `loft` (elliptical rings along a path), `tube`, `blob`, `paint`, `append`, `shear`, `vane`, `plate`, `mark`. A `loft` up a vertical path with varying radius is a lathe; with `segments: 8` it is an octagonal prism and with `segments: 4` a square one (turn `up` by 45 degrees so faces are square to the axis). Missing: an oriented box, a flat quad sheet (roof slope, sail cloth, glass), a cross-section swept along a line (barrel vault), and a helical stripe written into the surface coordinates.
- The runtime calls `build()` every frame. Build a building's static mesh once, then `append` it and add only the moving parts (inference from reading the file; measure it).
- Materials 25-39 are free. Buildings need at least: coursed masonry, shingles/boards, glazing. Do not allocate numbers here; give the synthesis one list.
- Flat ground, no `scroll`. The sun elevation is fixed in the runtime (see structures.md, refinement 1).

## Subjects

### 1. `lighthouse`

Kit `structures`. WebGL: the silhouette is a lathe, the spiral stripe and lantern only read with a turn.

- Use: 404 ("off the chart"), search-in-progress or status header where the beam sweeps while a job runs.
- Reference: HABS NC-357 measured drawings of Cape Hatteras: [north elevation, bottom half](https://commons.wikimedia.org/wiki/File:Cape_Hatteras_Lighthouse,_Point_of_Cape_Hatteras,_access_road_from_Route_12,_Buxton,_Dare_County,_NC_HABS_NC,28-BUXT,1-_(sheet_3_of_13).png), [top half](https://commons.wikimedia.org/wiki/File:Cape_Hatteras_Lighthouse,_Point_of_Cape_Hatteras,_access_road_from_Route_12,_Buxton,_Dare_County,_NC_HABS_NC,28-BUXT,1-_(sheet_4_of_13).png); dimensions from [NPS construction FAQ](https://www.nps.gov/caha/learn/historyculture/constructionandmaintenancefaqs.htm).

| Part | Value | Tag |
|---|---|---|
| Ground to tip of lightning rod | 198.49 ft = 60.5 m | sourced, converted |
| Octagonal base, across at bottom / top | 37 ft 5 in / 32 ft 6 in = 11.4 / 9.9 m | sourced |
| Shaft diameter at bottom / under gallery brackets | 9.89 / 5.23 m (taper about 3 degrees a side) | sourced / computed |
| Column height | 147 ft 4 in = 44.9 m | sourced |
| Lower gallery deck diameter | 29 ft 10 in = 9.1 m | sourced |
| Height : base width | 5.3 : 1 | computed |
| Windows | 1.96 x 0.72 m; same side 12.2 m apart; 3 on one side, 4 on the other, staggered | sourced |
| Stripes | 2 black, each rotating 1.5 turns (pitch about 29.9 m) | sourced / computed |
| Lantern drum diameter | about 3.8 m | estimated from HABS sheet 4 |

- Build order: (1) stepped octagonal granite base with alternating long/short quoins and a pedimented door; (2) tapered shaft (`loft`); (3) flaring bracket ring, about 16 curved brackets (estimated from sheet 4), deck and rail; (4) watch-room drum, second small rail; (5) lantern glazing with vertical astragals, faceted conical roof, ball and rod; (6) stripes painted as a helix into the shaft's coordinates; (7) lens and beam inside the lantern.
- Motion, idle: the beam turns once per 7.5 s. The real characteristic is a [1 s flash and 6.5 s eclipse](https://en.wikipedia.org/wiki/Cape_Hatteras_Lighthouse) (sourced); one rotating beam at 8 rpm gives that period (design). Show the beam as a wedge of *unprinted* paper with two ruled edges across a lightly ruled sky, visible only while it swings past; no glow.
- Hover/focus: cut a quarter out of the shaft to show the spiral stair (stair bore 11 ft 6 in = 3.5 m, no taper, sourced) with a dot climbing it; 257 steps on the [specification list](https://en.wikipedia.org/wiki/Cape_Hatteras_Lighthouse) (the same page also says 268).
- Engraving: brick shaft gets horizontal courses following the cylinder, closer on the shade side; black stripes use a material that stays black in every theme (number 8); granite base shows block joints of varied length; lantern glass is bare paper with one diagonal reflection stroke per pane, highlight band a third in from the sun edge. Accent: the lens. Reduced motion: beam held pointing three-quarters toward the viewer.
- Failure modes: a candy-cane stick with red and white rings (cure: helix, two stripes, 1.5 turns, black); a shaft with no taper or too fat (cure: 5.3:1); a yellow cartoon beam cone (cure: paper wedge); a lantern as a plain box (cure: faceted glazing, two galleries); evenly ringed windows (cure: staggered, two sides).
- Shared parts: rail with posts, glazing with astragals, stair helix, coursed masonry, beam wedge (also searchlights on ships).

### 2. `windmill`

Kit `structures`. WebGL: the sails stand off the cap on a tilted shaft, which a flat drawing loses.

- Use: loading or "processing" state; progress shown as sacks filled; hero for a mill-like pipeline.
- Reference: HAER NY-125, Gardiner's Island smock mill (1795): [elevations](https://commons.wikimedia.org/wiki/File:Gardiner%27s_Island_Windmill,_Napeague,_Suffolk_County,_NY_HAER_NY,52-GARDI,1-_(sheet_3_of_5).png), [section with gearing](https://commons.wikimedia.org/wiki/File:Gardiner%27s_Island_Windmill,_Napeague,_Suffolk_County,_NY_HAER_NY,52-GARDI,1-_(sheet_4_of_5).png). This is the best drawing set in this file.

| Part | Value | Tag |
|---|---|---|
| Ground to cap top | 30 ft 9 in = 9.37 m | sourced (dimensioned on sheet 3) |
| Body to curb / cap | 21 ft 8 in = 6.60 m / 9 ft 1 in = 2.77 m | sourced (sheet 3) |
| Sail arm, hub to tip | 21 ft 4 in = 6.50 m | sourced (sheet 3) |
| Windshaft tilt | about 4.5 degrees | sourced (sheet 3 angle mark) |
| Floors above first: second / third / curb | +2.40 / +2.26 / +1.68 m | sourced (sheet 4) |
| Body width at ground / at curb | 5.8 / 4.5 m, eight-sided | estimated from sheet 3 |
| Hub above ground | about 7.7 m | estimated from sheet 3 |
| Sail lattice | starts about 35% of the radius out, 1.8 m wide, one side of the arm wider | estimated from sheet 3 |
| Body height : sail radius | about 1 : 1 (6.60 : 6.50) | computed |
| Brake wheel / wallower diameter | 2.3 / 0.9 m, ratio about 2.5 | estimated from sheet 4 |

- Build order: (1) eight-sided battered smock (`loft`, 8 segments) on stone pads; (2) boat-shaped cap with sloped gable ends (not a cone); (3) windshaft and poll head; (4) four arms, each an open ladder of bars; (5) two shuttered windows per face side, vane on a rod; (6) shingle courses.
- Motion, idle: sails turn at 12.5-15 rpm, the working range a miller gives for [Mostert's Mill](https://mostertsmill.co.za/sails/) (sourced, a different mill). 4 arms x 0.25 rev/s = 1 pattern a second, far from aliasing (computed). Tip speed 10.2 m/s at 15 rpm (computed). Sail spin direction: **design** (anticlockwise seen from the front); no source opened.
- Hover/focus: cutaway per sheet 4: brake wheel on the windshaft drives the wallower on the upright shaft, great spur wheel below turns the stones, governor and bolter on the ground floor. Tooth meshes obey the ratio, so the upright shaft turns about 2.5 times the sails (computed). Also allowed: the cap luffs a few degrees and the sails follow.
- Engraving: shingles as short horizontal courses with broken vertical joints, following each of the eight faces; sail bars as single firm lines with sky through them; cloth, if set, as sagging hatching. Accent: the weathercock. Reduced motion: arms at an X, one cloth half reefed.
- Failure modes: a Dutch postcard with tulips; four solid paddle blades (cure: open lattice); sails that clear the ground by a storey (real tips pass near head height); hub at the cone's apex (cure: hub on the cap's front face, on a tilted shaft); a round tower when the plan is octagonal.
- Shared parts: gear wheel with teeth, shaft, shingle courses, shuttered window, weathervane, lattice.

### 3. `observatory-dome`

Kit `structures`. WebGL: rotation in azimuth and an opening slit are the subject.

- Use: status page (slit open = online), "searching" or long-job state, science-docs hero.
- Reference: [US 2,996,844, shutter construction for observatory domes](https://patents.google.com/patent/US2996844) (figures show ribbed gores and the slit framing over the apex); [Caltech on the Hale dome](https://sites.astro.caltech.edu/palomar/about/telescopes/hale.html); [Kottamia 74-inch dome](https://arxiv.org/pdf/1402.2926).

| Part | Value | Tag |
|---|---|---|
| Hale: dome height x diameter | 41 x 42 m | sourced |
| Kottamia: dome diameter / slit width | 18 m / 5 m, slit runs 2.5 m past zenith | sourced |
| Slit : diameter | 0.28 : 1 | computed |
| Height : diameter including drum (Hale) | about 1 : 1 | computed |
| Drum / hemisphere split | drum 0.55, dome 0.5 of the diameter | design (hemisphere radius is half; the drum takes the rest) |

- Build order: (1) drum with plinth, door and a ring of small windows; (2) rail and gallery at the drum top; (3) hemisphere (`loft` of shrinking circles) minus the slit; (4) two shutter leaves or an up-and-over door on two arched rails; (5) gore seams; (6) telescope seen in the slit: open-truss tube on a fork or horseshoe mount ([Hale uses a horseshoe and a Serrurier truss](https://en.wikipedia.org/wiki/Hale_Telescope)).
- Motion, idle: slow azimuth turn in short slews with pauses. Real rates: Hale [one turn in about 4 min](https://sites.astro.caltech.edu/palomar/about/telescopes/hale.html) = 1.5 degrees/s; Kottamia one turn in 6 min = 1 degree/s (sourced, computed). Use 1.5 degrees/s at true speed.
- Hover/focus: shutters open. Kottamia's move at [1.5 m/min](https://arxiv.org/pdf/1402.2926), so 90 degrees plus 2.5 m of a 9 m radius dome takes about 11 min (computed); play in 4 s and say so in the caption. The telescope then raises to the slit.
- Engraving: metal along gore meridians, hatch density by the dome's turn from the sun, a narrow bare highlight down one side; slit interior near-black with the truss in paper lines; drum in coursed masonry or vertical panels. Accent: one red-light dot at the door (status). Reduced motion: slit open, telescope at 50 degrees elevation, dome turned 30 degrees off the viewer.
- Failure modes: a cartoon igloo with a stick telescope poking out (cure: tube stays inside the dome); a slit that is a painted stripe (cure: it has thickness, rails and darkness); a smooth plastic ball (cure: gore seams and a skirt at the rail); stars twinkling around it (leave the sky ruled or bare).
- Shared parts: hemisphere with gores (rocket domes, planetarium, gas tank), gallery rail, truss tube.

### 4. `pagoda`

Kit `structures`. WebGL: square tiered eaves read by their corners turning, and the sway is three-dimensional.

- Use: stacked-layer progress (five stories = five stages), resilience or uptime status, quiet docs hero.
- Reference: Horyu-ji five-story pagoda, plan and section with dimensions in [a WCEE paper on its seismic response](https://www.iitk.ac.in/nicee/wcee/article/1229.pdf) (Figure 2); [Cultural Heritage Online](https://online.bunka.go.jp/index.php/heritages/detail/195340); [JAANUS on the centre pillar](https://projects.mcah.columbia.edu/jaanus/node/1294).

| Part | Value | Tag |
|---|---|---|
| Podium top to finial tip | 32.55 m | sourced (WCEE) |
| Finial (sorin) : total height | 1 : 3.4, so about 9.6 m | sourced / computed |
| First-story body width | 6.42 m (21.18 shaku) | sourced (Cultural Heritage Online) |
| Lower extra roof (mokoshi) width | 10.85 m | sourced (WCEE Figure 2) |
| Fifth body / fifth eave width | 3.14 / 9.69 m | sourced (Figure 2) |
| Second eave width | 14.27 m over a 5.66 m body | sourced (Figure 2) |
| Eave : body | 2.2 first story, 3.0 fifth | sourced; 3.09 computed for the fifth |
| Top body : bottom body | 0.5 | sourced (both) |
| Story boundaries above podium | about 5.3, 9.5, 13.5, 17.3, 22.3 m | estimated from Figure 2 |
| Centre pillar | 31.5 m; diameter 0.78 m base, 0.65 m middle, 0.24 m in the finial | sourced (JAANUS) |

The WCEE paper's text also gives 5.45 m and 3.64 m for body widths, which disagrees with its own figure and ratios. Use the figure.

- Build order: (1) two-step stone podium with stairs on each side; (2) five bodies, three bays square, shrinking; (3) five hipped tile roofs with a shallow pitch and slightly lifted corners; (4) the mokoshi lean-to under the first roof; (5) bracket blocks and square rafters under each eave; (6) finial: post, nine rings, flame plate, jewel.
- Motion, idle: none but a wind bell at a corner moving a few degrees. Hover/focus: an earthquake pulse. Each story is [structurally independent and the centre pillar carries only the finial](https://www.iitk.ac.in/nicee/wcee/article/1229.pdf); the stories move as a "snake dance", alternating, while the pillar stays nearly straight. First natural period 1.11 s (measured by microtremor), second 0.42 s (sourced). Exaggerate the amplitude about 10x, damp out in 4 s (design), and say so. A cutaway shows the pillar on its base stone.
- Engraving: roof tiles as ridges running down the slope (the single cue that separates it from a stack of triangles), deep shadow under every eave in cross-hatch, plaster panels bare, timber posts with grain along their length. Accent: the finial's jewel. Reduced motion: still, pillar ghosted through the body.
- Failure modes: a red Chinese-restaurant icon with hooked corners (cure: shallow Asuka roofs, corners barely lifted); eaves too short (they are more than twice the body); equal tiers (cure: the sourced taper); finial as a toothpick (it is nearly a third of the height); whole tower bending like a reed (cure: stories slide against each other).
- Shared parts: hip roof, rafter ends, tile ridges, finial rings.

### 5. `palm-house`

Kit `structures`. WebGL: curved iron ribs and glass read only in three-quarter view with a turn.

- Use: docs or portfolio hero for something cultivated; a status board where each rib bay is a zone with its vents open or shut.
- Reference: Kew Palm House (Turner and Burton, 1848). [Grace's Guide, reprinting the contemporary account](https://www.gracesguide.co.uk/Palm_House,_Kew_Gardens); [listing entry](https://britishlistedbuildings.co.uk/101262670-the-palm-house-kew-ward). No dimensioned drawing was reached.

| Part | Value | Tag |
|---|---|---|
| Total length | 362 ft 6 in = 110.5 m | sourced |
| Centre: length x width x height | 41.9 x 30.5 x 19.2 m, plus a 1.8 m lantern | sourced, converted |
| Each wing: length x width x height | 34.3 x 15.2 x 8.2 m | sourced |
| Main rib spacing | 12 ft 6 in = 3.81 m, ribs of 9 in deck-beam iron | sourced |
| Bays | 11 centre, 9 each wing | computed |
| Height : length | about 1 : 5.3 (with lantern) | computed |
| Glazing bar spacing | about 0.25 m, 4 panes between ribs at thumbnail size | design (pane size not published in what was opened) |

- Profile (inference from the figures and the listing's "double curved roof" over nave and aisles): the centre is a quarter-curve aisle up to wing height, a short upright gallery wall, then a curved nave about as wide as a wing, then the lantern. Wings are one curved vault. All ends are apsidal (sourced, listing), so they are half-domes.
- Build order: (1) stone plinth; (2) two wing vaults, then the taller centre (swept profile, apsed ends); (3) ribs; (4) lantern ridges; (5) central doorways with small glass barrel porches on both long sides; (6) palm crowns inside, seen through the glass (`vane` leaves).
- Motion, idle: palm crowns stir slightly. Hover/focus: the roof sashes and lantern vents open together ("windows and ventilators open and close together by simple machinery", Grace's). Travel 0.3 m in 3 s (design).
- Engraving: glass is mostly bare paper with fine bars that close up toward the silhouette, which gives the curve with no shading; one broad highlight band along each vault's sun shoulder where bars are dropped; ribs a weight heavier than bars; interior foliage in `--ink-3`. Accent: the open vents. Reduced motion: vents half open.
- Failure modes: a plain half-cylinder greenhouse (cure: the two-step centre section and apses); a wireframe mesh of equal lines (cure: two weights and the highlight gap); tinted glass fill; moire at thumbnail (cure: drop every other bar below a size).
- Shared parts: glazing grid on a curved surface (train sheds, cockpits, airship gondolas), rib vault, foliage.

### 6. `stave-church`

Kit `structures`. WebGL: stacked crossing gables need a turn; the section below doubles as the cutaway.

- Use: heritage or craft hero; 404; "layers" explainer (each roof is a level).
- Reference: Borgund, a measured cross-section with a scale bar in alen: [RADT286, "Giennemsnit efter CD"](https://commons.wikimedia.org/wiki/File:Borgund_stavkyrkje_1_-_RADT286_01_0128.jpg) (Riksantikvaren); the same Commons search also holds its plan and elevations. Structure from [Store norske leksikon](https://snl.no/Borgund_stavkirke) and [Wikipedia](https://en.wikipedia.org/wiki/Borgund_Stave_Church).

Scale: 1 alen = [0.6275 m](https://en.wikipedia.org/wiki/Norwegian_units_of_measurement) (sourced; 627.48 mm from 1824, 627.5 from 1683; that this sheet uses it is an inference).

| Part | Value | Tag |
|---|---|---|
| Ground to top of spire / rod | 18.3 / 18.8 m | estimated from RADT286 |
| Width over the outer gallery | 10.8 m | estimated from RADT286 |
| Height : width | 1.7 : 1 | computed |
| Nave walls apart | 6.2 m | estimated from RADT286 |
| Central staves, spacing across / height | 3.8 / 6.9 m | estimated from RADT286 |
| Main nave ridge / next gable up | 10.2 / 12.5 m | estimated from RADT286 |
| Central staves | 14, round | sourced (snl) |
| Roof surfaces stacked, counting the spire | seven | sourced (snl) |
| Nave area | just over 40 m2 (checks the 6.2 m width) | sourced |

- Build order: (1) stone sill and the outer gallery (svalgang) with its small arcade; (2) aisle roofs; (3) the raised nave roof; (4) the turret straddling the ridge, two-step spire; (5) chancel and round apse with its own turret (east end); (6) porches with gables; (7) four dragon heads on the upper gable ridges, crosses on the lower, ridge crests; (8) shingles.
- Motion, idle: none; the spire vane turns a few degrees. Hover/focus: split on the section plane to show staves, St Andrew's crosses, curved knee braces and the scissor roof trusses (all sourced, Wikipedia).
- Engraving: tarred timber is dark: close hatching, lifting only on sun-side planes; shingles as rows of small pointed arcs with seeded irregularity (the material that sells it); wall staves as vertical boards with tongue joints; dragons as silhouettes with one cut line, never faces. Accent: the vane. Reduced motion: three-quarter view from the south-west, whole.
- Failure modes: a haunted-house clip art; a single steep triangle (cure: the stepped tiers); oversized Viking dragons (they are small); smooth roofs; symmetrical front and back (the east end has the apse).
- Shared parts: shingled gable roof, scissor truss (bridges researcher may share), arcade.

### 7. `cathedral-front`

Kit `structures`. SVG: the west front is designed to be read flat, and at 0.5 px the tracery beats anything the runtime draws.

- Use: long-form or archive header; a build-up progress bar (portals, gallery, rose, towers); 404 with one tower unbuilt.
- Reference: Notre-Dame de Paris. Dimensions from [Friends of Notre-Dame](https://www.friendsofnotredamedeparis.org/cathedral/architecture/layout/); bands read from a [front-on photograph](https://commons.wikimedia.org/wiki/File:Notre-Dame_de_Paris_2013-07-24.jpg) (not a drawing; no dimensioned elevation was reached, and the photo's upward view makes band fractions approximate).

| Part | Value | Tag |
|---|---|---|
| Width / front without towers / towers | 43.5 / 45 / 69 m | sourced |
| Width : height | 0.63 : 1 | computed |
| West rose diameter | 9.7 m (0.22 of width) | sourced / computed |
| Portals zone | 0 to 0.25 of tower height | estimated from photo |
| Gallery of kings (28 statues) | 0.25 to 0.32 | estimated; count [sourced](https://en.wikipedia.org/wiki/Notre-Dame_de_Paris) |
| Balustrade | 0.32 to 0.35 | estimated from photo |
| Rose storey | 0.35 to 0.54, rose centre at 0.41 | estimated from photo |
| Open colonnade gallery | 0.54 to 0.69 | estimated from photo |
| Belfries | 0.70 to 1.0, two tall lancets a face | estimated from photo |
| Portal widths, left / centre / right | 0.23 / 0.27 / 0.21 of front width | estimated from photo |
| Towers | left (north) visibly wider than right | estimated from photo |

- Build order (also the draw-on order): ground; four buttresses dividing three bays; storey strings; portals with nested archivolts (5 concentric lines) and tympanum registers; kings as 28 niches, each figure 3 strokes with varied head tilt; rose and side lancet pairs under relieving arches; colonnade tracery; towers, belfry louvres, parapet, pinnacles.
- Motion, idle: none. Draw-on once, about 5 s (design). Hover/focus: a part takes the accent and its name in the key, as `elevation-plate` does.
- Engraving: ashlar joints only on the buttresses, sparse; openings cross-hatched near-black, deeper at the top; archivolts alternate heavy and light; louvres horizontal. Accent: the rose's glass ring. Reduced motion: finished plate.
- Failure modes: perfect mirror symmetry (cure: unequal towers and portals); spires on the towers (they are flat-topped); a rose as a wheel of equal spokes (cure: two rings of petals with cusps); portals as single arches.
- Shared parts: pointed arch, rose/radial tracery, arcade, statue niche.

### 8. `slab-block`

Kit `structures`. SVG elevation with a section cutaway: the point is a grid and the interlock inside it, both orthographic.

- Use: the status or seat board (each flat one record, cf. `facade-board` in structures.md, which this can host); docs on modular architecture.
- Reference: Unite d'Habitation, Marseille. [Fondation Le Corbusier](https://www.fondationlecorbusier.fr/en/?p=15892); [ArchEyes](https://archeyes.com/?p=37700); [Modulor](https://en.wikipedia.org/wiki/Modulor). No dimensioned drawing was reached.

| Part | Value | Tag |
|---|---|---|
| Length x depth x height | 137 x 24 x 56 m (Fondation says 135 long) | sourced |
| Length : height | 2.45 : 1 | computed |
| Levels | 18, about 3.1 m average | sourced / computed |
| Cross-wall spacing (one flat) | 3.66 m, about 37 cells along | sourced / computed |
| Ceiling, Modulor raised-arm height | 2.26 m; double-height living room about 4.8 m | sourced / design |
| Internal streets | every third floor; flats are two-storey and interlock in pairs round them | sourced |
| Pilotis height | about 7 m, legs tapering downward | design |
| Shop floors | levels 7 and 8 | sourced (Fondation) |

- Build order: ground; tapered pilotis (wider at top); deep slab above them; the cell grid with loggias, each with a brise-soleil shelf; the two-storey shop band with close vertical louvres; end wall nearly blank; roof: parapet, ventilation funnels, pool, running track, gym vault (roof items [sourced](https://en.wikipedia.org/wiki/Unit%C3%A9_d%27habitation)).
- Motion, idle: none. Hover/focus: cut the end off to show the section: two L-shaped duplexes hugging one corridor over three floors, the lower unit entering and going down, the upper entering and going up (the interlock is sourced; which goes which way is design). Selecting a flat fills its L in both views.
- Engraving: board-marked concrete as short parallel strokes whose direction changes panel by panel; loggia reveals shaded top and sun side; loggia side walls take one of three hatch densities in place of the real paint colours. Accent: the selected flat. Reduced motion: section open on one flat.
- Failure modes: a spreadsheet of identical squares (cure: two-storey cells, shop band, blind strips, seeded loggia contents); stilts as thin poles (cure: thick tapered piers); flat roof with nothing on it.
- Shared parts: cell grid with per-cell state, section poche, pilotis.

## Left out

Stilt house, machiya, mosque with minaret, water tower and grain elevator were not researched. A machiya would repeat the SVG grid of subject 8 at house scale, and a water tower or elevator is a lathe like subjects 1 and 3 with less to move (design judgement).

Build first: 1, 2 and 3. They need only the lathe-by-loft, a box, a rail and a gear, and each has a working motion.

## Shared parts for synthesis

| Part | Used by |
|---|---|
| Lathe/prism helper over `loft` | 1, 2, 3 |
| Box and flat sheet primitives | all WebGL subjects |
| Profile swept along a line, apsed ends | 5, 6 (apse) |
| Rail with posts | 1, 3 |
| Glazing bars on a surface | 1, 5 |
| Coursed masonry / shingles / tile ridges materials | 1, 2, 4, 6 |
| Gear wheel and shaft | 2 (and vehicles, machines) |
| Truss and lattice bars | 2, 3, 6, `crane-progress` |
| Cutaway on hover | 1, 2, 4, 6, 8 |
| Pointed arch, radial tracery (SVG) | 7 |

## Pages opened

Rendered in Chrome: Commons file views of HABS NC,28-BUXT,1- sheets 3 and 4; HAER NY,52-GARDI,1- sheets 3 and 4; Borgund RADT286 section; the Notre-Dame 2013-07-24 photograph; Commons media searches (Gardiner's Island windmill, Borgund drawings, Horyu-ji pagoda, and several that returned nothing); [Google Patents US 2996844](https://patents.google.com/patent/US2996844) with its first figure; [Wikipedia, Borgund](https://en.wikipedia.org/wiki/Borgund_Stave_Church); [Chinese Wikipedia, Yingxian pagoda](https://zh.wikipedia.org/wiki/%E6%87%89%E7%B8%A3%E6%9C%A8%E5%A1%94) (not used: Horyu-ji had the better data).

Read as text (fetched): the NPS FAQ; Caltech Hale page; Wikipedia (Cape Hatteras Light, Hale Telescope, Palm House, Notre-Dame, Unite d'habitation, Modulor, Fogong pagoda); arXiv 1402.2926; Grace's Guide; British Listed Buildings; snl.no; JAANUS; Cultural Heritage Online; MLIT pagoda page; WCEE 1229 and 13_54; Friends of Notre-Dame; ArchEyes; Fondation Le Corbusier; Mostert's Mill. Wikipedia, Norwegian units of measurement (fetched).

Failed or unreadable: EPFL thesis PDF (405); Nabunken report page (429); wcee.nicee.org 13_1223 (403); Cite de l'Architecture leaflet (image-only PDF). Wikimedia's search API rate-limited several queries. No drawing was found on Commons for Palm House, the cathedral front, Unite, or a pagoda.

Instructions found in page content: none seen. No cookie banner was accepted.
