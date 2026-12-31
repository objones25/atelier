# Changelog

## 1.17.1, 2026-12-31

### Fixed

- The contrast hook no longer goes silent about a failing theme when the same file also has a small `[data-theme]` override, such as one that sets only a radius. `check-theme.mjs` skips blocks that set none of the contrast colors, and reports every failing pair even if another block can't be read.

## 1.17.0, 2026-12-31

### Added

- `creature-owl`: a barn owl on a post. It looks about, turns its face to the pointer, and lifts off when flushed.
- `creature-horse`: walks, trots or canters by its `gait` attribute, with footfalls, stride rates and speeds from published measurements.
- `creature-elephant`: an African bush elephant that walks with its trunk swinging, then stands, raises the trunk and opens its ears.

## 1.16.2, 2026-12-31

### Fixed

- A page with more than 16 creatures, vehicles or other engraved models no longer shows blank boxes for the oldest ones. Chrome takes their WebGL context away; they now turn into stills.
- `creature-chameleon`: the crest is no longer cut off under 600 px wide, and the caption no longer says it is striking again after the fly is swallowed. The fly is hatched, with veined wings.
- `creature-grizzly` and the other furred animals: finer hair in drawings under 600 px wide, so the face and eye can be made out.
- `creature-bat`: the head stands out from the body, and pale fur round the eye keeps it visible in dark themes.
- Creature demos fit the headline, drawing and buttons in one laptop screen.

### Added

- Creatures take a `still` attribute: the still pose alone, for cards, table cells and print. Any number fit on a page.
- `play()` starts a creature's action from a script, and a `creature-actionend` event says when it is over. The other kits on the same runtime have both, but their event comes when the button's 3 seconds are up, even if the action runs on.

## 1.16.1, 2026-12-31

### Fixed

- In the atlas's "Every theme" view, the enlarged card no longer hides the card to its right. That card kept a strip about 7 px wide to click, most often phosphor when the view opened.

## 1.16.0, 2026-12-31

242 pieces in 17 kits (1.15.0 had 241).

### New in craft

- `load-line`: a freighter floats as deep as one amount, and the load line mark on her side shows up to six named limits, for a quota that changes by season or plan or a soft and a hard limit. The words say how far the amount is over or under the limit in force, and a missing reading leaves her dry. SVG, with none of the kit's WebGL runtime.

## 1.15.0, 2026-12-31

241 pieces in 17 kits (1.14.0 had 240).

### New in instruments

- `hold-count`: a countdown to a promised time that can pause. One clock shows the time until the scheduled moment, the other the work left, and `hold(reason)` stops only the second. A bar and a sum add the planned holds still to come, so the panel can say "12 min late if released now" and show where that comes from. The scheduled time is fixed once the panel has drawn: to reschedule, replace the element. Times must carry `Z` or an offset.

## 1.14.0, 2026-12-31

### New in nature

- `daylight-year`: a year of night, twilight and day for one place, in its own clock time with daylight saving included, and up to six shifts, flights or other events on top. It answers "is it light when we start" with a count of days, and picking a day gives its sunrise, sunset and the light at each event. It handles polar day and night. Hills and cloud are not counted.

## 1.13.0, 2026-12-31

239 pieces in 17 kits (1.12.0 had 237).

### New in dataviz

- `rank-scale`: which named step something is at, and what lies either side, for severity, maturity or conservation status. The line thickens along the order, and states such as "not assessed" sit apart from it, so an unknown never passes for the lowest step. CSS only.
- `size-compare`: silhouettes side by side at one true scale, such as a product beside a bank card. It measures the outline of each drawing, prints the size from the same number it draws, and stacks the items when their labels don't fit side by side.

## 1.12.0, 2026-12-30

### New in dataviz

- `train-formation`: a train drawn coach by coach against the platform's lettered sectors, with class, facilities and how full each coach is. A sentence says which coach has most room and where it stops. It takes GTFS Realtime occupancy statuses, drawn as steps, or percentages, drawn as a bar. A coach without a reading is never recommended.

## 1.10.4, 2026-12-30

### Fixed

- `rigid-airship` paints a gas cell in the accent color only while that cell is part full. With a whole number such as `filled="12"`, the last full cell used to be painted too, and it read as a warning.

## 1.10.3, 2026-12-30

### Fixed

- `check-theme.mjs` reads the last declaration of a theme block when it has no closing semicolon, as minifiers write it. It used to report that color as missing, and the contrast hook then said nothing about the theme, even when its text was too faint to read.

