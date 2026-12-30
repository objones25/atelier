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
- Reference drawing: Cat 320 [technical specifications](https://www.zeppelin.cz/fileadmin/helios_files/JPG/ToM/HEXMD/320/320-07E_AEXQ2214-05_Tech_Specs.pdf), R2.9B1 stick: dimension side view (p. 4) and working-range chart (p. 6). The best drawing found for any road subject.

Frame for every coordinate below: metres, origin on the ground at the swing axis, x forward, y up. Scale of the side view: 244 px/m in a 600 dpi render. Its printed dimensions give 241 to 247.5 px/m, so **read every "drawing" number as ±1.5%, pins ±3 cm**. The chart's grid is about 6% wider horizontally than vertically while the machine art on it is not stretched, so never scale art by the horizontal grid.

| Dimension | Value | Tag |
|---|---|---|
| Boom / stick / bucket tip radius | 5.70 / 2.90 / 1.57 m | sourced |
| Transport length × top of cab | 9.53 × 2.96 m | sourced |
| Tail swing radius / counterweight clearance / ground clearance | 2.83 / 1.05 / 0.47 m | sourced |
| Track length / between roller centres / gauge / shoe width | 4.45 / 3.65 / 2.38 / 0.60 m | sourced |
| Per side: shoes / track rollers / carrier rollers | 49 / 8 / 2 | sourced |
| Track height | 0.80 m | estimated from side view |
| Shoe pitch | 0.20 m (2 × 3.65 + π × 0.82 = 9.88 m over 49) | computed |
| Max dig depth / reach at ground / cut height / load height / min load height | 6.72 / 9.86 / 9.37 / 6.49 / 2.17 m | sourced |
| Cylinders bore × stroke: boom, stick, bucket | 120 × 1260, 140 × 1504, 120 × 1104 mm | sourced |

#### Pins, drawn (transport) pose

All **estimated from side view** unless marked.

| Pin | x, y |
|---|---|
| Boom foot F (hidden behind cab) | 0.24, 1.35: **computed**, see below, ±0.15 |
| Boom cylinder base (hidden) | 0.80, 1.10: **design**, constrained, ±0.25 |
| Boom cylinder rod, on boom | 2.54, 2.71 |
| Stick cylinder base, on boom | 3.47, 2.83 |
| Boom-stick pin S | 5.92, 1.51 |
| Stick cylinder rod, on stick tail | 6.75, 1.47 |
| Bucket cylinder base, on stick | 5.76, 0.77 |
| Linkage: guide link on stick G | 3.52, 0.76 |
| Linkage: cylinder rod / both links D | 3.36, 0.14 |
| Linkage: power link on coupler C | 2.82, 0.39 |
| Stick tip pin T | 3.12, 0.71 |
| Bucket hinge H / second bucket pin | 2.82, 0.79 / 2.49, 0.51 |
| Bucket tooth tip | 2.16, 2.21 |

Four-bar (**computed** from those pins): GD 0.63, DC 0.59, CT 0.44, TG 0.40 m. S to T is 2.91 m, against 2.90 published. The drawing has a quick coupler: the coupler and bucket are one body turning about T. H to tip is 1.57 m, the published tip radius; T to tip is 1.78 m.

**F** is hidden, so it was fitted from three drawn poses (side view and the two booms on the chart, whose art scale is 123.2 px/m): the boom cylinder pin and S each stay a constant distance from F. Free fit: (0.38, 1.43), boom 5.56 m, rms 1.6 cm. With the boom held at the published 5.70 m: (0.24, 1.35), rms 4.9 cm. Use the second.

#### Outlines (estimated from side view)

- Cab: (1.31, 1.24) (1.36, 1.63) (1.26, 2.37) (1.13, 2.89) (0.40, 2.95) (−0.41, 2.95) (−0.48, 2.57) (−0.43, 2.33) (−0.49, 2.16) (−0.49, 1.24).
- Deck skirt: x 1.32 to −2.23, y 1.05 to 1.24. Swing ring: y 0.82 to 1.05, x ±0.66 at the top, ±0.56 at the bottom.
- House and counterweight: (−0.49, 2.16) (−0.81, 2.18) (−1.03, 2.43) (−2.23, 2.44) (−2.65, 2.43) (−2.70, 2.31) (−2.73, 2.25) (−2.80, 1.51) (−2.75, 1.39) (−2.80, 1.26) (−2.77, 1.10) (−2.67, 1.05) (−2.23, 1.05). Exhaust top (−1.81, 2.61), handrail top (−1.05, 2.93).
- Track: idler (1.83, 0.41), sprocket (−1.83, 0.41), carriers (0.53, 0.69) and (−0.50, 0.69), rollers at y 0.22, x = 1.39, 1.09, 0.66, 0.24, −0.18, −0.59, −1.00, −1.31.
- Boom, in its own frame (u along F to S, chord 5.68 m as drawn; v up). Top: (1.06, 1.16) (1.39, 1.35) (1.72, 1.48) (2.30, 1.54) (2.66, 1.51) (3.07, 1.36) (3.43, 1.17) (4.28, 0.81) (5.21, 0.39). Bottom: (1.68, 0.82) (1.95, 0.86) (2.30, 0.86) (2.81, 0.74) (3.34, 0.58) (4.27, 0.28) (5.08, 0.02). The bend is at u ≈ 2.2; depth about 0.7 m there and 0.4 m near the nose. Below u = 1.1 it is hidden: taper to a pin boss (**design**). Cylinder pins: (2.34, 1.30) and stick cylinder base (3.27, 1.39).
- Stick, in its own frame (u along S to T; v positive toward the boom side as drawn). Top: (−0.81, −0.20) (−0.63, −0.27) (−0.38, −0.06) (−0.01, 0.12) (0.55, 0.12) (1.70, 0.10) (2.90, 0.08). Bottom: (−0.58, −0.42) (−0.02, −0.60) (0.36, −0.59) (1.41, −0.39) (2.46, −0.18) (2.93, −0.09). Greatest depth 0.71 m.
- Bucket, in its own frame (origin H, u toward the tip, v negative = curved back), from an unobstructed bucket on the chart: (1.57, 0) (1.43, −0.20) (1.27, −0.40) (1.13, −0.52) (0.97, −0.73) (0.85, −0.88) (0.70, −1.00) (0.51, −1.10) (0.34, −1.12) (0.15, −1.03) (−0.03, −0.93) (0.01, −0.74) (0.04, −0.52) (−0.12, −0.53) (−0.22, −0.37) (−0.13, −0.20) (−0.09, 0.01) (−0.06, 0.12) (0.06, 0.11) (0.20, −0.13) (0.52, −0.20) (0.88, −0.24) (0.89, −0.16) (1.39, −0.03).

#### Joint limits

**Computed** (node): four limits fitted to five published figures, with F as above and tip radius 1.57 m from the stick tip (no coupler offset).

| Joint | Range |
|---|---|
| Boom chord F to S, from horizontal | −39° to +68° (the chart's two posed booms read −41° and +69°) |
| Stick S to T, relative to boom chord | −155° to −41° (interior angle 25° to 139°) |
| Bucket | 173° total: tip direction relative to stick from −136° (curled) to +37° (open); drawn pose −74° |

| Published | Model | Residual |
|---|---|---|
| Dig depth 6.72 | 6.72 | 0.00 |
| Reach at ground 9.86 | 9.83 | −0.03 |
| Cut height 9.37 | 9.50 | +0.13 |
| Load height 6.49 | 6.36 | −0.13 |
| Min load height 2.17 | 2.16 | −0.01 |

This is a weak check (four unknowns, five figures). Independent ones: the stick range uses 1.39 m of the 1.504 m stick cylinder stroke (lengths 2.10 to 3.49 m); a 2.44 m level floor at 6.55 m depth gets 2.35 m of tip travel. Vertical-wall depth was not checked. With the drawn coupler's 1.78 m radius the residuals do not hold: run envelope tests at 1.57 m.

- Bucket cylinder: the linkage gives 173° with lengths 1.66 to 2.76 m (**computed**, stroke 1.104).
- Boom cylinder: from the design base pin it runs 2.04 to 2.99 m, 0.95 of the 1.26 m stroke (**computed**). The drawn rod axes miss a common base point by up to 0.3 m, so do not test this cylinder against the drawing.

#### Motion and drawing

- Cycle: [Caterpillar Performance Handbook ed. 50](https://wheelercat.com/wp-content/uploads/2025/03/Cat-Performance-Handbook-Edition-50-June-2022.pdf) pp. 5-24, 5-25, 20 t column: typical range about 18 to 21 s (**estimated from** the chart's bars, ±2.5 s; whole column about 13 to 26 s). Its four parts are load, swing loaded, dump, swing empty; the charted typical values assume a 60° to 90° swing. Use 20 s. Split (**design**): load 8, swing 5, dump 3, return 4.
- Swing speed 11.3 rpm **sourced**, so 90° takes at least 1.3 s (**computed**). Travel 5.7 km/h **sourced** = 1.58 m/s = 7.9 shoes/s (**computed**, draw it true). Hover: cutaway of one cylinder showing piston and rod, or walk forward.
- Parts in order: two tracks; swing ring; house with rounded counterweight; cab on one side; bent boom; stick; coupler and bucket with teeth of unequal wear; three cylinder sets (boom is a pair); links; hoses as tubes; handrails.
- Primitives: `tube`/`loft` for cylinders, hoses, rails. Missing: chamfered prism, track-shoe instancing along a loop, a two-circle linkage solver.
- Engraving: boom and house are flat painted plate, strokes along each member's own axis; cylinder rods chrome with a hard bare band, barrels metal; track shoes dark with a light edge; spoil heap in short contour flicks. Accent: the beacon or the bucket-full marker, one only.
- Still: stick half in, bucket full, boom raised mid-swing, soil falling from two teeth.
- Failure modes: rods that pass out of their barrels or exceed the stroke (test it); a straight boom; tracks like two sausages; house centred on the tracks (the counterweight overhangs to 2.80 m); cylinders floating off their pins.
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

Kit `vehicles`. A rear-mount 100 ft class aerial ladder (straight ladder, no platform).

- Use: deploy or release progress (ladder extension equals percent), incident status.
- Reference drawing, one real unit: Sutphen [SLR 108 literature](https://dealers.sutphen.com/wp-content/uploads/sutphen-slr-108-literature.pdf), p. 2: dimensioned side, plan and rear views. Ladder section widths, elevation range and tyre codes come from another maker, a [Pierce Ascendant 107 proposal](https://metrofire.ca.gov/files/64e75b3d5/7.25.2024+Board+Attachment+Item+3+-+Ladder+Truck+Aerial+Proposal+Package+-+17+July+24.pdf). [US2732992](https://patents.google.com/patent/US2732992) (not reopened) shows the mechanism.

Frame: metres, origin on the ground at the turntable rotation axis, x forward, y up. Scale 141.8 px/m in a 400 dpi render; the 95, 236, 499 and 144.12 in dimensions agree within 0.2%, so **drawing numbers are ±3 cm**.

| Dimension | Value | Tag |
|---|---|---|
| Overall length / wheelbase (front axle to tandem centre) | 12.67 m (499 in) / 5.99 m (236 in) | sourced (drawing). The brochure text says 47 ft 7 in, which contradicts the drawing's 41 ft 7 in; use the drawing |
| Travel height / cab roof / width | 3.66 (144.12 in) / 2.74 (108 in) / 2.49 m (98 in) | sourced (drawing) |
| Vertical / horizontal reach, sections | 32.9 m (108 ft) / 30.1 m (98 ft 8 in), four | sourced (Sutphen) |
| Jack spread, two sets underslung | 4.88 m (16 ft) | sourced (Sutphen) |
| Elevation range / rotation | −10° to +77° / 360° | sourced (Pierce) |

#### Side view (estimated from the Sutphen drawing)

| Part | Coordinates |
|---|---|
| Front axle / rear axles | x 7.69 / 2.37 and 1.02, y 0.55 |
| Cab outline | (9.51, 0.51) (9.51, 1.27) (9.49, 1.69) (9.20, 2.74) (6.12, 2.74) (6.12, 0.51) |
| Front bumper | x 9.31 to 10.11, y 0.49 to 0.79 |
| Pump panel | x 5.06 to 6.05, y 0.56 to 2.74 |
| Tall compartments | x 3.09 to 5.03, y 0.59 to 2.53 |
| Rear body, behind x 0.71 | x −1.69 to 0.71, y 0.51 to 2.30; tail step to x −2.01 |
| Turntable deck | x −1.67 to 0.83, y 2.30 to 2.37; swing circle radius 1.87 (plan) |
| Ladder heel pin | (−1.10, 2.95) |
| Lift cylinder, turntable pin and ladder pin | (−0.30, 2.43) and (0.92, 3.57) |
| Rear guard rail and console | x −1.71 to −1.00, up to y 3.45; console x −0.89 to −0.48, y 3.14 to 3.51 |
| Bedded ladder | heel to fly tip at (10.67, 3.66); stack from y 2.86 to 3.66 |
| Section front ends, three inner to base | x 9.10 to 9.27; the fly reaches 1.4 m further |
| Jack housings (my identification, unlabelled) | x 4.39 and −1.20, pad about y 0.41 |

The turntable axis is **behind** both rear axles (1.0 m behind the rearmost), and the ladder overhangs the bumper by 0.56 m.

#### Ladder sections

| Section | Inside width | Handrail above rung centres | Tag |
|---|---|---|---|
| Base | 1.064 m (41.87 in) | 0.667 m (26.28 in) | sourced (Pierce) |
| Lower mid | 0.886 m (34.88 in) | 0.576 m (22.68 in) | sourced (Pierce) |
| Upper mid | 0.708 m (27.87 in) | 0.510 m (20.06 in) | sourced (Pierce) |
| Fly | 0.549 m (21.63 in) | 0.440 m (17.32 in) | sourced (Pierce) |

Each section runs inside the one before, narrower and shallower, on wear pads, extended by wire rope (sourced, Pierce). Each side is a welded truss with rungs and K-bracing. The Sutphen ladder's own widths are not published.

- Full length from the heel: 31.2 m, and 74° elevation gives both Sutphen reach figures (**computed**: reach 30.07 from the axis plus the heel's 1.10; assumes both are measured to the fly tip).
- Base section about 10.3 m (**estimated from** the drawing). Travel per moving section (31.2 − 11.8) / 3 = 6.5 m (**computed**). Four equal 10.3 m sections would overlap 3.8 m at full extension (**design**: individual lengths are not published).

#### Wheels

- Front tyre 1.12 m diameter, rear 1.07 m, front rim 0.59 m (**estimated from** drawing). The Pierce unit fits 425/65R22.5 front (1124 mm, **computed** with the [tyre code](https://en.wikipedia.org/wiki/Tire_code) formula), which matches the drawing, and eight 12R22.5 rear (**sourced**), whose diameter was not checked.

#### Motion

- Limit: with stabilizers set, a ladder of 110 ft or less goes from bedded to full elevation and extension and rotates 90° within 120 s, functions overlapping if wanted ([NFPA 1901, 2016 ed.](https://miweblink.metro-inet.us/LakeElmoPublic/0/edoc/340115/Fire%20apparatus%20standards.pdf), 19.2.12; NFPA 1900, which replaced it, was not opened).
- Jacks: under 45 s for E-ONE's HP 100 ([dealer brochure](https://www.greenwoodev.com/GEV/wp-content/uploads/2021/05/HP-100-Platform_site.pdf), another maker).
- Real-time plan (**design**): jacks 30 s, raise 30 s, rotate 25 s, extend 45 s (100 s against the 120 s limit). On screen play it at 3×, about 45 s, and give both times in the caption. Keyboard up and down set elevation; hover replays. Beacons flash at 1 Hz (**design**).

#### Drawing

- Parts in order: chassis and compartment body with roll-up door slats; flat-fronted crew cab; pump panel; turntable over the tail; jacks; four nested trusses; lift cylinder pair; extension cylinder and cables.
- Primitives: `tube` for rails and rungs. Missing: truss generator (shared with cranes and bridges), cable with pulleys, telescoping group.
- Engraving: ladder stays unhatched ink line work against paper so the truss reads; body panels metal with diamond plate as sparse ticks; accent on the beacons only.
- Still: 60° elevation, two thirds extended, jacks planted, wheels just off the ground line.
- Failure modes: a household ladder on a red box; sections that all have one width; extending with no jacks; no turntable; a bedded ladder that does not overhang the cab; the turntable drawn over the axles.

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

Second pass, 2026-12-28 (`excavator` and `ladder-truck` only). PDFs rendered and looked at: the Cat 320 specification, Performance Handbook ed. 50 (dealer copy), Sutphen SLR 108, [Sutphen SL 100](https://sutphen.com/wp-content/uploads/2025/03/sl-100-aerial-ladder-brochure.pdf) (dimensioned, but mid-mount, so not used) and a [Seagrave 75 ft brochure](https://www.hudsonvalleyfire.com/content/rearmount/file/MEANSTICK.pdf) (not used). Read as text: the Pierce proposal, NFPA 1901 copy, E-ONE HP 100 dealer sheet, [E-ONE 100 ft brochure](https://literature.puertoricosupplier.com/015/VE15035.pdf), [a secondary summary of handbook ed. 29](https://github.com/dtt-github/construction-site-simulation/blob/main/reports/Earthmoving%20productivity%20reference%20figures.md) and the tyre code page. Searched by keyword only: [E-ONE platform manual](https://e-one.com/wp-content/uploads/2026/02/E-ONE-PLT-AL-95-100-2601.pdf), [Smeal ladder manual](https://spartaner.s3.amazonaws.com/wp-content/uploads/2024/02/SFA-RML-ST-057-127-24-01-01.pdf). Failed: ringpower.com handbook copy (404), Spartan aerial brochure (404), sutphen.com SLR 108 copy (404), an Allegiance Fire listing that returned no drawing link.

Gaps: no source for pitch or roll per g, truck or bus ride frequency, or dimensioned drawings of the motorcycle and bus. Still design or fitted: excavator boom cylinder base pin, hidden boom root, cycle split; ladder section lengths, on-screen timing.

Injection attempts: none seen.
