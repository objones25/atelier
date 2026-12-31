# Vehicles: what else is worth building

Researched 2026-12-30. Question: what should atelier add about vehicles that helps someone building a dashboard, doc, report, portfolio or app, and what should change in the four built pieces?

[subjects-road.md](subjects-road.md), [subjects-rail.md](subjects-rail.md), [machines.md](machines.md) and [routes-and-scenes.md](routes-and-scenes.md) already propose the other plates (semi-truck, tram, motorcycle, van, double-decker, tractor, hatchback, high-speed nose, electric loco, incline car, freight consist, truck curve, steam loco, bicycle, 2CV) and the scenes (road layer, journey strip). None is repeated here. They are still open; of them I would build `tram` and `semi-truck` first.

The new finding is that the kit has four pictures of vehicles and nothing that answers a question about one. The first four pieces below do that, and need no WebGL.

## Proposed pieces, ranked

Ranking is my judgement of how often a page needs it.

### 1. `train-formation` (dataviz)

- **Does:** draws a train coach by coach against lettered platform sectors, with each coach's class, facilities and crowding.
- **Seen:** [Swiss Train Formation Service cookbook](https://opentransportdata.swiss/de/cookbook/realtime-prediction-cookbook/formationsdaten/), the screenshot of its formation viewer (a row of numbered coach outlines under stop tabs, legend below); [Wagenstandanzeiger](https://de.wikipedia.org/wiki/Wagenstandanzeiger), the printed and electronic boards; [GTFS Realtime](https://gtfs.org/documentation/realtime/reference/), `multi_carriage_details` and `OccupancyStatus`.
- **Why:** answers "where do I stand and which coach has room". The same figure serves any ordered row of units with a load and a state (shards, racks, sleeper berths).
- **Build:** an `<ol>` of coaches in travel order, CSS outlines with `--corner-shape-surface`, sector letters as a ruler above. Occupancy is a fill height plus a word, never color alone; take the GTFS states, including "no data" and "not boardable", and do not place them on a linear scale unless a percentage is given (the spec says not to assume one). Arrow keys move between coaches. Text twin: a table (coach, sector, class, facilities, occupancy). No motion. Knob `--train-formation-coach-min`; scrolls sideways when narrow.
- **Slop risk:** low. Refuse to colour a coach whose value could not be read.

### 2. `vehicle-check` (components)

- **Does:** a walkaround inspection: views of a vehicle with named zones, each marked ok, defect or not checked, with a note.
- **Seen:** [Samsara DVIR guide](https://www.samsara.com/guides/dvir), the inspection steps and areas; [SafetyCulture/Mitti DVIR guide](https://mitti.com/topics/dvir). Neither page I rendered shows a marking diagram, so the drawing is my design.
- **Why:** a real form in fleets and rentals, and the pattern carries to any "point at the broken part" report. Position is faster to choose than a 40-item list, while the list stays as the accessible path.
- **Build:** inline SVG side, front, rear and plan outlines, each zone a `<button>` mirrored by a fieldset list; `form-associated` custom element whose value is JSON of zone, state, note. Defects get a hatch and a number, not red alone. Outline is replaceable by the page (slot), so it is not tied to one truck. State plainly it is not a compliance form.
- **Slop risk:** low. A pretty 3D model here would hurt; keep it a line drawing.

### 3. `deck-plan` (components)

- **Does:** a seat or berth map from data, seen from above, with selection.
- **Seen:** [AeroLOPA BA A320neo](https://www.aerolopa.com/ba-32n-1), the to-scale fuselage with galleys, lavatory and doors; [SeatMaps A320neo](https://seatmaps.com/airlines/ba-british-airways/airbus-a320neo/), seat grid with a key.
- **Why:** booking, event coaches, office floor of a ferry or bus. AeroLOPA shows that drawing doors and galleys to scale is what lets a reader judge a seat.
- **Build:** rows as data (`"ABC DEF"` patterns, monuments as blocks) in a `role="grid"` with roving tabindex; states free, taken, chosen, blocked by shape and glyph as well as fill; vertical on narrow screens. Text twin: the chosen seats as a sentence. Refuse duplicate seat ids.
- **Slop risk:** low. Do not add a fuselage gradient or a fly-through.

### 4. `stopping-distance` (evidence)

- **Does:** draws thinking and braking distance to scale in car lengths for one or more speeds.
- **Seen:** [AA stopping distances](https://www.theaa.com/breakdown-cover/advice/stopping-distances), the table (30 mph: 9 m + 14 m = 23 m; 70 mph: 21 m + 75 m = 96 m); [Brake](https://www.brake.org.uk/get-involved/take-action/mybrake/knowledge-centre/speed/stopping-distances), which reports TRL's 1.5 s reaction time against the Highway Code's 0.67 s; [Highway Code rule 126](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158#rule126); [braking distance](https://en.wikipedia.org/wiki/Braking_distance), the formula.
- **Why:** the classic explainer figure for road safety, fleet and policy reports, and the reaction-time dispute is a finding the figure can print in words.
- **Build:** SVG bars on one metre scale, two segments per speed (solid, hatched), car silhouettes as the unit. Inputs: speeds, reaction time, deceleration; both assumptions printed under the figure. A slider for reaction time only when the page asks. Text twin: table. Nothing drives along it.
- **Slop risk:** low if assumptions are shown; high as a warning graphic without them.

### 5. `road-roller` (vehicles)

- **Does:** a smooth-drum compactor works along a strip; `progress` is the share rolled, and rolled ground reads smooth against loose.
- **Seen:** [Road roller](https://en.wikipedia.org/wiki/Road_roller), drum types and the order of passes on a road job.
- **Why:** migration or backfill progress where the thing done stays visibly done, which the excavator's hole says less directly. A drum is one large mass, easy to read at 390.
- **Build:** excavator pattern: `progress` attribute, one distance drives drum angle and ground. Two hatch densities for loose and rolled. Hover: reverse over the last stretch. Reduced motion: still at `progress`. **Dimensions not sourced yet**; needs a maker's drawing first.
- **Slop risk:** medium. Without `progress` it is decoration.

### 6. `straddle-carrier` (vehicles)

- **Does:** a container straddle carrier lifts, carries and sets down a box; `progress` is boxes placed of a total.
- **Seen:** [Straddle carrier](https://en.wikipedia.org/wiki/Straddle_carrier) (carries the load underneath, stacks ISO containers); [Kalmar AutoStrad](https://www.kalmarglobal.com/equipment/straddle-carriers/autostrad-automated-straddle-carrier/), product page photo.
- **Why:** containers are how software pages talk about deployment, and the tall open frame is a silhouette nothing else in the library has.
- **Build:** `bar`, `box`, `wheel`; hoist as `line`; eight tyres turning with ground speed. Containers are data: hatched done, outline pending. **Dimensions not sourced yet** (the Konecranes sheet did not yield text).
- **Slop risk:** medium. No container logos or brand-blue boxes.

### 7. `clearance-check` (evidence)

- **Does:** a load drawn against a limit (bridge, tunnel, door) at one scale, with the spare or the excess dimensioned.
- **Seen:** [Bridge strike](https://en.wikipedia.org/wiki/Bridge_strike), tattletales and height warnings; [Loading gauge](https://en.wikipedia.org/wiki/Loading_gauge), outline diagrams of rail gauges and the UIC sizes.
- **Why:** "will it fit" as a figure: height, width, payload, attachment limits. The verdict is a sentence.
- **Build:** SVG: limit outline, load outline, dimension lines from `materials/drafting-sheet` conventions; `limit`, `load`, `unit` attributes; unknown input prints "cannot tell". Excess is hatched and named, not only coloured.
- **Slop risk:** low. Overlaps `limit-bank` when there is one number; use it only when the shape matters.

### 8. `forklift` (vehicles)

- **Does:** a counterbalance truck lifts a pallet; mast height follows `progress`, pallet count shows a queue.
- **Seen:** [Forklift](https://en.wikipedia.org/wiki/Forklift), rated load and load centre, rear-wheel steering, tipping.
- **Why:** inventory, import and queue pages. Small, chunky, reads in a card.
- **Build:** excavator's rams for the mast; rear wheels steer on the hover turn. `describe()` gives height and load. **Dimensions not sourced yet** (Toyota's sheet timed out).
- **Slop risk:** medium as a mascot; low bound to a count.

### 9. `scale-lineup` (dataviz)

- **Does:** silhouettes of items drawn side by side at true relative size on one ground line with a metre rule.
- **Seen:** [Dimensions.com vehicles](https://www.dimensions.com/classifications/vehicles), line drawings by class.
- **Why:** portfolios, hardware docs and reports comparing sizes; a table of millimetres does not show it.
- **Build:** items as `{name, length, height, path}` with the page's own SVG paths (ours: a few generic vehicle outlines); shared baseline, wraps to rows at one scale; table twin. Refuse an item without a length.
- **Slop risk:** low. Copy no Dimensions.com art.

### 10. `refuse-truck` (vehicles)

- **Does:** a side loader picks bins and compacts; `progress` is the share of the round done.
- **Seen:** [Garbage truck](https://en.wikipedia.org/wiki/Garbage_truck), front, rear and side loader types and compaction.
- **Why:** retention, cleanup and purge jobs have no honest image today. The arm cycle is good idle motion.
- **Build:** hydraulics from `vehicle-geom.js`; bins emptied stay set back. **Dimensions not sourced yet.**
- **Slop risk:** medium; jokes about "garbage data" wear off.

### 11. `wrecker` (vehicles)

- **Does:** a tow truck winches and lifts a stranded car; hover lifts, idle shows the beacon.
- **Seen:** [Tow truck](https://en.wikipedia.org/wiki/Tow_truck), boom, wheel-lift, integrated and flatbed types.
- **Why:** rollback, recovery and "something broke" error pages.
- **Build:** boom and `line` cable, wheel-lift yoke; reduced motion shows the car raised. Needs a second, plain car body. **Dimensions not sourced yet.**
- **Slop risk:** medium. Only for recovery, not every 500 page.

### 12. `swept-path` (layouts or evidence)

- **Does:** plan view of a vehicle turning, showing the band its body covers against a kerb.
- **Seen:** [Transoft swept path](https://www.transoftsolutions.com/civil-and-transportation/software/swept-path-analysis/), product page; [Turning radius](https://en.wikipedia.org/wiki/Turning_radius), curb-to-curb and wall-to-wall circles and the EU 12.5 m / 5.3 m annulus.
- **Why:** explains off-tracking in planning and logistics docs. Narrow audience, so last.
- **Build:** bicycle-model integration in JS along a path; SVG envelope; a range input scrubs the vehicle; text twin gives minimum clearance. Label it illustrative, not for design.
- **Slop risk:** low; risk is false precision.

Cut: an axle-load diagram from the [FHWA bridge formula](https://ops.fhwa.dot.gov/freight/publications/brdg_frm_wghts/index.htm) (US only, very narrow), an EV route charge chart (the [ABRP](https://abetterrouteplanner.com/) landing page showed only a map), and a mixer truck, loader and cargo bike as plates (each weaker than one above).

## Refinements to existing pieces

Checked on the four demos in paper at 1440x800 and 390x844, stills only. Motion, reduced motion and forced colours were not checked.

| Piece | Problem | Change | Who does it better |
|---|---|---|---|
| `excavator`, `ladder-truck` | In the hero at 1440 the element starts near 300 px and is 827 px (excavator) and 659 px (ladder) tall, so on an 800 px screen the drawing or its caption is below the fold. The excavator has about 150 px of empty frame above the boom at rest. | Cap the hero's width or height in the demo and README, and tighten the rest framing. | The kit's own `subway-car`: 374 px at the same 1168 px width. |
| `diesel-switcher` | At 390 the whole locomotive is drawn in a 230 px stage and the cab, grilles and handrails merge. The kit's SKILL.md says to close in on narrow screens. | A `NARROW` view of the cab end below 560 px. | `subway-car` in the same kit. |
| `subway-car` | A page cannot say "the train is at the platform": the stop is only a hover or button action. | An attribute such as `at="platform"` (stopped, doors open) alongside `kmh`, so a status page can drive it. | [GTFS Realtime](https://gtfs.org/documentation/realtime/reference/) models `STOPPED_AT`, `INCOMING_AT`, `IN_TRANSIT_TO`. |
| `excavator`, `ladder-truck` | A `progress` change updates the caption silently (the renderer sets `textContent`, no live region) and no event fires when the motion arrives. | Dispatch a `settled` event; let the page decide what to announce. Do not make the caption live, since the boom angle changes constantly. | No outside source; read from `creature-base.js` `say()`. |
| `ladder-truck` | The caption runs to five lines at 390, ahead of two rows of controls. | Shorten `describe()`: state and length first, say the speed-up once, outside it. | The `excavator` caption: three lines. |

## Pages opened

Rendered in headless Chromium or Chrome on 2026-12-30. Cookie banners were left untouched.

- opentransportdata.swiss formation cookbook; opentdatach.github.io/train-formation-view (search form only, not submitted)
- de.wikipedia Wagenstandanzeiger; gtfs.org realtime reference; mbta.com Red Line and Park Street pages
- aerolopa.com/ba-32n-1; seatmaps.com A320neo
- theaa.com and brake.org.uk stopping distances; brake.org.uk speed; gov.uk Highway Code 103 to 158
- samsara.com DVIR; mitti.com DVIR (redirect from safetyculture.com)
- ops.fhwa.dot.gov bridge formula; transoftsolutions.com swept path; kalmarglobal.com AutoStrad; dimensions.com vehicles; abetterrouteplanner.com
- English Wikipedia: Loading gauge, Bridge strike, Turning radius, Braking distance, Forklift, Road roller, Garbage truck, Tow truck, Straddle carrier, Snowplow, Concrete mixer, Loader, Cargo bike, Crane, Center of gravity of an aircraft, Passenger information system
- Opened and unused: caranddriver.com comparison tests, cat.com compactors

Failed, nothing taken from them: sbb.ch occupancy and platform display (403), carsized.com (403 bot check), jreast.co.jp (403), vagonweb.cz (403), tfl.gov.uk (403), fleetio.com (403), osha.gov (403), lner.co.uk (403), ecfr.gov (redirected to an access request); 404 at toyota-forklifts.eu, linde-mh.com, dimensions.com (two pages), seat61.com, nationalrail.co.uk, networkrail.co.uk, gov.uk bridge strikes, and Wikipedia Off-tracking, Swept path, Train formation, A Better Routeplanner. The Toyota forklift PDF timed out.

The Konecranes straddle carrier PDF was fetched by the web-fetch tool, which saved a copy in the Claude tool-results folder; it gave no readable text and nothing here rests on it.

No prompt injection was seen.