## 1.10.2, 2026-12-30

Fixes to the router instructions that 1.10.1 rewrote. Followed as written, they could leave pieces in an existing app without spacing, radius or transitions, and with unchecked contrast.

### Fixed

- Adding pieces to an existing app always loads `tokens.css`, maps the app's colors in a block around the pieces, and checks contrast on a scratch copy that holds the real color values.
- Claude reads the `SKILL.md` of every kit it uses. Some rules, such as setting `color-scheme` for instruments, are written only there.
- The router gives a command that prints every piece's summary. `gallery/atlas.json` is a single line too long to open.
- The three sketches are for new pages and restyles, not for adding a piece, and they are kept outside the project.
- A restyle request changes the app's theme; only adding pieces keeps it.
- When no dataviz or evidence piece answers a chart question, Claude draws another form with the theme's tokens.
- `foundations` says that a forged theme also sets radii, corner shapes, frame, heading rule and backdrop. 1.10.1 said color and type only.
- `npm test` fails when `gallery/atlas.json` is out of date, because the router would not find a new piece.

## 1.10.1, 2026-12-30

The `atelier` router skill now starts from the subject's own image instead of a theme or a kit. A review of 11 real uses found that kits were never loaded through their skills, that recoloring a page left it looking generic, and that the results people liked were recognizable before reading a word.

### Changed

- The first step scans the one-line summary of every piece in `gallery/atlas.json`, then opens pieces from at least two kits. It used to say to load only one kit.
- Directions are drawn as quick running sketches with the project's real data. They were described in a line, next to a link to the gallery.
- A new test for the page's image: it is recognizable at a glance, makes sense for the subject, and doesn't replace a form the subject already has.
- Work inside an existing app or site keeps that app's theme and skips the theme install steps.
- For charts, Claude reads the dataviz and evidence tables before choosing a form.
- The skill's description also covers sections that look boring or should be more interesting.
- `foundations` says that a forged theme changes color and type only.

## 1.10.0, 2026-12-30

236 pieces in 17 kits (1.9.0 had 229).

### New in structures

Seven buildings, streets and bridges drawn as engraved line plates, each showing data. They need no WebGL2. The research, with sources, is in `research/structures-*.md` and `research/subjects-bridges.md`.

- `lift-span`: a progress bar as a vertical-lift bridge. The channel opens at 100%.
- `truss-span`: load against capacity on a truss bridge, with the force in every member worked out and the one that governs marked.
- `interchange`: a cloverleaf with simulated traffic, which shows where the queue forms for the volumes you give it.
- `street-lots`: up to 40 records as houses. The house type is the category, the lot width a quantity, and closed blinds mean inactive.
- `cutaway-house`: the state of up to 8 parts of a system, as rooms.
- `slab-block`: which of 2 to 370 units need attention, as an apartment block. `noun` says what the units are.
- `skyline-years`: dated items as a skyline that builds up year by year, height for size.

### Changed

- `facade.js` holds the element helpers that each structures piece used to carry. If you copied `crane-progress`, `elevation-plate` or `city-skyline`, copy `facade.js` again along with the piece.
- The repo's own release skill is `/release`. It was `/ship`, a name Claude Code now uses itself.

## 1.9.0, 2026-12-30

229 pieces in 17 kits (1.8.0 had 223).

### New vehicles and craft

Six models drawn live as engraved plates, each moved the way the real machine moves. The dimensions and motion, with sources, are in `research/subjects-road.md`, `subjects-water.md` and `subjects-air.md`.

- `excavator` (vehicles): a 20 tonne crawler excavator that digs a trench, its joints set by its hydraulic rams. `progress` is how much of the job is dug.
- `ladder-truck` (vehicles): an aerial ladder fire truck that sets its jacks, raises, swings and extends. `progress` is the ladder's extension.
- `schooner` (craft): the lumber schooner C.A. Thayer, heeled and driven by the wind. `progress` sets her sails in turn.
- `submarine` (craft): a Balao-class submarine in a section of the sea, with a depth scale. `depth` dives her, to 120 m.
- `light-plane` (craft): a Cessna 172R flown by its control surfaces, with `flaps`.
- `rigid-airship` (craft): the Zeppelin LZ 129 cut open. `filled` inflates its 16 gas cells, as a storage gauge.

The excavator, ladder truck, plane and airship can be turned by dragging, or with a slider.

### New shared parts

