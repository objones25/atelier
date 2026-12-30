# Sci-fi subjects: spaceships that don't exist yet

Researched 2026-12-27. Question: which unbuilt spaceships can be drawn as live engraved plates on the creatures runtime, with proportions and behaviour taken from published studies?

Nothing was prototyped and no code or art was copied. Numbers are tagged **sourced** (the linked page says it), **computed** (arithmetic from sourced or design values, run in python), **estimated from** a named drawing, or **design** (a starting value, reason given). Remarks about films, games and books in the originality notes are from general knowledge and were not checked unless linked.

Real spacecraft ([subjects-space](subjects-space.md) in the main research set) and the Saturn V and saucer ([machines](machines.md)) are not repeated.

## Proposed pieces, ranked

All are kit `craft` (or a `ships` kit, if sci-fi is kept apart). Ranking is my judgement of silhouette first, then how much the behaviour rewards waiting.

| # | Name | What it is | Identifier at 64 px | Behaviour |
|---|---|---|---|---|
| 1 | `pulse-ship` | a ship driven by small nuclear charges exploding behind a plate | a slab plate on stilts, explosion under it | engine start |
| 2 | `ring-sail` | a laser-pushed sail that brakes by leaving its own rim behind | a scalloped gored sail pulling a small craft on rigging lines | stage separation |
| 3 | `ice-ark` | a generation ship carrying its fuel as a ball of ice at the bow | a ball bigger than the hull behind it | spin-up, then the ball shrinking |
| 4 | `droplet-hauler` | a freighter whose radiator is a sheet of falling hot droplets | a huge stippled triangle beside a thin spine | curtain lights up stream by stream |
| 5 | `fusion-probe` | an uncrewed two-stage star probe | a cluster of spheres over a wide bell | first stage drops, second lights |
| 6 | `flip-fighter` | a fighter that turns end over end to brake, then docks | a long barbell with two folding vanes | flip and dock |
| 7 | `bola-liner` | a liner and its cargo spun on a tether for gravity | two masses joined by a long line | reel out and spin up |

### 1. `pulse-ship` (a nuclear-pulse spaceship)

Small charges are thrown out behind the ship, explode, and shove a thick plate; two stages of shock absorbers turn the hammer blows into a steady push. It was studied in the 1960s as Project Orion and never flown.

**Silhouette.** A plate wider than the hull, held away from it on a row of pistons with daylight between them.

**Grounding.** General Atomic's [Nuclear Pulse Space Vehicle Study, vol. III](https://www.classe.cornell.edu/~seb/celestia/orion/files/19770085619_1977085619.pdf) (NASA contract, 10 m reference module, drawings in Figs 2.15 and 3.8). Background: [Project Orion](https://en.wikipedia.org/wiki/Project_Orion_(nuclear_propulsion)).

| Item | Value | Tag |
|---|---|---|
| Pusher diameter | 10 m | sourced, study |
| Basic module length, absorbers neutral | 21 m | sourced, study |
| Minimum payload spine | 12 m long, 3.2 m outer diameter | sourced, study |
| Dry module mass | 90,946 kg | sourced, study |
| Pusher share of module mass | about 60% | sourced, study |
| Thrust | 3.5 MN | sourced, study |
| Pulse unit | 141 kg, one every 0.86 s | sourced, study |
| Units carried in the body | 900, more in jettisonable magazines of 92 | sourced, study |
| Time to use the body store | 774 s | computed |
| First stage | concentric gas-filled tori at about 100 psi, travel about 0.4 of neutral height | sourced, study |
| Second stage | one ring of six double-acting pistons | sourced, study |
| Oscillation per pulse | tori 4.5 cycles, pistons half a cycle | sourced, study |
| Coast state | tori pumped down to about 1/3 height inside a protective skirt | sourced, study |
| Side layout from the bow of the plate | plate and tori 0 to 2.5 m; open absorbers to 11 m; body 8.4 m wide to 21 m; magazine cluster about 9 m wide to 30 m; crew cap to about 36 m | estimated from Fig. 2.15, about 1 m either way |
| Tori height and travel | 2.3 m, so 0.9 m | estimated, then computed |
| Piston stroke | 2 m | design: visible at plate size; the study figure was not read |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle is coast: tori flat under the skirt, ship still except a slow magazine carousel (design). Engine start on hover or button, all real time:

