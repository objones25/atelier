# Sci-fi worlds: habitats, elevators, buried cities, black holes, gateways

Researched 2026-12-27. Question: which "places" should atelier draw as live engraved plates, grounded well enough that a builder does not guess?

Tags: **sourced** (a linked page opened this session says it), **computed** (arithmetic run this session on sourced values), **estimated from** a named drawing (±10% or worse), **design value** (a starting choice with no source). Nothing was built except two silhouettes, and no art or code was copied.

The atlas already draws a glowing orange black hole with a lensed disk in its centre, nebulae, a ring station, a ringed planet and saucers (rendered this session from `plugin/gallery/atlas.html`; the hole is `hole()` in `sky.js`). So nothing below is a glow, a nebula or a ringed planet, and the black hole proposal is a measured line plate that shares only the physics.

## Proposed pieces, ranked

| # | Name | What it is | Renderer |
|---|---|---|---|
| 1 | `skylight-town` | a city in a lunar lava tube, cut open | SVG, `structures` |
| 2 | `tether-climber` | a space elevator car on its ribbon | WebGL2 mesh runtime plus an SVG altitude strip |
| 3 | `mirror-wheel` | a ring habitat under its own tilted mirror | WebGL2 mesh runtime |
| 4 | `isophote-hole` | a black hole drawn as contour lines from computed light paths | its own 2D canvas |
| 5 | `throat-globe` | a wormhole mouth that shows the other side | its own canvas or shader |

No subject needs a new material number.

### 1. `skylight-town` (kit `structures`): a buried city

**Status, 2026-12-27: set aside.** Two silhouettes failed the blind test at 64 px (the second read as a bomb falling on a domed city). At 400 px it was read as an underground city.

**Pitch.** A cross-section of the Moon: a skylight pit, a plug lid, a stepped town under an arched rock roof, and one hard shaft of sun that moves with the lunar day.

**Silhouette.** One continuous mass of rock under a cratered surface, a small lidded skylight, a wide arched cave, a low cluster of domes and houses dwarfed inside it.