- `vehicle-geom.js`: lofted hulls, wings and control surfaces, hydraulic rams, rigging, propellers and the sea.
- `turntable.js`: the drag, the slider and the reset button that turn a model.

### Fixed

- `funnel-limits` works out its limits about three times faster, with the same results.
- Every model on the shared drawing runtime: a bad attribute value is reported once instead of on every frame, and the model starts, or carries on, as soon as the value is put right. Before, one that was bad when the element was added left it blank for good.

## 1.8.0, 2026-12-29

223 pieces in 17 kits (1.7.0 had 218 in 16).

### New kit: nature

Trees, water and mountains as engraved plates, coloured only from the theme. The research, with sources, is in `research/nature-*.md`.

- `engraved-tree`: an oak in or out of leaf, a spruce or a dead snag. The oak and the spruce sway, and answer a pointer with a gust.
- `lake-view`: a far shore under a peak. The `wind` reading breaks up the reflection.
- `mountain-stream`: water over a ledge between boulders, with a leaf that rides the current.
- `peak-plate`: Grand Teton, Half Dome or Mount Shasta from real elevation data, lit by the sun's real position.
- `river-gauge`: a river in section at its measured stage, with flood levels, the forecast and past crests. Choose a crest and the water rises to it. It needs no WebGL2.

### Changed

- The creatures runtime draws six landscape materials: still water, bark, leaves, rock, flowing water and needled boughs.
- The atlas draws the new kit as small moons with trees or peaks on them.

### Fixed

- The words on the dashboard's kit tiles no longer run into the edge when many kits share a row.

## 1.7.0, 2026-12-27

218 pieces in 16 kits (1.6.0 had 211 in 15).

### New kit: scifi

Six invented machines and mended animals, engraved live on the creatures runtime. Three of them show data (the robot, the orrery and the airlock); the other three are for heroes and empty states. The research, with sources, is in `research/scifi-*.md`.

- `line-brachiator`: a progress bar with a robot that swings along it and hangs at the value.
- `job-orrery`: scheduled jobs as arms on an orrery. Jobs that run at the same time meet at the striker, and a table beside it gives each overlap and its time.
- `airlock-gate`: a two-stage approval. The outer hatch opens only once every check has seated its bolt.
- `pulse-ship`: a ship pushed along by six charges, after Project Orion. It sends a `pulse` event for each.
- `courier-beetle`: a flower beetle with a radio backpack that takes off, turns and lands again.
- `mended-manta`: a manta ray with one living wing and one built as an open frame.

### New piece

- `creature-sling-strider` (creatures): an invented three-legged animal of a light world, led by its open throat.

### Fixed

- Creatures, vehicles and craft froze for good when their element was moved to another place in the page. They keep drawing now.
- The same pieces came back blank after the browser lost and restored their WebGL context.

### Changed

- The atlas draws the new kit as three-legged walkers, and `/model` sends invented machines to it.

## 1.6.0, 2026-12-27

211 pieces in 15 kits (1.5.0 had 209).

Motion that comes from the subject and tells the reader something. The research, with sources, is in `research/motion-from-life.md`.

### New pieces

- `field-marbled` (fields): amounts as drops of ink, each pushing the earlier ones aside, as in paper marbling. Area is the amount and position shows the order of arrival. It has a key that marks each band, and one button to pause and replay.
- `interlock` (motion): a blocked button that says what holds it, links to it, and on press runs a line to it. The button stays in the tab order and the reason is announced.

### New modes

Existing uses of these pieces are unchanged.

- `field-contour` takes `arrival`, a grid of times: a front crosses the map once and leaves a line per interval, with ground it never reached hatched.
- `route-follow` takes `run` and `plan`, timestamped positions along a route: marks at equal times, stops labelled with how long they lasted, and the time ahead of or behind plan written out.
- `line-chart` takes `revisions`: a forecast made several times, with up to three earlier versions kept behind the newest and the change written above the plot. `revise(next)` adds one.

### Changed

- The fields' shared base turns motion off or on when the reduced-motion setting changes while the page is open, and hides its canvas while the WebGL context is lost.

## 1.5.0, 2026-12-27

209 pieces in 15 kits (1.4.0 had 194 in 14).

### New kit: evidence

Ten figures that take raw data, do the arithmetic and print what it supports in words, or say that it cannot be told. Ask "is this change real or noise", "which sites are really different" or "will we hit the target" and there is now a figure for the answer.

