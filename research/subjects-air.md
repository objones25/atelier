# Subjects: air (`craft` kit)

Researched 2026-12-27. Question: which aircraft should the `craft` kit draw as live engraved plates, and what proportions and motion would let a builder model each one without guessing?

Nothing was prototyped or timed. No code or art was copied. Tags: **S** sourced (a linked page says it), **C** computed (arithmetic, shown), **E** estimated from a named drawing (read by eye, expect 10-15% error), **D** design (my starting value, no source). Ranked by how convincing and useful each can be; the order is my judgement.

## Rules common to every aircraft

**Frame.** `ground: false` in flight, so the craft sits in calm space and the air is shown with vapour ghosts. Units in metres at true ratios, then one scale for the whole model. Yaw and pitch values below are **D**.

**Rotating blades.** `.claude/rules/models.md`: above about 15 Hz, draw a displayable rate with crisp parts, no ghost blades, no blur disc, and caption both rates. `research/machines.md` adds the aliasing limit (blade count × rev/s near 30). Design rule here: blade count × shown rev/s stays at or under 12 (**D**). Each blade is a closed solid with its own outline; give one blade a small asymmetric cue (a tip stripe) so the direction reads. The tip path may be one thin dashed ring, a drawing convention, never a tinted disc.

| Rotor | Real | Hz (**C**, rpm/60) | Shown |
|---|---|---|---|
| Wright pushers, 2 blades | 340 rpm | 5.7 | real |
| Zeppelin, 4 blades | 675 rpm | 11.3 | 2 rev/s |
| C172, 2 blades | 2400 rpm | 40 | 3 rev/s |
| R44 main, 2 blades | 400 rpm | 6.7 | real; 1 rev/s in the hub close-up |
| R44 tail, 2 blades | about 2380 rpm, unverified | 39.7 | 3 rev/s |
| Phantom 3, 4 rotors × 2 | 5300 rpm | 88 | 3 rev/s |
| A320 fan | 5000 rpm (N1 100%) | 83 | 1 rev/s |

**Control surfaces** are separate meshes rotated about a hinge line, with a narrow paper gap at the hinge so the joint survives without a depth step. A test asserts each surface stays inside its cited range.