1. 0 to 2.5 s: the tori inflate from 1/3 to full height. The whole ship above the plate "stands up" by about 1.5 m (computed from 2.3 m). This is the wait that pays off.
2. 2.5 to 3.0 s: a ring of oil strokes sprays upward from nozzles in the tube that pokes through the plate, coating its underside, the face toward the burst (the study's anti-ablation coat).
3. 3.0 s: one charge drops through the hole in the plate.
4. 3.3 s: burst. The plate jumps first; tori squash and ring 4.5 times (5.2 Hz, computed, under the 15 Hz limit); pistons stroke once; the hull follows last and smoothly; the spine and capsule lag about 80 ms (design).
5. Pulses repeat every 0.86 s, six in all (bounded), then coast and re-compress.

Weight is in the plate: it moves sharply and everything above it moves softly. The burst is 1.2 Hz; it must stay a local ruled star, never a full-canvas flash.

**Reduced motion still:** tori mid-squash, one burst under the plate, pistons visibly short.

**Engraving.** Plate and tori: metal (25), strokes round the axis, bare band on each torus. Pistons: metal along the axis, gaps left paper. Body and magazines: metal with varied panel lines (`row`). Burst: vapour (28), straight strokes radiating from a bare centre, ink-density only, so it holds in dark themes and forced colours. Accent: the pulse unit in flight.

**Uses.** A release hero: "Build 4.2 is under way" with the pulse count as build steps (sample data). A queue page where each pulse consumes one item from the magazine counter (sample). `describe()`: "Pulse ship under way, 5 of 6 charges fired, shock absorbers compressed."

**Hardest part.** The two-stage spring motion that reads as mass. Use two damped oscillators driven by the pulse clock (tuned to the 4.5 and 0.5 ratios), not keyframes. **Looks cheap if** it becomes a bouncing toy rocket with a cartoon explosion: cure with the small travel, the hull barely moving, and a ruled burst with no fireball.

**Originality.** Orion-style ships appear in the novel *Footfall* and the TV series *Ascension*. Ours is drawn from the study's own module: exposed absorber gap, scalloped magazine cluster, no streamlined shell.

### 2. `ring-sail` (a laser-pushed lightsail that comes home)

**Status, 2026-12-27: set aside.** Two silhouettes failed the blind test at 64 px (read as an umbrella or a satellite dish). The last silhouette pulls a craft on rigging; the motion below still has the payload at the sail's centre.

A sail kilometres wide is pushed by a laser at home. To stop, the middle detaches, turns round, and the abandoned rim reflects the beam back onto it.

**Silhouette.** Before separation: a wide, billowed sail of thin gores with a scalloped rim, a seam ring at 0.32 of its radius, and rigging lines converging on a small craft that it pulls. Sail diameters follow the table; the craft, its trailing position and the billow are drawn large and not to scale (design: Forward's payload sits at the sail's centre).

**Grounding.** Robert Forward's 1984 round-trip design, as summarised in [Centauri Dreams](https://www.centauri-dreams.org/2013/10/22/laser-technologies-for-starflight/) and [an earlier post](https://centauri-dreams.org/?p=175), with stage figures in the [Solar sail](https://en.wikipedia.org/wiki/Solar_sail) table. I did not read the paper itself.

| Item | Value | Tag |
|---|---|---|
| Destination | Epsilon Eridani, 10.5 light years | sourced, Centauri Dreams |
| Outbound sail | 1,000 km, 78,500 t | sourced, table |
| First inner stage | 320 km, 7,850 t | sourced, table |
| Return and final stage | 100 km, 785 t | sourced, table |
| Acceleration | 0.3 g | sourced, table |
| Mission | 51 years, 5 of them exploring | sourced, table |
| Diameter ratios | 1 : 0.32 : 0.1 | computed |
| 320 km disc share of area | 10.2%, matching 10% of mass | computed |
| Inner stage turns to face the ring | yes | sourced, quote of the paper in the Centauri Dreams comments |
| Gores and seams | 24 sectors of slightly unequal width | design |
| Film billow | 1% of radius | design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: the whole sail turns at one revolution per 40 s (design), thin parallel beam rules arriving from one side. Separation on hover, time compressed and captioned:

1. 0 to 1 s: a seam ring at 0.32 radius opens a hairline all round.
2. 1 to 4 s: the disc drifts ahead on the beam; the rim lags and relaxes, its billow reversing late.
3. 4 to 6 s: the disc flips to face the rim. It is the only fast thing on the plate, and the payload at its centre swings last.
4. 6 to 8 s: beam rules now strike the rim, turn, and converge on the disc from the far side. The disc slows; the rim runs away and shrinks.
5. A second press repeats it one level down: a 0.1 disc leaves a ring inside the 0.32 disc.

**Reduced motion still:** stage 4, disc facing the rim, reflected rules drawn.

**Engraving.** Film: foil (29), one tone per gore with hard jumps, so it reads as mirror and not paper. Seams and rigging: ink lines (`cable`). Beam: evenly ruled dashed lines, never a glow. Accent: the payload pod.

**Uses.** A roadmap hero where each stage is a phase that gets left behind (sample milestones). A "handover complete" empty state. `describe()`: "Ring sail braking: the outer ring is reflecting the beam back onto the inner disc."

**Hardest part.** A thin disc that has form at every angle: give it a slight cone and rim thickness, or it vanishes edge-on (keep the view pitch 25 degrees or more). **Looks cheap if** it reads as two frisbees: cure with gores, rigging to the payload, and the visible beam geometry.

**Originality.** Halo-style ring worlds are thick habitats; this is a flat mirror film with its centre gone. The solar-sail ship in *Star Wars* episode II has spread petals.

### 3. `ice-ark` (a generation ship)

**Silhouette.** A ball of frozen fuel far wider than the three drums stacked behind it.

**Grounding.** The Enzmann starship: [Wikipedia](https://en.wikipedia.org/wiki/Enzmann_starship) and [Centauri Dreams on the 1973 version](https://www.centauri-dreams.org/2013/05/16/the-enzmann-solution).

| Item | Value | Tag |
|---|---|---|
| Ball | frozen deuterium, 3 million tons (1964) or 12 million (1973) | sourced, both |
| Ball diameter | 1,000 ft (305 m) | sourced, Centauri Dreams |
| Habitat | three identical cylinders, 91 m wide and long, end to end on a core | sourced |
| Core | 50 ft (15 m) diameter | sourced, Centauri Dreams |
| Overall length | about 610 m | computed from the 1973 version's 1,000 ft ball and 1,000 ft cylinder, Centauri Dreams |
| Ball plus drums | 578 m, leaving about 30 m for engines | computed |
| Engines | 8 early, 24 later | sourced |
| Crew | 200, growing to 2,000 | sourced, Centauri Dreams |
| Spin | habitat spins about the long axis | sourced, Centauri Dreams |
| Spin rate | 3 rpm, 0.46 g at 45.5 m radius | computed; design choice between comfort (2 rpm) and weight; 1 g would need 4.4 rpm |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: drums turn once per 20 s (3 rpm, real), with one docking hatch and uneven ports so the turn is visible; middle drum counter-marked, ball still. Behaviour: the voyage, 60 years in 8 s. Engines pulse at a displayable 2 Hz (design), the ball shrinks and grows new facets from the stern side, a year counter runs. Then turnover: the ship swings 180 degrees over 4 s with the ball lagging in the sense that the slender stern whips round it. **Still:** ball about two thirds, drums lit from one side.

**Engraving.** Ice needs a new material (described, no number): **frost**, large irregular facets left mostly paper, short crossed strokes only along facet edges and on the shadow side. Drums: metal (25) along the axis, rings at deck spacing. Accent: one lit hatch.

**Uses.** A long-running-job page: ball radius is work remaining (sample). A project "about" hero with years elapsed. `describe()`: "Ice ark in year 34, fuel ball at 41 percent, habitat spinning at 3 rpm."

**Hardest part.** The ice: a smooth sphere reads as a moon. **Cure:** flat facets, a visible mesh or tank straps, chips. **Looks cheap if** drums are three equal tin cans; vary ports, docks and radiators per drum.

**Originality.** Nearest is *Discovery* from *2001*, a [sphere and engines on a long spine](https://en.wikipedia.org/wiki/Discovery_One) (sphere 12 m on a 122 m ship in the novel). Here the sphere is 305 m of about 610 and there is no thin spine. Never put windows or pod bays in the ball.

### 4. `droplet-hauler` (a cargo spaceship)

Waste heat leaves as billions of hot droplets sprayed from an arc of nozzles and caught at a point. The radiator is the sail-like body of the ship.

**Silhouette.** A large stippled triangle: wide nozzle arc, collector at the apex, beside a thin spine with cargo drums.

**Grounding.** NASA Lewis status report [TM-89852](https://ntrs.nasa.gov/citations/19870010920) (Figs 3 and 6; read from page scans and OCR) and [Liquid droplet radiator](https://en.wikipedia.org/wiki/Liquid_droplet_radiator).

| Item | Value | Tag |
|---|---|---|
| Shape | streams converge from a curved generator to a centrifugal collector | sourced, both |
| Droplet diameter | 50 to 500 micrometres | sourced, TM |
| Droplet speed | 3 to 30 m/s | sourced, TM (OCR) |
| Clean capture | 250 um at 16 m/s, 35 degree incidence | sourced, Wikipedia |
| Streams | millions (10^6 to 10^7) | sourced, TM (OCR) |
| Triangle against rectangle | up to 40% lighter, half the area | sourced, Wikipedia |
| Generator | separate modules on an arc, each with a shut-off valve | sourced, TM |
| Sheet | 120 m long, 60 m wide | design: 2:1 keeps the apex sharp at plate size |
| Fill time at 30 m/s | 4 s; at 10 m/s, 12 s | computed |
| Spine and drums | 150 m; six drums of 12 m, slightly unequal | design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: droplet dashes run nozzle to apex, all converging, slowest reading at the wide end; booms flex barely. Behaviour: cold start. 0 s the two booms unfold on hinges (2 s); then nozzle modules open one by one from the centre out, each sending a front that takes 4 s to reach the apex; one module sputters, its valve closes and a clean gap stays. Droplet flight is real time. **Still:** sheet two thirds filled, fronts staggered, one gap.

**Engraving.** Droplets are dots and short dashes on converging lines, density rising toward the apex (which is true, the sheet narrows). No outline round the sheet; the booms give the edge. Collector and nozzles: metal. Accent: the collector.

**Uses.** A throughput or pipeline header where streams are workers and a shut valve is a failed one (sample). A 503 page: "radiator offline, curtain dry". `describe()`: "Droplet hauler running, 23 of 24 nozzle banks spraying."

**Hardest part.** A few thousand moving dashes within 4 ms: keep positions in a static buffer and animate the phase `u` in the shader, which is a runtime change. **Looks cheap if** it is a solid grey triangle or confetti: cure with visible separate streams and paper between them.

**Originality.** A solid black triangle reads as a *Star Wars* Star Destroyer, so it must never be filled. Film ships with radiators, such as *Avatar*'s Venture Star ([noted here](https://www.projectrho.com/public_html/rocket/heatrad.php)), use solid panels.

### 5. `fusion-probe` (an uncrewed interstellar probe)

**Silhouette.** A knot of spherical tanks round a stubby core, over a bell wider than any of them.

**Grounding.** The British Interplanetary Society's Project Daedalus, as tabulated on [Wikipedia](https://en.wikipedia.org/wiki/Project_Daedalus).

| Item | Value | Tag |
|---|---|---|
| Length | 190 m | sourced |
| Mass | 54,000 t, of it 50,000 t fuel; payload 450 t | sourced (the same page also says 500 t) |
| Stage 1 | dry 1,690 t, fuel 46,000 t, 7.54 MN, 2.05 years | sourced |
| Stage 2 | dry 980 t, fuel 4,000 t, 663 kN, 1.76 years | sourced |
| Speed after each stage | 0.071 c, 0.12 c | sourced |
| Fuel pellets | 250 per second, magnetic nozzle | sourced |
| Second-stage bell | 40 m, later used as the radio dish | sourced |
| Bow shield | beryllium disc up to 7 mm | sourced |
| Sub-probes | 18 | sourced |
| First-stage bell | 100 m | design: from the plate's proportions, unsourced |
| Tanks | six on stage 1, four on stage 2 | design: the page's artwork shows a cluster; count not checked |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: pellet pulses shown at 5 Hz as a ring of strokes in the bell mouth; the caption says 250 Hz. Behaviour: staging. Pulses stop; 1 s of nothing; latches open; the huge empty first stage falls behind, tumbling very slowly; stage 2 bell stands clear; first pulses light at 1 Hz and quicken; later a press throws out sub-probes that fan ahead. **Still:** just separated, a gap between stages.

**Engraving.** Tanks: foil (29) or metal with meridian strokes. Bell: metal, strokes along the meridians, inner face darker. Exhaust: vapour in evenly spaced shells. Accent: the bow payload.

**Uses.** Two-phase process page (sample); a "launched, no return" archive notice. `describe()`: "Probe on second stage, 11 sub-probes released."

**Hardest part.** Overlapping spheres need outlines where they touch: offset them in depth so the runtime's depth-step outline fires. **Looks cheap if** it is a bunch of balloons: add the truss, strap rings and pipework.

**Originality.** Sphere-cluster tankers are common in hard-sci-fi art and games; the oversize bell and the drop of a whole stage set it apart.

### 6. `flip-fighter` (a fighter)

It cannot bank. To brake it turns over and fires the same engine backwards; small thrusters at the two ends start and stop the turn.

**Silhouette.** A long barbell: thruster quads on short booms at nose and tail, two triangular radiator vanes in one plane only.

**Grounding.** Thrusters are the [R-4D](https://en.wikipedia.org/wiki/R-4D), 490 N, clustered in quads on Apollo. Docking follows the International Docking System Standard: [Rev F](https://ntrs.nasa.gov/api/citations/20220011643/downloads/IDSS%20IDD%20Rev%20F%20Final_07262022.pdf) and [summary](https://en.wikipedia.org/wiki/International_Docking_System_Standard).

| Item | Value | Tag |
|---|---|---|
| Length, mass | 18 m, 18 t | design: airliner-nose scale with a crew of one |
| Flip thrust | 3,920 N at each end, 8 m apart | design: eight R-4D per end |
| Inertia | 486,000 kg m2 (uniform rod) | computed, a rough model |
| 180 degrees, full thrust then full counter-thrust | 14.0 s, peak 26 deg/s | computed |
| Closing speed at docking | 0.05 to 0.10 m/s | sourced, Rev F |
| Lateral speed limit | 0.04 m/s | sourced, Rev F |
| Guide petals | three, inward; outline diameter 1,200 mm | sourced, Rev F |
| Hard capture | 12 hook pairs | sourced, Rev F |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: tiny attitude puffs, one end at a time, with the hull drifting the other way. Behaviour: 0 s vanes fold (1.5 s, the nose dips against them); opposite puffs at both ends; 7 s of spin-up and 7 s of counter-puffs with no coast between; overshoot of 2 degrees and one correcting puff; main engine lights. A second press docks: the last metre at 0.1 m/s takes 10 s, petals mesh, soft ring draws in, hooks tick shut round the collar. **Still:** broadside, mid-flip, two puffs showing.

**Engraving.** Hull: metal (25) along the spine. Vanes: fine parallel tubes as ruled lines. Puffs: vapour. Accent: the docking collar.

**Uses.** An undo or rollback confirmation ("turning back to v2.3", sample); a connection status card that docks on success. `describe()`: "Fighter flipping to brake, 120 of 180 degrees."

**Hardest part.** A slow turn that does not look like a CSS rotate: rotate about the centre of mass, with vane fold shifting it. **Looks cheap if** it grows wings and a canopy: none of either. **Originality.** Flip-and-burn is familiar from *The Expanse*, and *Babylon 5*'s Starfury carries thrusters on four booms in an X. Keep the booms fore and aft on one spine, never an X.

### 7. `bola-liner` (a passenger ship with spin gravity)

**Silhouette.** A crew module and a heavier cargo mass at the two ends of a long straight line. This is the weakest at 64 px, hence last.

**Grounding.** [Artificial gravity](https://en.wikipedia.org/wiki/Artificial_gravity): no Coriolis trouble is generally expected at 2 rpm or less. [Gemini 11](https://en.wikipedia.org/wiki/Gemini_11) spun two craft on a 30 m tether for about 0.00015 g. [Momentum exchange tether](https://en.wikipedia.org/wiki/Momentum_exchange_tether) for rotating tethers.

| Item | Value | Tag |
|---|---|---|
| Crew radius for 1 g at 2 rpm | 224 m, rim speed 46.9 m/s | computed |
| For 0.38 g at that radius | 1.23 rpm | computed |
| Turn period at 2 rpm | 30 s | computed |
| Mass ratio crew:cargo | 1:2, so radii 2:1 about the hub | design: the lever rule is visible |
| Drawn tether | about one sixth of scale, with a break mark | design: true length would shrink the modules to dots |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: one turn per 30 s about the true centre of mass, not the middle. Behaviour: reel out from docked (6 s), the line sagging slightly, thrusters puff tangentially, it pulls straight, a little loose object inside the crew module settles to the floor. **Still:** 30 degrees off horizontal, line taut.

**Engraving.** Tether: a braided double ink line (`cable`). Modules: metal, ports. Accent: the hub marker at the centre of mass.

**Uses.** A balance or load page where cargo mass moves the hub (sample); a loading state with a 30 s turn. `describe()`: "Liner spinning at 2 rpm, 1 g at the crew end."

**Hardest part and cheap look.** It reads as a dumbbell icon: asymmetric ends and visible reels help. **Originality.** The film *Stowaway* uses a [450 m tethered counterweight](https://en.wikipedia.org/wiki/Artificial_gravity); ours shows the reeling and the off-centre hub, with no ring or capsule styling.

## Shared parts and gaps

Planned helpers from `subjects-shared.md` (`machine-geom.js`, not yet built):

| Helper | Ships that need it |
|---|---|
| `lathe` | pulse-ship (plate, tori), ring-sail (cone disc), ice-ark, fusion-probe (bells, tanks), flip-fighter |
| `prism` / `box` | pulse-ship body, hauler drums, bola modules |
| `truss` | hauler booms, fusion-probe frame, pulse-ship spine |
| `hinge` | hauler booms, fighter vanes, petals |
| `cable` | ring-sail rigging, bola tether |
| `row` | ports, panel lines, gores, nozzle modules |
| `rotor` / `displayRate` | ice-ark ports, fusion pulses |

Missing from the plan:

- A pulse clock with damped-spring stages (pure, testable): pulse-ship, fusion-probe.
- `rcsPuff(mesh, at, dir, age)`: fighter, bola, also lander and capsule.
- `beats(list, t_s)`, a timed beat-list player, used by all seven.
- A stream of dashes animated by phase in the shader (hauler).
- An open annular or circular sheet with gores and billow (`tension()` may do it; not checked).

Materials: 25 metal, 28 vapour, 29 foil cover everything but the ice. One new material is asked for: **frost** (ice-ark).

Tests to write from the tables: pulse period 0.86 s; tori travel 0.4 of height with 4.5 cycles per pulse; sail diameter ratios; spin rate from radius; droplet front time; docking closing speed within 0.05 to 0.10 m/s; flip time from inertia and torque.

## Weak spots

- Pulse-ship lengths other than 10, 21 and 12 m are read off a scanned drawing; the piston stroke is a design value.
- Forward's figures are second-hand. The table gives 78,500 t where Centauri Dreams says 80,000 t, and its 0.3 g does not obviously fit the same post's speed timeline. The paper was not read.
- Enzmann sources disagree on fuel mass (3 or 12 million tons) and engine count (8 or 24). The 305 m ball is the 1973 version; 600 m is quoted for the 1964 one.
- Daedalus tank counts and first-stage bell are unsourced.
- TM-89852 numbers come from OCR of a scan.
- Fighter mass, inertia and thrust layout are invented; only the thruster rating and docking limits are sourced.
- Originality remarks were not checked image by image.

## Pages opened

Rendered with headless Playwright:

- en.wikipedia.org: Enzmann_starship, Project_Daedalus, Project_Orion_(nuclear_propulsion), Liquid_droplet_radiator, International_Docking_System_Standard, Artificial_gravity, Nautilus-X, Breakthrough_Starshot, Electric_sail, Reaction_control_system, Laser_propulsion, Momentum_exchange_tether, Robert_L._Forward, Solar_sail, Gemini_11, Spacecraft_thermal_control, R-4D, Nuclear_salt-water_rocket, Discovery_One, Shkadov_thruster, Fictional_universe_of_Avatar, Advanced_Composite_Solar_Sail_System (redirects to Solar sail)
- https://centauri-dreams.org/?p=175
- https://www.centauri-dreams.org/2013/05/16/the-enzmann-solution
- https://www.centauri-dreams.org/2013/10/22/laser-technologies-for-starflight/
- https://www.projectrho.com/public_html/rocket/heatrad.php

Read as PDF: the General Atomic study (pages rendered and viewed), IDSS IDD Rev F (text), TM-89852 (pages viewed and OCR), all linked above. https://en.wikipedia.org/wiki/Starwisp was fetched as text only.

Failed or useless, not cited: avatar.fandom.com and james-camerons-avatar.fandom.com (bot check, not bypassed); science.nasa.gov/mission/acs3 and Wikipedia pages Lightsail_2, USS_Sulaco, Leonov_(2010), Hermes_(The_Martian) (404); ntrs.nasa.gov/citations/19700016155 and toughsf.blogspot.com/2017/05/ (almost no content); two Wikimedia Commons image searches (nothing usable).

Injection attempts: none seen.