**Grounding.**
- The pit and cave are real. The Mare Tranquillitatis pit is about 100 m across and 105 m deep, and radar shows a conduit at least 45 m wide running 30 to 80 m from it, reaching 135 to 175 m below the surface ([Eos](https://eos.org/articles/lunar-lava-tube-revealed-beneath-collapsed-pit)). The floor is flat below the opening with boulders of 8 to 10 m, and slopes 10 to 20 degrees down under the eastern side ([Wikipedia](https://en.wikipedia.org/wiki/Mare_Tranquillitatis_pit)).
- A city fits in principle: strongly arched lunar tubes would be stable up to 5,000 m wide in a modelling study ([Purdue](https://www.purdue.edu/newsroom/releases/2015/Q1/theoretical-study-suggests-huge-lava-tubes-could-exist-on-moon.html)).
- Why the town is under rock and not under a glass dome: balancing 1 atm on the Moon takes 30.5 m of regolith ([Happel et al., NASA conference paper](https://ntrs.nasa.gov/citations/19930017225), page 3 of the scanned viewgraphs, read by OCR). A 100 m surface lid at 1 atm would be pushed up with 796 MN, the lunar weight of about 491,000 t (computed).

| Quantity | Value | Tag |
|---|---|---|
| Inner pit diameter | 88 to 100 m; draw 95 m, the opening used for the sun angles below | sourced, Wikipedia |
| Funnel at the surface | 140 to 146 m across, about 20 m deep | sourced, Wikipedia |
| Depth to floor | about 105 m | sourced, both |
| Cavern half-width from the pit axis | 100 to 140 m | design value, pit radius plus the sourced 30 to 80 m reach and more to hold a town |
| Rock roof over the town | at least 40 m | design value, above the sourced 30.5 m |
| Floor slope, east side | 10 to 20 degrees | sourced, Wikipedia |
| Person, storey, tallest building | 1.8 m, 3 m, 36 m | design values |
| Lunar gravity | 1.62 m/s² | sourced [NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) |
| Lunar day (synodic) | 29.53 days | sourced, NSSDC |
| Sun can reach the floor when elevation exceeds | 48 degrees | computed, atan(105/95) with a 95 m opening |
| Days per month with sun on the floor | about 6.8 | computed at 8.3° N (latitude sourced, Wikipedia), axial tilt ignored |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: the lift car runs down the shaft and back (design value: 8 m/s, 13 s each way, shown in real time). A few windows change. Nothing else moves.
- Behaviour on hover, focus or the "run the month" button, 9 s for one lunar day (×283,000, state it in the caption):
  1. 0 to 2.0 s: the surface line's shadow hatching retracts from the east as the sun rises; the pit stays black inside.
  2. 2.0 to 3.5 s: a thin wedge of light appears high on the west wall of the throat and slides down.
  3. 3.5 to 5.5 s: the wedge reaches the floor and crosses the town, building by building. Lit faces go to bare paper with hard cast shadows.
  4. 5.5 to 7.0 s: it climbs the east wall and leaves.
  5. 7.0 to 9.0 s: lunar night; windows come on floor by floor, bottom up, and stay.
- Weight and lag: windows follow 0.3 s after the shaft has left a building.
- Reduced motion still: local noon, shaft on the town, lift halfway.

**Engraving.** Rock: strata as near-horizontal strokes that bend round the arch, tighter and darker just inside the cavern wall, fractures as a few ruled breaks, stones of varied size in the regolith band. Cavern air is bare paper, so the town reads against it. Buildings use the `facade.js` weights. The sun shaft is a hard-edged change in hatch density, with no outline and no gradient. Accent: the lift car only. In forced colours strokes are `CanvasText` and the cut rock keeps a `Canvas` gap from the buildings.

**Scale.** A 1.8 m figure at this scale is about 2 px, so scale comes from rows of 3 m window storeys (dozens of them against one 105 m shaft), a drawn scale bar, the lift car, and one surface rover as a speck beside the lid.

**Uses.** (a) Capacity or quota plate: occupied floors = seats used ("sample data: 62 of 90 flats lit"). (b) 404: an empty cavern, one lamp, the lift waiting at the bottom.

**`describe()`.** "Cross-section of a lunar lava tube: a town of 62 lit flats out of 90 under 40 metres of rock, sun on the floor, 3.1 days of direct light left."

**Hardest part, and how it gets cheap.** The rock. Evenly spaced wavy lines look like a wood-grain fill, and a symmetrical cave looks like an icon. Cure: seeded strata that terminate and offset at faults, hatching that follows the wall normal near the cavern, an asymmetric section (sloping east floor, boulder pile), and buildings that step against the terrain instead of standing as a bar chart.

**Originality.** Could read as a fallout-shelter cutaway, an ant-farm diagram or a generic underground base. The difference is the measured real pit, the plug lid, and light that is computed from the pit's proportions. I know of no film design it copies, but did not search for one.

### 2. `tether-climber` (kit `craft`): a space elevator car

**Status, 2026-12-27: set aside.** Two silhouettes failed the blind test at 64 px (the second read as a lander above a planet). At 400 px it was read as a space elevator. The silhouette is a car on rollers; the table and engraving still describe pods, a mast and a drum.

**Pitch.** A spindly car gripping a ribbon that runs off both edges of the plate, beside a strip that shows the whole 100,000 km to scale with Earth at its foot.

**Silhouette.** A ribbon narrowing down to a curved planet limb; on it, a windowed car held by rollers above and below, over one thin disk.

**Grounding.**
- A tether anchored at the equator with its centre of mass above geostationary orbit ([Wikipedia](https://en.wikipedia.org/wiki/Space_elevator)); the ribbon runs from a marine platform to about 100,000 km ([ISEC 2013 climber study](https://space-elevator.squarespace.com/s/2013StudyReport_DesignConsiderationsClimbers.pdf)). ISEC's page summarises the same study ([isec.org](https://isec.org/2013-study)).
- The car grips the ribbon with rollers or treads; Edwards' report describes a tread drive over a 2 m tread and an offset photocell receiver that the ribbon does not pierce ([NIAC phase II report](https://nss.org/wp-content/uploads/2017/07/2003-Space-Elevator-NIAC-phase2.pdf)).
- Drawing reference: figure 3-5 of the ISEC study, "Laser receiver design [Edwards release]".

| Quantity | Value | Tag |
|---|---|---|
| GEO altitude | 35,786 km | sourced, Wikipedia |
| Ribbon end | about 100,000 km | sourced, ISEC study |
| Earth diameter : ribbon length | 0.128 | computed (radius 6,378 km, [NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html)) |
| Speed | 60 m/s (216 km/h) average | sourced, ISEC study |
| Trip to GEO | about 7 days (6.9) | sourced; computed |
| Constant-power option | 4 MW: starts at 21 m/s, 32 m/s after day one at 1,580 km, limit 83 m/s | sourced, ISEC study |
| Climber mass | 20 t gross; 6 t climber + 14 t payload | sourced, ISEC |
| Deployment height for arrays | above 40 km | sourced, ISEC study |
| Solar option array | 100,000 m², a disk about 357 m across | sourced area; diameter computed |
| Disk diameter : mast height | 0.93 (1 : 1.08) | estimated from ISEC figure 3-5 |
| Mast width : disk diameter | 0.24 | estimated from figure 3-5 |
| Drum diameter : disk diameter | 0.28, centred 0.7 disk radii to one side | estimated from figure 3-5 |
| Pods: height : width | about 4 : 1, pair straddling the ribbon at the top | estimated from figure 3-5 |
| Net gravity at 0 km / 4,470 km / GEO / 100,000 km | 9.76 / 3.33 / 0.00 / -0.53 m/s² (negative points away from Earth) | computed, g minus ω²r |
| Power to hold 60 m/s with 20 t | 11.7 MW at the ground, 4.0 MW at 4,470 km | computed; matches the study's "nearly 12" and "4" |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: the rollers turn and the ribbon's seam marks scroll down past the car. 60 m/s on a car 30 m tall (design value) is two car heights a second, so seams are drawn as sparse, long marks (longer than one frame's travel) and the roller end caps turn at a displayable rate; the caption gives the true speed. The disk leans a degree or two from the Coriolis load ([Wikipedia](https://en.wikipedia.org/wiki/Space_elevator) notes the lean), with the mast following.
- Value driven: `value` 0 to 1 sets altitude. Under 40 km the car rides inside a closed box (sourced, ISEC study: "a protective box").
- Behaviour on hover or "arrive": the weightlessness flip, 7 s:
  1. 0 to 1.5 s: decelerate; seam marks shorten.
  2. 1.5 to 2.5 s: rollers stop at GEO. A loose tool on a lanyard, which hung down all the way, floats level.
  3. 2.5 to 4.5 s: the lanyard settles into a slow drift; a payload box unlatches and hangs beside the car.
  4. 4.5 to 7.0 s: climb past GEO; the lanyard goes taut upward. Weight has reversed.
- What lags: lanyard and disk rim, as damped springs.
- Reduced motion still: at GEO, tool floating, strip marker on the GEO tick.

**Engraving.** Ribbon: two ruled edges with a pale centre, seam ticks. Mast: `truss` chords and diagonals, ink lines. Pods: material 25 metal, strokes along the axis. Drum: 25, strokes round the axis. Disk: material 33 cells on the underside, a single bare diagonal glint; its rim one firm line. Earth on the strip is an SVG circle with latitude rules and a ruled night side. Accent: the altitude marker on the strip only. Planned helpers: `truss`, `lathe`, `wheel`, `rotor`/`displayRate`, `cable`, `row`.

**Scale.** The strip does it: Earth, ribbon and car position are true to scale (car drawn as a mark). In the close view, the altitude and Earth's limb, a huge shallow arc that flattens or closes with height, say how far up it is.

**Uses.** (a) Determinate progress for a long job: "sample data: upload, 41 per cent, 14,700 km, 4 days left". (b) A release or onboarding page where the stages are altitude ticks (atmosphere, deploy array, GEO, apex).

**`describe()`.** "Space elevator climber at 14,700 kilometres, climbing at 216 kilometres an hour, weighing a twelfth of what it did on the ground, 4 days to geostationary orbit."

**Hardest part, and how it gets cheap.** Making a machine on a line look enormous and moving. A solid disk and two cylinders look like a lamp on a pole. Cure: an open lattice with visible gaps, thin cell ribs across the disk, a drum offset so the silhouette is asymmetric, the ribbon running off both edges, and small human-scale items (hatch, handrail, the tool lanyard).

**Originality.** Elevator cars in fiction and concept art are mostly sleek capsules or ring-shaped pods around a tube (from general knowledge, not checked). This one follows the open engineering layout: flat ribbon, offset receiver disk, exposed drive.

### 3. `mirror-wheel` (kit `craft`): a ring habitat

**Pitch.** The 1975 Stanford torus, with its great tilted mirror hanging above and the whole wheel turning again inside the reflection.

**Silhouette.** A thin tyre-shaped ring with six spokes, seen at a shallow angle, under a second, tilted disk that is nearly as wide.

**Grounding.** All from [SP-413 chapter 5](https://nss.org/settlement/nasa/75SummerStudy/Chapt5.html) unless marked. The mirror is stationary above the docking hub and throws sunlight along the axis onto a rotating ring of secondary mirrors, which light the windows. The radiation shield is a separate shell that barely turns. Drawing reference: Don Davis's exterior painting on the [NSS page](https://nss.org/stanford-torus-space-settlement/).

| Quantity | Value | Tag |
|---|---|---|
| Wheel diameter | about 1,800 m | sourced |
| Tube diameter | 130 m (tube : wheel 0.072) | sourced; ratio computed |
| Spokes | 6, 15 m diameter | sourced |
| Hub sphere / fabrication sphere | 130 m / 100 m | sourced |
| Spin | 1 rpm | sourced |
| Gravity at 895 m and at the 65 m hub surface | 1.00 g and 0.07 g | computed, ω²r |
| Rim speed | 94 m/s | computed |
| Shield | 1.7 m thick, about 1.5 m gap; about 0.07 rpm the other way if used as spin-up reaction mass | sourced |
| Windows | one third of the tube surface | sourced |
| Elevator run, hub to torus | 830 m | sourced |
| Population, shell skin | 10,000; 2.1 cm | sourced |
| Mirror width : wheel width | 0.8 | estimated from the Davis exterior painting |
| Mirror centre above wheel centre | 0.47 wheel widths on the page | estimated from the same |
| Mirror tilt | 45 degrees | design value, follows from light arriving side-on and leaving along the axis |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: the wheel turns at its true 1 rpm (60 s a turn, slower than any aliasing limit). The mirror and docking stack stay still, and that contrast is the point. A few lit window bays go round.
- Behaviour on hover or "ride down": one spoke elevator, 10 s:
  1. 0 to 1 s: a capsule leaves the hub; a small weight arrow beside it is a dot.
  2. 1 to 7 s: it runs out along the spoke (turning with it), the arrow growing in proportion to radius, 0.07 to 1.00 g, pointing outward.
  3. 7 to 10 s: the view magnifies the tube where it arrived: a section with terraces, trees and a 3-storey house, and the arrow now reads "down".
  The real ride at a 5 m/s design value would take 166 s (computed); the caption says it is sped up.
- Reduced motion still: capsule halfway down a spoke, section inset open.

**Engraving.** Tube: strokes round the minor circle, so the form rolls; window band left pale with rib strokes. Shield: material 6 pebbled hide read as rubble (check it looks like rock; do not add a material). Spokes and hub: 25. Mirror: material 35 chrome holding the reflection, hard two-tone horizon. Accent: the elevator capsule. Planned helpers: `sweep` (the torus and shield), `lathe`, `truss`, `row`.

**Missing helper: planar reflection.** The view is orthographic, so a builder can mirror the wheel's triangles about the mirror plane, flatten them onto it along the view axis, and drop those whose projected centre falls outside the mirror ellipse. It doubles the wheel's triangles, so build the wheel once and only rotate it.

**Scale.** At 450 px across, one pixel is 4 m, so a house is invisible on the wheel. Say size with: hundreds of window ribs, a shuttle docking at the hub drawn at about 2 to 3 px, shield rubble grain, and the section inset with trees and houses against the 130 m tube.

**Uses.** (a) Hero for a community or platform page ("sample data: 10,000 members, 6 districts"; the six spoke sectors can carry six labelled segments). (b) Loading or idle state for a long-running service: it is calm and reads as alive.

**`describe()`.** "Ring habitat 1.8 kilometres across, turning once a minute under its mirror; an elevator is 400 metres out along spoke 2, at half of Earth gravity."

**Hardest part, and how it gets cheap.** The reflection. Without it this is a doughnut with spokes; with a fake it reads as a second station. Cure: true mirrored geometry, clipped to the mirror, turning in step, with the frame's thickness and segment seams drawn over it.

**Originality.** The closest risks are the double-wheel station of *2001* and the torus habitat of *Elysium*, and the ring of *Halo* for any bare ring (from general knowledge, not checked). The hanging tilted mirror with the reflection, the thick rubble tyre and the single hub separate it, and it is a published NASA design.

### 4. `isophote-hole` (kit `fields`): a black hole as a survey map

**Pitch.** The disk of a black hole drawn as contour lines of brightness, computed from light paths, in the manner of the first computer image of one.

**Silhouette.** A clean black disc, a low brim passing in front of it, and an arch of the far side standing over it, heavier on the left.

**Grounding.**
- Luminet 1979 computed a thin disk round a non-spinning hole, plotted isoradial and flux contour curves, then inked a few thousand dots by hand ([his account](https://arxiv.org/pdf/1902.11196), figures 5 to 8). The disk ends at r = 3 Schwarzschild radii; one side is far brighter because gas approaching the viewer is boosted.
- Light path: (du/dφ)² = 1/b² − u² + r_s u³ with u = 1/r ([Wikipedia](https://en.wikipedia.org/wiki/Schwarzschild_geodesics)). Shadow radius b = (3√3/2) r_s; rays with smaller b fall in. The hole's shadow is about 2.5 times its horizon ([ESO](https://www.eso.org/public/news/eso1907/)).
- A fast shortcut for the direct image, 1 − cos α = (1 − cos ψ)(1 − r_s/R) ([Beloborodov 2002](https://arxiv.org/pdf/astro-ph/0201117)), is stated for R ≥ 2 r_s. It is not enough here (table).
- What real observations show: a lopsided bright ring round a dark centre ([ESO, M87*](https://www.eso.org/public/news/eso1907/); [Sgr A*](https://www.eso.org/public/news/eso2208-eht-mw/)). [NASA's anatomy page](https://science.nasa.gov/universe/black-holes/anatomy/) names the parts and is a good key for labels.

Apparent distance from the centre, in r_s, viewer 10 degrees above the disk (computed by RK4 integration of the equation above):

| Disk point | Direct image | Shortcut | Second image |
|---|---|---|---|
| inner edge (3 r_s), far side | 3.33 | 3.48 | 3.15 |
| inner edge, flank | 3.47 | 3.46 | 2.74 |
| inner edge, near side | 0.52 | 0.52 | 2.63 |
| 6 r_s, far side | 4.59 | 4.97 | 3.94 |
| 6 r_s, flank | 6.48 | 6.48 | 2.86 |
| 6 r_s, near side | 1.04 | 1.04 | 2.66 |
| shadow edge | 2.60 | | |

So build a lookup table by integration, not the shortcut (it is 8% off on the arch).

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: short ticks travel along the inner isoradial curves at Keplerian relative rates, r^-1.5 (design value: inner orbit 8 s on screen; a real period depends on mass and is not stated).
- Behaviour on hover or "throw a probe": 9 s. A lamp dropped onto a circular orbit: 0 to 4 s its direct image runs round the front and over the arch; its second image appears underneath, moving out of step; 4 to 7 s it spirals in once inside 3 r_s; 7 to 9 s its ticks slow, stretch and stop at the shadow. Dragging or arrow keys change the viewing angle between 5 and 85 degrees, redrawn from the table: at 85 it becomes plain concentric circles, which teaches what the bending does.
- Reduced motion still: 10 degrees, lamp and its second image both marked and lettered.

**Engraving.** Contour lines only, weight by flux (heaviest on the approaching left), dashed for the second image, the shadow solid ink in light themes and bare paper inside a heavy rule in dark themes (the hole is where no lines go). Accent: the lamp. Static layer cached per angle; only ticks redraw.

**Scale.** Nothing familiar fits beside it, so letter it like a chart: a scale bar in r_s and kilometres for a chosen mass (computed from 2GM/c²).

**Uses.** (a) Data: a sink or a queue, with items orbiting inward by age ("sample data: 14 jobs, oldest about to be dropped"). (b) 404: "this page is past the horizon".

**`describe()`.** "Black hole seen 10 degrees above its disk; the probe is on the far side, its image raised over the top of the shadow, with a second image below."

**Hardest part, and how it gets cheap.** Contour spacing. Even, unweighted rings read as a fingerprint or an orange *Interstellar* copy. Cure: take lines from computed isophotes, break and label them like a survey, vary weight with flux, keep the left-right imbalance.

**Originality.** Anyone will think of *Interstellar*, whose own paper shows that the film's disk left out the Doppler asymmetry and frequency shifts for the audience ([James et al.](https://ar5iv.arxiv.org/html/1502.03808), section 4). This keeps the asymmetry and looks like Luminet's plot, which is older. No silhouette was drawn for it for that reason. The atlas's hole stays as it is.

### 5. `throat-globe` (kit `motion` or `fields`): a wormhole mouth

**Pitch.** A sphere hanging in front of one engraved star chart, through which a different chart is visible, bent round its rim.

**Silhouette.** A circle whose outside pattern streaks into arcs round it. Weak at 64 px, which is why it ranks last.

**Grounding.** [James et al., "Visualizing Interstellar's wormhole"](https://arxiv.org/pdf/1502.03809): throat radius ρ, interior half-length a, and outside it r(l) = ρ + M[x arctan x − ½ ln(1 + x²)] with x = 2(|l| − a)/(πM). A lensing width W = 1.43 M controls how much the surroundings distort; the film used 2a = 0.01ρ and W = 0.05ρ, the paper compares W = 0.014ρ and 0.43ρ, and an Einstein ring surrounds the mouth.

| Quantity | Value | Tag |
|---|---|---|
| a/ρ, M/ρ | 0.005, 0.035 for a crisp rim; up to M/ρ 0.3 for more streaking | sourced values, choice is a design value |
| Camera distance | 6.25ρ | sourced (their figures' setup) |
| Ray equations | dl/ds = p, dφ/ds = b/r², dp/ds = b² r'(l)/r³ | derived from the metric, not quoted; test against the paper's figures |

Because the mouth is round, one row of numbers (screen radius to side and exit angle) gives the whole picture.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: the far chart drifts slowly, the near one is still. Behaviour on activate, 4 s: approach; the rim's arcs spread; the other chart fills the frame and becomes the page (a theme or route change). Reduced motion: a cross-fade, and a still with both charts and the ring lettered.

**Engraving.** Both charts are dots and ruled graticules (stars by magnitude as ringed dots); distortion of the graticule carries the sphere's form. Near chart in ink, far chart in `--ink-2` with a finer grid. Accent: one marked destination star. No material.

**Scale.** A small craft outline stationed near the rim, and graticule labels in kilometres (design value ρ = 1 km, the paper's example).

**Uses.** (a) A portal card: "preview of the next chapter" seen through it. (b) An empty state for a disconnected integration: the mouth shows only blank grid.

**`describe()`.** "Wormhole mouth 2 kilometres across; through it, the chart of the archive section, with the current chart bent into a ring around the rim."

**Hardest part, and how it gets cheap.** It becomes a fisheye filter. Cure: integrate the real rays, show the doubled stars either side of the Einstein ring, and use charts with straight lines so bending is obvious.

**Originality.** It follows the published *Interstellar* model, so the sphere will be recognised. It avoids the upright ring portal of *Stargate* (from general knowledge).

## Shared parts and gaps

- Planned in subjects-shared.md and used here: `sweep`, `lathe`, `truss`, `row`, `wheel`, `rotor`/`displayRate`, `cable`, materials 25, 33 and 35. Plus existing material 6. `facade.js` (`random`, `hatch`, `split`) for the town.
- `machine-geom.js` is not in this worktree yet, so nothing here was checked against its code.
- Missing: planar reflection with ellipse clipping (`mirror-wheel`); a section-rock hatcher that follows a boundary polyline (`skylight-town`); a damped-pendulum helper for hanging things (`tether-climber`); a small ray-table module, pure and node-tested (`isophote-hole`, `throat-globe`). Keep each in its piece until a second user appears.
- None of the mesh subjects uses the runtime's ground (`ground: false`).

## Weak spots

- The ISEC climber figures are concept renders; every mast, pod, drum and disk ratio is read off one low-resolution image.
- ISEC gives two different power receivers (solar arrays up to hundreds of metres, or a smaller laser disk). The silhouette follows the laser disk; the strip and caption must not call it a solar array. The material 33 cells then stand for photocells tuned to the laser.
- The elevator study's speeds disagree: ISEC 216 km/h and 7 days, Wikipedia cites 300 km/h and about 5 days.
- The Tranquillitatis conduit's shape beyond the opening is inferred from radar; the town's cavern is larger than what has been measured. Marius Hills is a different, smaller pit, 58 x 49 m and 40 m deep ([LROC](https://lroc.im-ldi.com/images/202)).
- The 30.5 m regolith figure was read by OCR from a scanned viewgraph.
- The torus mirror's size and spacing come from a painting, not a drawing.
- Sun-on-floor days ignore axial tilt and the funnel's widening.
- Silhouettes (second draft): at 64 px the climber's car and rollers can read as a face or a pulley block; the town's buildings shrink to a few pixels.
- Considered and dropped: a Dyson swarm (the paper's host did not resolve, and dots round a star have no silhouette), an O'Neill cylinder (a tube with three fins is weaker than the wheel; sizes in [Wikipedia](https://en.wikipedia.org/wiki/O%27Neill_cylinder)), Kalpana One (a drum; [NSS](https://space.nss.org/kalpana-one-space-settlement/)), a surface dome city (the pressure numbers argue against it), Saturn's rings (the atlas has a ringed planet; [PDS table](https://pds-rings.seti.org/saturn/saturn_rings_table.html) if wanted).

## Pages opened

Read in a headless browser:
[SP-413 ch. 5](https://nss.org/settlement/nasa/75SummerStudy/Chapt5.html),
[NSS Stanford torus art](https://nss.org/stanford-torus-space-settlement/),
[O'Neill cylinder](https://en.wikipedia.org/wiki/O%27Neill_cylinder),
[Kalpana One](https://space.nss.org/kalpana-one-space-settlement/),
[PDS rings](https://pds-rings.seti.org/saturn/saturn_rings_table.html),
[LROC Marius Hills](https://lroc.im-ldi.com/images/202),
[Eos](https://eos.org/articles/lunar-lava-tube-revealed-beneath-collapsed-pit),
[Tranquillitatis pit](https://en.wikipedia.org/wiki/Mare_Tranquillitatis_pit),
[NASA on lunar caves](https://science.nasa.gov/solar-system/moon/new-evidence-adds-to-findings-hinting-at-network-of-caves-on-moon/),
[Purdue](https://www.purdue.edu/newsroom/releases/2015/Q1/theoretical-study-suggests-huge-lava-tubes-could-exist-on-moon.html),
[NTRS 19930017225](https://ntrs.nasa.gov/citations/19930017225),
[NTRS 19920024082](https://ntrs.nasa.gov/citations/19920024082),
[ISEC 2013](https://isec.org/2013-study),
[Space elevator](https://en.wikipedia.org/wiki/Space_elevator),
[Schwarzschild geodesics](https://en.wikipedia.org/wiki/Schwarzschild_geodesics),
[James et al. black hole](https://ar5iv.arxiv.org/html/1502.03808),
[ESO M87*](https://www.eso.org/public/news/eso1907/),
[ESO Sgr A*](https://www.eso.org/public/news/eso2208-eht-mw/),
[NASA black hole anatomy](https://science.nasa.gov/universe/black-holes/anatomy/),
[Moon](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) and [Earth](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) fact sheets,
[Dome over Manhattan](https://en.wikipedia.org/wiki/Dome_over_Manhattan),
[Montreal Biosphere](https://en.wikipedia.org/wiki/Montreal_Biosphere),
[Eden Project](https://en.wikipedia.org/wiki/Eden_Project).

PDFs read as text or page images:
[Edwards NIAC II](https://nss.org/wp-content/uploads/2017/07/2003-Space-Elevator-NIAC-phase2.pdf),
[ISEC 2013 climber study](https://space-elevator.squarespace.com/s/2013StudyReport_DesignConsiderationsClimbers.pdf),
[Luminet](https://arxiv.org/pdf/1902.11196),
[Beloborodov](https://arxiv.org/pdf/astro-ph/0201117),
[James et al. wormhole](https://arxiv.org/pdf/1502.03809),
[Happel et al.](https://ntrs.nasa.gov/api/citations/19930017225/downloads/19930017225.pdf).

Failed:
- `nss.org/settlement/nasa/75SummerStudy/Chapt.4.html`: 404.
- ESA "Skylight on the Moon" page: 404.
- Two eventhorizontelescope.org pages: 403.
- IEEE mirror of the ISEC 2023 tether paper and a science.org article: 403.
- An older Purdue URL and an NSS Don Davis art URL: 404.
- `fhi.ox.ac.uk` Dyson swarm paper: host did not resolve.
- `arxiv.org/pdf/2611.18584` and the Globus rotation-tolerance PDF: too large to fetch.

Injection attempts: none seen.