- `control-chart`: whether a change is more than ordinary noise, and the run that shows it.
- `funnel-limits`: which units differ by more than chance, given their size.
- `season-envelope`: where this week sits among past years.
- `survival-steps`: how long until something happens, when some cases have not had it yet.
- `cohort-grid`: whether newer customers stay longer, and what hit every cohort on one date.
- `bridge-chart`: what moved a total, with any unexplained remainder shown as its own gap.
- `forecast-record`: how good past forecasts were, beside a naive one.
- `target-path`: whether the pace so far is enough to reach a target by its date.
- `agreement-plot`: whether a new way of measuring can replace the old one.
- `set-matrix`: which combinations occur together, and how often.

### New pieces and options

- `signal-stack`: up to eight unlike signals on one clock, showing which left its normal range first and how long after an event.
- `limit-bank`: many readings against their own limits, showing which need you and whether each is current.
- Three layouts: `shift-desk` for one person watching a night shift, `month-close` for a period-end review, `public-account` for a report on whether a public body keeps a promise.
- `interval-plot` draws ratios on a log axis, with arrows for intervals that leave it and a pooled row. `line-chart` marks breaks in a series and provisional values. `kpi-tile` says when its value is stale. `threshold-curve` dashes a projection after `projected-from`, with times that carry on past midnight.
- The chart core has numeric axes, a shared cursor and a printed finding, and `atelierViz.headline` picks the one line a page should lead with.

### Changed

- The gallery dashboard works out its rows of kit tiles from their number, and the last tile takes whatever is left of its row.

### Fixed

- `strip-chart` no longer draws a live line when its source has stopped sending. It says since when there has been no signal, and `expires` sets how long that takes.
- `threshold-curve` hides a tick label that would touch the limit's own label.

## 1.4.0, 2026-12-27

194 pieces in 14 kits (1.3.0 had 191 in 12).

### New kits

The engraved 3D runtime drew only animals. These two kits put machines on it, each with a "Building a new subject" section in its `SKILL.md` so an agent can build the next vehicle from the kit alone.

- `vehicles`, road and rail:
  - `subway-car`: a New York R160 car, proportioned from the agency's drawing, that runs over sleepers and a third rail. Hover brakes it into a station and cycles the doors. Wheels turn by distance travelled, so they never skate.
  - `diesel-switcher`: an EMD GP38-2 at idle. Hover opens the near hood on the V16 and generator. An agent built it from one research section and the kit's `SKILL.md` alone, as a test of the docs; the gaps it logged were written back into them.
- `craft`, water, air and space:
  - `lunar-lander`: the Apollo lunar module holding a hover. Hover plays the Apollo 11 powered descent at 25 times speed, timed from the mission log, with the probes touching down and the contact light coming on.

### Changed

- The creatures runtime gains `machine-geom.js`: flat-shaded prisms and boxes with sharp creases, turned solids with hard rims, wheels whose angle comes from distance, trusses, square struts, and seeded uneven rows for rivets and windows. `displayRate` gives the speed at which to draw a fast-turning pattern so it doesn't strobe.
- Five new materials: 25 metal, 26 glass, 27 rubber, 28 vapour, 29 foil. Materials 0 to 24 are unchanged, and every creature still matches its golden image.
- The gallery dashboard shows its 14 kits in two rows of seven on wide screens.

### Development

- `research/subjects-*.md`: 55 more subjects to build (buildings, bridges, rail, road, water, air and space), each with dimensions from a cited drawing or data sheet, real motion rates and the ways it tends to read as a toy. `subjects-shared.md` lists the parts and materials they share and the order to build them in.

## 1.3.0, 2026-12-27

191 pieces in 12 kits (1.2.0 had 188).

### New pieces

Three motion pieces for moving between views, where part of the old view stays on as a way to find your place in the new one. The research behind them is in `research/transitions.md`.

- `index-ruler`: opening an item closes its list into a ruler of ticks beside it. The chosen name grows into the title, and each tick is still a link. For ordered lists of about 5 to 30 items.
- `figure-walk`: the figures of a table slide along their rows to become the labels of a chart, and back. It takes one or two columns, stays a real table to screen readers, and refuses a figure it can't read in full instead of guessing.
- `map-trail`: an open site map closes into the breadcrumb of the page chosen from it, and opens again. For sites of about 8 to 25 pages.

### Development

- `scripts/check-transitions.mjs` checks the counts in the transitions research against its evidence table and a folder of frame strips.

## 1.2.0, 2026-12-27

188 pieces in 12 kits (1.1.1 had 185).

### New pieces

