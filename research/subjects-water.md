# Water craft: engraved plates for the `craft` kit

Researched 2026-12-27. Question: what should a builder who has seen nothing else know to draw ships and boats, moving on water, on the creatures runtime?

Nothing was prototyped or timed. No code or art was copied. Numbers are tagged **sourced** (a linked page says it), **computed** (arithmetic shown, run in python), **estimated from** a named drawing (read by eye from a screen render, expect 5 to 10% error), **design** (my starting value, no source) or **unverified**.

Engraving and renderer conventions already covered in [machines.md](machines.md) (metal, glass, rubber, vapour materials, cutaway on hover, wheel aliasing) and [structures.md](structures.md) (line weight, one sun) apply and are not repeated. No piece changes are proposed: this is a new kit.

## The sea, shared by every subject

Build this once. All subjects set `ground: false`.

### Waves

- Deep water: wavelength λ = gT²/2π, phase speed gT/2π, group speed half that ([Dispersion](https://en.wikipedia.org/wiki/Dispersion_(water_waves)), **sourced**). Deep means depth over λ/2.
- **Computed** (g = 9.81): T 4 s gives λ 25 m at 6.2 m/s; 6 s gives 56 m at 9.4; 8 s gives 100 m at 12.5; 10 s gives 156 m at 15.6.
- Draw waves at the true period and at the hull's own scale. A 4 s sea under a 400 m ship is a ripple (λ/L = 0.06); the same sea lifts a 20 m boat.

### Wake

- Kelvin wedge: half-angle arcsin(1/3) = 19.47°, independent of speed; the arm wavelets sit about 53° to the path; at high Froude number (U/√(gL)) a narrower inner V dominates ([Kelvin wake](https://en.wikipedia.org/wiki/Kelvin_wake_pattern), **sourced**).
- Transverse crests behind the hull travel with it, so their spacing is λ = 2πv²/g (from the same page's phase-speed condition). **Computed**: 1.79 m/s gives 2 m, 4.1 gives 11 m, 5.1 gives 17 m, 7.5 gives 36 m, 9.8 gives 61 m, 10.8 gives 75 m.
- Draw it as `ghosts`: two arm lines of short feathered dashes and two to four transverse arcs, fading aft. In side view only the transverse crests show, as a standing wave profile on the waterline with a crest at the bow.

### Hull motion

- Roll period T = 2πk/√(g·GM), where k is the roll radius of gyration including added mass and GM the metacentric height ([Metacentric height](https://en.wikipedia.org/wiki/Metacentric_height), **sourced**). The same page gives about 12 s for a comfortable passenger ship and 6 to 8 s for a tanker or freighter.
- **Computed** with k = 0.38 × beam (**design**) and **design** GM values: per subject below.
- Roll shows only from ahead or three-quarter. A three-quarter view (yaw 30 to 40°) shows roll, deck and wake together and is the better plate for most subjects.
- Heave and pitch in side view follow the wave: sample the wave height at bow and stern, take the mean as heave and the difference over length as pitch, then low-pass it (**design**). A long hull averages out short waves by itself.
- Under way into the sea, encounter period Te = T / (1 + 2πV/(gT)) (**computed**: relative speed over wavelength).
- Amplitudes (**design**): roll 2 to 6°, pitch 1 to 3°, heave up to 0.3 of wave height. Never a sinusoid of position alone with a flat waterline: the hull must cut a moving surface.

### Hull geometry missing from `creature-geom.js`

`loft` makes elliptical rings only. A hull needs a new helper (in `skills/creatures/assets/`, for example `craft-geom.js`):

- `hull(stations)`: rings from a table of half-breadths at several waterlines per station, flat-shaded at the deck edge and keel. The [Hercules lines sheet](https://commons.wikimedia.org/wiki/File:Body_Plan,_Half-Breadth_Plan,_Sheer_Plan,_Table_of_Measurements_-_Steam_Tug_HERCULES,_Hyde_Street_Pier,_San_Francisco,_San_Francisco_County,_CA_HAER_CAL,38-SANFRA,201-_(sheet_5_of_7).png) is the template: body plan, half-breadths, sheer and a full table of offsets.
- Block coefficient guides fullness: fast warships 0.5 to 0.6, passenger and container ships up to 0.7 to 0.75, tankers and bulkers 0.8 to 0.9, barges near 1 ([Marine Insight](https://www.marineinsight.com/naval-architecture/understanding-block-coefficient-of-a-ship/), **sourced**).

### Water material

One new material (next free number below 40). Horizontal broken strokes, spacing opening toward the viewer, denser just under the hull as a reflection that breaks up, bare paper on crests. The hull is clipped at the water: below the line draw nothing, or ghost it in the cutaway. The boot-top (paint band at the waterline) is a solid line and does most of the work of making a shape a ship.

## Subjects, ranked

Ranking is my judgement: reference quality first, then how much the motion adds, then page use. All are kit `craft`.

### 1. `schooner`

- Use: hero for a docs or portfolio page; "set sail" loading, sails hoisting one by one as steps finish.
- Reference drawings: HAER CA-61, three-masted lumber schooner C.A. Thayer (1895): [outboard profile aft](https://commons.wikimedia.org/wiki/File:Outboard_Profile_-_Schooner_C.A._THAYER,_Hyde_Street_Pier,_San_Francisco,_San_Francisco_County,_CA_HAER_CAL,38-SANFRA,199-_(sheet_5_of_38).png) and [forward](https://commons.wikimedia.org/wiki/File:Outboard_Profile_-_Schooner_C.A._THAYER,_Hyde_Street_Pier,_San_Francisco,_San_Francisco_County,_CA_HAER_CAL,38-SANFRA,199-_(sheet_6_of_38).png), 38 sheets in all. Both rendered.

| Dimension | Value | Tag |
|---|---|---|
| Length between perpendiculars | 156 ft (47.55 m) | sourced, sheet 5 |
| Hull length overall | 168 ft 6 in (51.36 m) | sourced, sheet 5 |
| Beam | 36 ft 4 in (11.07 m) | sourced, sheet 5 |
| Depth of hold | 11 ft 8 in (3.56 m) | sourced, sheet 5 |
| Sparred length, boom end to bowsprit tip | about 220 ft (67 m) | estimated from sheets 5 and 6; [Wikipedia](https://en.wikipedia.org/wiki/C.A._Thayer_(1895)) says 219 ft |
| Mast trucks above keel | about 113 ft (34 m), all three nearly equal | estimated from sheets 5, 6 |
| Mizzen, main, fore mast from the aft end of the hull drawing | about 52, 98, 143 ft (16, 30, 44 m) | estimated from sheets 5, 6 |
| Load waterline above keel | about 13 ft | estimated from sheet 6 |
| Hull L:B | 4.6 | computed |
| Sparred length : mast height | 1.95 | computed |

- Parts in build order: hull (long flat sheer rising at both ends, near-plumb stem, counter stern); three masts with slight aft rake; bowsprit and jibboom, a long line rising forward; booms and gaffs; sails; deckhouse aft; standing rigging; running rigging; blocks, ratlines, deadeyes.
- Sails (**sourced** from sheet 6 labels): mizzen, mainsail, foresail (gaff quadrilaterals), then fore staysail, inner jib, outer jib (triangles). Sheet 5 calls the rig "bald-headed": no topsails set.
- Rigging as a line system: standing rigging holds the masts and was tarred dark; running rigging (halyards raise sails, sheets set their angle, topping lifts hold booms) was untarred and lighter ([Running rigging](https://en.wikipedia.org/wiki/Running_rigging), **sourced**). So draw shrouds and stays in full ink and never moving; draw halyards and sheets one weight lighter, and move only those. Ratlines cross the shrouds only.
- Geometry: hull helper; tapered `tube` spars; sails as a sheet between two spar curves with `tension`-style stroke coordinates and belly; rigging as two-triangle ribbons (a new `line(a, b, width, material)` helper, material 11 style).
- Motion, idle: roll period about 8.4 s (**computed**, GM 1.0 m design), sea T 6 s, sails breathing 1 to 2% of chord, sheets taut.
- Hover: a gust. Heel rises from about 5° to 15° with a 1 s lag, sails fill, the wake lengthens, then it rights. Heel proportional to wind speed squared (**design**: force goes with speed squared; no heel table was found, the Wikipedia heel page returned 404). Second behaviour or progress mode: foresail, main, mizzen, jibs hoist in turn, gaff sliding up the mast with its halyard shortening.
- Speed (**design**): 8 kn, transverse wake λ 11 m (**computed**).
- Engraving: planking strakes follow the sheer (timber); sails left nearly bare with seam lines parallel to the leech and a soft shadow band along the luff; rigging is line only. Highlight on the topsides just under the rail. Accent: a masthead pennant showing wind direction.
- Still: heeled 8°, all sail set, bow lifted, seen slightly forward of the beam.
- Failure modes: a pirate-ship icon (bulging square sails on a fore-and-aft hull, curled stem); triangles for every sail; masts too short (truck height above the keel is half the sparred length: 34 m on 67 m, computed); rigging that ends in air; rigging as dense as hatching, which turns to moiré at thumbnail size (drop ratlines first).
- Shared: hull, line/cable, sail sheet, blocks, sea.

### 2. `paddle-steamer`

- Use: hero with a mechanism that visibly works; progress or "processing" spinner that is a real wheel.
- Reference: Waverley (1946) [technical page](https://paddlesteamers.org/psps-ships/waverley/technical/); feathering wheel patent [US27499](https://patents.google.com/patent/US27499) (1860), drawing rendered; [Paddle steamer](https://en.wikipedia.org/wiki/Paddle_steamer). No dimensioned hull drawing of Waverley was found, so the profile is design.

| Dimension | Value | Tag |
|---|---|---|
| Length overall | 73.1 m | sourced |
| Beam (the listed 17.5 m; a sidewheeler's sponsons are wider than its hull) | 17.5 m | sourced; the sponson reading is my inference |
| Draught | 1.9 m | sourced |
| Floats per wheel | 8, each 3.4 × 0.9 m | sourced |
| Wheel diameter to float centres | 13 ft 10 in (4.22 m) | sourced |
| Shaft speed | 46 rpm service, 58 rpm full power | sourced |
| Speed | 14.5 kn service, 18.37 kn trial | sourced |
| Hull beam at waterline; funnels; deckhouses | about 9 m; two raked funnels, two decks | design |
| L : wheel diameter | 17 | computed |

- Ground-speed rule: float speed = π × 4.22 × rpm/60 = 10.2 m/s at 46 rpm against 7.5 m/s through water, so slip is about 27% (**computed**; the source gives 30 ft/s against 24 ft/s at 42 rpm). Water strokes under the wheel run aft faster than the sea streaks.
- Parts: low fine hull with sponsons; paddle boxes (half drums); deck saloons; funnels; masts; wheels; rails as one line with sparse stanchions.
- Feathering (patent, **sourced**): a second ring of the same size turns about a centre offset from the shaft; each float carries a crank, its length equal to the offset, pinned to that ring, so floats keep one attitude all the way round. Build: float pivot at angle θ on radius R, crank pin at pivot + e, governing ring centre at shaft + e, |e| = 0.4 m (**design**). The patent puts e above for vertical floats; [Wikipedia](https://en.wikipedia.org/wiki/Paddle_steamer) describes an eccentric "slightly forward" of the centre. Unit test: every float's normal stays constant and every crank length stays |e|.
- Aliasing: 8 floats at 46 rpm is 6 patterns/s, so real rate is safe (**computed**).
- Motion, idle: wheels turning at 46 rpm, foam ghost at each wheel, thin smoke ghost. Roll period about 9 s (**computed**, beam 17.5, GM 2 m design).
- Hover: paddle box becomes see-through and shows the eccentric linkage, speed eases to 20 rpm so the cranks can be followed. Caption gives both.
- Engraving: hull plating along the sheer; paddle box with radial fan slats (the signature detail); float timber grain across; windows as small dark rects with varied spacing. Accent: the funnel band.
- Still: one float fully immersed and vertical, one just leaving, spray on it.
- Failure modes: a mill wheel stuck on the side (wheel must be mostly inside the box, its lowest float about 1 m under water, design); floats tumbling radially; a Mississippi sternwheeler shape on a sidewheeler.
- Shared: hull, wheel with spokes, linkage, funnel and smoke, glazing row.

### 3. `steam-tug`

- Use: 404 or empty state ("nothing in tow"); migration or deploy status with a tow line to a barge.
- Reference drawings: HAER CA-62, Steam Tug Hercules (1907), 7 sheets: [inboard profile](https://commons.wikimedia.org/wiki/File:Lower_Hold,_Inboard_Profile_-_Steam_Tug_HERCULES,_Hyde_Street_Pier,_San_Francisco,_San_Francisco_County,_CA_HAER_CAL,38-SANFRA,201-_(sheet_2_of_7).png) and the lines sheet above, both rendered. She was an ocean tug; harbour tugs are beamier for their length and often turn their propellers through 360° ([Tugboat](https://en.wikipedia.org/wiki/Tugboat)).

| Dimension | Value | Tag |
|---|---|---|
| Length overall | 151 ft 6 in (46.2 m) | sourced, lines sheet |
| Extreme beam | 26 ft 7 in (8.1 m) | sourced, lines sheet |
| Draught | 18 ft aft, 10 ft forward | sourced, [NPS](https://www.nps.gov/safr/learn/historyculture/hercules.htm) |
| Engine | triple expansion, 500 ihp, 30 in stroke | sourced, NPS |
| Propeller | 9 ft (2.7 m), 4 blades | sourced, inboard profile |
| Stack top above baseline | about 55 ft, centre 0.38 of length from the bow | estimated from inboard profile |
| Wheelhouse roof above baseline | about 48 ft, just ahead of the stack | estimated, same |
| Mast | about 72 ft, 0.40 of length from the stern | estimated, same |
| Towing winch and bitts | 25 to 40 ft from the stern | estimated, same |
| L : B | 5.7 | computed |

- Parts: deep hull with high bow and low afterdeck; deckhouse; tall raked stack; square wheelhouse on the deckhouse; mast and boom; towing winch, bitts and a hawser over the stern; fenders.
- Fenders: rubber from cut tyres, large tyres hung along the sides, a bow "pudding" ([Tugboat](https://en.wikipedia.org/wiki/Tugboat), **sourced**). Vary their spacing and hang.
- Motion, idle: roll about 6.5 s (**computed**, GM 0.9 m design), stack smoke, 17 m transverse wake at 10 kn (**computed**). Propeller shaft rpm is unknown (not on the drawing or NPS page); use 100 rpm (**design**), 6.7 blade passes/s, safe at real rate.
- Hover: the hawser lifts from the water into a taut catenary, the tug squats by the stern, prop wash boils, the winch drum turns. Winch rope speed = π × drum diameter × rev/s.
- Cutaway option: the inboard profile gives boiler forward, engine amidships-aft, shaft to the propeller: a ready-made sectional plate.
- Engraving: riveted strakes along the sheer, deckhouse vertical boards, rubber solid black with one crown highlight, wash as `ghosts`. Accent: the stack band.
- Still: under tow, hawser half taut, wash astern.
- Failure modes: bath toy (short fat hull, huge wheelhouse); evenly spaced tyre rings; funnel upright and stubby.
- Shared: hull, fender, winch drum, hawser catenary, propeller, smoke.

### 4. `racing-shell`

- Use: progress or loading bar (distance over 2000 m); live rate or pace status.
- Reference: [Single scull](https://en.wikipedia.org/wiki/Single_scull), [World Rowing equipment rules](https://worldrowing.com/technical/equipment-technology/equipment-compliance/), [Frontiers 2020 on-water study](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2020.589013/full), [Racing shell](https://en.wikipedia.org/wiki/Racing_shell). No dimensioned drawing was found.

| Dimension | Value | Tag |
|---|---|---|
| Length | 7.2 m minimum, about 8.2 m average | sourced |
| Beam | about 0.28 m | sourced |
| Draught | about 0.17 m | sourced |
| Hull mass | 14 kg minimum | sourced |
| Oar | 3.00 m maximum; draw 2.88 m | sourced; design |
| Inboard, spread between pins | 0.88 m, 1.60 m | design (Concept2's page blocked text fetch) |
| Bow ball | white, 4 cm minimum | sourced |
| Stroke rate, men's and women's singles | 34.7 and 32.8 per minute | sourced, study means |
| Catch, finish, arc | about -62°, +43.5°, 105° | sourced, same |
| L : B | 29 | computed |

- Parts: needle hull (round sections, `loft` fits it as is); two riggers as triangles of thin tubes; oars with hatchet blades; rower (seat, shank, thigh, trunk, arms) by `twoBone`; single fin. No rudder in a racing single (**sourced**, Racing shell).
- Motion: one stroke is 1.73 s at 34.7 (**computed**). Drive about 0.75 s, recovery about 0.98 s (**design**). Catch to peak force is 0.36 to 0.43 s (**sourced**), so the fastest blade sweep sits there. The rower faces the stern; angle 0 is the oar square to the hull, negative is blade toward the bow.
- Order in the drive: legs, then trunk, then arms; recovery reverses it (**design**, not sourced here). Blades turn flat on the recovery (feathering: blade parallel to the water, [glossary](https://en.wikipedia.org/wiki/Glossary_of_rowing_terms)) and square before the catch.
- Water: blades leave a pair of spreading puddle rings that stay put while the hull moves on. Hull surges within the stroke; keep it under 0.2 m of fore-aft offset (**design**). Speed 4.5 m/s (**design**).
- Hover: rate builds from 20 to 36, puddles spacing out.
- Engraving: hull nearly bare with one highlight band; water fine and calm, long reflections; rower hatched along limbs. Accent: the blades.
- Still: just after the catch, legs compressed, blades square in the water.
- Failure modes: canoe shape (beam far too wide); oars as short paddles; stick rower with feet or hands that slide off their pins (test hand-to-handle and foot-to-stretcher distances through the cycle).
- Shared: rower IK with creature `twoBone`, puddles, thin-tube truss.

### 5. `submarine`

- Use: loading or "deep work" state; depth as a progress or latency gauge; 404 diving out of sight.
- Reference: US fleet boat, [Gato class](https://en.wikipedia.org/wiki/Gato-class_submarine) (headline figures) and [Submarine hull](https://en.wikipedia.org/wiki/Submarine_hull), [Diving plane](https://en.wikipedia.org/wiki/Diving_plane). **No drawing was opened**: the fleet-boat manual at legacy.maritime.org returned 504. Before building, open a Gato booklet of general plans or that manual and replace the design rows.

| Dimension | Value | Tag |
|---|---|---|
| Length | 95.0 m | sourced |
| Beam | 8.31 m | sourced |
| Draught | 5.2 m | sourced |
| Test depth | 90 m | sourced |
| Speed | 21 kn surfaced, 9 kn submerged | sourced |
| Propellers | 2 | sourced |
| Surface to periscope depth | 45 to 50 s early war, 30 to 35 s later | sourced |
| Sail top above keel; periscopes above it | about 11 m; 4 m | design |
| Plane travel | ±27° | unverified: seen only in a search excerpt of the manual's chapter 14 |
| L : B | 11.4 | computed |

- Terms to get right (**sourced**): the pressure hull is the thick inner cylinder; the casing (light hull) is a free-flooding outer shape. Bow planes in the forward pair, stern planes aft act like an elevator and pitch the boat.
- Parts: casing as a hull with a flat deck and pointed ship-like bow (a fleet boat is not a teardrop; the teardrop came in the 1950s); stepped conning tower fairwater amidships; periscopes; deck gun; bow and stern planes; rudder, two shafts; limber holes (an uneven row of slots low on the casing).
- Motion, idle: surfaced, roll about 9 s (**computed**, GM 0.5 m design), periscope still.
- Behaviour (hover or button): dive. Bow planes to full dive, pitch to 7° nose down (**design**), water line climbs the hull, bubbles from the vents as `ghosts`, level off with only periscope showing at 19 m keel depth (**design**). 13.8 m in 32 s is 0.43 m/s (**computed**); show at 4x (8 s) and say so. Surfacing reverses it with a bow-up angle and water sheeting off.
- Cutaway alternative: ghost the casing and show the pressure hull as a cylinder with bulkheads.
- Engraving: casing plating along the length; underwater, the water above the boat becomes sparse horizontal rules and the boat's lines thin with depth. Accent: the depth mark or a single deck light.
- Still: decks awash, mid-dive, 5° down.
- Failure modes: cigar with a porthole row; cartoon periscope; a modern teardrop wearing a WWII gun; propeller turning while the plate implies it is stopped.
- Shared: hull, control surface on a hinge, propeller, bubbles, water surface that clips the model.

### 6. `container-ship`

- Use: determinate progress (containers loaded of total); deploy or batch status, one stack per service.
- Reference: [Triple E class](https://en.wikipedia.org/wiki/Triple_E-class_container_ship), [stowage plan](https://en.wikipedia.org/wiki/Stowage_plan_for_container_ships), [ISO containers](https://en.wikipedia.org/wiki/Intermodal_container), [bulbous bow](https://en.wikipedia.org/wiki/Bulbous_bow). No general arrangement drawing was found.

| Dimension | Value | Tag |
|---|---|---|
| Length | 399.2 m | sourced |
| Beam | 59 m (infobox 58.6) | sourced |
| Draught | 14.5 m (infobox 16) | sourced, conflicting |
| Height | 73 m | sourced |
| Rows across | 23 | sourced; 23 × 2.438 = 56.1 m, fits (computed) |
| 40 ft box | 12.192 × 2.438 × 2.591 m | sourced |
| Propellers | two, 4 blades, 9.8 m | sourced |
| Engine speed | 73 or 80 rpm | sourced, the page says both |
| Speed | about 19 kn optimum | sourced |
| 40 ft bays; deck tiers | about 22 bays; 6 to 9 tiers, lower at bow | design |
| L : B; L : height | 6.8; 5.5 | computed |

- Grid: bay (along, numbered from the bow; odd for 20 ft, even for 40 ft), row (across, from the centreline, even to port, odd to starboard), tier (up from the bottom). **Sourced**; this is the text twin: "Bay 14, row 03, tier 84 loaded."
- Parts: slab hull with flared bow and bulb, flat transom; deckhouse well forward and funnel aft ("the deckhouse sits relatively far forward", **sourced**); hatch covers; lashing bridges between bays; box stacks; bulb.
- Bulbous bow: below the waterline, projecting forward; its trough cancels part of the bow wave; no use on slow or small craft, tugs included (**sourced**). Visible when the ship is light: draw the bulb just breaking the surface at progress 0 and sinking as boxes load.
- Geometry: hull helper; a flat-shaded `box` (also in machines.md) instanced per container. 22 bays × 9 tiers in side view is about 200 boxes; only the near row and silhouette need drawing (**design**, check the frame budget).
- Motion, idle: roll about 20 s (**computed**, GM 5 m design), almost no pitch, 61 m transverse wake at 19 kn (**computed**). Propeller at 73 rpm is 4.9 blade passes/s, real rate is safe; it is under water except in cutaway.
- Behaviour: a box drops into the next free slot (**design** 1.5 s), draught increases, bulb submerges. Hover a stack to label bay and tier.
- Engraving: hull as long horizontal strokes, boot-top heavy; container corrugation as vertical ticks with three tones picked by seeded hash (never one colour per box); deckhouse windows as fine rows. Accent: the box just loaded.
- Still: two thirds loaded, under way.
- Failure modes: Lego (boxes too tall, too few, identical tone); deckhouse aft on a ship this size; hull too short.
- Shared: hull, box, rows of windows, funnel.

### 7. `fireboat`

- Use: incident or alert state; a celebratory "shipped" spray used sparingly.
- Reference: Duwamish (1909), [Wikipedia](https://en.wikipedia.org/wiki/Duwamish_(fireboat)). The Seattle Municipal Archives list an [outboard profile](https://archives.seattle.gov/digital-collections/index.php/Detail/objects/260161) (seen as a search result, not opened).

| Dimension | Value | Tag |
|---|---|---|
| Length, beam, draught | 36.6, 8.5, 2.9 m | sourced |
| Pumps | three 3,000 US gpm; 22,800 gpm after 1949 (86 m³/min) | sourced; computed |
| Speed | 10.5 kn | sourced |
| Bow | ram bow | sourced |
| Monitors: one on the wheelhouse, one forward, two aft | | design |
| Nozzle pressure | 689 kPa | design |
| L : B | 4.3 | computed |

- Parts: tug-like hull with ram stem; wheelhouse; funnel; monitor pedestals (a yoke on a swivel, tapered barrel); hose reels; fenders.
- Water jet: exit speed v = √(2p/ρ) = 37 m/s; without drag a 30° jet rises 18 m and lands 122 m away (**computed**). Real reach is shorter and unverified; draw about 60% of the parabola, then break it into drifting drops (**design**).
- Motion, idle: roll about 6.5 s (**computed**, GM 1.0 m design), one monitor dribbling. Hover: all monitors open in sequence, 0.3 s apart, then sweep ±15° at 0.2 Hz (**design**).
- Engraving: jets are `ghosts` of broken strokes along the parabola, dense at the nozzle, feathered at the end, never a solid white tube. Accent: the monitors.
- Still: two jets crossing high, fall-off drifting downwind.
- Failure modes: garden-hose arcs from nowhere; symmetrical fountain; jets with no nozzle hardware; water that never lands (add rings where it does).
- Shared: hull, jet (particle arc), pedestal yaw and pitch joints.

### 8. `narrowboat`

- Use: calm footer or "slow and steady" background job; settings or about page.
- Reference: [Narrowboat](https://en.wikipedia.org/wiki/Narrowboat), [waterway dimensions](https://canalrivertrust.org.uk/boating/go-boating/planning-your-boat-route/waterway-dimensions), [speed and wash](https://canalrivertrust.org.uk/boating/go-boating/a-guide-to-boating/speed-limits-and-etiquette). No dimensioned drawing was found.

| Dimension | Value | Tag |
|---|---|---|
| Beam | about 2.08 m, under 2.13 m | sourced |
| Length | 17.37 m goes anywhere; 21.95 m maximum | sourced |
| Draught | 0.6 to 0.8 m | sourced |
| Height above water | 1.21 to 1.47 m | sourced |
| Speed | 4 mph (1.79 m/s) on most canals, no breaking wash | sourced |
| Cabin length, windows or portholes, tiller | about 0.7 of hull; unevenly grouped; curved swan-neck | design |
| L : B; L : height above water | 8.4; about 13 | computed |

- Parts: flat-sided hull with rounded bow and overhanging counter stern (traditional, cruiser and semi-traditional sterns differ only aft); long cabin with sloped sides; roof clutter (pole, chimney, coil of rope, flower tub); tiller, rudder, rope fenders; steerer optional.
- Motion: barely rolls on flat water (period about 3 s, **computed**, GM 0.3 m design; amplitude under 0.5°); chimney smoke ghost; reflection; wake λ 2 m (**computed**). The towpath scrolls at exactly 1.79 m/s × the drawing scale.
- Behaviour: passes into a lock: gates close, level falls, boat and reflection descend. Lock cycle shortened to 8 s (**design**). The lock belongs to the `structures` side if a lock piece exists there.
- Engraving: steel cabin panels framed with a double line (the painted panel borders); brick towpath courses; water nearly still with a full broken reflection, which is what sells it. Accent: one roof item.
- Still: moored, reflection, smoke.
- Failure modes: too short and tall (reads as a caravan on water); sea waves in a canal; evenly spaced portholes.
- Shared: smoke, glazing, rope, scrolling bank.

## Shared parts for the synthesis

| Part | Subjects here | Likely elsewhere |
|---|---|---|
| Hull from station offsets | all | flying boats |
| Sea surface, waterline clip, wake ghosts | all | flying boats, landers at splashdown |
| Line, cable, catenary | schooner, tug, narrowboat | bridges, cranes, airships |
| Sail or membrane sheet | schooner | gliders, parachutes, solar sails |
| Propeller on a shaft | tug, submarine, container ship | aircraft |
| Paddle wheel and linkage | paddle steamer | locomotive rods (same crank maths) |
| Hinged control surface | submarine, shell (oars), rudders | aircraft |
| Flat-shaded box | container ship, deckhouses | road, rail, buildings |
| Smoke, spray, jet, bubbles | tug, steamer, fireboat, submarine | locomotive, rockets |
| Glazing and window row, rail and stanchion row | all | every kit |

Framing: every plate above is far wider than tall (L:B 4 to 29, long side view), except the schooner (about 2:1). Give the kit a wide default `span`, and check bowsprit, oar tips, jets and wake at the extremes of each cycle.

Not covered: a lighthouse tender (the fireboat takes that slot), a square-rigged ship (the schooner's sheets are far better; a square rigger adds yards, braces, buntlines and clewlines as listed under Running rigging), and a kayak.

## Pages opened

Read as text (fetched):

- https://en.wikipedia.org/wiki/Kelvin_wake_pattern (also rendered)
- https://en.wikipedia.org/wiki/Dispersion_(water_waves)
- https://en.wikipedia.org/wiki/Metacentric_height
- https://en.wikipedia.org/wiki/C.A._Thayer_(1895) (first 100,000 characters)
- https://commons.wikimedia.org/wiki/Category:HAER_records_for_Hercules_(tugboat,_1907)
- https://www.nps.gov/safr/learn/historyculture/hercules.htm
- https://en.wikipedia.org/wiki/Tugboat
- https://paddlesteamers.org/psps-ships/waverley/technical/
- https://en.wikipedia.org/wiki/Paddle_steamer
- https://en.wikipedia.org/wiki/Paddle_wheel (nothing on feathering)
- https://patents.google.com/patent/US27499 (also rendered with its drawing)
- https://en.wikipedia.org/wiki/Gato-class_submarine (also rendered)
- https://en.wikipedia.org/wiki/Submarine_hull
- https://en.wikipedia.org/wiki/Diving_plane
- https://en.wikipedia.org/wiki/Triple_E-class_container_ship
- https://en.wikipedia.org/wiki/Stowage_plan_for_container_ships (also rendered)
- https://en.wikipedia.org/wiki/Intermodal_container
- https://en.wikipedia.org/wiki/Containerization (no number used)
- https://en.wikipedia.org/wiki/Bulbous_bow (also rendered)
- https://www.marineinsight.com/naval-architecture/understanding-block-coefficient-of-a-ship/
- https://en.wikipedia.org/wiki/Single_scull
- https://en.wikipedia.org/wiki/Racing_shell
- https://en.wikipedia.org/wiki/Glossary_of_rowing_terms
- https://worldrowing.com/technical/equipment-technology/equipment-compliance/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7739831/
- https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2020.589013/full
- https://en.wikipedia.org/wiki/Duwamish_(fireboat) (also rendered)
- https://en.wikipedia.org/wiki/Schooner
- https://en.wikipedia.org/wiki/Running_rigging
- https://en.wikipedia.org/wiki/Narrowboat (also rendered)
- https://canalrivertrust.org.uk/boating/go-boating/planning-your-boat-route/waterway-dimensions
- https://canalrivertrust.org.uk/boating/go-boating/a-guide-to-boating/speed-limits-and-etiquette

Drawings rendered in Chrome: Hercules sheets 2 and 5 and C.A. Thayer sheets 5 and 6 (Wikimedia Commons, linked above). The concept2.com.au rigging page rendered to its header only and is not used.

Failed:

- https://en.wikipedia.org/wiki/Hercules_(tugboat) and https://en.wikipedia.org/wiki/Angle_of_heel: 404
- https://www.loc.gov/item/ca1507/, https://www.loc.gov/pictures/item/wa0921/, https://splash247.com/?p=77743, https://concept2.com.au/oars/sculls/length-and-rigging (text fetch): 403
- https://www.loc.gov/resource/hhh.ca1507.sheet?sp=2: service unavailable
- https://legacy.maritime.org/doc/fleetsub/chap3.php, chap14.php, chap18.php: 504 or no response
- https://archive.hnsa.org/doc/fleetsub/chap14.htm and https://www.navsource.org/archives/08/08212b.htm: host did not resolve
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7739831/table/T1: browser check page only
- Several Wikimedia Commons searches (submarine, container ship, narrowboat, fireboat, paddle steamer drawings) returned no results

Instructions found in page content aimed at the researcher: none.
