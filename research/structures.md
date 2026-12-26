# Structures: buildings and cityscapes as engraved plates

Researched 2026-12-26. Question: what should a new `structures` kit contain (buildings, skylines, streets, construction, bridges), drawn as engraved plates, live, themed only from tokens, for people building dashboards, docs, reports, portfolios and apps?

Nothing was prototyped or timed. No code or art was copied. Numbers are tagged **sourced** (a linked page says it), **computed** (arithmetic on sourced numbers), **estimated from** a named drawing or chart (read by eye, expect 10-15% error) or **design** (my starting value, no source). Frame costs and element counts are inferences.

## The visual tradition: depth from line alone

Looked at in Chrome.

- [Piranesi-family Pantheon interior](https://commons.wikimedia.org/wiki/File:Piranesi-17004.jpg) (lettered "Francesco Piranesi"). Line direction follows each surface: fine concentric rings round the oculus, vertical strokes down the column flutes, one side of each shaft darker. The sunlight is a hard-edged pale wedge across the dome, a tone change with no outline. Each coffer is nested squares with a different tone per reveal. Near columns have black darks and white lights; the far colonnade is mid grey. The sky in the oculus is a few pale horizontal strokes, the lightest thing on the plate. Tiny figures give the scale.
- [Piranesi, bird's-eye Colosseum](https://commons.wikimedia.org/wiki/File:Veduta_dell%27Anfiteatro_Flavio_detto_il_Colosseo,_from-_%27Vedute_di_Roma%27_(Views_of_Rome)_MET_DP104275.jpg). Arch openings are near-black, lit masonry is open, the arena floor is almost bare paper and pulls the eye. Lettered parts are explained in two corner cartouches: a text twin drawn into the plate.
- [Letarouilly, elevation of the Palazzo Muti Papazzurri](https://commons.wikimedia.org/wiki/File:Edifices_de_Rome_moderne_1944_(142371814).jpg). Outline only, no tone at all, and it still reads as deep: a window surround is two to four close parallel lines, cornices are stacks of rules with a row of dentils, quoins alternate long and short. Triangular and segmental pediments alternate along a floor and swap on the floor above. It carries a scale bar, dimension lines and a title.
- [Sanborn sheet, Hazleton PA, 1905](https://commons.wikimedia.org/wiki/File:Sanborn_Fire_Insurance_Map_from_Hazleton,_Luzerne_County,_Pennsylvania._LOC_sanborn07714_005-10.jpg). Flat footprints in a few colour washes with letter codes, on a ruled lot grid with street names, a compass rose and a scale. Mostly empty paper. I did not confirm what each colour means.
- [HAER cut-away axonometric, Titan missile complex](https://commons.wikimedia.org/wiki/File:Cutaway_Axonometric,_Control_Center_Section,_and_Missile_Silo_Section_-_Titan_One_Missile_Complex_2A,_.3_miles_west_of_129_Road_and_1.5_miles_north_of_County_Line_Road,_HAER_CO-89_(sheet_3_of_3).png). The modern measured-drawing version: earth is stipple and hatch, cut walls are pale bands, rooms are white and named, leader lines run to a label column, two scale bars.
- [Watabou's city generator](https://watabou.github.io/city-generator/). Procedural but not Lego: footprints are all different, the wall and keep are far heavier than the houses, labels curve along districts.
- [mr.doob's WebGL city](https://mrdoob.com/lab/javascript/webgl/city/01/). The failure to avoid: boxes with identical window stripes, flat caps, no base or crown, depth from fog alone.

Line weight: [Life of an Architect](https://www.lifeofanarchitect.com/architectural-graphics-101-line-weight/) drafts with five (profile, heavy, medium, light, hatching) and ties weight to the depth gap behind an edge: a casing 3/4 in. proud of a wall gets a light line, an opening with space beyond gets a medium one, the room perimeter gets heavy.

Kit rules that follow:

1. Weight = gap behind the edge. Ground line heaviest, building silhouette next, openings, then detail. In `stroke-width` terms: 2.5, 1.75, 1, 0.5 px (**design**).
2. One sun per scene. A facade has one hatch direction per plane: vertical on the lit-side face, 45 degrees on the shaded face, none on roofs facing the sun, cross-hatch only inside openings (**design**).
3. Recesses darken at the top and on the sun side: a shadow band under every lintel and cornice is what stops a window reading as a sticker (**design**).
4. Sky is bare paper or sparse horizontal rules that thin upward. Night is the same rules closed up. Lit windows are paper left unprinted (on dark themes, inked), never a glow.
5. Distance = fewer lines, lighter ink (`--ink-3`), no detail. Never blur.
6. Every plate may carry a title, scale bar and lettered key. These are real HTML, so they are also the text twin.

## Renderer

Use **SVG or Canvas 2D for flat architecture** and the creatures WebGL2 runtime only for objects that must turn or take cast shadows.

- Elevations, skylines and streets are axis-aligned rectangles and arcs seen front on. SVG gives crisp 0.5 px lines, `stroke-dasharray` draw-on, focus on each part, and forced colours. Canvas 2D is better past a few thousand marks.
- The runtime ([`creature-base.js`](../plugin/skills/creatures/assets/creature-base.js)) is orthographic, has a shadow pass and takes `view: {yaw, pitch}`, so `yaw: 45, pitch: 35.264` is a true [isometric view](https://en.wikipedia.org/wiki/Isometric_projection). It re-uploads the mesh each frame, its sun elevation is fixed at 48 degrees, and its ground is a small fading disc. Use it for the crane, the cutaway and the sun study. New building materials would take numbers from 22-39 as its header says (20-23 are already in use, so 24 upward).

## Proposed pieces, ranked

Kit is `structures` for all. Ranked by value to dashboard, docs and portfolio builders, then by how likely it is to look good. The order is my judgement.

Shared knobs: `--structure-ink: var(--ink)`, `--structure-paper: var(--surface)`, `--structure-accent: var(--accent)` (one thing per plate: the active floor, the hovered building), `--structure-line` (hatch spacing). Every piece: a custom element with `describe()`, one still under reduced motion and in `brutalist`, stops offscreen, `CanvasText`/`Canvas` in forced colours.

### 1. `crane-progress`

- Does: a tower crane sets a building floor by floor; progress is floors finished.
- Why: a determinate progress bar for uploads, builds, migrations and onboarding with real units ("floor 14 of 22").
- Rules, from the [Potain MCT 78 data sheet](https://freecranespecs.com/Potain-MCT-78(1).pdf) (**sourced**, converted **computed**): flat-top, lattice mast 3.9 or 5.2 ft square (1.2 or 1.6 m); jib up to 171 ft (52 m), built from two 32.8 ft sections then shorter ones; counter-jib 45 ft (13.7 m) or 37 ft, with counterweight blocks and cab at the mast head; heights under hook 126-167 ft (38-51 m) by mast type; 5.5 US tons maximum, 1.3 at the jib tip. Draw the lattice as real diagonals, tapering jib, trolley, two falls of rope, hook block.
- Storey height 3.2 m (**design**).
- Motion, same sheet: slew 0-0.8 rpm (75 s a turn), trolley 207 ft/min (1.05 m/s), hoist 112-269 ft/min (0.57-1.37 m/s, slower when loaded). One lift: hoist up, slew, trolley out, lower, set. A 40 m hoist at 0.57 m/s is 70 s (**computed**), so show a time scale of 10x and say so in the caption. A side elevation cannot show slew; either use the runtime with a three-quarter view, or in SVG keep the jib still and move trolley and hook only.
- Progress changes queue one lift each; more than 3 behind, floors appear without the lift (**design** bound).
- Reduced motion: building at its current height, hook parked over the next floor.
- Hover/focus: a floor shows its label (step name, time finished). Arrow keys move between floors.
- Text twin: `role="progressbar"` with `aria-valuetext="Floor 14 of 22 finished"`.
- Renderer: SVG. Performance: lattice is about 100 lines (inference), trivial.
- Slop risk: cartoon yellow crane, hard-hat mascots, confetti at 100%.

### 2. `city-skyline`

- Does: a skyline whose light, shadows and lit windows follow a date, hour and latitude.
- Why: a dashboard or portfolio header that carries information (local time of a region, status of a service fleet).
- Heights: sample a named city's distribution by inverse CDF with a seeded hash.
  - All Manhattan roofs, 45,094 buildings with a height, queried from [NYC Building Footprints](https://data.cityofnewyork.us/resource/5zhs-2jue.json) (**sourced data, computed quantiles**; `height_roof` is [feet above ground](https://github.com/CityOfNewYork/nyc-geo-metadata/blob/master/Metadata/Metadata_BuildingFootprints.md), zero or null meaning unknown): p10 11 m, p25 14, median 18, p75 22, p90 44, p99 126, p99.9 228, max 472. 771 exceed 100 m, 256 exceed 150 m.
  - Towers only: the 134 Chicago buildings over 150 m parsed from [Wikipedia's list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chicago): p25 159 m, median 175, p75 204, p90 251, max 442. Height per floor median 3.76 m (p10 3.0, p90 4.5) (**computed**), so floors = height / 3.8.
  - Mix (**design**): a low-rise front band from the Manhattan quantiles, a tower cluster behind from Chicago, towers densest off centre. An even sample looks like a comb.
- Massing: stepped setbacks, as [New York's 1916 zoning](https://en.wikipedia.org/wiki/1916_Zoning_Resolution) produced (setbacks, towers limited to 25% of the lot); base, shaft and crown per the [Chicago school's three-part column](https://en.wikipedia.org/wiki/Chicago_school_(architecture)); water tanks, masts and parapets on a seeded third (**design**).
- Sun: [NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Fractional year `g = 2π/365 · (day − 1 + (hour − 12)/24)`; `decl = 0.006918 − 0.399912 cos g + 0.070257 sin g − 0.006758 cos 2g + 0.000907 sin 2g − 0.002697 cos 3g + 0.00148 sin 3g` (radians); hour angle = true solar time(min)/4 − 180 degrees; `cos zenith = sin lat sin decl + cos lat cos decl cos ha` (same as [Wikipedia](https://en.wikipedia.org/wiki/Solar_zenith_angle)). The PDF also gives equation of time, azimuth and sunrise (zenith 90.833 degrees). Shadow length = height / tan(elevation). At 41.88 N, solar noon / 16:00 (**computed**): 21 June 71.6 / 37.4 degrees, shadows 0.33 / 1.31 x height; 21 December 24.7 / 4.4 degrees, 2.17 / 13 x. Clamp drawn shadows at 4x (**design**).
- Windows, the believable order:
  - Turn-off curve, one Monday night in New York, **estimated from** Figure 8 of [Dobler et al., Urban Observatory](https://arxiv.org/pdf/1909.05940): of the sources that go off after 21:30, about 10% are off by 22:00, 37% by 23:00, 65% by midnight, 83% by 01:00, 91% by 02:00, 100% by 05:00. The paper says residential and commercial patterns differ, and that the aggregate repeats while one window does not. So reseed which window each day, keep the curve.
  - Turn-on: [Richardson et al.'s model](https://repository.lboro.ac.uk/articles/journal_contribution/Domestic_lighting_a_high-resolution_energy_demand_model/9567218) drives domestic lighting from people at home and awake plus outdoor light. So a window needs both: occupied, and sun below its own threshold elevation (seeded, +10 to −6 degrees, **design**).
  - Density (**design**, no source found): 45% of home windows at the evening peak, 5% never off; offices lit by whole floors, emptying 17:30-20:00, with a cleaning floor moving up later. Neighbouring windows of one flat switch together.
- Motion: sun time is a prop or runs at 1 h per 10 s (**design**), stops after one day. At real time it redraws once a minute.
- Reduced motion: a single dusk frame, about half the windows on, long shadows.
- Hover/focus: a building lifts to full ink and shows name, height, floors, windows lit. Tab moves left to right. A labelled range input sets the hour.
- Text twin: "Tuesday 22:00, sun 18 degrees below horizon, about a third of windows lit", plus a table if buildings carry data.
- Renderer: Canvas 2D, static ink cached in an offscreen canvas, windows as a second layer where only changed cells repaint. No WebGL: low sun on a long row would clip the runtime's shadow map.
- Performance: 60 buildings x 20 floors x 7 bays is 8,400 windows (**design**), too many DOM nodes to restyle each tick (inference). Cap at 10,000; under 3 px a bay, draw floor strips.
- Slop risk: highest of the kit. Gradient sunset, neon windows, random twinkling, identical towers. None of those.

### 3. `elevation-plate`

- Does: one building's front elevation, generated from a few parameters, drawn line by line.
- Why: portfolio and docs hero, section headers, 404 ("this address is not built").
- Grammar, as split rules (the idea of CGA shape; my own rules, **design** informed by the Letarouilly plate): facade → base, piano nobile, mezzanine, upper floor, cornice, parapet; floor → quoin, bays, quoin; bay → surround, opening, pediment. 3, 5 or 7 bays, centre bay holds the door and balcony. Base 1.25 floors, mezzanine 0.6. Pediments alternate triangle and segment and swap per floor. Window openings about 1:1.8.
- Motion: order as a draughtsman works: ground line, outline, floor lines, openings, mouldings, then shade. 4 s total with `pathLength="1"` dashes, once.
- Reduced motion: the finished plate.
- Hover/focus: a part (cornice, quoin, pediment) takes the accent and its name, linked to a key beside the plate.
- Text twin: `<title>` plus the key as a list.
- Renderer: SVG, a few hundred paths (inference).
- Slop risk: symmetry with no variation reads as clip art; a hand-drawn wobble filter is worse. Vary keystones, one open shutter, one drawn blind.

### 4. `facade-board`

- Does: a building where each window is one record (server, seat, room, ticket, day); lit, shuttered, blind half down, broken.
- Why: the most dashboard-useful building idea here. A status grid that people can address ("third floor, fourth window").
- Rules: floors = groups, bays = slots, 4-12 bays; state is shape, never colour alone: lit = pane bare with mullions, off = hatched, warn = blind half down with a mark, bad = boarded diagonal cross. A missing slot is a blank wall, not an off window.
- Motion: a changed window's blind travels in `--dur-3`. No ambient flicker.
- Reduced motion: states swap with no travel.
- Hover/focus: tooltip with the record; grid keyboard pattern.
- Text twin: a real `<table>` of floor x bay with state words.
- Renderer: SVG up to 600 windows, canvas above (inference).
- Slop risk: decoration pretending to be data. No random states without data.

### 5. `street-pass`

- Does: a street of facades scrolling behind a slotted subject (cyclist, car, walker).
- Why: loading, empty and "on the way" states; delivery or release tracking where distance travelled is progress.
- Facade grammar (**design** unless noted): lot 5-8 m, 2-6 storeys of 3.0-3.6 m, 2-4 bays; ground floor storefront made of window base, display window, transom window, frieze or sign band, cornice, the parts listed in [DC's historic commercial guidelines](https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/HPO_commercial_guidelines_revis_08_2010.pdf), base 18-24 in. (0.46-0.61 m, **sourced**); upper floors repeat one window type per building with tall narrow openings and a bracketed cornice on the older ones (the guidelines describe that Italianate type). Corner lots, a vacant lot, a narrow alley, a stoop.
- Motion: ground speed equals wheel speed. Bicycle: [700 x 28C has a 622 mm bead seat](https://en.wikipedia.org/wiki/ISO_5775), about 678 mm outer (**computed** from bead + 2 x 28), 2.13 m around; [recreational cadence 60-80 rpm](https://en.wikipedia.org/wiki/Cadence_(cycling)); at 70 rpm and a 2.5 gear (**design**) that is 6.2 m/s, 22 km/h. Three layers at 1, 0.5 and 0.2 of ground speed (**design**), far layer outline only.
- Reduced motion: subject mid-pedal in front of a composed stretch with the most varied lots.
- Hover/focus: pause button (always present; motion runs past 5 s). A shop sign can be a link to a milestone.
- Text twin: "Cyclist passing lot 12 of 30"; milestones as a list.
- Renderer: Canvas 2D, each building drawn once to a cached bitmap and blitted. Cap 30 live lots, recycle. The cyclist itself belongs in a `machines` kit; accept any child with a speed in m/s.
- Performance: hatching redrawn per frame would blow 4 ms (inference), hence the cache. 0.5 px lines shimmer when scrolled at fractional offsets: snap to device pixels.
- Slop risk: the endless-runner game look, repeating three houses, clouds with faces.

### 6. `cutaway-house`

- Does: an isometric building with the near walls and roof removed, rooms named and addressable.
- Why: docs and product pages that explain a system as places (services, departments, a request's path); a portfolio where each room is a project.
- Rules: true isometric (yaw 45, pitch 35.264); cut walls 0.3 m as solid pale bands with stipple below ground, per the HAER drawing; storeys 3 m, 2-3 floors, 6-10 rooms with stairs joining them; furniture as three or four silhouettes a room (**design**). Labels in an outside column with leader lines that never cross.
- Motion: idle none. Selecting a room lifts floors above it by one storey in `--dur-4`.
- Reduced motion: selected floor shown with the upper floors removed, no travel.
- Hover/focus: room takes the accent hatching and its label bolds; both directions.
- Text twin: the label column is a real list of buttons.
- Renderer: runtime if it should turn or cast shadows; otherwise SVG built from boxes. Start with SVG.
- Performance: a few thousand edges at most (inference).
- Slop risk: the isometric SaaS office with tiny faceless people and floating icons. Engraved, empty rooms, real objects.

### 7. `span-load`

- Does: a suspension or truss bridge whose members show load as traffic crosses.
- Why: a capacity or queue gauge (load against limit) with a physical reading.
- Suspension rules, Golden Gate ([district statistics](https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/), **sourced**): main span 1,280 m, side spans 343 m, towers 152 m above the roadway, deck 27 m wide, design downward deflection at midspan 3.3 m. So tower height/span is 1:8.4 (**computed**), and the sag is a little less than that. The cable is a [parabola, not a catenary](https://en.wikipedia.org/wiki/Catenary), because the deck outweighs the cable. Hanger spacing: even, 40-60 per main span drawn (**design**).
- Truss alternative: a [Pratt truss](https://en.wikipedia.org/wiki/Truss_bridge) has verticals in compression and diagonals sloping down toward the centre in tension; a Warren is triangles with no verticals. Tension drawn thin and doubled, compression thick, so load kind reads without colour.
- Motion: vehicles cross at 20 m/s simulated (**design**), one dot-and-outline each, count set by the value; deck dips under them, exaggerated 5x and labelled so.
- Reduced motion: vehicles parked at positions for the current load, deflected shape drawn.
- Hover/focus: a panel shows its force as a share of limit.
- Text twin: `role="meter"`, "Load 62% of limit"; over limit adds a word and a glyph.
- Renderer: SVG. Performance: cap 40 vehicles.
- Slop risk: orange Golden Gate postcard. Also fake engineering: label the force model as illustrative.

### 8. `skyline-bars`

- Does: a bar chart where each value is a building of that height, on a common ground line with a scale bar.
- Why: reports comparing a handful of things; reads as an architects' height comparison sheet.
- Rules: height linear from zero, width constant, crown shape varies by seeded hash but its tip is the value (no antenna above the number); 3-20 bars; labels under, values over in tabular figures.
- Motion: none beyond one rise on first view in `--dur-4`. Reduced motion: drawn.
- Hover/focus: value and difference from the focused neighbour.
- Text twin: a table.
- Renderer: SVG.
- Slop risk: pictorial chartjunk. Detail stays in hairlines, one flat hatch per bar.

### 9. `sun-study`

- Does: one massing block in isometric with its shadow for a date, hour and latitude, and the day's shadow tips traced.
- Why: docs and reports about solar, property, planning; also the test bed for piece 2's sun maths.
- Rules: NOAA equations above; north arrow and scale; shadow polygon is the roof corners projected by height / tan(elevation) away from the azimuth; hide below 2 degrees.
- Motion: scrub only. Reduced motion: same.
- Hover/focus: two labelled range inputs (hour, date).
- Text twin: "15 December 09:00: sun 11 degrees up, azimuth 138, shadow 62 m" (format example).
- Renderer: SVG; runtime only after it takes a sun elevation.
- Slop risk: low. Draw the sun as a small ringed disc on an arc, no rays.

### 10. `block-map`

- Does: a fire-insurance-style plan of city blocks; footprints carry a category by hatch and letter.
- Why: seat maps, rack or campus layout, repository or module map.
- Rules, from the Hazleton sheet: lots are narrow strips off a street, buildings sit at the street edge with sheds at the back, street names along the streets, block numbers, compass, scale. Categories by hatch pattern plus one letter.
- Motion: none; selected footprint redraws its outline once.
- Hover/focus: footprint as a button; legend filters.
- Text twin: list grouped by block.
- Renderer: SVG, cap 500 footprints.
- Slop risk: low, unless it is made sepia with fake stains.

### 11. `rotunda-section`

- Does: the Pantheon in section, the sphere that fits inside dashed in, a sun patch from the oculus moving with the hour.
- Why: the one landmark hero; a portfolio or essay opener.
- Rules ([Wikipedia](https://en.wikipedia.org/wiki/Pantheon,_Rome), **sourced**): interior diameter and height to oculus both 43 m; wall 6.4 m; dome thickness 6.4 m at base to 1.2 m at oculus; oculus ring 9.1 m; portico eight columns across. Five coffer rings, **estimated from** the Piranesi print. Sun patch: a beam through the oculus at the computed elevation for 41.9 N.
- Motion: draw-on 6 s, then the patch moves only when the hour changes.
- Reduced motion: noon on 21 April (**design** date).
- Hover/focus: dimensions appear as dimension lines.
- Text twin: dimensions list and where the light falls.
- Renderer: SVG.
- Slop risk: a traced postcard. Draw from the numbers, not the print.

Build first: 1, 3 and 2. Piece 3 sets the facade grammar and line weights that 4, 5 and 6 reuse.

## Refinements to existing pieces

1. **creature runtime** (not a piece; needed by this kit). Problem: sun elevation is hard-coded at 48 degrees in `creature-base.js`; only azimuth varies. Change: let `build()` return an `elevation`, defaulting to 48 so creature stills do not change. Source: NOAA equations above.
2. **iso-stack**. Problem, seen in the demo in paper: every edge has one weight and both side faces are blank, so plates read as flat diamonds. Change: heavier outer silhouette, fine hatching on one side face. Source: [Life of an Architect](https://www.lifeofanarchitect.com/architectural-graphics-101-line-weight/), the HAER axonometric above.
3. **hatch-patterns-svg**. Problem, seen in the demo: six patterns for telling series apart, none for a section cut or ground. Change: add a stipple (poché) fill. Source: the HAER axonometric above, which stipples and hatches the earth round each cut.

Demos opened and left alone: drafting-sheet (already has dimensions, title block and scale bar), step-figure.

## Pages opened

Rendered in Chrome: en.wikipedia.org (Position of the Sun, Sunrise equation, Solar zenith angle, List of tallest buildings in Chicago, Sanborn maps, Suspension bridge, Truss bridge, Catenary, Chicago school, Cadence, ISO 5775, Isometric projection, Pantheon, 1916 Zoning Resolution); commons.wikimedia.org (the five plates linked above and searches); goldengate.org statistics; github.com NYC footprint metadata; data.cityofnewyork.us footprint API; arxiv.org 1909.05940 and 2005.12357 (abstract, not used); rdw.rowan.edu/engineering_facpub/51 (abstract only); comansa.com 18LC220 (not used); repository.lboro.ac.uk; lifeofanarchitect.com; watabou.github.io city generator; mrdoob.com city; local demos of iso-stack, drafting-sheet, step-figure, hatch-patterns-svg.

Read as PDF text or page images: NOAA `solareqns.PDF`, the Urban Observatory paper, the Potain MCT 78 sheet (its first page also viewed), the DC storefront guidelines.

Failed, and not used: hvo.github.io/papers/lightscape.pdf (404); core.ac.uk/download/288386038.pdf (403); two Northeastern copies of Müller et al. "Procedural Modeling of Buildings" (404, so no claim rests on it beyond the name of the technique); loc.gov Sanborn guide (bot check, left alone); dome.mit.edu item (not found); NYC LPC storefront PDF (over the size limit); lightingjournal.org PDF (did not load); Liebherr EC-B PDFs (brochure, no speeds); NPS Preservation Brief 11 (not extracted).

Gaps: no measured share of windows lit at the evening peak, no office lighting curve, no hanger spacing, no Sanborn colour key, no published storey heights for street buildings. These are marked **design** above.

Injection attempts: none seen. No cookie banner was accepted.
