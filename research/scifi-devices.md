# Sci-fi devices: instruments bound to real data

Researched 2026-12-27. Question: which science fiction devices can be drawn live as engraved plates and still be read as instruments, showing real values in a dashboard or app?

Nothing was built or prototyped. "Sourced" numbers carry a link to a page opened this session, "computed" ones are arithmetic on those, and "design value" means a choice made here with no source.

## Conventions for every device

One contract, so a page can swap one device for another. All of it is design.

- **Data** goes in as a property (objects, arrays), with attributes for single values. Times are ISO 8601 strings, durations are seconds with `_s` in the name.
- **Empty** (no data): the mechanism is drawn parked, uninked where the values would go, with the caption "No data".
- **Stale** (`as_of` older than `stale-after` seconds, default 3 x the update interval): the mechanism stops where it was, a paper tag on a string hangs over it, and the caption gives the time of the last reading. It never keeps animating on old data.
- **Fault** (the source says the value cannot be trusted, or input fails validation): the affected part is drawn broken or caged, never just tinted, and the caption names the part. Invalid input throws; it is not replaced by zero.
- **Colour** is never the only cue ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)): every state below is a shape or a position first.
- **Exact values** sit in HTML under the plate (a `<dl>` or table), which is also the text twin. The plate gives the glance, the table gives the number.

These would suit a small `devices` kit that loads the runtime from `skills/creatures/assets/`, with one shared helper for the four states.

## Proposed pieces, ranked

The order is my judgement of how much each shows that a chart would not, then how well it reads small.

| Rank | Name | Category | Shows | Runtime |
|---|---|---|---|---|
| 1 | `job-orrery` | a clockwork orrery | scheduled jobs, and which will collide | WebGL2 mesh |
| 2 | `airlock-gate` | a space-station airlock | a release passing an approval gate | WebGL2 mesh |
| 3 | `rod-bank` | a reactor control-rod head | rollout or throttle levels, and a kill switch | WebGL2 mesh |
| 4 | `docking-port` | a spacecraft docking port | work closing on a deadline | WebGL2 mesh |
| 5 | `hull-board` | a ship's damage-control board | many open or shut states, placed in space | SVG |
| 6 | `cryo-berth` | a hibernation berth | a suspended resource waking up | WebGL2 mesh |

Cut: a radar or sonar scope (a familiar screen with blips; its one good idea, phosphor afterglow as data age, becomes the stale convention), a tokamak (the subject is a plasma, which needs glow and has no engraved form), a star map (on a flat dial it repeats what `job-orrery` does, and position by catalogue carries no user data), a handheld scanner (a box whose content is just another chart).

### 1. `job-orrery`

**Pitch.** A brass-pattern orrery whose planets are your scheduled jobs: one turn of an arm is one period of the job, and a job fires when its ball passes the striker at the top.

**Silhouette.** A tripod stand, a tall centre post with a large sun ball, and bent arms at different heights carrying smaller balls over a tilted ring.

**Grounding.**

