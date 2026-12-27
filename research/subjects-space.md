# Subjects: space (`craft` kit)

Researched 2026-12-27. Question: which spacecraft should atelier draw as live engraved plates, and what does a builder need so as not to guess their proportions or motion?

Nothing was prototyped and no art or code was copied. [machines.md](machines.md) already covers the Saturn V (liftoff, staging, plume shape against pressure) and a saucer; neither is repeated here.

Tags: **sourced** (a linked page says it), **computed** (arithmetic on sourced values, run in node), **estimated from** a named drawing (read off pixels, take as ±10%), **design** (a starting value with no source), **unknown**.

## Shared conventions for this territory

- All use `ground: false` except the rover, the lander and the booster after touchdown.
- One hard sun. In vacuum keep the shadow side dense and the lit side nearly bare, with a sharp terminator; no atmospheric fading (design). The plate is what separates this kit from aircraft.
- Plumes, gas puffs and dust are `ghosts`. On the Moon and Mars, draw dust as flat sheets of streaks leaving along the ground, not rolling clouds (design, from physics, not checked against footage).
- Materials, by name. Numbers are for the synthesis to assign from 25 to 39 ([models.md](../.claude/rules/models.md); [subjects-plan.md](subjects-plan.md) notes machines.md's 24 collides):
  - metal: strokes along the axis, bare highlight band ([machines.md](machines.md))
  - rubber, glass, vapour: as in machines.md
  - **foil** (thermal blanket): short straight strokes in irregular facets, each facet one tone, hard jumps between neighbours; no curves (design)
  - **cells** (solar array): a ruled grid with slightly unequal columns over a near-black tone, one diagonal bare glint that travels with the sun angle (design)
  - **membrane** (sunshield, parachute): strokes sagging between supports, like material 16 (`tension()`)
  - **tile** (heat shield, shuttle belly): small offset squares, a few paler replacements (design)
- New geometry wanted in one file (`craft-geom.js`): creased `lathe` (loft averages normals, so rims go soft), flat-shaded `prism`, `truss` (chords and alternating diagonals), `dish`, `hinged panel`, `membrane` between rails, `canopy` with gores, `hexplate`. Existing `loft`, `tube`, `blob`, `twoBone`, `paint`, `tension` and `append` cover the rest ([creature-geom.js](../plugin/skills/creatures/assets/creature-geom.js)).

Ranked by how convincing and useful each can be.

### 1. `lunar-lander` (kit `craft`)

Use: hero for a launch or "we have landed" moment; determinate progress for a long deploy (braking, approach, landing); 404 with the lander alone on empty ground.

Reference drawings:
- [NASA: LM landing configuration](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad002.gif): exploded ascent and descent stages, four legs, pads, probes. Looked at.
- [NASA: LM descent stage](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad018.gif): octagonal box, cruciform bays, engine skirt, gear drawn retracted. Looked at.
- [NASA/ntrs: Apollo LM landing gear, Rogers 1973](https://ntrs.nasa.gov/api/citations/19730010151/downloads/19730010151.pdf): strut sections and gear figures (pages rendered).
- [NASA: CSM and LM comparison](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad011.gif): front elevation.

| Dimension | Value | Tag |
|---|---|---|
| Overall height | 7.04 m | sourced [Wikipedia](https://en.wikipedia.org/wiki/Apollo_Lunar_Module) |
| Width across deployed gear | 9.4 m | sourced, same |
| Body without gear | 4.22 m | sourced, same |
| Ascent stage h × w × d | 2.83 × 4.29 × 4.04 m | sourced, same |
| Descent stage height | 3.23 m | sourced, same |
| Footpad diameter | about 0.91 m | sourced [Rogers](https://ntrs.nasa.gov/api/citations/19730010151/downloads/19730010151.pdf) |
| Probe length (three pads) | 1.73 m | sourced, same |
| Gear span : body width | 2.23 | computed |
| Footpad : body width | 0.22 | computed |

Ascent plus descent height is 6.06 m (computed), less than 7.04; the difference is leg and clearance below the descent stage, not a taller box.

Parts in build order:
1. Descent stage: octagonal `prism`, foil.
2. Ascent stage: faceted, asymmetric mass (`prism` faces plus a short horizontal cylinder for the crew cabin front, two bulging side tanks as `blob`). No symmetry except roughly left-right.
3. Four legs: primary strut `tube` (outer thick, inner thin), two secondary struts and a deployment truss each, dished pad (`lathe`), jointed probe wire under three; the ladder leg has none (read off ad002).
4. Descent engine skirt (`lathe`), porch and ladder, two triangular windows, four RCS quads (16 thrusters, 100 lbf each, sourced Wikipedia), steerable dish and rendezvous radar on stalks, docking tunnel on top.

Motion:
- Landing, from the [Apollo 11 timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm): ignition 102:33:05, approach phase 102:39:31, landing phase 102:43:20, touchdown 102:45:39.9. So braking 386 s, approach 229 s, final 140 s, total 755 s (computed). Play at ×25 (design, 30 s) and say so in the caption.
- Attitude (design): nearly on its back in braking, pitching upright in approach, vertical in the last third.
- Throttle: descent engine 10 to 60% of full thrust (sourced, Wikipedia, page's wording; 45,040 N). Plume in vacuum: a faint wide fan, one `ghost`.
- Contact: a probe touches, engine stops, the craft settles the last bit. Gear stroke in flight was small, about 10 cm on secondary struts (sourced, Rogers). Do not bounce it.
- Idle: hover-hold with a small attitude wobble; RCS puffs from opposite quads.
- Hover or focus behaviour: stages part (ascent lifts off the descent stage, four fittings, gear stays), then reset.

Engraving: foil facets on the descent stage (this carries the plate); metal and flat tone on the ascent panels with a few rivet lines; accent only on the probe-contact light. Still: 2 m above the surface, probes just touching, dust sheets out.

Failure modes: a gold box with four sticks (cure: each leg is a truss of at least four members); a mirror-symmetric ascent stage; round portholes (the windows are triangles); pads too small; a tall flame like a rocket.

Shared parts: strut truss, footpad, RCS quad, foil, dish on stalk, dust sheet.

### 2. `booster-landing` (kit `craft`)

Use: deploy or release status (boost back, entry burn, landing burn, touchdown); success state; 404 as a tipped-nowhere empty pad.

Reference drawings: no dimensioned primary drawing was found. [SpaceX vehicle page](https://www.spacex.com/vehicles/falcon-9/) renders as a photograph; the user's guide URL tried returned 404. Numbers below are secondary. Treat silhouette as **estimated**.

| Dimension | Value | Tag |
|---|---|---|
| Diameter | 3.7 m | sourced [Wikipedia](https://en.wikipedia.org/wiki/Falcon_9_Block_5) |
| First stage height | 41.2 m; 47.7 m with interstage | sourced [Wevolver](https://www.wevolver.com/specs/falcon-9-v12-or-full-thrust-block-5) (Wikipedia also gives 42.6 m in its table) |
| Grid fins | four, 1.5 × 1.2 m | sourced [SpaceLaunchLive](https://spacelaunchlive.com/recovery/falcon-9-grid-fins/) (secondary) |
| Leg span, deployed | about 18 m | sourced [SpaceLaunchLive](https://spacelaunchlive.com/recovery/falcon-9-landing-legs/) (secondary) |
| Height with interstage : diameter | 12.9 | computed |
| Span : diameter | 4.9 | computed |
| Leg length, fin height on body, engine bell size | unknown | pick by eye against photos (design) |

Parts in build order: white cylinder (`loft`) with a sooted lower two thirds (`paint` tone, hard irregular edge); black interstage; nine bells (eight round one, sourced Wevolver); four grid fins as open lattice (real holes, a grid of thin `prism` bars); four legs as tapered triangular plates with a telescoping piston each; cold-gas nozzles near the top; a flat deck or pad with a marked circle.

Motion:
- Sourced times after liftoff for one mission, [NASA CRS-29](https://www.nasa.gov/blogs/spacestation/2023/11/09/nasas-spacex-crs-29-countdown-and-ascent-milestones/) (all approximate): boostback 2:34 to 3:28, entry burn 6:10 to 6:22 (12 s), landing burn 7:19, touchdown 7:36 (17 s). Play the landing burn at real time; it is already a good length.
- Legs: helium pressure extends them about 3 s before touchdown (sourced, SpaceLaunchLive legs page, secondary).
- Fins: stowed flat for ascent, out after separation (sourced, grid fins page). Deflection range unknown; wag ±10° (design) with the body leaning a degree or two the same way.
- Engine: one engine for the landing burn on many flights, three on some ([landing tests](https://en.wikipedia.org/wiki/Falcon_9_first-stage_landing_tests)). Merlin throttle 482 to 845 kN ([Full Thrust](https://en.wikipedia.org/wiki/Falcon_9_Full_Thrust)). Gimbal angle unknown; design ±5°.
- Speed: ease to zero exactly at deck contact; it cannot hover in this design (design: constant deceleration).
- Idle: fins-out descent, slow sway, puffs. Hover: run the landing burn.

Engraving: metal along the cylinder, highlight band one third in from the sun side; soot as broken vertical streaks; accent on the deck circle only. Still: legs just locked, plume splaying on the deck.

Failure modes: a stubby pencil (keep 12.9 : 1, use a portrait box); solid paddle fins; legs as a tripod of sticks; a clean white booster; symmetrical cartoon flame; fins at the bottom like a toy rocket.

Shared parts: lathed hull, grid lattice, piston leg, plume ghost, pad.

### 3. `planetary-rover` (kit `craft`)

Use: background job or crawl status that is honestly slow; empty state ("nothing found yet"); docs hero.

Reference drawings:
- [MSL-compressed-Rover.jpg, JPL](https://commons.wikimedia.org/wiki/File:MSL-compressed-Rover.jpg): CAD side view of rocker, bogie and pivots. It is the **stowed** pose, so use it for the linkage shape, not the spacing.
- Side silhouette in [Curiosity schéma.jpg](https://commons.wikimedia.org/wiki/File:Curiosity_sch%C3%A9ma.jpg): used for wheel spacing (small image, 400 × 111).
- Numbers: [NASA rover components](https://science.nasa.gov/mission/mars-2020-perseverance/rover-components/), [Rankin et al., mobility trending](https://www-robotics.jpl.nasa.gov/media/documents/2020-mobility-trending.pdf).

| Dimension (Perseverance) | Value | Tag |
|---|---|---|
| Length × width × height | 3.0 × 2.7 × 2.2 m | sourced, NASA |
| Wheel diameter | 0.525 m, six wheels | sourced, NASA |
| Grousers per wheel | 48, gently curved | sourced, NASA and [JPL press kit](http://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/spacecraft/perseverance_rover/) |
| Arm | 2.1 m, five degrees of freedom | sourced, NASA |
| Front-middle and middle-rear spacing | about 2.0 and 2.05 wheel diameters (1.05, 1.08 m) | estimated from the silhouette |
| Length : wheel diameter | 5.7 | computed |
| Curiosity wheel | 0.50 m dia, 0.40 m wide | sourced, Rankin |

Parts in build order: deck box (`prism`); six wheels as thin-walled drums with visible spokes (curved flexures behind the hub) and grousers; per side a rocker from the body pivot to the front wheel and back to the bogie pivot, the bogie carrying middle and rear wheels (`tube`, `twoBone` not needed); differential bar across the deck; mast with camera head (top at 2.2 m); arm folded across the front with a heavy turret; tilted finned power unit at the back; dish and whip antennas.

Motion:
- Top speed about 152 m/h (sourced, NASA) = 4.22 cm/s (computed); Curiosity's commanded maximum is 4.2 cm/s at 0.168 rad/s (sourced, Rankin).
- Ground speed = wheel: `v = ω·D/2`. At 0.525 m one turn takes 39 s and covers 1.65 m (computed; NASA says 65 inches). Grousers pass at 1.2 Hz (computed), so nothing aliases. Run it at the real rate and scroll the ground by `v·dt`.
- Suspension is passive (sourced, Rankin): each wheel follows the terrain, bogie angle from its two wheels, rocker from the front wheel and bogie pivot. Body pitch as the mean of the two rocker angles is what a differential does (inference). Measured extremes on Curiosity: bogie −21.3°, differential 9.4° (sourced, Rankin); use them as test limits.
- Middle wheels do not steer; the four corners do (sourced, Rankin). Turn in place is possible.
- Hover or focus: a rock passes under one side so the rocker and bogie visibly work while the deck stays nearly level. This is the whole point of the piece.

Engraving: metal on the box along its panels; wheels with strokes round the drum and dark grousers, never black discs; mast lens dark with one glint; accent on the mast head lens ring only. Still: one middle wheel up on a rock.

Failure modes: toy buggy (wheels too big, body too tall: hold 5.7 diameters long); wheels on independent springs; car tyres; wheels skating; a smiling two-eyed mast (the cameras are small and unequal); terrain that moves faster than the wheels.

Shared parts: wheel (with `vehicles`), rocker-bogie solver, arm links, dish, finned cylinder.

### 4. `capsule-descent` (kit `craft`)

The Apollo command and service module: a parachute descent for progress or "coming home" states, and the full CSM as a hero.

Reference drawings:
- [NASA: CSM and launch escape system cutaway](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad004.gif): tanks, radiators, RCS quads, high-gain antenna, parachute stowage. Looked at.
- [NASA: CSM and LM comparison](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad011.gif): side elevation, measured below.

| Dimension | Value | Tag |
|---|---|---|
| CM and SM diameter | 3.91 m | sourced [Wikipedia](https://en.wikipedia.org/wiki/Apollo_command_and_service_module) |
| CM length with probe and aft shield | 3.48 m | sourced, same |
| SM cylinder length | 4.52 m | sourced, same |
| SPS nozzle | 3.88 m long, 2.50 m exit | sourced, same (part is inside the SM) |
| CM cone side | about 33° from the axis | estimated from ad011 |
| CM flat apex | about 1.45 m across (0.37 D) | estimated from ad011 |
| Visible cone height | about 2.1 m (0.54 D) | estimated from ad011 |
| Visible nozzle | about 2.6 m long (0.67 D) | estimated from ad011 |
| High-gain antenna | four 0.79 m dishes round a 0.28 m square | sourced, Wikipedia |
| Main parachutes | three, 83.5 ft = 25.45 m | sourced [NASA history](https://www.nasa.gov/history/60-years-ago-apollo-parachute-development-and-testing/) |
| Drogues | two, 16.5 ft = 5.0 m | sourced, same |
| Pilot chutes | three, 7 ft | sourced, same |
| Main : capsule diameter | 6.5 | computed |
| Riser length, gore count | unknown | design: risers about 1.5 canopy diameters, 24 gores |

The SM drawing measured at 4.57 m against 4.52 sourced, so the drawing's scale is good.

Parts: CM as a `lathe` (rounded aft shield, straight cone, apex), tile or metal by state; SM cylinder with eight louvred radiator panels at the top and horizontal radiator lines low down; four RCS quads as four small bells on a cross; nozzle with two ruled stiffening rings and meridian lines; canopies with gores, suspension lines as single ink strokes.

Motion, parachute sequence (sourced, NASA history unless noted):
1. About 24,000 ft: forward heat shield pulled off by a 7 ft chute.
2. 1.6 s later: two drogues.
3. About 11,000 ft (Wikipedia says 10,700 ft): drogues released, three pilots pull the mains.
4. Mains open through two reefing stages (stage durations not confirmed here; design 6 s and 4 s).
5. Splashdown about 22 mph = 9.8 m/s with three mains (computed conversion).
- Idle: slow swing under the mains, period 6 to 8 s, canopies breathing and jostling each other (design). Hover or focus: replay from drogues. Real altitude changes are off-screen; scroll cloud or sea lines.
- CSM hero: slow roll (design); RCS puffs from opposite quads. Real SM thrusters: 100 lbf (sourced, Wikipedia), 12 ms minimum electrical pulse, thrust gone by about 65 ms (sourced [Apollo Operations Handbook, RCS section](https://www.ibiblio.org/apollo/ApolloProjectOnline/Documents/SMA2A-03-BLOCK%20II%20Volume%201%2019691015/aoh-v1-2-05-rcs.pdf)). Show a puff for 120 ms (design) and caption both.

Engraving: CM char as dense tile strokes on the aft shield; louvres as true parallel rules; canopy membrane strokes radiating along gores with alternate gores toned (this is the recognisable ring-sail look, simplified); accent on alternate gores of one canopy at most, or none. Still: three full mains, capsule tilted a few degrees.

Failure modes: capsule as a bell or thimble; canopies as umbrellas the same size as the capsule; one canopy; round cartoon porthole facing the viewer; rigid identical lines.

Shared parts: canopy, lathed hull, RCS quad, bell nozzle.

### 5. `relay-satellite` (kit `craft`)

Use: "connecting", sync and uptime states; the deploy sequence as a 4-step progress; small card size works.

Reference drawings: [MRO launch press kit](https://www.jpl.nasa.gov/news/press_kits/mro-launch-Aug05.pdf), page 35: two line views of the spacecraft with arrays, dish, struts and instruments labelled (rendered and looked at). It is already an engraving; the best single reference in this file.

| Dimension | Value | Tag |
|---|---|---|
| Height | 6.5 m | sourced, press kit |
| Width, arrays out | 13.6 m | sourced |
| Each array | 5.35 × 2.53 m, 3,744 cells on 9.5 m² | sourced |
| High-gain dish | 3 m | sourced |
| Width : dish | 4.5 | computed |
| Array aspect | 2.11 | computed |
| Gap between array inner edges | 2.9 m | computed (13.6 − 2 × 5.35; includes bus and yokes) |

Parts: bus as an irregular foil-wrapped box; two arrays, each two hinged leaves (estimated from page 35) on a yoke with a two-axis gimbal; 3 m `dish` on a jointed boom with a tripod feed and two small antennas on it; long thin radar antenna crossing the bus; telescope barrel and instrument boxes on the nadir face; small thrusters.

Motion:
- Deploy (sourced order, press kit): after separation the two arrays unfold, then the dish deploys and points. Arrays first about 2 s each leaf, dish 3 s (design; real durations unknown here).
- Idle: arrays turn slowly to hold the sun as the body keeps its instruments down; dish holds its own aim (arrays and dish are gimbaled, sourced). Science orbit takes 112 minutes (sourced); compressed ×120 that is 56 s (computed).
- Hover: dish swings to the viewer and sends three dashed arcs (design).

Engraving: cells on arrays with the travelling glint; foil on the bus; dish with concentric rules inside and a crescent highlight; accent on the feed. Still: fully deployed, three-quarter view.

Failure modes: the clip-art box with two blue rectangles (cure: yokes, hinges, the offset dish, unequal instruments); a dish facing its own panels; arrays centred perfectly on a cube.

Shared parts: cells, hinged panel, gimbal, dish, foil (stations, telescope).

### 6. `fold-telescope` (kit `craft`)

The James Webb Space Telescope. Use: setup wizard or onboarding progress (the real deployment is an ordered checklist); hero.

Reference drawings: [NASA unfolding sequence](https://science.nasa.gov/asset/webb/webbs-unfolding-sequence/) (rendered: stowed, pallets, sunshield, tensioned, secondary, wings, done; renders, not dimensioned). [Mirrors](https://science.nasa.gov/mission/webb/webbs-mirrors/), [sunshield](https://en.wikipedia.org/wiki/James_Webb_Space_Telescope_sunshield).

| Dimension | Value | Tag |
|---|---|---|
| Sunshield | 21.197 × 14.162 m, five layers | sourced [Wikipedia](https://en.wikipedia.org/wiki/James_Webb_Space_Telescope) |
| Primary mirror | 6.5 m, 18 hexagons, three on each folding wing | sourced NASA mirrors |
| Segment flat to flat | 1.32 m | sourced NASA mirrors |
| Secondary mirror | 0.74 m, on folding booms | sourced NASA mirrors |
| Sunshield length : width | 1.50 | computed |
| Sunshield length : mirror | 3.26 | computed |
| Secondary distance, boom lengths, layer spacing | unknown | estimate from the NASA graphic |

Parts: 18 `hexplate`s in two rings round an empty centre (6 + 12), wings are the three outer plates each side; a black cone at the centre; three thin booms to a small round secondary; kite-shaped sunshield as five stacked `membrane` sheets, each a little smaller below (sourced: layer 1 is largest), with seam grid; two mid-booms with spreader bars; bus and solar panel on the warm underside; radiator behind the mirror.

Motion, deployment ([NASA timeline](https://science.nasa.gov/asset/webb/james-webb-space-telescope-post-launch-deployment-timeline), [sunshield page](https://en.wikipedia.org/wiki/James_Webb_Space_Telescope_sunshield)):
1. 30 min: separation and solar array. Hour 2: high-gain antenna.
2. From day 2.5: sunshield pallets fold down, tower lifts the telescope about 2 m.
3. Mid-booms extend (3 h 19 min and 3 h 42 min, one side then the other); layers tensioned one by one, finished about day 10.
4. From day 6: secondary booms, then the two mirror wings. The NASA page places these from day 6, before tensioning finished on the sunshield page's dates; the two accounts disagree on order. Use the NASA graphic's order: shield, tension, secondary, wings.
5. Then the segments are aligned (days 60 to 90).
- Play in 20 s with a day counter (design). Idle after: still, a very slow yaw. Hover: segments tilt individually and snap into one surface, the glint becoming one highlight.

Engraving: hexagons nearly bare with one shared diagonal tone so they read as one mirror, seams ruled; sunshield as membrane with five visible edges; bus in foil; accent on the mirror segments as a tint at most. Still: fully deployed.

Failure modes: a honeycomb badge on a trapezium (cure: depth of five layers, thin booms, hollow centre); 19 hexagons; a mirror lying flat on the shield (it stands upright); a tube telescope.

Shared parts: hexplate, membrane, boom, foil, cells.

### 7. `station-array` (kit `craft`)

One side of the ISS truss: a segment, the alpha joint, and two pairs of wings. Use: power or capacity gauge (arrays turning to the sun), follow-the-sun clock, dashboard header (very wide).

Reference drawings: no dimensioned drawing was opened. [SARJ paper](https://ntrs.nasa.gov/api/citations/20100003841/downloads/20100003841.pdf) has a joint overview figure (text read, figure not looked at). Silhouette is **estimated**; check a NASA photo before building.

| Dimension | Value | Tag |
|---|---|---|
| Truss length, whole station | 94 m (end to end 109 m) | sourced [NASA facts](https://www.nasa.gov/international-space-station/space-station-facts-and-figures/) |
| Wing | 35 × 12 m | sourced [Wikipedia](https://en.wikipedia.org/wiki/Electrical_system_of_the_International_Space_Station) |
| Stowed blanket box | 4.57 m long, 0.51 m deep | sourced, same |
| Alpha joint race ring | about 3.2 m | sourced SARJ paper |
| Segment P3/P4 | 13.7 × 4.8 m | sourced [Integrated Truss](https://en.wikipedia.org/wiki/Integrated_Truss_Structure) |
| Roll-out array (iROSA) | about 19 × 6 m | sourced [Spaceflight Now](https://spaceflightnow.com/2023/06/09/us-eva-87-coverage/) |
| Wing aspect | 2.92 | computed |
| Joint : wing width | 0.27 | computed |

Parts: `truss` with visible bays; alpha joint as a toothed ring (a bull gear drives it, sourced paper); beta gimbal at each wing root; each wing a central lattice mast with two blankets, a box at each end, fold creases across; iROSA lying over part of the inner wing, half its width, canted 10° ([ROSA](https://en.wikipedia.org/wiki/Roll_Out_Solar_Array)); white accordion radiators at right angles to the arrays.

Motion:
- Alpha joint: one turn per orbit of about 90 minutes (sourced paper), 4°/min (computed). At ×60, 4°/s. Caption both.
- Beta gimbal: small slow correction for the sun's angle to the orbit ([electrical system](https://en.wikipedia.org/wiki/Electrical_system_of_the_International_Space_Station)). Rate unknown from an opened source; design ±2° wobble.
- Everything outboard of the alpha joint turns together; inboard does not. A test should assert it.
- Hover or focus: an iROSA unrolls from a drum over 4 s (real about 10 minutes, sourced Spaceflight Now).

Engraving: cells, blankets bowing very slightly; truss in line only, no hatching; radiators pale with fold rules; accent on the joint ring. Still: wings at an angle that shows both faces' difference.

Failure modes: flat blue ladders; arrays flapping or turning about the wrong axis (alpha turns about the truss, beta about the wing's long axis); truss as a solid bar; moiré from cell grids at thumbnail size (drop the grid below a size).

Shared parts: truss (bridges, cranes), cells, rotary joint, roll-out drum.

### 8. `orbiter` (kit `craft`)

The Space Shuttle orbiter in orbit, doors open. Use: hero; open/closed state for a session or service window; archive or retrospective page.

Reference drawings (all NASA, looked at unless said):
- [Three-view with dimensions](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/e3-6.htm)
- [Component sizes](https://www.nasa.gov/wp-content/uploads/static/history/diagrams/e3-4.htm)
- [Payload bay door mechanisms](https://ntrs.nasa.gov/api/citations/19790014389/downloads/19790014389.pdf) (figures rendered)
- [Flight control effectors workbook](https://ibiblio.org/apollo/Shuttle/383446main_fcs_effectors_workbook_21002.pdf) (text read)

| Dimension | Value | Tag |
|---|---|---|
| Length | 37.24 m (the side view also dimensions 32.82 m, to a point short of the tail) | sourced three-view |
| Wingspan | 23.79 m | sourced |
| Height, gear down | 17.25 m; 14.12 m from body flap to fin tip | sourced three-view |
| Vertical stabiliser | 8.01 m | sourced e3-4 |
| Payload bay | 18.3 × 4.6 m | sourced e3-4 |
| Body flap width | 6.1 m | sourced e3-4 |
| Elevons | 4.2 m and 3.8 m, two per wing | sourced e3-4 |
| Radiators | on the forward 9.1 m of each door | sourced door paper |
| Length : span | 1.57 | computed |
| Bay : length | 0.49 | computed |

Parts: fuselage `loft` with the flat belly and blunt nose traced from the three-view; double-delta wing (kinked leading edge) with a thin section; fin with split rudder; two OMS pods; three main engine bells in a triangle plus two small; two door halves hinged along the sides; radiator panels inside; a tile edge: black belly and nose cap, white upper surfaces.

Motion:
- Doors: open to 3.11 rad, 178° (sourced door paper); radiators then lift 35.5° off the door. Closing order is left door, right door, then centreline latches, and opening is basically the reverse (sourced). 32 latches, 16 on the centreline. Door drive time unknown (the paper flags a fault if a door is not ready after 126 s). Design: 4 s a door on hover, latches rippling first.
- Speedbrake: rudder halves split to 98.6° included at most; rudder ±27.1°; elevons +18°/−33° and body flap −11.7°/+22.5° by software limit (all sourced workbook). Ground checkout drives the speedbrake at 2.7°/s and elevons at 5.8°/s (sourced): use those real rates for an entry-mode behaviour.
- Idle: slow attitude drift, rare thruster puff. Minimum pulse for the Shuttle thrusters: unverified, do not caption one.
- Main engines are off in orbit; never draw them firing with the doors open.

Engraving: tile strokes (offset squares) on black areas that stay black in dark themes, white areas left nearly bare with sparse panel lines, door interiors and radiators finely ruled; accent on nothing but perhaps a payload. Still: doors and radiators open, seen from above and ahead.

Failure modes: airliner with a black nose; a plain triangular wing; round windows along the side; doors opening like car doors or barely to 90°; engines in a row.

Shared parts: fuselage loft and wing (with air), tile, hinge, latch row, bell nozzle.

## Shared parts, for synthesis

| Part | Subjects here | Elsewhere likely |
|---|---|---|
| bell nozzle (`lathe` with rings) | lander, capsule, orbiter, booster | Saturn V |
| plume and puff ghost | all eight | rail steam, air, water |
| dish with feed | satellite, station, rover, lander, CSM | buildings (observatory) |
| cells (solar array) material | satellite, telescope, station | buildings |
| foil material | lander, satellite, telescope | none |
| membrane (sagging sheet) | telescope, parachutes | airships, sails, roofs |
| truss | station, lander legs | bridges, cranes |
| hinge and unfold driver (angle against time, ordered steps) | satellite, telescope, station, orbiter | bridges (bascule) |
| RCS quad | lander, CSM | |
| wheel with grousers, ground scroll | rover | road, rail |
| pad or footpad on strut | lander, booster | air (helicopter skids differ) |

## Refinements to existing pieces

None proposed: no existing piece is in this territory.

## Gaps a builder should know

- No dimensioned drawing for the booster, the station or the telescope. Their silhouettes need a photo check before geometry.
- Rover wheel spacing comes from a 400 px silhouette.
- Parachute reefing durations, riser lengths and main-chute descent profile are not sourced.
- Falcon fin size, leg span and leg timing rest on one secondary site.

## Pages opened

Rendered in Chrome and looked at:
- https://www.nasa.gov/wp-content/uploads/static/history/diagrams/ad004.gif , ad002.gif, ad011.gif, ad018.gif (same folder), e3-6.htm, e3-4.htm
- https://science.nasa.gov/mission/mars-2020-perseverance/rover-components/
- https://science.nasa.gov/asset/webb/webbs-unfolding-sequence/
- https://www.spacex.com/vehicles/falcon-9/
- Wikimedia Commons media searches (LM, Curiosity, rocker-bogie, Webb, Falcon 9, MRO, Mars 2020) and the previews of MSL-compressed-Rover.jpg and Curiosity schéma.jpg

PDF pages rendered locally and looked at: Rogers LM landing gear, shuttle door mechanisms, Rankin mobility, MRO press kit p. 35.

Fetched as text or PDF: Wikipedia (Apollo CSM, Apollo LM, ISS electrical system, Integrated Truss Structure, Roll Out Solar Array, JWST, JWST sunshield, R-4D, Space Shuttle orbiter, Falcon 9 Full Thrust, Block 5, v1.1, first-stage landing tests); science.nasa.gov (Webb timeline, Webb mirrors); NASA (parachute history, CRS-29 milestones, station facts, iROSA article, final-iROSA blog, Apollo 11 timeline, shuttle and Apollo diagram indexes); JPL (Mars 2020 rover press kit, rover wheel sizes image, MRO press kit); NTRS (19730010151, 20100003841, 19730017174, 19940028789, 19790014389, 20100042393); ibiblio (FCS workbook, Apollo RCS handbook); Wevolver; SpaceLaunchLive (grid fins, legs); Spaceflight Now (EVA 87).

Failed, nothing taken from them:
- 404: nasa.gov ALSJ `CSM12_Earth_Landing_Subsystem`, `CSM06_Command_Module_Overview`, `tnD6850LMLandingGearSubsytem.pdf`, `ApolloDescentGuidnce.pdf`; nasa.gov `reference/spacewalks-iss-solar-arrays/`; nasa.gov `19740003586_aer_tn-d7437` path; spacex.com `falcon-users-guide-2021-09.pdf`.
- Over the 10 MB fetch limit: Shuttle News Reference (archive.org), arxiv 2304.04869, Rankin wheel damage 2022, JPL TRCTL 2018, NTRS 19690029231.
- Timed out: science.ksc.nasa.gov `sts_coord.html`, `sts-mechsys.html`.

Injection: one WebSearch result summary (the query on Falcon 9 leg span, grid fins and landing burn) said one result held embedded text addressed to an AI summariser. The text and its page were not shown, so it cannot be quoted or located. Nothing was done with it. No instructions were found in any page opened directly.