**Vapour.** Ghost meshes only, broken strokes along the flow, density falling downstream (the `vapour` material proposed in `research/machines.md`). Contrails come from water vapour condensing and freezing, start some distance behind the engine, and usually form above about 8,000 m; pressure drop also makes trails at wingtips and propeller and rotor tips ([Contrail](https://en.wikipedia.org/wiki/Contrail)). So: leave a clear gap behind a nozzle, and never draw a contrail on a parked, low or piston aircraft. Prop wash streaks are a drawing convention (**D**).

**Materials.** `metal`, `glass`, `rubber`, `vapour` as described in `research/machines.md` (take free numbers from 25; see `subjects-plan.md` on the collision). One new one is needed here: `fabric`, doped cloth over ribs: bare paper between ribs, a short shade stroke beside each rib, scalloped trailing edge.

**Geometry to add** (`creature-geom.js` has `loft`, `tube`, `blob`, `resample`, `frames`, `twoBone`, `shear`, `paint`, `vane`, `tension`, `append`): see Shared parts at the end. `loft` can rough out a wing as flat ellipses along the span, but the trailing edge comes out round, so write `foil()`.

**Contract.** `describe()` states the current state ("Flaps at 20 degrees, gear down"). One accent per plate. Highlight band: bare paper along the upper third of every metal fuselage, packed axial strokes at the belly (as on the Fairlie plate, `research/machines.md`).

## Subjects, ranked

### 1. `light-plane`

Kit `craft`. Cessna 172R/S.

Use: docs or landing hero; a preflight checklist whose items each move one surface.

Reference drawings: [172R handbook, Figure 1-1 three view](https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf) (PDF pages 10-11, opened and rendered); [UK CAA type certificate data sheet UK.TC.A.00061](https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660) and [EASA's 172 sheet](https://www.easa.europa.eu/en/downloads/7423/en).

| Dimension | Value | Tag |
|---|---|---|
| Span / length / height | 10.998 m / 8.20 m (handbook 27'-2" = 8.28) / 8'-11" = 2.72 m | **S** data sheet, handbook |
| Length : span | 0.75 | **C** 8.28/11.0 |
| Wing area / aspect ratio | 16.2 m² / 7.5 | **S** / **C** 11²/16.2 |
| Tail span / wheelbase | 11'-4" = 3.45 m / 65" = 1.65 m | **S** handbook |
| Propeller | 75" = 1.905 m, ground clearance 11¼" = 0.29 m | **S** handbook |
| Root chord / tip chord | 1.62 m / 1.12 m | **E** Figure 1-1 |
| Constant-chord panel | to 2.5 m from centreline, tapered outboard | **E** |
| Strut top attach / angle to horizontal | 2.36 m out / 27° | **E** front view |
| Dihedral | 1.5° | **E** front view |
| Main wheel track / tyre outer diameter | 2.55 m / 0.35-0.4 m | **E** |
| Tyres | main 6.00×6, nose 5.00×5 | **S** data sheet |

Parts in build order:
1. Fuselage: `loft` with elliptical rings, deep and near-square at the cabin, tapering to a thin tail cone.
2. High wing: `foil` panels on the cabin roof, two sections per side (straight, then tapered).
3. Fin (swept, with a dorsal fillet) and low tailplane: `foil`.
4. One streamlined strut per side (`tube`, flattened `rx`), three gear legs, wheels in teardrop fairings (`blob`).
5. Spinner (`blob`), two blades (`foil` with twist), cowl intakes.
6. Glazing: windscreen and two side windows per side; door line; corrugated ribs on control surfaces (the drawing shows them as close parallel lines).

Motion: idle is a 0.4 Hz bank of ±2° with the propeller turning (**D**). Hover or focus runs a control check, one surface at a time (**S** ranges, data sheet):

| Surface | Range |
|---|---|
| Ailerons | up 20°, down 15° |
| Elevator | up 28°, down 23° |
| Elevator tab | up 22°, down 19° |
| Rudder (parallel to waterline) | 16°10' each way |
| Flaps | take-off 0-10°, landing 0-30° |

The button lowers flaps 0, 10, 20, 30°. Rudder deflects with the yaw it commands; ailerons always oppose each other. Cruise is 122 kn = 62.8 m/s ([Cessna 172](https://en.wikipedia.org/wiki/Cessna_172)), 1.57 m of air per propeller revolution (**C**). If taxiing: wheel rad/s = v / (d/2).

Engraving: metal along the fuselage; rib lines on flaps and ailerons; glass with two diagonals; tyres black. Accent: the spinner. Still: three-quarter from front-left, flaps 20°, one blade near vertical.

Failure modes: low wing or missing strut (reads as a generic toy); propeller too small (it reaches near the wheel line in the front view); cabin windows as round portholes; wheels without fairings drawn as fat discs. Cure: trace ratios from the three view, strut to the lower fuselage.

### 2. `rigid-airship`

Kit `craft`. LZ 129.

Use: progress or storage gauge (16 gas cells fill aft to forward); a slow 404 hero; an architecture diagram in docs.

Reference drawings: David Fowler's [profile with frame and cell numbers](https://www.airships.net/wp-content/uploads/lz129-profile21.jpg) and [ring cross-sections](https://www.airships.net/wp-content/uploads/lz129-main-rings-1024x563.jpg), both viewed; they are copyrighted, so read proportions and draw our own. [Zeppelin patent US621195](https://patents.google.com/patent/US621195A/en) (thumbnails only seen).

| Dimension | Value | Tag |
|---|---|---|
| Length / diameter / fineness | 245 m / 41.2 m / 5.95 | **S** [statistics](https://www.airships.net/hindenburg/size-speed/) / **C** |
| Structure | 15 main rings, 36 longitudinals, axial corridor, triangular keel, cruciform tail, 16 gas cells numbered aft to forward | **S** [design page](https://www.airships.net/hindenburg/hindenburg-design-technology/) |
| Frame stations, m from near the stern | 2, 3.5, 20, 33.5, 47, 62, 77, 92, 107, 123.5, 140, 156.5, 173, 188, 203, 218, 233, 244.5, 247 | **S** read off the profile labels |
| Bay length | mostly 15 or 16.5 m, shorter at the ends | **C** differences of the above |
| Between main rings | lighter intermediate rings, diagonal shear wires in every panel | **S** profile labels |
| Engine cars | 4: two at ring 92, two at ring 140, rear pair mounted lower | **S** design page |
| Propeller | 4 blades, 19.7 ft = 6.0 m, 2:1 reduction gearing | **S** design page |
| Cruise | 1350 engine rpm, so 675 propeller rpm; 125 km/h | **S** / **C** / **S** |

Hull profile (**E** from the profile, radius as a fraction of maximum, against length from the stern): 0 at 0, 0.45 at 0.1, 0.75 at 0.2, 0.93 at 0.35, 1.0 at 0.55, 0.97 at 0.7, 0.85 at 0.85, 0.6 at 0.93, 0 at 1. The fullest part is slightly forward of the middle and the nose is blunt.

Parts in build order:
1. Envelope: `loft` of those stations with `segments: 36`, so flats between longitudinals catch light.
2. Fins: four `foil` slabs from about station 0 to 62, rudders and elevators hinged.
3. Four engine cars (`blob`) on struts, each with a four-blade propeller; control car under the bow near ring 203-218.
4. Seams: meridian lines per longitudinal, ring lines at the stations; passenger windows as one short strip inside the hull outline.
5. Cutaway set: main rings (36-gon plus radial wires, as the ring drawing shows), intermediate rings, corridor, 16 cells as sagging `blob`-like lofts.

Motion: idle drift with ±0.5° pitch at 0.1 Hz and propellers at 2 rev/s (**D**). Hover: the near half of the outer cover fades to a ghost, showing rings, wires and cells; cells breathe a few percent (**D**). Progress mode: cells fill from 1 to 16, partial cell sags from the top. No control deflection figures found; rudder and elevator ±20° is **D**.

Engraving: fabric cover, strokes along the hull, one highlight band above the axis, seams as fine lines that bunch toward the limb; girders as thin ink, wires finer. Accent: the gas cell currently filling. Never draw period insignia on the fins; leave them plain. Still: three-quarter side with the cover opened over three bays.

Failure modes: a smooth cigar or blimp (no seams or facets); symmetrical ends; fins too big and party-balloon gondola under the middle; lines at even spacing turning to moire at thumbnail size. Cure: real stations, drop intermediate rings below 600 px width.

### 3. `wright-flyer`

Kit `craft`. The biplane of the set: every wire is a line, so it is native to engraving.

Use: "first release" or changelog hero; 404 ("lost in the dunes"); a history timeline.

Reference drawings: [Wright Flyer three view, Commons SVG](https://commons.wikimedia.org/wiki/File:Wright_Flyer_1903_3-view.svg) (viewed); [specification sheet](https://wright-brothers.org/Information_Desk/Help_with_Homework/Wright_Plans/Wright_Plans_images/1903_Wright_Flyer_Specifications_Isometric_11x17.pdf); [US821393, Flying-machine](https://patents.google.com/patent/US821393A/en) (wing warping; thumbnails only seen).

| Dimension | Value | Tag |
|---|---|---|
| Span / length / height | 12.29 m / 6.40 m / 2.46 m | **S** sheet |
| Chord / gap / camber | 1.98 m / 1.89 m / 1:20 | **S** sheet, [facts page](https://wright-brothers.org/Information_Desk/Just_the_Facts/Airplanes/Flyer_I.htm) |
| Incidence / anhedral | 3°25' / 0.25 m droop at tips | **S** sheet |
| Span : chord, gap : chord | 6.2, 0.95 | **C** |
| Elevator (front) / rudder (rear) area | 4.46 m² both / 1.86 m² both | **S** sheet |
| Right wing | 4" (0.10 m) longer than left | **S** [Wright Flyer](https://en.wikipedia.org/wiki/Wright_Flyer) |
| Propellers | 2, contra-rotating pushers, chain driven, 8 → 23 teeth, 340 rpm (other pages: 350; length 8 ft or 8.5 ft) | **S** sheet, facts, Wikipedia |
| Rigging wire | 15-gauge bicycle spoke wire | **S** facts page |
| Propeller diameter / centres | 2.55 m / ±1.6 m from centre | **E** three view |
| Canard planform | span 3.7 m, chord 0.8 m, about 2 m ahead of the wing | **E** |
| Rudders | twin, about 2.1 m tall | **E** |
| Wing ribs | about 40 across the span | **E** |

Parts in build order: two cambered `fabric` wings; upright struts, front and rear rows, three braced bays per side outboard of the centre (**E**); crossed wires in every bay; twin skids with the almond-shaped double elevator forward; tail booms and twin rudders; engine block right of centre and pilot lying prone left of it; two chains (one crossed) and sprockets; two two-blade propellers behind the wing.

Motion: idle: propellers at the real 340 rpm, turning opposite ways; a ±1° float (**D**). Chain links travel at sprocket speed. Hover or focus: wing warp, hip cradle slides, outer trailing edge twists one way up and the other down, and the rudders turn with it (**S** that warp and rudder are linked; twist ±5° is **D**). Elevator ±10° is **D**. Ground take-off variant: skids on a launch rail.

Engraving: fabric with rib strokes; struts as two lines; wires as single hairlines that must not take the outline pass (soft, like material 11); engine solid dark as in the reference. Accent: the warping trailing edge tips. Still: front three-quarter from above, wires all visible, warp applied.

Failure modes: thick wires turning to a cage; flat boards for wings; propellers in front; upright seated pilot. Cure: camber, scalloped edge, wire weight one step below struts.

Stagger variant (later): the Stearman PT-17 has staggered wings, N struts and a radial engine; span 9.80 m, length 7.54 m, height 2.95 m, wing area 27.7 m² (**S** [Model 75](https://en.wikipedia.org/wiki/Boeing-Stearman_Model_75)), [Navy three view](https://commons.wikimedia.org/wiki/File:Boeing_Stearman_N2S_Kaydet_drawings.PNG) (viewed). No stagger or dihedral figure found.

### 4. `airliner`

Kit `craft`. A320-200.

Use: deploy or release status (gear and flaps are the states: parked, take-off, climb, cruise); loading; travel dashboard hero.

Reference drawings: [Airbus A320 Aircraft Characteristics, May 2023](https://www.airbus.com/sites/default/files/2023-05/Airbus-techdata-AC-A320_0523.pdf), section 2-2-0 general arrangement and 2-3-0 flap and slat positions (PDF pages 41-44 and 53, rendered).

| Dimension | Value | Tag |
|---|---|---|
| Length / span (fence tips; sharklets) | 37.57 m / 34.10 m; 35.80 m | **S** drawing |
| Fuselage width / depth | 3.95 m / 4.14 m | **S** |
| Fineness | 9.5 | **C** 37.57/3.95 |
| Fin above fuselage crown / tail span | 5.87 m / 12.45 m | **S** |
| Nose to nose gear / wheelbase / main track | 5.07 / 12.64 / 7.59 m | **S** |
| Engine centreline from aircraft centreline | 5.75 m | **S** |
| Nose to engine inlet (CFM56) | 11.19 m | **S** |
| Main tyre / nose tyre | 1168 × 432 R20 (1.17 m) / 762 × 233.5 R15 (0.76 m) | **S** section 2-14 |
| Track : length, wheelbase : length, span : length | 0.20, 0.34, 0.91 | **C** |
| Sharklet height | 2.43 m | **S** |
| Sweep (quarter chord) / wing area | 25° / about 124 m² | **S** [A320 family](https://en.wikipedia.org/wiki/Airbus_A320_family) |
| Dihedral | about 5° | **D** (front view reads 3°) |
| Nacelle outer diameter | 2.0 m | **E** front view |
| Ground to fin tip | about 11.8 m | **E** side view |

Parts in build order: `loft` fuselage (blunt nose, constant section for the middle half, upswept tail cone); swept wings with a kinked trailing edge inboard (visible in plan); fin and tailplane; two nacelles hung forward of and below the wing on pylons, with open inlets and a spinner; flap-track canoes under the wing; gear (two wheels per leg) and doors; slats and flaps as separate strips; window row, cockpit panes, doors.

Flap and slat stops (**S**, from a [flight-simulator manual](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/pedestal/flaps/), not Airbus):

| Lever | 0 | 1 | 1+F | 2 | 3 | Full |
|---|---|---|---|---|---|---|
| Slats | 0° | 18° | 18° | 22° | 22° | 27° |
| Flaps | 0° | 0° | 10° | 15° | 20° | 40° |

Flaps move aft and down (Fowler motion along the track canoes), not just rotate; aft travel 0.6 m at Full is **D**.

Gear retraction: no primary timing or sequence document was found. Sequence (**D**, with door logic from search summaries only, so unverified): doors open 2 s, legs swing 6 s (nose forward, mains inboard), doors close 2 s, wheels braked to a stop as they lift. Extension reverses it. Ailerons ±25° and spoilers 0-40° are **D**.

Motion: idle cruise with gear up, fan spinner at 1 rev/s (caption: 5,000 rpm, [CFM56](https://en.wikipedia.org/wiki/CFM_International_CFM56)), two contrails starting about one fuselage diameter or more behind each nozzle (gap **D**). Hover or button: approach configuration, gear down, flaps Full. On the ground, wheel rad/s = v / 0.584.

Engraving: metal along the fuselage, along the span on wings; panel lines sparse; windows as small rounded rectangles with slight tone variation, not all identical. Accent: fin flash, no livery or logos. Still: slightly below side-front, gear down, flaps 1+F.

Failure modes: fuselage too short and fat (the emoji plane); engines as tubes glued under the wing; straight wing; windows too large; wheels oversized. Cure: fineness 9.5, pylons with nacelle ahead of the leading edge.

### 5. `sailplane`

Kit `craft`. Schleicher ASK 21.

Use: quiet empty state; a "coasting" or budget-burndown metaphor where altitude is remaining quota; scroll progress.

Reference drawings: [ASK 21 three view](https://commons.wikimedia.org/wiki/File:Schleicher_ASK_21_Three-view.svg) (viewed); [EASA type certificate data sheet](https://www.easa.europa.eu/nl/downloads/7234/en).

| Dimension | Value | Tag |
|---|---|---|
| Span / length / wing area | 17.0 m / 8.35 m / 17.95 m² | **S** data sheet |
| Height / aspect ratio | 1.55 m / 16.1 | **S** [ASK 21](https://en.wikipedia.org/wiki/Schleicher_ASK_21) / **C** 17²/17.95 |
| Length : span | 0.49 | **C** |
| Best glide / minimum sink | 34:1 at 90 km/h / 0.64 m/s at 67 km/h | **S** Wikipedia |
| Sink at best glide | 0.74 m/s | **C** 25/34 |
| Tail | T-tail; airbrakes on the upper wing surface; fixed gear | **S** data sheet |
| Root / tip chord | 1.47 / 0.5 m | **E** three view |
| Tailplane span / fuselage max depth | 3.0 m / 1.06 m | **E** |
| Dihedral | 3.5° | **E** front view |

Parts: a tadpole fuselage (`loft`: fat two-seat pod, thin boom); long wings with taper mostly on the leading edge outboard; T-tail; tandem canopy as two glass lofts; nose and main wheel in line, small tail wheel; airbrake blades in slots at mid-semispan.

Motion: idle wide bank ±8° over 12 s, wingtips flexing up 0.25 m (**D**). Hover: airbrakes rise 0.15 m from both wings together, nose lowers a few degrees (**D**). Real rate to show: 1 m lost for 34 m flown. No deflections in degrees were found (the data sheet refers to the maintenance manual): ailerons ±20°, elevator ±20°, rudder ±30° are **D**.

Engraving: gelcoat is smoother than metal: very few strokes, long, along the span; most of the wing stays paper. Accent: wingtip. No prop, no contrail, at most faint tip vortices. Still: banked 20° seen from above and behind, so the whole span reads.

Failure modes: wings shortened to fit the box (the most likely mistake; use a wide aspect box instead); wings that are thick planks; low tail. Cure: frame 2.2:1 and keep the true 16:1.

### 6. `helicopter`

Kit `craft`. Robinson R44.

Use: a hover or "standing by" status; docs hero for a control system (the hub close-up shows input becoming blade pitch).

Reference drawings: no dimensioned three view could be opened (maker's handbook URLs returned 404), so fuselage shape is the weakest of the set. Numbers: [EASA type certificate data sheet IM.R.121](https://www.easa.europa.eu/en/downloads/7929/en). Mechanism drawing: [US2368698, Young's Bell helicopter](https://patents.google.com/patent/US2368698A/en) (six sheets; sheet 1 viewed: two-blade rotor, pod and boom). Get a side view before building.

| Dimension | Value | Tag |
|---|---|---|
| Length / height | 11.66 m / 3.28 m | **S** data sheet |
| Main rotor | 2 blades, 10.06 m, free to teeter and cone, rigid in-plane | **S** |
| Tail rotor | 2 blades, 1.47 m, teetering | **S** |
| Rotor : length | 0.86 | **C** |
| Rotor rpm power-on / power-off | 396-408 / 360-432 | **S** |
| Main tip speed | 211 m/s at 400 rpm | **C** π·10.06·400/60 |
| Tail rotor rpm | about 2,380 | unverified: gear ratios seen only in a search summary |
| Collective | 12.5° total travel | **S** |
| Cyclic | fore and aft 13.5-14.25°, left 7.5-8.5°, right 6-7° | **S** |
| Tail pitch | right pedal 15.5-16.5°, left 18.5-19° | **S** |
| Blade chord / cabin length | 0.25 m / 40% of fuselage | **D** |
| Coning / teeter flap | 3° / ±4° | **D** |

How it moves ([Helicopter rotor](https://en.wikipedia.org/wiki/Helicopter_rotor)): a swashplate of a fixed and a rotating ring rises for collective (both blades pitch together) and tilts for cyclic (pitch varies once per turn); pitch links carry it to the blade roots; teetering blades flap as a seesaw. Coning is the balance of lift against centrifugal force, deeper with weight or low rpm ([Coning](https://en.wikipedia.org/wiki/Coning_(aerodynamics))).

Parts: glazed egg-shaped cabin (`loft`); tall mast fairing (the R44's signature); thin tapered tail boom; tail fins and guard; two skids on bowed cross tubes (`tube`); main rotor with hub, swashplate, two pitch links; two-blade tail rotor on one side of the boom; engine cowl.

Motion: idle hover, rotor at real 400 rpm with blades coned, body bobbing 0.05 m at 0.3 Hz (**D**). Hover: camera to the hub, rotor slows to 1 rev/s (caption), swashplate tilts, each blade's pitch = collective + cyclic·sin(azimuth), disc tilts toward the stick. Flap response lags the pitch input by a quarter turn (textbook gyroscopic behaviour, not sourced here; verify before asserting in a test). Ground variant: run-up with droop flattening to cone.

Engraving: metal on boom and cowl; glass large, two diagonals and frames, seats faintly visible; blades solid with a pale tip. Accent: tail rotor guard or a beacon. Vapour: a sparse downwash ring under the craft (**D**). Still: three-quarter, one blade forward-left, one back, coned.

Failure modes: four thick paddle blades; a flat rigid cross; tail rotor as a fan disc; skids as two sticks with no cross tubes; dome cockpit of a cartoon. Cure: two thin blades, visible cone, mechanism at the hub.

### 7. `quadcopter`

Kit `craft`. DJI Phantom 3 class, drawn without branding.

Use: loading spinner with a job (hover while working, tilt toward completion); upload status; empty state.

Reference drawings: none dimensioned. [NASA wind tunnel and hover report](https://rotorcraft.arc.nasa.gov/Publications/files/72-2016-374.pdf) (photographs, size table and rpm); [DJI specifications](https://www.dji.com/phantom-3-adv).

| Dimension | Value | Tag |
|---|---|---|
| Motor diagonal (props excluded) | 350 mm | **S** DJI |
| Rotor-to-rotor length × width (motor spacing, not body size) / rotor diameter | 9.8 × 9.9 in = 249 × 251 mm / 9.4 in = 239 mm | **S** NASA, Table 1 |
| Weight | 1280 g | **S** DJI |
| Overall with props | about 589 mm | **C** 350 + 239 |
| Hover | 5,300 rpm per rotor at 2.8 lb thrust; tested 4,300-6,500 | **S** NASA |
| Tip speed | 66 m/s | **C** |
| Shell height / skid height | 70 mm / 110 mm | **D** |

Parts: low rounded shell (`blob`/`loft`), four arms moulded into it (`loft`, fat at the root), motor cans, four two-blade props, two skid loops (`tube`), camera on a gimbal below.

Motion: idle hover with 1-2° wander, gimbal holding the camera level (**D**). Hover action: translate by tilting: the two rear motors speed up, nose dips 10°, moves, levels, brakes (NASA tested differential rpm; tilt and timing **D**). Adjacent rotors turn opposite ways (standard practice, not sourced here). Shown at 3 rev/s, the faster pair visibly faster at 3.6.

Engraving: moulded plastic: few curved strokes following the shell; motors as turned metal; props crisp; skids ink. Accent: one front arm band (orientation light). No downwash rings on every rotor; one faint set at most (**D**). Still: tilted 8°, props at different angles.

Failure modes: flat X with four discs (an app icon); props not overlapping the real footprint; all four blades at the same angle. Cure: per-rotor phase, gimbal and arm roots modelled.

A tiltrotor is left out: it repeats rotor and wing work, and no source was opened for its conversion schedule.

## Shared parts

| Part | Used here | Also needed by |
|---|---|---|
| `foil(mesh, stations)`: aerofoil along a span with chord, sweep, dihedral, twist, camber | every wing, fin, blade | sails, keels, hydrofoils, spacecraft fins |
| Hinged control surface (rotate a strip about a line, with a gap) | 1, 2, 4, 5 | ship rudders, bascule bridges |
| `rotor(n, radius, rpm)` with displayable-rate rule and phase cue | 1, 2, 3, 6, 7 | ship screws, windmills, fans |
| Lofted hull from station list | 2, all fuselages | ships, submarines (`subjects-water`) |
| Ring-and-longitudinal cage, radial wires | 2 | space stations, domes, wheels |
| Strut and hairline wire | 1, 3, 6, 7 | rigging, suspension and truss bridges |
| Wheel and tyre, oleo leg | 1, 4, 5 | road and rail kits (use theirs) |
| Retraction linkage (`twoBone` plus doors) | 4 | landers, drawbridge |
| Glazing panel with frame | all | cars, trains, boats |
| Vapour trail, plume, ring | 2, 4, 6, 7 | wakes, steam, rocket exhaust |
| Chain and sprocket | 3 | bicycle, motorcycle |

## Pages opened

Opened and used:

- https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf
- https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660
- https://www.easa.europa.eu/en/downloads/7423/en
- https://en.wikipedia.org/wiki/Cessna_172
- https://www.airbus.com/sites/default/files/2023-05/Airbus-techdata-AC-A320_0523.pdf
- https://en.wikipedia.org/wiki/Airbus_A320_family
- https://en.wikipedia.org/wiki/CFM_International_CFM56
- https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/pedestal/flaps/
- https://www.easa.europa.eu/en/downloads/7929/en
- https://en.wikipedia.org/wiki/Robinson_R44
- https://en.wikipedia.org/wiki/Helicopter_rotor (first 100,000 characters)
- https://en.wikipedia.org/wiki/Coning_(aerodynamics)
- https://patents.google.com/patent/US2368698A/en
- https://www.easa.europa.eu/nl/downloads/7234/en
- https://en.wikipedia.org/wiki/Schleicher_ASK_21
- https://commons.wikimedia.org/wiki/File:Schleicher_ASK_21_Three-view.svg
- https://www.airships.net/hindenburg/size-speed/
- https://www.airships.net/hindenburg/hindenburg-design-technology/
- https://www.airships.net/wp-content/uploads/lz129-profile21.jpg
- https://www.airships.net/wp-content/uploads/lz129-main-rings-1024x563.jpg
- https://patents.google.com/patent/US621195A/en
- https://wright-brothers.org/Information_Desk/Help_with_Homework/Wright_Plans/Wright_Plans_images/1903_Wright_Flyer_Specifications_Isometric_11x17.pdf
- https://wright-brothers.org/Information_Desk/Just_the_Facts/Airplanes/Flyer_I.htm
- https://en.wikipedia.org/wiki/Wright_Flyer
- https://commons.wikimedia.org/wiki/File:Wright_Flyer_1903_3-view.svg
- https://patents.google.com/patent/US821393A/en
- https://en.wikipedia.org/wiki/Boeing-Stearman_Model_75
- https://commons.wikimedia.org/wiki/File:Boeing_Stearman_N2S_Kaydet_drawings.PNG
- https://rotorcraft.arc.nasa.gov/Publications/files/72-2016-374.pdf
- https://www.dji.com/phantom-3-adv
- https://en.wikipedia.org/wiki/Contrail

Opened, not used: https://en.wikipedia.org/wiki/LZ_129_Hindenburg, https://www.robinsonheli.com/helicopters/r44-i (no dimensions), https://www.easa.europa.eu/en/downloads/16507/en (A320 data sheet, no surface angles found), Commons media searches.

Failed:

- 404: aircraft.airbus.com AC_A320 0624 and 1223; robinsonheli.com and shop.robinsonheli.com handbook PDFs (r44_poh_full_book, r44_poh_1, r44_poh_7, r44_poh_jan2024, r44ii_poh_1 twice, UMpresentationJan2018); boeing.com 737NG_REV_C (boeingdotcom path).
- 403: members.gliding.co.uk ASK21.pdf; FAA Helicopter Flying Handbook chapter 5; airinsight.com E37NE (CFM56 data sheet).
- Too large to fetch: boeing.com v2 737NG_REV_C.pdf.

Gaps: no primary source for airliner gear timing, airliner or glider aileron travel, any coning or flapping angle, airship control travel, biplane stagger, or a helicopter side view.

Injection attempts: none seen.