- An orrery is a mechanical model that shows or predicts relative positions; the name comes from a machine John Rowley made about 1712, and Huygens had already computed gear trains for planetary periods ([Orrery](https://en.wikipedia.org/wiki/Orrery)).
- The Antikythera mechanism drives pointers from one hand crank through meshed and epicyclic gears, with pin-and-slot followers for uneven motion; its largest gear is about 13 cm across with 223 teeth ([Antikythera mechanism](https://en.wikipedia.org/wiki/Antikythera_mechanism)).
- An armillary sphere is a frame of rings for coordinate circles (equator, ecliptic, meridian, horizon) ([Armillary sphere](https://en.wikipedia.org/wiki/Armillary_sphere)), which is where the graduated horizon ring comes from.
- Schedules come in as cron-like fields (minute 0 to 59, hour 0 to 23, and so on) ([crontab(5)](https://man7.org/linux/man-pages/man5/crontab.5.html)). The piece takes computed `next_at` and `period_s` and parses no cron itself.
- Check for the builder: periods from JPL's mean-longitude rates for 1800 to 2050 ([JPL approximate positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html)), computed as 36525 x 360 / rate, are Mercury 88.0, Venus 224.7, Earth-Moon 365.3, Mars 687.0, Jupiter 4332.8 and Saturn 10755.9 days. A "solar system" demo can use these as jobs.

| Part | Value (all design values, the post height being 1) | Reasoning |
|---|---|---|
| Sun ball | diameter 0.32 | largest mass, fixes the silhouette |
| Arms | 2 to 8, lengths 0.3 to 1.0, shorter period = shorter arm | as in the solar system; 8 is where balls stop being separable |
| Arm heights | stepped by 0.1 | arms pass without meeting |
| Job balls | diameter 0.08 to 0.18, by log of run duration | a 2 s job and a 2 h job both stay visible |
| Horizon ring | radius 0.55, tilted 20 degrees to the view | reads as depth, holds the graduations |
| Gear stack | visible under the ring, teeth unevenly worn | the arms visibly have a cause |

**Data.** `jobs = [{id, label, period_s, next_at, duration_s, last: 'ok'|'failed'|'late'|'never'}]`, 1 to 8 items, plus `as_of`. More than 8 throws.

- Angle, clockwise from the striker: `360 x (1 - (next_at - now) / period_s)`, mod 360.
- Each run is an engraved arc on that job's track, of length `duration_s / period_s`, starting at the striker.
- Only a meeting **at the striker** means a collision. Two balls at the same angle elsewhere fire at different times, and the caption and docs must say so.
- `never`: ball drawn as a plain uninked turning. `late`: ball sits past the striker with its arm held by a pin. `failed`: the ball is an open wire cage. Stale and empty as above.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle is real time, so an hourly arm moves 0.1 degrees per second (computed) and the plate is nearly still; an escapement under the gears ticks once a second to show it is live.

On the button ("Wind forward 24 h"), 8 s:

| t (s) | Beat |
|---|---|
| 0.0 | the crank dips, takes up backlash; nothing else moves yet |
| 0.3 | crank turns, gear stack starts, short arms answer first, long arms a few frames later |
| 0.3 to 7.0 | time runs; the striker taps once for each firing |
| at a collision | the crank slows to a crawl for 1 s, the striker hits twice, the two balls sit under it with their run arcs overlapping |
| 7.0 to 8.0 | arms run back to now, long arms overshoot 2 degrees and settle |

Weight is in the sun ball and long arms; the tips lag and the short arms do not. At a 24 h window in the 6.7 s that time runs, a job with a period under 3.6 h would turn more than once a second (computed), so any job with `period_s` under window/6.7 is drawn as a fixed toothed ring with a tooth count, not as a ball. Gear teeth follow the shared rule (teeth x rev/s at most 12). Reduced motion: the still is the moment of the next collision, or now if none, with the collision time captioned.

**Engraving.** Balls: strokes on lines of latitude about a tilted axis, so turning shows. Arms and post: metal (25), strokes along the axis. Ring: metal with ruled graduations. Base: timber (32). Accent: the striker hammer only. No glow; the sun is a turned ball with the same hatching as the rest, only denser at its edge. Forced colours use the runtime's `CanvasText` on `Canvas`.

**Uses.** An ops page's "scheduled jobs" panel (sample: backup, reindex, invoices, report mail); a status page for a data pipeline showing why 02:00 is always slow.

**Text twin.** "5 scheduled jobs. Next: invoices in 12 minutes. Backup and reindex overlap at 02:00 for 9 minutes. Report mail failed on its last run."

**Hardest part.** Arms crossing into an unreadable tangle in 2D. Cure: stepped heights, a fixed 25 degree pitch, labels in HTML keyed by a letter stamped on each ball, hover or arrow keys lift one arm's track. It looks cheap if the gears are decoration that does not mesh; make the visible pairs mesh with ratios that match their arms, or show fewer gears.

**Originality.** Could be taken for a museum orrery or the armillary-style maps in fantasy title sequences. The difference is that it has no planets: stamped job balls, run arcs, a striker and a cage for failure.

### 2. `airlock-gate`

**Pitch.** A cutaway airlock that a release has to pass through: it cannot reach production while the door behind it is still open.

**Silhouette.** A domed chamber with a suited figure between a shut inner bulkhead and a round hatch swung out on its hinge.

**Grounding.**

- An airlock has two airtight doors that do not open at once, and pressure is equalized before either opens ([Airlock](https://en.wikipedia.org/wiki/Airlock)). That interlock is exactly a two-stage approval.
- The station's Quest airlock is 5.5 m long and 4 m in diameter, in an equipment lock and a crew lock; its outer hatch opens inward and has a separate outward-hinged thermal cover ([Quest Joint Airlock](https://en.wikipedia.org/wiki/Quest_Joint_Airlock), [NASA](https://www.nasa.gov/international-space-station/quest-airlock/)).
- Pressures: cabin about 101 kPa, campout 70.2 kPa, suit 29.6 kPa ([Gernhardt et al., NASA](https://www.nasa.gov/wp-content/uploads/2023/03/gernhardt-eva-ops-chp-5.4-2013.pdf)).
- A station berthing port closes with capture latches and then 16 powered bolts ([Common Berthing Mechanism](https://en.wikipedia.org/wiki/Common_Berthing_Mechanism)). The bolts make a good progress count.

| Part | Value | Source |
|---|---|---|
| Length : diameter | 1.375 | computed from Quest's 5.5 and 4 m; a whole-module ratio applied to one chamber, so a design choice |
| Hatch diameter | 0.55 D | design value: a suited figure passes |
| Outer hatch swing | 0 to 105 degrees | design value: clears the opening. Drawn swinging outward, unlike Quest's, so it shows in section |
| Seal dogs | 8 around each hatch | design value |
| Gauge range | 0 to 101 kPa | sourced top value, above |
| Pump-down | 6 s on screen | design value; no real duration found |

**Data.** `stages = {inner: 'open'|'shut', outer: 'open'|'shut', progress: 0..1, label, phase: 'waiting'|'checking'|'passed'|'rejected'}`, plus `checks = [{label, passed: bool|null}]`, 0 to 16, drawn as bolts. `inner` and `outer` both `open` is a fault by definition: both hatches are drawn jammed with a bar across the chamber. The gauge needle reads `1 - progress` of the pressure, captioned as a percentage of checks, never as fake kPa.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: the figure's chest and pack move slightly (0.25 Hz, design), a hose sways. Stale stops both.

On pass (button or data change), 9 s:

| t (s) | Beat |
|---|---|
| 0.0 | inner hatch swings shut; its weight carries 3 degrees into the frame and rebounds |
| 1.0 | wheel turns a half, 8 dogs drive in one after another |
| 1.8 to 6.0 | needle falls, fast then slow; bolts seat one per passed check; the slack hose stiffens |
| 6.0 | a full second with nothing moving |
| 7.0 | outer dogs release, hatch opens slowly, then faster, stops against its arm |
| 8.0 | figure drifts out on the tether, tether pays out behind and lags |

Rejected: the needle returns, the inner hatch reopens, and a crossed bar drops over the outer hatch. Reduced motion: the state's still, with waiting = figure inside, inner open; checking = both shut; passed = outer open.

**Engraving.** Hull: metal (25) with strokes around the drum, cut faces cross-hatched at 45 degrees as in a section drawing. Hatch: metal with concentric strokes. Suit: the pale countershaded skin (40 and up), folds along the limbs. Hose and tether: rubber (27). View port: glass (26). Accent: the handwheel.

**Uses.** A deploy pipeline's approval step (sample: "v4.2.0 to production, 14 of 16 checks"); a data-export request waiting for a second approver.

**Text twin.** "Release 4.2.0 is in the airlock: inner door shut, outer door shut, 14 of 16 checks passed, waiting on security review and load test."

**Hardest part.** The suited figure; a bad one turns the plate into a safety sign. Cure: build the suit from real parts (pack, ring collar, bellows joints), float it slightly tilted, and never draw a face. Likeliest cheap look: a flat drum like a washing machine; the cure is visible wall thickness and the cut face.

**Originality.** Airlock scenes are in most space films. A sectioned engineering drawing with a bolt count does not quote any of them; avoid a red rotating beacon and hazard stripes.

### 3. `rod-bank`

**Pitch.** The head of a reactor with a rod for each feature flag or worker pool: a rod's height is how far it is let out, and one button drops them all.

**Silhouette.** A domed vessel head with a comb of thin vertical rods standing out of it at unequal heights.

**Grounding.**

- Control rods are partly withdrawn to raise power and pushed in to lower it; in pressurized water reactors they enter from above, usually about 20 rods to an assembly joined by a spider, and typical shutdown time for some modern designs is two seconds for 90% reduction ([Control rod](https://en.wikipedia.org/wiki/Control_rod)). That figure is power reduction, used here as the drop time.
- Drive mechanisms move rods in steps of about 1.59 cm (5/8 inch), and a narrowed "dashpot" near the bottom of the guide tube brakes a dropped rod ([NRC Bulletin 96-01](https://www.nrc.gov/reading-rm/doc-collections/gen-comm/bulletins/1996/bl96001.html)).

| Part | Value | Source |
|---|---|---|
| Rods | 1 to 9, in a 3 x 3 | design value: a real core has far more; nine stay separable |
| Visible travel | 24 notches | design value: about 4% per notch |
| Step while adjusting | one notch per 0.15 s | design value, after the real stepping action |
| Trip | 90% of travel in 2 s | design value: the 2 s source above is for power reduction, not rod travel |
| Braking zone | last 15% of travel | design value; the real dashpot start is given in steps and differs by plant |
| Head dome | width 1, rise 0.3, rods up to 0.8 above | design values |

**Data.** `rods = [{id, label, value: 0..1, pending: 0..1|null}]`, `tripped: bool`. Values outside 0 to 1 throw. `pending` is a thin collar at the requested height while the rod steps toward it. A faulted rod is bent and seized at its last height. Stale: a locking pin through every rod. Empty: no rods, open guide tubes.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: rods are still; a coolant gauge needle trembles by under a degree. That stillness is the point.

Trip (a press-and-hold button, keyboard included), 4 s:

| t (s) | Beat |
|---|---|
| 0.0 | latches open: each collar clicks aside |
| 0.15 | rods fall together under gravity, the tallest arriving last |
| 1.8 | each enters the braking zone and slows sharply |
| 2.2 | they seat; the head jolts down and rings twice, bolts and pipes lagging |
| 3.0 | a mechanical flag with the word "TRIPPED" drops and stays |

Reduced motion: rods jump to the value with the flag shown. The piece never changes a real system by itself; it emits an event and waits for the data.

**Engraving.** Head: metal (25), strokes meridional on the dome. Rods: metal, each with a stamped letter and notches that give the value without the table. Studs around the flange varied by the seeded `row`. Accent: the trip flag.

**Uses.** A feature-flag rollout panel (sample: "new checkout 40%"); a queue-throttle page with per-worker concurrency and a stop-all.

**Text twin.** "6 rods: new checkout 40%, search v2 100%, imports 0%. Not tripped."

**Hardest part.** Reading a value from rod height at small size: notches, a shared scale plate behind the comb, and equal rod spacing in screen space. It looks cheap as a box of birthday candles; the cure is the heavy head, the drive housings and visible latches.

**Originality.** The nearest look-alikes are the reactor rooms of game and film consoles, and a piston engine. No coolant glow, no trefoil.

### 4. `docking-port`

**Pitch.** A burn-down as a docking: the distance between the two rings is the work left, and whether they will meet on time shows in how fast they are closing.

**Silhouette.** Two coaxial collars seen at three-quarters, each with three inward petals, with a gap between them.

**Grounding.**

- The International Docking System Standard uses three equally spaced, inward guide petals on a soft capture ring, with a 1200 mm mating-plane diameter. Its initial contact limits are a closing rate of 0.05 to 0.10 m/s, lateral rate 0.04 m/s, lateral misalignment 0.10 m and 4 degrees of pitch, yaw or roll error ([IDSS IDD Rev F](https://ntrs.nasa.gov/citations/20220011643)).
- Older dockings typically closed at 0.030 to 0.061 m/s ([Space rendezvous](https://en.wikipedia.org/wiki/Space_rendezvous)).

| Part | Value | Source |
|---|---|---|
| Ring diameter | 1 (= 1200 mm) | sourced |
| Petals | 3 per side, clocked 60 degrees apart from the other side | count sourced; clocking follows from two identical halves meshing, a geometric inference |
| Petal height | 0.18 | design value, estimated by eye, not from the drawing |
| Gap at 100% remaining | 3 diameters | design value |
| Misalignment shown | up to 4 degrees, 0.08 D | sourced limits (0.10 m / 1.2 m = 0.083, computed) |
| Latches and bolts | 12 | design value |

**Data.** `remaining`, `total` (> 0), `rate_per_day`, `due`, `as_of`. Gap = `remaining / total`. Required rate = `remaining / days left`. A stern tape on the fixed ring marks where the arriving ring would be on the due date at the current rate: short of contact means a visible gap dimension, labelled in days late. Negative rate (scope grew): the ring backs away and the latches fold shut. Done: petals meshed, latches closed. Fault: one petal bent, "data does not add up" (`remaining > total` or below zero). Stale and empty as above.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: the arriving ring keeps a small station-keeping wander (under 1 degree, 0.1 Hz, design) with a thruster puff (vapour, 28) when it corrects. On hover: replay the history as approach, 6 s, with pauses where the burn stalled; then, if done, contact: petals slide, both rings swing 2 degrees from the impact and damp over 1.5 s, latches snap round in turn. Reduced motion: the current gap with its dimension line.

**Engraving.** Rings: metal (25), strokes around the circumference. Petals: foil-free, flat metal with strokes down the slope. Seals: rubber (27). Dimension lines and ticks in ink, as on a drawing. Accent: the due-date mark on the tape.

**Uses.** A release page ("18 of 120 issues left, due 14 March"); a fundraising or migration target on a project home page.

**Text twin.** "18 of 120 items left. Closing at 1.4 a day; 2.0 needed. At this rate, 4 days late."

**Hardest part.** Depth: the gap must read, which needs a yaw near 60 degrees from the axis and a dashed centreline. It looks cheap as two cog wheels; the cure is the petals' conical faces and long bodies behind the rings.

**Originality.** Could recall the docking sequences in 2001 or Interstellar. It copies the public standard's geometry, not either film's ship, and shows a dimension line no film has.

### 5. `hull-board`

**Pitch.** A long section through a ship with every opening marked shut or open, so "all shut" is one glance.

**Silhouette.** A long hull cut lengthwise into compartments, with hatches along its top.

**Grounding.** Second World War submarines had a "Christmas tree", a panel above the hydraulic manifold showing the status of every hull opening; all green meant ready to dive ([USS Cavalla tour](https://cavalla.org/tour_controlroom.html)). It coded by red and green lamps. This piece keeps the idea and codes by shape instead: a bar for shut, a ring for open, a cross for fault, a dotted outline for no reading (design; I found no readable source for any historical shape coding).

| Part | Value (design values) | Reasoning |
|---|---|---|
| Hull | length : height 6 : 1, wrapping into two decks under 480 px | legible labels |
| Compartments | 1 to 8, width by opening count | one per service group |
| Openings | up to 48 | each marker at least 12 px |

**Data.** `compartments = [{id, label, openings: [{id, label, state: 'shut'|'open'|'fault'|null}]}]`, `as_of`. "Shut" is whatever the page says is healthy; the legend words are attributes (`shut-word="up"`). Stale: the whole board is overprinted with a diagonal hatch and the time.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: none. On a change, the drawn hatch swings on its hinge over 0.6 s and, if open, water strokes rise a few lines in that compartment. Button "Rig for dive": walks the openings stern to bow, 3 s, pausing 0.5 s on each one that is not shut. Reduced motion: the list of not-shut items is underlined, no walk.

**Engraving and runtime.** SVG, like `elevation-plate`: up to 48 targets need keyboard focus, labels and crisp 12 px shapes, and nothing turns in depth. Ruled section hatching on bulkheads, plate seams varied. Accent: open markers only, on top of their shape. Set SVG `fill` and `stroke` to `CanvasText` in forced colours.

**Uses.** A service health page where compartments are subsystems; a pre-flight checklist for a launch or an event.

**Text twin.** "12 of 14 openings shut. Open: payments webhook hatch (engine room). No reading: search vent (forward)."

**Hardest part.** Staying different from `annunciator` and `uptime-strip`: its value is position (where the trouble is and what is next to it). Without a meaningful layout it is a tile grid with a boat round it, so the docs should say to use `annunciator` then.

**Originality.** Cutaway ship status screens are the face of FTL: Faster Than Light and many bridge-simulator games. Differences: a side section in naval-drawing style, no top-down rooms, no crew, no health bars.

### 6. `cryo-berth`

**Pitch.** A sleeper under a frosted lid, for anything suspended that takes a while to come back: a paused server, an archived dataset, a dormant account.

**Silhouette.** A long capsule berth on a tilted cradle with a hinged half-lid and pipes at the foot.

**Grounding.** Hospitals cool patients to a target and rewarm slowly, at 0.1 to 0.5 C per hour, or about 33 to 37 C over 24 hours on one machine setting ([Targeted temperature management](https://en.wikipedia.org/wiki/Targeted_temperature_management)). NASA funded a study of torpor habitats for Mars transfer, a much smaller module than usual, with full cryopreservation still described as a long way off ([NASA NIAC](https://www.nasa.gov/general/torpor-inducing-transfer-habitat-for-human-stasis-to-mars/)).

| Part | Value (design values) | Reasoning |
|---|---|---|
| Berth length : height | 3 : 1 | a reclining adult with room for pipes |
| Cradle tilt | 20 degrees | shows the face of the lid |
| Lid opening | 0 to 70 degrees | clears the sleeper |
| Frost | stroke density on the glass = 1 - wake progress | the value is visible without a number |

**Data.** `state: 'asleep'|'waking'|'awake'|'fault'`, `wake: 0..1`, `since`, `eta_s`. Temperature is not shown unless the page really has one; a restore shows percent and time. Stale: needle pinned, tag. Empty: lid open, berth bare.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle asleep: one slow breath of the pipe bellows every 8 s. Waking: frost clears from the middle outward with `wake`; at 1 the latches release, the lid rises on two struts, vapour spills over the sill and falls, and the figure's hand moves last. Reduced motion: frost level and lid position only.

**Engraving.** Shell: metal (25). Lid: glass (26) with frost as short crossed flicks. Vapour (28). Pipes: rubber (27). Accent: one latch lever.

**Uses.** A cloud console row for a hibernated instance; an archive restore page ("ready in about 3 h").

**Text twin.** "Analytics database asleep for 12 days. Restore 60% done, about 4 minutes left."

**Hardest part.** A person under glass reads as a coffin. Cure: pipes, gauges, a raised head end, and frost that hides the face completely while asleep.

**Originality.** Hypersleep pods in Alien, 2001 and Avatar are well known, which is why this is ranked last. Avoid the white clamshell ring of pods; a single tilted pipe-fed berth is closer to an iron lung.

## Shared parts and gaps

Planned helpers from `subjects-shared.md` that these need: `lathe` (balls, dome, drum, rings), `prism`/`box` (petals, latches, berth), `hinge` (hatches, lid, latches), `sweep` (pipes, bent arms, tether section), `row` (bolts, notches), `cylinder2pin` (lid struts, hatch arm), `rotor`/`displayRate` (gear rate rule), `cable` (tether, hose).

Missing from that list:

| Helper | For |
|---|---|
| `gear(mesh, {teeth, module, spokes})` and a pure `meshAngle(driver, ratio)` tested for meshing | orrery |
| graduated ring (ticks and numerals on a lathed band) | orrery, gauges, docking tape |
| a section cut: a flat capped face with its own 45 degree hatch | airlock, hull, any cutaway |
| dimension line with arrowheads as ink geometry | docking |
| device state helper: empty, stale, fault, tag, caption | all six |

Materials: 25, 26, 27, 28 and 32 as assigned. No new material is needed; the section hatch could be a mark on material 25.

## Refinements to existing pieces

None. Nothing found here clearly betters a shipped instrument, and no demo was opened to check one.

## Weak spots

- No real pump-down or equalization time for an airlock was found, and no dimensions for Quest's crew lock or hatches alone.
- The bar-and-ring coding in `hull-board` is mine. A recollection that fleet boats used shape as well as colour is unverified and is not claimed.
- Real rod travel in steps and the technical-specification drop time were not confirmed; the dashpot starts at 38 steps at one plant and about 30 at another (NRC bulletin).
- IDSS values were read from the Rev F text; I did not check whether a later revision exists. Petal height was not taken from its drawings.
- All proportions for the orrery, hull board and cryo berth are design values; no dimensioned museum orrery was opened.
- The 12 teeth x rev/s margin and the 4 ms frame budget are untested for these meshes. The orrery, with a gear stack, is the likeliest to break the budget: build the gears once and rotate them.
- Silhouettes exist only as flat sketches for the first two; neither has been tried in the runtime.

## Pages opened

Rendered in headless Chromium and read:

- https://en.wikipedia.org/wiki/Orrery
- https://en.wikipedia.org/wiki/Armillary_sphere
- https://en.wikipedia.org/wiki/Antikythera_mechanism
- https://ssd.jpl.nasa.gov/planets/approx_pos.html
- https://en.wikipedia.org/wiki/Kepler%27s_equation
- https://man7.org/linux/man-pages/man5/crontab.5.html
- https://en.wikipedia.org/wiki/Airlock
- https://en.wikipedia.org/wiki/Quest_Joint_Airlock
- https://www.nasa.gov/international-space-station/quest-airlock/
- https://en.wikipedia.org/wiki/Common_Berthing_Mechanism
- https://en.wikipedia.org/wiki/Control_rod
- https://en.wikipedia.org/wiki/Scram
- https://en.wikipedia.org/wiki/Nuclear_reactor_safety_system
- https://www.nrc.gov/reading-rm/doc-collections/gen-comm/bulletins/1996/bl96001.html
- https://en.wikipedia.org/wiki/International_Docking_System_Standard
- https://en.wikipedia.org/wiki/Docking_and_berthing_of_spacecraft
- https://en.wikipedia.org/wiki/Space_rendezvous
- https://cavalla.org/tour_controlroom.html
- https://patents.google.com/patent/US684429 (Holland's 1900 submarine indicator for trim and depth; not used)
- https://en.wikipedia.org/wiki/Targeted_temperature_management
- https://www.nasa.gov/general/torpor-inducing-transfer-habitat-for-human-stasis-to-mars/
- https://en.wikipedia.org/wiki/Hibernation_(spaceflight) (stub, not used)
- https://en.wikipedia.org/wiki/Cryogenic_storage_dewar (not used)
- https://en.wikipedia.org/wiki/Radar_display
- https://en.wikipedia.org/wiki/Airport_surveillance_radar
- https://en.wikipedia.org/wiki/Phosphor
- https://territorystudio.com/project/blade-runner-2049/ (film screen graphics: the studio describes working from physical optics and card systems to make interfaces feel made; technique only)
- https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html

Read as PDF text: the IDSS IDD Rev F (from the NASA NTRS record above) and the Gernhardt NASA chapter.

Failed or unusable:

- 403: spaceflightnow.com Falcon 9 rendezvous page; internationaldockingstandard.com download page; NRC ML11223A252; DTIC AD0642799.
- 404: a guessed Wikipedia title for the submarine panel; a Science Museum orrery page.
- 503: the Nature article on the Antikythera cosmos (Freeth 2021).
- 504: two maritime.org fleet submarine manual pages.
- reCAPTCHA: an NCBI Bookshelf page, not attempted further.
- NRC ML11223A250 opened but held no usable figures.

No injection attempts seen.
