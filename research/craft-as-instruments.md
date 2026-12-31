# Craft as instruments: what the `craft` kit should draw next

2026-12-30. Question: which water, air and space pieces would be most useful to someone building dashboards, docs, reports, portfolios and apps, and what should change in the five that exist?

`subjects-air.md`, `subjects-space.md` and `subjects-water.md` already cover 18 unbuilt subjects (Wright Flyer, airliner, sailplane, helicopter, quadcopter, booster landing, rover, capsule descent, relay satellite, folding telescope, station, orbiter, paddle steamer, steam tug, racing shell, container ship, fireboat, narrowboat). None is proposed again. Those files chose by how well a subject draws. This one chooses by what a page can say with it.

Ranking and all "design" values are my judgement. Nothing was prototyped or timed. No code or art was copied.

## Proposed pieces, ranked

All are kit `craft`. Ranks 1 to 3 are flat SVG drawings in elevation, plan or section, the rest use the shared WebGL2 runtime. SVG pieces take `--ink`, `--ink-2`, `--surface`, `--line`, `--accent` and set `fill`/`stroke` to `CanvasText`/`Canvas` in forced colours.

### 1. `load-line`

- **Does:** a ship's side amidships floats at a value, and the load line mark beside it shows the limits, so capacity used reads as how deep she sits.
- **Seen:** [Load line](https://en.wikipedia.org/wiki/Load_line_(watercraft)), "Standard load line marks": a disc with a line through it for the summer limit, and stepped marks TF, F, T, S, W, WNA for other waters and seasons. [IMO](https://www.imo.org/en/about/Conventions/Pages/International-Convention-on-Load-Lines.aspx): the limits exist to stop a ship being loaded too deep, and marks go amidships on each side.
- **Why:** one value against several named limits that depend on conditions (a quota that differs for peak season, or a soft and a hard limit). `quota-meter` answers when an allowance runs out and `bullet-chart` compares with one target, so neither does this. T sits 1/48 of the summer draught above S and W the same below (same page), but at true scale those steps are too small to read, so spacing is a knob.
- **Build:** hull plate seams, rivet rows and water as strokes. `value`, `max`, `limits="summer:80,winter:72"`. Knobs `--load-line-water`, `--load-line-mark`, `--load-line-height`. Reduced motion: the water line jumps, no swell. Keyboard: none unless a limit is selectable. Text twin: "82 of 100, 2 over the summer limit", plus a visually hidden table of limits. Over a limit is said in words and by the mark being submerged, not by hue.
- **Slop risk:** low. The risk is inventing letters; labels must be the user's own.

### 2. `cabin-plan`

- **Does:** a plan of an aircraft cabin (or ferry deck) as a real selectable seat map with taken, free, chosen and unavailable places.
- **Seen:** [AeroLOPA, BA A320neo](https://www.aerolopa.com/ba-32n-1), the plan below the fleet carousel: row numbers in the margin, seat letters on row 1, each seat drawn with back and arms, cabin class named vertically, fuselage walls as the frame.
- **Why:** booking, event, desk and slot apps need this, and the hull shape tells the user which end is which without a legend. Nothing in the library does seat selection (`paint-grid` paints rows by time slots).
- **Build:** JSON of rows, aisles and exits to SVG outline plus real `<button>` or checkbox cells in a CSS grid. Arrow keys move with roving focus, Space selects, a live region reads "Row 12, seat C, chosen". Taken seats are crossed, unavailable ones hatched. A `<select>` fallback is unnecessary if the grid is a proper `role="grid"`. Knobs `--cabin-plan-seat`, `--cabin-plan-aisle`. No motion.
- **Slop risk:** low. Do not copy an airline's layout or livery; the demo layout is invented and labelled sample.

### 3. `stowage-bay`

- **Does:** a container ship's side view with one cross-section opened below it, each cell addressed by bay, row and tier and shaded by a value.
- **Seen:** [Stowage plan for container ships](https://en.wikipedia.org/wiki/Stowage_plan_for_container_ships): the "Bay-Row-Tier" figure; bays number from the bow, rows from the centre line, a six-digit address names one slot, and odd bays take 20 ft boxes.
- **Why:** a capacity map with a real addressing scheme: racks, warehouses, shards, cluster slots. The side view is the overview and the section the detail, which is a two-level drill-down without a new metaphor. Stack weight limits (same page) give a natural per-column warning.
- **Build:** SVG; the hull section from a short station list. Values drive `--viz-seq-lo` to `--viz-seq-hi` plus a hatch density. Arrow keys walk cells, left and right on the side view change bay. Text twin: a table. Knobs `--stowage-bay-cell`, `--stowage-bay-gap`.
- **Slop risk:** medium: a heatmap with a boat round it. Keep it to data that has three coordinates.

### 4. `docking-port`

- **Does:** a spacecraft docks in the two real stages, so "connecting", "linked", "securing" and "connected" each look different, with 12 hooks counting the last stage.
- **Seen:** [International Docking System Standard](https://en.wikipedia.org/wiki/International_Docking_System_Standard), "Design" and the ring drawing: soft capture uses 3 petals and 6 legs that damp relative motion, then hard capture drives 12 pairs of hooks, after which data and power connect.
- **Why:** account linking, deploy handshakes and sync all have a "touched but not yet trustworthy" state that a spinner hides. The 12 hooks give honest determinate progress.
- **Build:** end-on ring plus a small side view of the approaching craft, WebGL2 or SVG. `state="approach|soft|hard|failed"`, `hooks="0..12"`. Failed backs away and says why. Reduced motion: the still for the current state. A button to retry. `describe()`: "Soft capture; 7 of 12 hooks closed".
- **Slop risk:** low if it only moves when the state does.

### 5. `far-probe`

- **Does:** Voyager drawn with its dish turned home, captioned with a distance and the time a signal takes to cross it.
- **Seen:** [Voyager spacecraft](https://science.nasa.gov/mission/voyager/spacecraft/) labelled diagram: 3.7 m high-gain antenna, ten-sided bus, three radioisotope generators in tandem, two long antennas in a V, 160 bit/s normal downlink. [Where are they now](https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/): Voyager 1 reached one light-day, 25.902 billion km, on 18 November 2026.
- **Why:** 404s, offline, long-latency and archive pages; and a portfolio "still running since" figure. An unmistakable silhouette that is unlike every other craft in the kit.
- **Build:** `lathe` for the dish, `truss` for the booms (`machine-geom.js`). A slow roll about the dish axis, which the NASA page says the craft can do. `distance-km` attribute; light time computed and shown. The demo's distance is dated and labelled.
- **Slop risk:** medium: a starfield would turn it into wallpaper. Plain ground.

### 6. `sounding-balloon`

- **Does:** a weather balloon climbs and swells with a job's progress, bursts, and brings the instrument down on its parachute.
- **Seen:** [NWS fact sheet](https://www.weather.gov/upperair/factsheet): rises about 300 m a minute, grows from 1.5 m to 6-8 m across before bursting, instrument hangs 25-35 m below, and a flight that bursts below the 400 hPa level may count as failed. [NOAA JetStream](https://www.noaa.gov/jetstream/upperair/radiosondes), photo of the balloon, parachute and box on one line.
- **Why:** long-running jobs that have a minimum useful point: below the mark the run failed, above it the partial result is good. A progress bar cannot say that.
- **Build:** balloon as a `blob` whose radius follows progress, line and parachute as strokes, an altitude scale like the submarine's with the minimum marked. `progress`, `minimum`, `state="rising|burst|landed"`. Line length drawn compressed and the caption says so. Reduced motion: still at the current height.
- **Slop risk:** low to medium.

### 7. `cubesat-stack`

- **Does:** a CubeSat that opens into its boards, each a labelled part with a status and a link.
- **Seen:** [NASA, SmallSats and CubeSats](https://www.nasa.gov/smallsat-institute/what-are-smallsats-and-cubesats/): 1U is 10 x 10 x 10 cm and extends to 1.5, 2, 3, 6 and 12U; hero photo shows the rail frames and stacked boards.
- **Why:** documentation of a system made of modules (architecture page, portfolio project breakdown). Units stack as modules are added, so size carries meaning.
- **Build:** `prism` for rails and boards; `open` 0 to 1 explodes along one axis. Labels are HTML with leader lines, placed from projected points, focusable and in DOM order. Text twin is the list itself. Reduced motion: opens without travel.
- **Slop risk:** medium: exploded views are decoration unless the layers are real parts of the page's subject.

### 8. `solar-sail`

- **Does:** a square sail unfurls from a small spacecraft to show rollout percentage.
- **Seen:** [IKAROS](https://en.wikipedia.org/wiki/IKAROS): 20 m on the diagonal, 7.5 micrometre film, spun at 20-25 rpm with four 0.5 kg tip masses to unfurl; numbered part diagram under "Design". [LightSail](https://www.planetary.org/sci-tech/lightsail), hero and specs: 5.6 m a side, 32 square metres, on booms.
- **Why:** deployment and feature rollout, where the area shown is the fraction covered. Make the unfurled area equal to the value, not the side length.
- **Build:** LightSail's four booms and four triangles; `tension` for the creases. `progress`. Reduced motion: the sail at that area. One accent on the bus.
- **Slop risk:** medium.

### 9. `lifeboat`

- **Does:** an all-weather lifeboat rolls over and rights herself, for "that failed, and it is recovering".
- **Seen:** [Self-righting](https://en.wikipedia.org/wiki/Capsizing) (section of the capsizing article): returns upright from any position, using low weight and high buoyancy such as a sealed deckhouse. [Shannon class](https://en.wikipedia.org/wiki/Shannon-class_lifeboat) infobox: 13.6 m long, 4.54 m beam, two waterjets, 25 knots.
- **Why:** retry and self-healing states in status pages and apps, and it is visibly different from a spinner.
- **Build:** hull from stations (shared with the water file), sea from `C.sea`. `state="ok|over|righting"`. One roll per failure, never a loop. No organisation's livery or name. Reduced motion: upright or keel up still.
- **Slop risk:** medium: a capsize on every toast would be noise. Hero and empty states only.

### 10. `drooping-nose`

- **Does:** Concorde's nose and visor in their four real positions, as a mode indicator.
- **Seen:** [Heritage Concorde](https://www.heritageconcorde.com/nose-and-visor-operations), the four position drawings: all up (supersonic, parked), visor down, 5 degrees (take-off, taxi), 12.5 degrees (landing, and the page's caption also says taxi).
- **Why:** four discrete ordered modes (draft, review, staging, live) where the change is mechanical and legible. Its silhouette differs from the planned airliner.
- **Build:** `foil` delta, a hinged nose mesh, sliding visor. `position="1..4"`, a segmented control, caption names the mode. Reduced motion: jumps.
- **Slop risk:** medium: the mapping to app modes is arbitrary, so the user's own labels must be on screen.

### 11. `icebreaker`

- **Does:** an icebreaker advances through floes, one per blocker, leaving open water behind.
- **Seen:** [Icebreaker](https://en.wikipedia.org/wiki/Icebreaker): sloping bow; ordinary ice breaks as she pushes in, and only very thick ice makes her ride up and crush it, or back off and ram again.
- **Why:** migration and launch checklists where each blocker differs in size. A thick floe earns the back-and-ram.
- **Build:** hull, flat floes with seeded cracks. `floes="1,1,3"`, `cleared`. List of blockers is the text twin. Reduced motion: still with the channel drawn to the cleared count.
- **Slop risk:** high-ish. Build only after the ones above.

### 12. `jetfoil`

- **Does:** a hydrofoil ferry sits in the water until a value passes a threshold, then lifts onto its foils.
- **Seen:** [Boeing 929](https://en.wikipedia.org/wiki/Boeing_929_Jetfoil) infobox and photo: 27 m long, 5.5 m beam, 1.4-2.0 m draught foilborne, 40-45 knots.
- **Why:** a performance or tier threshold (warm cache, target met). The change of state is large and visible.
- **Build:** hull plus `foil`, water strokes. `speed`, `lift-at`. Hullborne draught and take-off speed are not on the page, so they are design values or need another source.
- **Slop risk:** high if the threshold is made up.

## Refinements to existing pieces

All five demos were opened on a local server at 1440 (paper) and 390; `lunar-lander`, `submarine` and `rigid-airship` also close up in nocturne. I did not watch the motion, try keyboard use, or look at the other 14 themes or forced colours. The only console message was one 404 resource at 1440, which I did not trace.

1. **`rigid-airship`: the accent marked a full cell.** Fixed in 1.10.4: at `filled="12"` cell 12 was painted accent although nothing was being filled. Now only a part-full cell takes it.
2. **`rigid-airship`: the count can't be read off the drawing.** At 390, 12 of 16 is a row of similar bands. Change: an optional scale of 16 ticks under the hull with the count at the filled end, as the submarine has a depth scale. Source: [AeroLOPA](https://www.aerolopa.com/ba-32n-1) prints row numbers in the margin of the plan.
3. **`submarine`: the depth marker has no number.** The scale prints 0, 19, 60, 120 and the current depth is only in the sentence below, with a compressed scale between. Change: print "36 m" beside the triangle.
4. **`submarine`: at 390 the sea competes with the boat.** The water strokes become heavy dashes about as strong as the hull's detail. Change: cap the `bold` factor in `depths()` and thin the strokes near the hull. [Ciechanowski's Airfoil](https://ciechanow.ski/airfoil/), first figure, keeps the flow lines much fainter than the body.
5. **`lunar-lander`: no data binding.** It is the one craft a page can't drive; it only hovers or plays the whole landing. Change: add `progress` 0 to 1 that scrubs the same descent, like `schooner`, so it can follow a release or upload. [NASA Eyes](https://eyes.nasa.gov/apps/solar-system/#/sc_voyager_1), bottom bar, drives a spacecraft from a time control with the date shown.
6. **Atlas, all five (known and deferred by the owner, listed so it is not lost):** every craft is drawn by the single `airship()` function in `plugin/gallery/art.js`, varied only in hue, fatness and rib count. Change when wanted: one outline per piece (sail, hull and fairwater, high wing, lander legs).

## Pages opened

Rendered in Chrome with Playwright. I looked at screenshots and read the text.

- https://en.wikipedia.org/wiki/Load_line_(watercraft)
- https://www.imo.org/en/about/Conventions/Pages/International-Convention-on-Load-Lines.aspx
- https://www.aerolopa.com/ba-32n-1
- https://en.wikipedia.org/wiki/Stowage_plan_for_container_ships
- https://en.wikipedia.org/wiki/International_Docking_System_Standard
- https://en.wikipedia.org/wiki/SpaceX_Dragon_2
- https://science.nasa.gov/mission/voyager/spacecraft/
- https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/
- https://eyes.nasa.gov/apps/solar-system/#/sc_voyager_1
- https://www.noaa.gov/jetstream/upperair/radiosondes
- https://www.weather.gov/upperair/factsheet
- https://www.nasa.gov/smallsat-institute/what-are-smallsats-and-cubesats/
- https://www.cubesat.org/cubesatinfo (not used)
- https://en.wikipedia.org/wiki/IKAROS
- https://www.planetary.org/sci-tech/lightsail
- https://en.wikipedia.org/wiki/Capsizing
- https://en.wikipedia.org/wiki/Shannon-class_lifeboat
- https://www.heritageconcorde.com/nose-and-visor-operations
- https://en.wikipedia.org/wiki/Droop_nose_(aeronautics)
- https://en.wikipedia.org/wiki/Icebreaker
- https://en.wikipedia.org/wiki/Boeing_929_Jetfoil
- https://ciechanow.ski/airfoil/
- https://en.wikipedia.org/wiki/Hot_air_balloon, https://en.wikipedia.org/wiki/DSV_Alvin, https://en.wikipedia.org/wiki/H%C5%8Dk%C5%ABle%CA%BBa (considered and dropped: decorative, or too close to `submarine`)

Failed, nothing taken from them:

- 403: https://www.whoi.edu/what-we-do/explore/underwater-vehicles/hov-alvin/
- Bot check, left alone: https://rnli.org/what-we-do/lifeboats-and-stations/our-lifeboat-fleet/shannon-class-lifeboat and https://www.loc.gov/pictures/collection/hh/
- 404: https://www.weather.gov/upperair/radiosondes, https://www.aerolopa.com/ba-320, https://www.heritageconcorde.com/droop-nose--visor
- https://stuffin.space/ returned a 301 and no text.

Injection attempts: none seen in the pages opened. Search results ended with a routine reminder to list sources, which came from the search tool itself.
