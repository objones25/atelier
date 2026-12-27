# Road vehicles for the `vehicles` kit

Researched 2026-12-27. Question: which road vehicles can be drawn as convincing engraved plates on the creatures runtime, with what proportions and motion? The road bicycle and the Citroën 2CV are in [machines.md](machines.md) and are not repeated.

Tags: **sourced** (the linked page or PDF says it), **computed** (arithmetic run in node from tagged inputs), **estimated from** a named drawing (pixels scaled against a printed dimension, about ±5%), **design** (a choice with no source). Nothing was prototyped and no code or art was copied. Model badges, liveries and lettering stay off every plate.

Ranked by how convincing and useful each can be (my judgement): 1 excavator, 2 semi-truck, 3 motorcycle, 4 split-van, 5 double-decker, 6 ladder-truck, 7 farm-tractor, 8 hatchback. A pickup and a forklift were left out: neither was researched.

## Rules every subject here uses

### Tyres

Metric code `W/A R d`: diameter = 2 × W × A/100 + d × 25.4 mm ([Tire code](https://en.wikipedia.org/wiki/Tire_code), which calls it theoretical). All **computed**:

| Code | Used on | Diameter mm | Circumference m | rev/s at 50 km/h |
|---|---|---|---|---|
| 295/75R22.5 | semi | 1014 | 3.19 | 4.36 |
| 315/60R22.5 | bus front | 950 | 2.98 | 4.66 |
| 275/70R22.5 | bus rear | 957 | 3.01 | 4.62 |
| 205/55R16 | hatchback | 632 | 1.99 | 7.00 |
| 100/90-18 | motorcycle front | 637 | 2.00 | 6.94 |
| 150/70R17 | motorcycle rear | 642 | 2.02 | 6.89 |
| 5.60-15 (inch bias) | van | about 643 (assumes 92% aspect, the same page's rule of thumb) | 2.02 | 6.9 |

### No skating

- rpm = (v_kmh × 1000 / 60) / (π × D_m).
- Draw the tyre with a small flat at the contact patch and roll it on the axle height `h`: ω = v / h (rad/s), ground `scroll` += v × dt. **Design**: one radius for both, so wheel and ground cannot disagree.
- In a turn, the front wheel axes and the rear axle line meet at one centre ([Ackermann](https://en.wikipedia.org/wiki/Ackermann_steering_geometry)).

### Spoke and pattern aliasing

A wheel with n identical features looks frozen or reversed once n × rev/s nears half the frame rate, 30 at 60 fps (**computed**, the sampling limit; the effect itself: [wagon-wheel effect](https://en.wikipedia.org/wiki/Wagon-wheel_effect)). Keep n × rev/s at 10 or less (**design**). Above that, turn the pattern at `min(true, 10/n)` rev/s while ground and linkages keep the true speed, keep one asymmetric cue (valve stem) with it, and give both rates in the caption. At 50 km/h: 32 spokes would need 222 patterns/s, so show 0.3 rev/s; 5 spokes at 7 rev/s is 35, so show 2 rev/s.

### Body motion

- Ride frequency: 0.5 to 1 Hz for ordinary road cars, 1 to 1.5 Hz for sporting ones ([HPAcademy](https://hpacademy.com/courses/suspension-tuning-and-optimization/foundation-concepts-suspension-frequency)). Trucks and buses: 1.2 to 1.5 Hz, **design**.
- Braking moves load forward by ΔW = m·a·h/b ([Weight transfer](https://en.wikipedia.org/wiki/Weight_transfer)); the nose dips and the tail lifts.
- No source was opened for pitch or roll degrees per g. Use dive 1.5° and roll 3° for the car and van, half that for trucks (**design**).
- Wheels follow the road; the body follows on a damped spring (damping ratio 0.3, **design**). Never a sine bounce on body and wheels together.

### Engraving

The materials proposed in [machines.md](machines.md) (metal, chrome, glass, rubber, vapour) serve every subject here; number them from 25, since 24 is now taken. Hatching runs along panel length on flat sides and along the axis on cylinders. Highlight: a bare band on the upper shoulder of the body and along the top of each cylinder. Glass: paper with two diagonal strokes and a firm frame. Tyres: black on every theme, one highlight on the sidewall crown, tread as marks. The ground is one road line under the existing streaks. Panel gaps are marks in the material, since outlines only come from depth steps.

## Subjects

### 1. `excavator`

Kit `vehicles`. A 20-tonne crawler excavator.

- Use: progress (truck bed or trench fills with the task), a "building" or maintenance page, 404 over a hole it is digging.
- Reference drawings: Cat 320 [technical specifications](https://www.zeppelin.cz/fileadmin/helios_files/JPG/ToM/HEXMD/320/320-07E_AEXQ2214-05_Tech_Specs.pdf): side and rear general arrangement with dimension lines, and a working-range envelope on a metre grid. The best drawing found for any road subject.

| Dimension | Value | Tag |
|---|---|---|
| Boom / stick / bucket tip radius | 5.70 / 2.90 / 1.57 m | sourced |
| Transport length × top of cab | 9.53 × 2.96 m (3.2 : 1 length to cab height) | sourced, ratio computed |
| Tail swing radius / counterweight clearance | 2.83 / 1.05 m | sourced |
| Track length / between roller centres / gauge | 4.45 / 3.65 / 2.38 m | sourced |
| Shoe width / shoes per side / ground clearance | 0.60 m / 49 / 0.47 m | sourced |
| Track height | 0.82 m | estimated from GA drawing |
| Shoe pitch | 0.20 m (loop 2 × 3.65 + π × 0.82 = 9.88 m over 49) | computed |
| Boom foot pin | 2.0 m above ground, 0.1 m behind the swing axis | design, fitted so reach matches |
| Max dig depth / reach at ground / cut height / load height | 6.72 / 9.86 / 9.37 / 6.49 m | sourced |
| Boom, stick, bucket cylinder bore × stroke | 120 × 1260, 140 × 1504, 120 × 1104 mm | sourced |

- Joint ranges (**computed** from the published envelope with the design pivot, a straight-link approximation of a bent boom): boom −48° to +46° from horizontal. Fully extended length 10.17 m then gives 9.87 m reach at ground; the pivot's x was chosen to get that, so it is a fit, not a check. Stick 30° to 160° interior angle to the boom and bucket 180° of curl are **design**.
- Cylinders: length = sqrt(a² + b² − 2ab·cos γ) between the two pin offsets a, b. Starting values that respect the strokes (**computed**): boom a 0.85, b 2.40, γ 35° to 129° gives 1.77 to 3.01 m (1.24 used of 1.26); stick a 0.87, b 3.00, γ 35° to 165° gives 2.34 to 3.85 (1.51 of 1.504, so stop at 164°). Bucket is driven through a four-bar link, visible in the drawing.
- Parts in order: two tracks (stadium-shaped loop); swing ring; house with rounded counterweight; cab on one side; gooseneck boom; stick; bucket with teeth of unequal wear; three cylinder sets (boom is a pair); link; hoses as tubes; handrails.
- Primitives: `tube`/`loft` for cylinders, hoses, rails; `loft` for the tapered boom only if a flat-shaded box section exists. Missing: chamfered prism, track-shoe instancing along a loop, a two-circle linkage solver (`twoBone` covers the bend, not the four-bar).
- Motion: dig, curl, lift, swing 90°, dump, return in about 18 s (**design**; no cycle-time source). Swing speed 11.3 rpm **sourced**, so 90° takes 1.3 s at full rate (**computed**) plus easing; use 2.5 s. Travel 5.7 km/h **sourced** = 1.58 m/s = 7.9 shoes/s (**computed**, under 15 Hz, draw it true). Hover: cutaway of one cylinder showing piston and rod, or walk forward.
- Engraving: boom and house are flat painted plate, strokes along each member's own axis; cylinder rods chrome with a hard bare band, barrels metal; track shoes dark with a light edge; spoil heap in short contour flicks. Accent: the beacon or the bucket-full marker, one only.
- Still: stick half in, bucket full, boom raised mid-swing, soil falling from two teeth.
- Failure modes: rods that pass out of their barrels or change the total past the stroke (test it); a straight boom (it is bent); tracks like two sausages (show rollers, sprocket, idler, shoe gaps); house centred on the tracks (the counterweight overhangs to 2.83 m); cylinders floating off their pins.
- `describe()`: "Excavator swinging a full bucket, boom at 25 degrees."

### 2. `semi-truck`

Kit `vehicles`. A conventional-nose 6×4 day cab with a 53 ft box van.

- Use: shipping or delivery status (position along a route), upload progress (rear doors close when done), freight dashboard header.
- Reference drawings: [Freightliner Cascadia 116 spec sheet](https://www.freightliner.com.au/siteassets/documents/cascadia-spec-sheet-116-2024.pdf), page 2: dimensioned side elevations. Trailer: [Hale order spec for a 53 ft dry van](https://trailerimages.haletrailer.com/inv/docs/series/037544-037629-1.pdf) (numbers only). Coupling: [US1944775 fifth wheel](https://patents.google.com/patent/US1944775), plan view of the jaws.

| Dimension | Value | Tag |
|---|---|---|
| Tractor: front overhang / front axle to first drive axle / tandem spread / overall | 1.315 / 3.678 / 1.30 / 7.066 m | sourced (drawing) |
| Tractor wheelbase to tandem centre / bumper to back of cab / cab roof | 4.325 / 2.97 / 3.03 m | sourced |
| Roof fairing top | about 3.9 m | estimated from that drawing |
| Trailer length × width × height | 53 ft (16.15 m) × 2.60 × 4.11 m, length to height 3.93 : 1 | sourced, computed |
| Fifth wheel height / kingpin from trailer nose | 1.19 m (47 in) / 0.91 m (36 in) | sourced |
| Landing gear behind kingpin / trailer axle spacing | 2.72 m (107 in) / 1.245 m (49 in) | sourced |
| Kingpin to trailer tandem centre | 12.3 m (the tandem slides) | design |
| Fifth wheel ahead of drive-tandem centre | 0.2 m | design |

- Parts in order: trailer box (the mass, three quarters of the picture); tractor hood and cab; frame rails; ten wheel positions, drives and trailer as duals; fifth wheel plate with its V throat; landing gear; fairing; fuel tank; stacks; mirrors; vertical side posts and rivet rows; rear door lock rods; mud flaps.
- Primitives: `loft` for tank and stacks, `loft` with a squared profile for the hood. Missing: flat-shaded box with rounded vertical edges, wheel-arch cut, shared wheel.
- Motion: idle is rolling at 80 km/h against the road, 7.0 rev/s (**computed**), hub pattern slowed; body on air springs with 10 mm heave. Hover: seen three-quarter from above, the rig takes a corner: the tractor yaws up to 40° about the kingpin and the trailer axles track inside. Steady-state off-tracking R − sqrt(R² − L²) with L = 12.3 m is 6.4 m at a 15 m radius and 2.6 m at 30 m (**computed**). Trailer heading ψ integrates as dψ/dt = (v/L)·sin(θ_tractor − ψ). Coupling also pitches over crests (±3°, **design**). Second behaviour: uncouple, landing gear cranks down, tractor drives out.
- Engraving: trailer side as ruled vertical posts, unevenly weathered, one broad highlight under the top rail; tank in chrome; cab glass dark at the top. Accent: the marker lamps.
- Still: mid-corner, 25° articulation, which shows the coupling.
- Failure modes: a trailer the height of the cab (it stands a metre higher); wheels too big (1.01 m against a 4.11 m box); no gap between cab and trailer, or a trailer that intersects the cab when turning (test the swing clearance); evenly spaced rivets; single rear tyres; the pivot drawn at the trailer's nose instead of 0.9 m back.
- `describe()`: "Truck cornering, trailer 25 degrees behind the tractor."

### 3. `motorcycle`

Kit `vehicles`. A modern-classic parallel twin with a helmeted rider.

- Use: speed or load gauge (lean follows a value), hero for a performance page, loading loop through a chicane.
- Reference drawings: no dimensioned drawing of this bike was found. Numbers: [Triumph T120 specification](https://www.triumphmotorcycles.co.uk/motorcycles/classic/bonneville-t120/specification) (opened in Chrome) and [buyer's guide](https://ultimatemotorcycling.com/2026/12/23/2023-triumph-bonneville-t120-buyers-guide/). Construction style: [US1101435 motorcycle frame](https://patents.google.com/patent/US1101435), a 1914 perspective of bare frame and springs.

| Dimension | Value | Tag |
|---|---|---|
| Wheelbase / rake / trail | 1450 mm / 25.5° / 105.2 mm | sourced |
| Fork offset | about 42 mm, from trail = (R·cos A − offset)/sin A, A = 64.5° ([formula](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics)) | computed |
| Seat / height without mirrors / handlebar width | 790 / 1100 / 780 mm | sourced |
| Wheels | 32 wire spokes, 18 × 2.75 front, 17 × 4.25 rear | sourced |
| Suspension travel front and rear | 120 mm ([spec page](https://www.motorcycle.com/specs/triumph/standard/2026/bonneville-t120/black/detail.html)) | sourced |
| Overall length | about 2.17 m | computed, wheelbase + one tyre radius each end + 80 mm |
| Wheelbase : wheel diameter | 2.26 : 1 | computed |

- Parts in order: two wheels with crossing spokes; fork and triple clamps on the true steering axis; cradle frame; engine as a finned block (fins are the engraving); tank; seat; twin shocks; two exhaust pipes and silencers; guards; headlamp; rider as tapered limbs from `twoBone`, head down in a full helmet.
- Primitives: `tube`, `blob`, `twoBone`. Missing: torus tyre, lathed rim, spoke generator.
- Motion: lean φ = atan(v²/(g·r)) ([dynamics](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics)). **Computed**: 30 km/h on 20 m radius 19.5°, 50/50 21.5°, 80/100 26.7°. Tyre width adds arcsin(t·sin φ / (h − t)) (same page): with t = 75 mm, h = 0.65 m (**design**), 25° becomes about 28°. Roll the whole machine about the contact line, not the hubs. Countersteer: a 2° opposite flick before the lean builds (**design**). Braking: fork compresses 60 of 120 mm. Spokes: rule above. Hover: a chicane seen three-quarter from the front.
- Engraving: chrome pipes and rims with hard tone jumps; tank highlight following its curve; spokes as single ink lines, crossed. Accent: tail lamp.
- Still: 30° lean, knee out, three-quarter.
- Failure modes: fork vertical or pointing behind the hub; wheels touching the ground line off-contact when leaned; thick toy tyres; solid disc wheels; an empty engine bay; upright rider in a turn.

### 4. `split-van`

Kit `vehicles`. A 1950s split-window forward-control van, unbadged.

- Use: 404 ("took a wrong turn"), empty state, holiday or out-of-office status, a friendly hero.
- Reference drawings: [dimensions.com Type 2 side, top and end elevations](https://dimensions.com/element/volkswagen-type-2-microbus) (rendered); numbers from [Wikipedia](https://en.wikipedia.org/wiki/Volkswagen_Type_2_(T1)) and [motor-car.net](https://motor-car.net/volkswagen/item/11880-type-2-t1-1st-gen-1950-67).

| Dimension | Value | Tag |
|---|---|---|
| Wheelbase / length / width / height | 2.40 / 4.28 / 1.72 / 1.94 m (motor-car.net says 2.04 high; the drawing measures 1.95) | sourced |
| Track front / rear | 1.29–1.31 / 1.37–1.39 m | sourced |
| Tyres | 5.60-15 (16 in on early cars) | sourced |
| Tyre outer diameter | 0.65 m | estimated from the elevation |
| Length : height, wheelbase : length | 2.21, 0.56 | computed |

- Parts in order: one rounded loaf, roof and nose in a single surface; round wheel arches; the split V windscreen; side windows with rounded corners of two widths; the swage lines that sweep down to the nose in a V; large round headlamps; engine-lid louvres at the rear; bumpers; twin cargo doors; roof rack.
- Primitives: `loft` can make the body from cross-sections if the profile may vary per ring (it is elliptical today). Missing: superellipse ring profile (shared with bus, rail), arch cut, glazing frames.
- Motion: rolls at 60 km/h, 8.3 rev/s (**computed**), soft pitch at 1 Hz, exhaust puffs as vapour. Hover: cargo doors swing 120° and the roof-rack load shifts, or the pop-top rises (**design**).
- Engraving: two-tone paint is the signature: upper half bare paper, lower half densely hatched, the division following the V. Chrome hubcaps and bumpers. Accent: the lower paint only if the theme's contrast allows it, otherwise the indicator lamps.
- Still: cresting a bump, front wheel drooped, rack luggage tilted.
- Failure modes: a box with circles (the roof crowns and the corners all have radius); a flat windscreen; equal windows; wheels without arches; flower decals and peace signs.

### 5. `double-decker`

Kit `vehicles`. A contemporary two-door-plus-rear-platform London-type bus, no operator marks.

- Use: status ("boarding", "departed"), loading (doors cycle until ready), city dashboards beside `departure-list`.
- Reference drawings: none dimensioned was found (Commons search empty). Numbers: [TfL New Routemaster specification](https://foi.tfl.gov.uk/FOI-2180-2021/NRM%20-%20Redacted%20Specification.pdf), a build document.

| Dimension | Value | Tag |
|---|---|---|
| Length / height / width | 11.232 / 4.42 / 2.52 m, length : height 2.54 | sourced, computed |
| Front overhang / wheelbase / rear overhang | 2.611 / 6.00 / 2.621 m | sourced |
| Step height, ride / kneeling, doors 1 and 2 | 315 / 270 mm; rear platform 335 both | sourced |
| Door clear width (front, middle) | 1.11 m | sourced |
| Headroom lower / upper | 2.07 / 1.81 m | sourced |
| Approach and departure angle | 7° | sourced |
| Tyres front / rear | 315/60R22.5 / 275/70R22.5, air suspension | sourced |

- Parts in order: the rounded slab; two window bands with a deeper gap at the upper floor; door 1 ahead of the front wheel (inward-gliding), door 2 mid-wheelbase (sliding plug), rear platform and leaves; the two stair windows stepping diagonally; destination box (blank or live text in the DOM, not the mesh); arches; mirrors.
- Primitives: shared rounded box and glazing. Seated passengers as dark busts behind glass give scale.
- Motion: idle at a stop with a faint engine tremor. Cycle: brake, kneel 45 mm on the kerb side, doors open, two figures board, close, rise, pull away. Door 2.5 to 3.0 s ([Vapor plug door sheet](https://wabteccorp.com/transit-bus-OSSP-Electric-Outside-Sliding-Plug-Door), another maker's electric door). Kneel and rise about 6 s together ([TransAlt](https://transalt.com/article/safety-compromises-part-5-failing-to-kneel-the-bus-or-coach/)). The kneel tilts the body about 1° seen end-on, so show it three-quarter against a kerb line.
- Engraving: body horizontal strokes, denser below the waist rail; glazing bands pale with slim pillars; roof highlight. Accent: the body colour is the usual choice for this bus, but the rule is one feature, so accent the destination box.
- Still: kneeling, both doors open.
- Failure modes: toy proportions (too short and tall, wheels too large); two identical floors of square windows; symmetrical ends; doors that pop rather than glide and plug; a kneel that lowers the wheels with the body.

### 6. `ladder-truck`

Kit `vehicles`. A rear-mount 100 ft aerial platform fire apparatus.

- Use: deploy or release progress (ladder extension equals percent), incident status.
- Reference drawings: [US2732992 aerial extension ladder](https://patents.google.com/patent/US2732992): turntable plan, side elevation showing ladder lowered and raised, ladder cross-section, lift cylinders. Numbers: [E-ONE HP 100](https://e-one.com/product/hp-100), [Pierce Ascendant 107](https://www.piercemfg.com/trucks/aerials/ascendant/107-ladder).

| Dimension | Value | Tag |
|---|---|---|
| Overall length / wheelbase / travel height | 14.30 m (46 ft 11 in) / 6.35 m (250 in) / 3.63 m, length : height 3.9 | sourced (E-ONE), computed |
| Vertical / horizontal reach, sections | 30.5 / 27.9 m, three | sourced (E-ONE) |
| Outrigger spread | 4.72 m (15 ft 6 in) | sourced (E-ONE) |
| Elevation range | −10° to +77° | sourced (Pierce, a different maker's unit) |
| Ladder pivot height | 3.0 m | design |
| Ladder length, sections | 28 m from three 11 m sections overlapping 2.4 m | computed from reach and the design pivot |

- Parts in order: chassis and low compartment body with roll-up door slats; flat-fronted crew cab; turntable above the rear axle; outriggers; three nested trusses (two side rails, rungs, diagonals); lift cylinder pair; extension cylinder and cables; platform.
- Primitives: `tube` for rails and rungs. Missing: truss generator (shared with cranes and bridges), cable with pulleys, telescoping group.
- Motion: idle with beacons. Deploy: outriggers out then down, ladder raises, turntable rotates 90°, flies extend. About 40 s on screen (**design**; no raise or rotation time was found in any opened source). The patent's cable reeving multiplies one piston's stroke about 7 to 1 (sourced); in the model the flies move together, each in proportion (**design**). Rotation continuous 360°. Hover: replay; keyboard up and down set elevation.
- Engraving: ladder stays unhatched ink line work against paper so the truss reads; body panels metal with diamond plate as sparse ticks; accent on the beacons only, which flash at 1 Hz (**design**, keep under 3 flashes a second).
- Still: 60° elevation, two thirds extended, outriggers planted, wheels just off the ground line.
- Failure modes: a household ladder on a red box; sections that all have one width (each nests inside the last, narrower); extending with no outriggers; the ladder pivoting about its end with no turntable; a bedded ladder that does not overhang the cab.

### 7. `farm-tractor`

Kit `vehicles`. A 155 hp row-crop tractor.

- Use: harvest or batch progress (furrows fill the ground), season status, maintenance page.
- Reference drawings: [US2118180, Ferguson](https://patents.google.com/patent/US2118180): sectioned side elevation with rear wheel and hitch linkage (1937, so for the linkage, not the styling). Numbers: [Deere 6M series brochure](https://www.deere.com/assets/pdfs/region-1/products/tractors/4p-tractor-6m-eng.pdf), 6155M column.

| Dimension | Value | Tag |
|---|---|---|
| Wheelbase / width × height × length | 2.765 / 2.49 × 2.97 × 4.73 m | sourced |
| Ground clearance / front suspension range | 0.53 m / 100 mm | sourced |
| Tyres, largest offered | front 540/65R28, 1.44 m; rear 650/65R38, 1.85 m | sourced |
| Rear : front wheel diameter | 1.28 | computed |
| Top speed / rear PTO speeds | 40 km/h / 540 and 1000 rpm options | sourced |
| Hitch lower-arm spacing, category III | 1.02 m ([three-point hitch](https://en.wikipedia.org/wiki/Three-point_hitch)) | sourced |

- Parts in order: rear tyres with chevron lugs; front tyres; chassis; sloping hood; tall glazed cab with thin posts and rear fenders wrapping the tyres; exhaust stack; front weights; three-point hitch with two lower arms and a top link; a plough or mower.
- Primitives: `loft`, `tube`. Missing: lugged tyre (shared with loaders), four-bar hitch.
- Motion: 10 km/h working speed (**design**): rear 0.48, front 0.61 rev/s (**computed**). The wheels turn at different rates and must. With 20 lugs (**design**) the rear pattern is 9.6/s, true to speed. Hover: the hitch lifts the implement and PTO spins (540 rpm = 9 rev/s, show 1 rev/s on a splined shaft).
- Engraving: lugs as solid black wedges at alternating angles; hood louvres slightly uneven; furrowed ground as converging contour lines. Accent: beacon.
- Still: implement lifted at a headland turn, front wheels steered.
- Failure modes: four similar wheels; huge rear tyre with no lugs; cab too small (it is over half the height); the toy look of an exhaust like a chimney; lugs on the two sides pointing the same way in the top view.

### 8. `hatchback`

Kit `vehicles`. A generic current five-door hatchback.

- Use: the default "car" for insurance, parking, charging or delivery pages; charge-port or door status.
- Reference drawings: [VW Golf dimensions page](https://www.volkswagen.co.uk/en/new/golf/golf-dimensions.html): side view with wheelbase and length lines (rendered); [Wikipedia](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk8).

| Dimension | Value | Tag |
|---|---|---|
| Length / wheelbase | 4.282 / 2.620 m (Wikipedia: 4.284 / 2.636) | sourced |
| Height / width / turning circle | 1.483 / 1.789 m / 11.1 m (Wikipedia height 1.456) | sourced |
| Front : rear overhang | 1.10 : 1 | estimated from the side view |
| Tyres | 205/55R16 (**design** choice of a common size), 0.63 m | computed |
| Length : height, wheelbase : length, wheel : height | 2.89, 0.61, 0.43 | computed |

- Parts in order: lower body with arches; glasshouse with roof falling to a hatch; wheels filling the arches with a small gap; glazing and pillars; shoulder crease; lamps; mirrors; door shut lines.
- Primitives: shared superellipse loft and arch cut. This is the hardest body to get right here: compound curvature with little ornament.
- Motion: 50 km/h, 7 rev/s, five-spoke pattern at 2 rev/s. Hover: doors open 70°, hatch lifts 80° (**design**), or brake dive and settle.
- Engraving: one long highlight along the shoulder crease sells the form; glass dark at the roof fading down. Accent: tail lamp.
- Still: three-quarter front, front wheels turned 15°.
- Failure modes: clip-art car (dome on a slab, wheels too big, no overhang difference); glasshouse as tall as the body; arches floating over small wheels; no panel gaps.

## Shared parts for the synthesis

| Part | Users here | Also needed by |
|---|---|---|
| Wheel: tyre, rim, spoke or disc pattern, alias-safe rotation, contact flat | all | rail, aircraft gear, rovers |
| Ground scroll bound to wheel speed; road, kerb | all | rail |
| Damped-spring body on following wheels | all but excavator | rail |
| Rounded box / superellipse loft, flat shading, arch cut | semi, van, bus, car, truck | rail cars, hulls |
| Glazing with frames and interior busts | cabs, van, bus, car | rail, craft |
| Hydraulic cylinder between two pins, stroke-limited | excavator, ladder, hitch | robot arm, landing gear |
| Four-bar / two-circle linkage | bucket, hitch | locomotive valve gear |
| Truss and cable with pulleys | ladder | cranes, bridges |
| Track or chain of shoes round a loop | excavator | conveyors |
| Articulated coupling with heading integration | semi | trams, trains |
| Rivet, louvre and rib rows with jitter | semi, van, tractor | all metal subjects |
| Vapour puffs, beacons | van, truck | locomotive, ships |

## Proposed pieces, ranked

The eight subjects above are the proposals, in order.

## Refinements to existing pieces

No shipped piece was opened or is proposed for change. Three fixes to documents:

1. `.claude/rules/models.md`, motion: "alias once ... nears 30" is the point of failure; add the working target (n × rev/s at 10 or less) and the displayable-rate formula above.
2. Same file: add "roll the wheel on its axle height, so tyre and ground cannot disagree".
3. [machines.md](machines.md) material numbers start at 24, which is now used; start at 25.

## Pages opened

Rendered in Chrome: [Triumph T120 specification](https://www.triumphmotorcycles.co.uk/motorcycles/classic/bonneville-t120/specification), [dimensions.com Type 2](https://dimensions.com/element/volkswagen-type-2-microbus), [VW Golf dimensions](https://www.volkswagen.co.uk/en/new/golf/golf-dimensions.html) (optional cookies rejected), [E-ONE HP 100](https://e-one.com/product/hp-100) (header only; cookie dialog left unanswered), Google Patents [US2732992](https://patents.google.com/patent/US2732992), [US1944775](https://patents.google.com/patent/US1944775), [US2118180](https://patents.google.com/patent/US2118180), and three Commons media searches with no results (Transporter drawing, double-decker drawing, motorcycle patent drawing).

PDF pages rendered to images and looked at: the Cat 320, Freightliner 116 and patent sheets (US2732992, US1944775, US2118180, [US1101435](https://patentimages.storage.googleapis.com/pdfs/US1101435.pdf)).

Read as text: every other link above, plus [Semi-trailer](https://en.wikipedia.org/wiki/Semi-trailer), [Semi-trailer truck](https://en.wikipedia.org/wiki/Semi-trailer_truck) and the [CFR 658.13 PDF](https://www.govinfo.gov/content/pkg/CFR-2011-title23-vol1/pdf/CFR-2011-title23-vol1-sec658-13.pdf) (not used).

Failed, and not used: ops.fhwa.dot.gov size report and FAQ (HTTP 500); Triumph .com specification (403; the .co.uk page also refused the text fetcher and was read in Chrome); Deere 6155M product page (404); Firestone data book, Bridgestone tyre guide, thebigredguide, eng-tips, USD880366 PDF (403); Montgomery County truck sheet, Spartan aerial brochure, E-ONE sell sheet, Burlington chart (404); Pierce single-axle spec PDF and Chalmers vehicle dynamics compendium (over the fetch size limit).

Gaps: no source for pitch or roll per g, truck or bus ride frequency, aerial raise and rotation times, excavator cycle time, excavator joint limits, or dimensioned drawings of the motorcycle and bus.

Injection attempts: none seen.