Three dataviz pieces for time drawn to scale. A test of eight pages built with the library found that six of them drew this kind of diagram by hand.

- `lane-timeline`: blocks of clock, elapsed or calendar time in named lanes on one axis, with a now line. One lane fits in a table cell, and below 576px wide it shows as a list.
- `threshold-curve`: a quantity over time against a limit, with the windows where it is met shaded and written out as times. It takes the same `from`, `to`, `now` and `scale` as `lane-timeline`, so the two stack on one axis.
- `string-timetable`: a two-way graphical timetable with stops spaced by distance. Times are minutes or `"HH:MM"`.

### Fixed

- `fit-headline` fills its line on Linux. Chromium there widens text in steps of about 3px as the size grows, and the fit stopped up to 3px short of the box; it now bisects to the largest size that fits.

### Development

- `npm test` also runs every piece and kit test under `plugin/skills/` (720 tests in all). Before, CI ran none of them.
- The `field-rain` test hides the canvas with `opacity` rather than `visibility`, because on Linux a hidden canvas changes how the text is antialiased. The `type` test holds macOS to within 2px of the box and, on other systems, checks that a font 0.5% larger overflows.

## 1.1.1, 2026-12-26

### Changed

- The `atelier` router skill has a new section, "Aim higher than the request". Before writing markup, Claude states the goal behind the request, names concrete moves an expert in the subject would make, writes three different directions next to the generic default, and changes each piece from its demo defaults. Large pages get a review pass from three roles. Before handing back, Claude checks screenshots, lists what changed in each piece, traces every number and runs the contrast check. The router now also offers the gallery link while a direction is being chosen.

### Development

- `qa-pieces.mjs --changed <ref>` follows references between files, so a change to a shared script or stylesheet re-runs every page that loads it. Before, it followed folders only and missed pages such as `strip-map`, which loads `scale-bar.js`.
- `qa-pieces.mjs --changed <tag> --release` re-runs the pages a release changed and carries the rest over from the last full or release run, then writes the dashboard's QA summary. It refuses without a usable baseline.
- On macOS the harness renders WebGL on the GPU. Three pages took 58 s instead of 662 s.
- The harness rejects unknown arguments.
- Before measuring, the harness waits until a page has started no animation for 150 ms (at most 2 s), finishing each one. Split-flap starts one flip per tick and was sometimes measured mid-flip, reporting a cell 2 to 3 px too tall.

## 1.1.0, 2026-12-26

185 pieces in 12 kits (1.0.0 had 165 in 10).

### New kits

- `creatures`: 15 animals drawn live in WebGL2 as engraved plates: bat (flying fox), beaver, chameleon, dragon, bald eagle, grizzly, hummingbird, octopus, orca, rabbit, rattlesnake, shark, stegosaurus, T. rex and green sea turtle. Each has an idle loop, one behaviour on hover or focus, a `describe()` text twin and a chosen still for reduced motion. A `helmet` attribute puts a glass helmet fitted to the animal's skull on any of them.
- `structures`: `city-skyline` (light, shadows and lit windows follow a date, hour and latitude), `crane-progress` (a crane sets one floor per step) and `elevation-plate` (a building's front elevation with a lettered key and scale bar), on a shared facade grammar.

### New pieces

- fields: `field-stripes` (one band per period, tinted by distance from a neutral value) and `field-units` (one dot per thing, with a marked subset).
- type: `clauses` (numbered, nested, linkable clauses), `mid-truncate` (shortens ids, hashes and paths in the middle) and `xref` (numbers figures, tables and sections and writes references from their targets).
- layouts: `strip-map` (a route or roadmap as ribbons drawn to scale, after Ogilby's road books).
- motion: `route-follow` (places or moves an element along an SVG path, turned to the direction of travel).

### Changed

- `field-rain` gives text inside it a backing, and the `field-tide` demo drops its mask so the 80% line stays visible.
- Dashboard and atlas show the two new kits. In the atlas, the creatures cluster is led by an engraved T. rex in its helmet, and each animal's portrait is drawn when the cluster is zoomed into or hovered, then kept per theme.
- Atlas fleet ring and dealt cards zoom to the creature so captions and buttons are not cut; the hover card shows the drawing alone; structures towns come in six skylines.

### Development

- `scripts/creature-stills.mjs` draws stills, face crops and frame strips of creatures; `npm run goldens` compares them with reference images in `scripts/creature-goldens/`.
- Rules for 3D models (`.claude/rules/models.md`), standards from review in `pieces.md`, and evidence requirements in `testing.md`.
