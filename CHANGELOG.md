# Changelog

## 1.5.0, 2026-12-27

196 pieces in 14 kits (1.4.0 had 194).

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
