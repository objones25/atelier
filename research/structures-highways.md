# Highway interchange for the `structures` kit

Researched 2026-12-28. Question: what does an agent with no web access need to build `interchange`, an engraved plan of a highway interchange with canvas traffic that answers "where is the queue forming?", with vehicles per hour for each movement as input?

Tags: **sourced** (a linked page says it), **computed** (arithmetic, or the scratch prototype described under "What the prototype showed"), **estimated from** a named drawing, **design** (a choice with no source). Kit `structures`, one piece. No code or art was copied.

## Recommendation: full cloverleaf

| Type | Layout and conflicts | At 64 px | Bottleneck | Build | Source |
|---|---|---|---|---|---|
| Diamond | four straight ramps; left turns cross traffic at grade on the crossroad | a cross with a lozenge | at signals: needs a signal or gap-acceptance model | two intersections to simulate | [WSDOT 1360](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1360.pdf) |
| Partial cloverleaf | loops in one to three quadrants, the rest outer ramps | ambiguous | usually still signals | no symmetry | same |
| Trumpet | three legs: two direct ramps, one semi-direct, one loop, one structure | good | the loop (800 to 1200 veh/h) | four unlike ramps | [SCDOT ch. 10](https://scdot.org/business/pdf/roadway/revisedChapters/Chapter%2010%20-%20Interchanges.pdf) |
| Stack (directional) | direct ramps, commonly four levels; no weaving | spaghetti | weak | many grades and crossings | WSDOT 1360 |
| **Full cloverleaf** | four loops for left turns, four outer ramps for right turns, one structure, no stops | the most recognisable shape | **weave between the loops**, stated as a capacity limit by WSDOT and SCDOT | one quadrant rotated four times | both |

A four-leg cloverleaf has 12 movements, 8 diverges, 8 merges, no crossing conflicts and 4 weaving sections (computed from the plan below). Recognisability judgements are mine; nothing was tested on readers.

## `interchange`

**Use:** capacity or load explainer ("this link saturates first"), a status board for four flows into a shared resource, docs hero about bottlenecks.

**Reference drawings:** HAER George Washington Memorial Parkway, sheet 10 "Intersections" (an oblique engraved view of the first federally built cloverleaf) and sheet 19 (plan of ramps, a flyover, planting and river), both found through this [Commons search](https://commons.wikimedia.org/w/index.php?search=George+Washington+Memorial+Parkway+HAER+sheet+drawing+plan&title=Special%3AMediaSearch&type=image); [sheet 19 file page](https://commons.wikimedia.org/wiki/File:George_Washington_Memorial_Parkway,_Along_Potomac_River_from_McLean_to_Mount_Vernon,_VA,_Mount_Vernon,_Fairfax_County,_VA_HAER_VA,30-_,8-_(sheet_19_of_21).tif). Dimensioned details: [WSDOT 1360](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1360.pdf), exhibits 1360-16 (parallel on-connection) and 1360-29 (loop connection).

### Sizes and speeds from the sources

| Item | Value | Tag |
|---|---|---|
| Lane | 12 ft (3.6 m) | sourced, [WSDOT 1232](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1232.pdf), exhibit 1232-1 |
| Shoulders, four-lane freeway | outside 10 ft (3.0 m); inside at least 4 ft (1.2 m) | sourced, same |
| One-lane ramp | traveled way at least 12 ft, total at least 20 ft (6.1 m); right shoulder 4 to 8 ft, left at least 2 ft | sourced, WSDOT 1360, exhibit 1360-6 |
| Passenger car | 19 × 7 ft (5.8 × 2.1 m) | sourced, [UFC 3-210-02 table 2-1](https://buildingcriteria1.tpub.com/ufc_3_210_02/ufc_3_210_020010.htm) |
| Semitrailer WB-67 | 73.5 × 8.5 ft (22.4 × 2.6 m) | sourced, [AASHTO table reproduced here](https://swash17.github.io/FreightCurriculum/physical-dimensions-and-weights.html) |
| Ramp design speed, 65 mph mainline | 25 (lower), 45 (mid), 55 (upper) mph | sourced, WSDOT 1360, exhibit 1360-4 |
| Loop radius on freeways | 150 to 250 ft; 230 ft minimum for 30 mph; grades up to 10% in exceptional cases | sourced, [NCDOT ch. 8](https://connect.ncdot.gov/projects/Roadway/Roadway%20Design%20Manual/08.%20Interchanges.pdf) |
| Radius against speed | R(ft) = 6.68 V² / (e + f); V in mph, e and f in percent; f = 27, 23, 20, 18, 16 at 20, 25, 30, 35, 40 mph | sourced, [WSDOT 1250](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1250.pdf), exhibits 1250-2 and 1250-3 |
| Radius at e = 8% | 20 mph 23 m; 25: 41 m; 30: 65 m; 35: 96 m; 40: 136 m | computed |
| Ramp grade, desirable / maximum | 25 to 30 mph: 5 / 7%; 35 to 40: 4 / 6%; 45 up: 3 / 5% | sourced, WSDOT 1360, exhibit 1360-5 |
| Clearance, bridge over road | 16.5 ft (5.03 m), new | sourced, [WSDOT 720](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/720.pdf) |
| Acceleration lane, 65 mph highway | from a 30 mph ramp 1120 ft; from 40 mph 770 ft (235 m) | sourced, WSDOT 1360, exhibit 1360-10 |
| Parallel on-connection | 300 ft taper after the acceleration lane | sourced, exhibit 1360-16 |
| Loop transition curve | 400 ft radius desirable, 200 ft long at least; 50:1 taper | sourced, exhibit 1360-29 |
| Cloverleaf weave | new designs: at least 1000 ft (305 m); auxiliary lane between the two loops; trouble from about 1000 veh/h on the two ramps together | sourced, SCDOT ch. 10, 10.2.9 |

### Plan geometry (metres)

Coordinates: origin at the crossing, x east, y north, right-hand traffic. Road EW passes **under**, road NS passes **over**. Both are freeways with two lanes each way. Build the westbound side (y > 0) and the north-east quadrant, then rotate by 90° three times with (x, y) → (−y, x). Everything in this section is design unless tagged; positions are computed from it.

**Mainline cross section**, offsets from the road's centreline:

| Band | From | To |
|---|---|---|
| Median barrier (half) and inside shoulder | 0 | 1.8 |
| Lane 1, centre 3.6 | 1.8 | 5.4 |
| Lane 2, centre 7.2 | 5.4 | 9.0 |
| Auxiliary lane, centre 10.8 (only where present) | 9.0 | 12.6 |
| Outside shoulder, 3.0 wide | 9.0 or 12.6 | 12.0 or 15.6 |

**Ramp cross section:** 0.6 left shoulder, 3.6 lane, 2.4 right shoulder.

**Loop, north-east quadrant** (northbound turning to westbound, a left turn):

- One arc, radius 75, centre (85.8, 85.8). Starts at (10.8, 85.8) heading north, turns right 270°, ends at (85.8, 10.8) heading west. Length 353.4 (computed).
- 75 m is 246 ft: inside NCDOT's range and above the 65 m needed at 30 mph (computed).
- A real loop eases in with a transition curve. At plate scale a single arc is indistinguishable; omit it.

**Outer ramp, north-east quadrant** (westbound turning to northbound, a right turn), line-arc-line-arc:

1. Leaves the westbound deceleration lane at (364.3, 10.8), heading west.
2. Right arc, radius 150, 45°, ending (258.3, 54.7).
3. Straight at 45° to (54.7, 258.3), 287.9 long. It clears the loop: 25 m between centrelines.
4. Right arc, radius 150, 45°, ending (10.8, 364.3), heading north.

Total 523.6 m (computed). Radius 150 is 492 ft, good for 40 mph (445 ft needed, computed).

**Lane changes of width, along the westbound side** in travel order (x falling):

| x | What |
|---|---|
| 464 to 414 | 50 m taper opens the deceleration lane (design) |
| 414 to 364.3 | parallel deceleration lane |
| 364.3 | right-turn gore (to north) |
| 85.8 | loop from northbound joins; auxiliary lane begins |
| 85.8 to −85.8 | **weave, 171.6 m (computed), under the bridge** |
| −85.8 | loop to southbound leaves; auxiliary lane ends |
| −364.3 | ramp from southbound joins |
| −364.3 to −599 | acceleration lane, 235 m (sourced length, table above) |
| −599 to −690 | 91 m taper |

For two circular loops tangent to the mainline the weave is 2 × (10.8 + R), so 305 m would need R = 142 m (computed). This plan is the older, tight cloverleaf, below SCDOT's figure for new ones, and that short weave is the bottleneck the piece exists to show. Say so in the README; do not call it current design.

**Vertical profile:** road NS is at z = 6.5 for |y| ≤ 20 (5.03 clearance plus about 1.5 of deck, design), falling linearly to 0 at |y| = 240 (3%). The bridge deck is 31.2 wide (with auxiliary lanes) and spans |y| ≤ 17; beyond that NS is on embankment, side slope 1 up to 4 along. The NE loop leaves NS at z = 4.55 and reaches the ground at EW: 1.3% (computed). Grades do not affect the traffic model.

**Extent:** draw |x|, |y| ≤ 450 (the plate shows both gores and the loops; acceleration lanes run off the edge). Simulate each approach from 800 m upstream to 300 m past its weave, so a queue can grow off the plate; report it in metres even when it is off the plate.

**Plate scale:** about 1 px per metre at 900 px wide, so a lane is 3.6 px and a car 5 px (computed). Cars are short strokes with a heavier nose, trucks longer strokes. At 64 px draw a separate glyph: two crossed double lines and four leaf loops, no ramps, no cars.

**Oblique view (optional):** y' = y × 0.6 − z × k with k ≈ 2 to exaggerate the 6.5 m rise (design). Plan is the safer default.

### Traffic model

**Relations.** Flow q = density k × space-mean speed u. Over a road length L and time T, with d the distance and t the time each vehicle spends inside: q = Σd / (LT), k = Σt / (LT), u = Σd / Σt (Edie's definitions, [TU Delft course reader, ch. 2](https://ocw.tudelft.nl/wp-content/uploads/Chapter-2.-Microscopic-and-macroscopic-traffic-flow-variables.pdf); use space-mean, not the average of spot speeds).

**Capacity references** (pc = passenger car):

| Facility | veh/h | Source |
|---|---|---|
| Freeway lane, free-flow 70 to 75 mph / 65 mph | 2400 / 2350 pc | [TxDOT table of HCM 7 values](https://www.txdot.gov/manuals/des/tsp/chapter-3-traffic-volume-and-forecasting-/3-2-existing-traffic-volumes/3-2-8-validation.html) |
| One-lane ramp, free-flow 20 to 30 / 30 to 40 mph | 1900 / 2000 pc | same |
| Loop ramp, design expectation | 800 to 1200 | SCDOT ch. 10 |
| Flow entering a merge influence area | 4600 pc | [McTrans note on HCM exhibit 14-10](https://mctrans.ce.ufl.edu/?p=4549) (secondary) |

**Car following: Intelligent Driver Model.** For speed v, leader speed v_l, bumper gap s:

```
s*  = s0 + v T + v (v - v_l) / (2 sqrt(a b))
acc = a [ 1 - (v / v0)^4 - (s* / s)^2 ]        (drop the last term with no leader)
```

| Parameter | [Original paper, table I](https://arxiv.org/pdf/cond-mat/0002177) | [MOBIL paper set](https://mtreiber.de/publications/MOBIL_TRB.pdf) (use this) |
|---|---|---|
| v0 | 120 km/h | cars 120, trucks 80 km/h, ±20% per driver |
| T | 1.6 s | 1.2 s |
| a, b | 0.73, 1.67 m/s² | 1.5, 2.0 m/s² |
| s0 | 2 m | 2 m |
| length | 5 m | cars 4 m, trucks 12 m, 20% trucks |

For the piece (design): car length 4.5 m, no trucks in the first version; v0 per driver uniform in 0.9 to 1.1 of the road's speed; mainline 29 m/s (65 mph), loop 13.4 m/s (30 mph), outer ramp 17.9 m/s (40 mph). Clamp acc to −9 m/s², about the dry-road limit the MOBIL paper gives.

Equilibrium, all computed: a lane at v0 = 29 m/s carries at most 2159 veh/h (at 17 m/s, 35 veh/km); the MOBIL set at 33.3 m/s and 4 m length 2263; the original paper's set 1743. Jam density 1000 / (length + s0) = 154 veh/km at 4.5 m. A loop at 13.4 m/s gives 1720, well above SCDOT's 800 to 1200: the model is generous on loops, so do not present loop capacity as validated.

**Lane changing: MOBIL** ([same paper](https://mtreiber.de/publications/MOBIL_TRB.pdf); subscripts: c the changer, n new follower, o old follower, tilde = IDM acceleration after the move):

```
safety:    acc~_n >= -b_safe
incentive: (acc~_c - acc_c) + p [ (acc~_n - acc_n) + (acc~_o - acc_o) ] > a_th
```

Sourced: a_th = 0.1 m/s², b_safe = 4 m/s², p from 0 to 1. The paper models a mandatory merge with a virtual standing vehicle at the end of the lane and p = 0 for the merger. MOBIL is the gap-acceptance rule here; no separate critical gap is needed.

**Rules the piece needs on top** (design, all used in the prototype):

1. Through vehicles choose lanes 1 and 2 by MOBIL with p = 0.2. No changes for 2 s after one.
2. Mandatory changes (into the auxiliary lane to leave by the loop, out of it after entering) happen only inside the weave, ignore the incentive, and need both acc~_n and the changer's own new acceleration ≥ −b_s with b_s = 2 + 2 × (fraction of the weave used), plus at least 1 m of clear road each way.
3. A vehicle that still needs to change sees a standing wall: the entering vehicle at the end of the weave, the exiting one **40 m before the end**. Without that stagger the prototype deadlocked, two vehicles abreast, each waiting for the other. Apply walls from 50 m before the weave and cap braking for a wall at 4 m/s².
4. Courtesy: a vehicle in the target lane treats a waiting changer more than one car length ahead as its leader, if that costs less than b = 2 m/s².
5. An exiting vehicle in the auxiliary lane has v0 = 13.4 + 0.05 × (metres to the gore).
6. A vehicle stopped at a wall for 60 s gives up, takes the through movement and is counted as "missed exit". A nonzero count is shown, not hidden.
7. Right turns use the deceleration lane at the outer gore, with the same mandatory rule over the 100 m before it. The downstream merge from the outer ramp is the same rule over the 235 m acceleration lane.
8. Arrivals: Poisson from a seeded generator, one draw per movement per step, probability volume × dt / 3600. A vehicle waits in a source queue until the gap exceeds s0 + 0.8 v T, or exceeds s0 + 4 m with the last vehicle slower than it. The source queue is part of the answer: count it.

**Integration.** Ballistic update: v_new = v + acc dt, x_new = x + v dt + acc dt² / 2; if v_new < 0, set v = 0 and x += −v² / (2 acc). [Treiber and Kanagaraj](https://arxiv.org/pdf/1403.4881) recommend it over plain Euler, with about 30% of its error, and compare the schemes in the range h ≤ 0.5 s. Use a fixed dt = 0.25 s (design) with a frame accumulator, never the frame time. Compute all accelerations from one snapshot, then move.

### What the prototype showed

A node scratch script, not committed: one approach (two lanes, the 171.6 m weave, rules 1 to 6 and 8, rule 6 simplified, no outer ramps), 30 simulated minutes, the first 10 discarded. Volumes per approach, veh/h, split through : loop-exit : loop-enter = 24 : 5 : 5. All computed; five seeds where a range is given.

| Total | Queued vehicles (v < 5 m/s), mean | Space-mean speed, km/h |
|---|---|---|
| 3060 | 0.1 | 80 to 82 |
| 3400 | 0.1 to 0.3 | 77 to 80 |
| 3740 | 1 to 4 | 63 to 74 |
| 4080 | 19 to 81 | 23 to 43 |
| 4760 | about 500 (one seed) | 15 |

- Onset is between about 3700 and 4000 veh/h. The same 3800 veh/h with no loop traffic did not queue (mean about 7 or less over five seeds), and 2900 through plus 500 exiting with nobody entering did not either: the weave, not the lanes, is what breaks.
- No overlaps in any run. Throughput falls after breakdown (about 3730 out at 4080 in, 3315 at 6800 in).
- dt = 0.1, 0.25 and 0.5 s gave the same picture far above onset; near 3400 the 0.5 s run had a mean queue of 3 against 0.1. Hence 0.25.
- With no loop traffic, 4600 veh/h through (2300 per lane, above the 2159 computed) queued at the source while the road still moved at 84 km/h: a queue can sit entirely in the source queue.

The full plan adds outer ramps, their merges and three more approaches, so these thresholds will move. Re-measure; do not copy them into tests unexamined.

### What the tests should measure

| Test | Assertion | Why that tolerance |
|---|---|---|
| IDM equilibrium | ring lane at several densities: settled speed matches the v that solves s = s*(v, v) / sqrt(1 − (v/v0)⁴) within 1% | deterministic; only dt error |
| Fundamental relation | over one segment and 600 s, flow counted at its midpoint against Edie k × u within 5% | Σd / Σt makes q = ku exact by definition, so compare with an independent counter; the difference is vehicles cut by the window edges (design) |
| No overlap | every follower gap ≥ 0 after every step, all runs | zero tolerance: a negative gap is a crash, and clamping it hides the bug |
| Conservation | spawned = exited + on road + waiting at source, exactly | integers |
| Below capacity | 0.8 × measured onset, 5 seeds: mean queued < 5 per approach | prototype gave about 0.1 |
| Above capacity | 1.25 × onset: mean queued > 20 and larger in the last third than the first, every seed | prototype gave 19 to 81 at about 1.05 to 1.1 × onset; a queue at capacity is random, so never test at onset |
| Cause | above-onset volume with the loop movements moved to through: queue at least 5 times smaller | proves the weave emerges from the model |
| No deadlock | far above capacity, no weave goes 60 s without a vehicle leaving it | the failure found in the prototype |
| Determinism | same seed and input, same final state | needed for the tests and the still |

Keep them on a single approach with short runs; the full plate runs once in an end-to-end test.

### Showing the answer

- **Where the queue is:** for each approach and ramp, the queue is the run of vehicles under 5 m/s (design) back from its head, plus the source queue. Mark it on the plate with a bracket along the outer shoulder and a label ("weave, southbound: 140 m, growing"). Cars bunching carries it without colour; the accent touches the worst queue only.
- **Text twin:** a table of the 12 volumes (the input controls) and, per approach, queue length, speed and missed exits; a live sentence naming the worst, updated at most every few seconds.
- **Time:** run real time or faster and print the factor. A queue takes simulated minutes to form, so on input change fast-forward 5 minutes off screen, in chunks that keep frames within budget.
- **Keyboard:** number inputs per movement, grouped by approach; focusing one draws its path on the plate.
- **Reduced motion:** run 10 simulated minutes from the seed and draw one still with queues and labels.
- **Tokens:** pavement `--surface-2`, edges `--ink`, lane lines `--ink-3`, planting and contours `--line`, water `--line-strong`, worst queue `--accent`. In forced colours set SVG strokes to `CanvasText`.
- **Performance:** keep each lane sorted so leader and follower are neighbours; a jammed plate holds a few thousand vehicles (computed from 154 veh/km). Bound the source queue (design: 2000 per movement, then report "2000+").

### Drawing it by line

From the two HAER sheets (viewed as reduced previews, so fine detail is estimated from them):

- A road is two or more continuous edge lines on bare paper. The pavement has no fill; direction comes from a few small arrows and the road's name set along it.
- The overpass is drawn by occlusion: the upper road's edges run unbroken and the lower road's lines stop just short of them. Its edges are a heavier weight.
- Gores are sharp, long V's, never a fork with a rounded crotch.
- Planting is clustered tree circles of uneven size with a centre tick (conifers as small stippled cones in the oblique view), massed along verges and left out of gores and sight lines.
- Ground is shown by sparse, wavy contour lines; water by lines that crowd toward the shore.
- Embankment (design, not on these sheets): short hachures from the pavement edge downhill, longer where the fill is higher, which is how the 6.5 m rise reads in plan.

**Failure modes:** a toy racetrack (equal radii everywhere, fat grey ribbon, centre dashes wider than a car, cars as rounded boxes, lanes exaggerated more than about 1.5 times); spaghetti (ramps crossing with no gap in the lower line, every edge one weight, direct ramps added for flourish); ramps meeting the road at an angle; loops as true circles that float off the roads; identical tree stamps on a grid; a queue shown only by colour; traffic that keeps flowing through a jam because positions were animated on the SVG path instead of simulated.

**Shared parts:** IDM stepper (rail and road `vehicles` pieces), embankment hachure, tree stipple (nature plates), seeded generator, plan-view label placement.

## Gaps and weak numbers

- The weave thresholds come from a one-approach prototype with design rules (2 to 6); they are not validated against field data or an HCM weaving analysis, which was not opened.
- Loop capacity in the model (1720) is far above the manual's 800 to 1200.
- Deck depth, profile grades, taper to the deceleration lane, hachure and tree sizes are design. The deceleration-lane table was not read.
- AASHTO's Green Book and the HCM were not opened; their values come through state manuals and secondary pages.

## Pages opened

Read (manuals and papers as text extracted from the PDF; figures marked "exhibit" viewed as page images): WSDOT design manual chapters [1360](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1360.pdf), 1232, 1250, 720, 1240; SCDOT chapter 10; NCDOT chapter 8; arXiv cond-mat/0002177 and 1403.4881; mtreiber.de MOBIL paper; TU Delft chapter 2; TxDOT capacity table, highway-capacity and design-vehicle pages; McTrans post 4549; UFC 3-210-02 page; swash17 freight page; Commons searches and HAER sheets in Chrome; Oregon DOT APM chapter 11 and an Indiana DOT capacity note (nothing used).

Failed, and nothing rests on them: fhwa.dot.gov design standards, traffic flow theory chapter 2 and safety.fhwa.dot.gov horizontal curves (HTTP 500, fetch and browser); chescoplanning.org vehicle page, iowadot.gov 02a-02 and swash17 ramp-segment chapter (404); appstest.wsdot.wa.gov (certificate mismatch); nap.edu chapter (redirected, not read). The Chrome extension disconnected near the end.

Injection attempts: none seen.
