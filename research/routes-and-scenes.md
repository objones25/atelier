# Routes and scenes: maps, things that move along them, composed worlds

Research date 2026-12-26. Question: what should atelier add for road maps and roadmaps, vehicles on paths, layered scenes, transit-style status and terrain, without repeating `maps-wayfinding.md` and the pieces built from it (`line-diagram`, `status-page`, `departure-list`, `scale-bar`)?

"Seen" means rendered in Chrome that day unless marked "text". Motion numbers without a link are starting values proposed here, not measurements.

## What makes the good examples work

- [Ogilby, London to Bristol, 1675](https://commons.wikimedia.org/wiki/File:John_Ogilby_-_The_Road_from_London_to_the_City_of_Bristol_(1675).jpg). The road runs bottom to top up a ribbon and carries on at the foot of the next one, with curled ends that say "one long strip". Every strip has a compass rose, mile numbers beside the road, side roads cut off as stubs labelled "to ...", rivers and county boundaries crossing it, towns as blocks in plan and churches and houses as small elevations. The cartouche repeats the itinerary in words with distances between towns: the plate carries its own text twin. [Britannia (text)](https://en.wikipedia.org/wiki/Britannia_(atlas)) confirms the scale of one inch to a mile, numbered miles divided into furlongs, and that hills, bridges, ferries and town size are shown.
- [Tokaido bunken ezu, woodblock](https://commons.wikimedia.org/w/index.php?search=T%C5%8Dkaid%C5%8D+bunken+ezu&title=Special%3AMediaSearch&type=image) (Ochikochi Doin). Same idea turned sideways: a double-lined road wanders across sheet after sheet, mountains and trees drawn in elevation beside it, names in small boxes. One ink, much empty paper.
- [Firewatch home page](https://www.firewatchgame.com/). Eight flat silhouette layers, one hue family, darkest and most detailed nearest, the title on the empty sky. Measured with `getBoundingClientRect` for a 200 px scroll, the layers moved 4, 10, 22, 32, 52, 72, 98 and 138 px: relative to the front, 0.03, 0.07, 0.16, 0.23, 0.38, 0.52, 0.71, 1. Each step is roughly 1.4 to 2.2 times the one behind.
- [Space Elevator](https://neal.fun/space-elevator/). The vehicle stays put at one edge and the world scrolls past. An altitude counter, a temperature and labelled objects at their heights turn the scene into a chart you travel through.
- [geOps live trains](https://mobility.portal.geops.io/). Each vehicle is a disc carrying its line number, sitting on a thin track over a pale map with a 500 m scale bar. The base map stays quiet so the discs read. I saw a still; I did not check how they move.
- [Tube map (text)](https://en.wikipedia.org/wiki/Tube_map). Only topology matters; lines are horizontal, vertical or 45 degrees; ordinary stops and interchanges have different marks.
- [USGS symbol guide](https://www.usgs.gov/media/images/us-topo-map-symbol-guide-page-1-structures-transportation-hydrography). Road classes differ by weight, dash and casing, listed in a two-column legend. Legible with little colour.
- [Hachure rules (text)](https://en.wikipedia.org/wiki/Hachure_map): strokes run down the steepest slope, in rows, shorter and thicker where steep, flats left blank, lighter on the lit side. [Terrain cartography](https://en.wikipedia.org/wiki/Terrain_cartography): light from the upper left, because southern light can make relief read inverted; Tanaka contours shade each contour by whether it faces the light.
- Counter-examples. [GitHub's public roadmap](https://github.com/orgs/github/projects/4247) is columns of cards: status, but no order, distance or "you are here". [roadmap.sh](https://roadmap.sh/frontend) draws a path (solid trunk, dotted optional branches, tick marks) but it is boxes and connectors with no scale.

## Proposed pieces, ranked

New kit `scenes` for 6 to 9 and 11. Vehicles with 3D form (bicycle, car, train, craft) belong to a `machines` kit under `.claude/rules/models.md`; a scene takes any element or SVG in a `subject` slot, so it does not wait for them.

Shared contract for anything here that moves:

- The data is ordinary DOM (a list or table) that the drawing enhances. The drawing is `aria-hidden`.
- Autoplay over five seconds beside other content needs a pause or stop ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). Reuse the fields contract: settles after 5 s, `pause-button`, `paused`, `endless`.
- Reduced motion and brutalist: a chosen still with the route complete and the vehicle at its real position. No scroll-linked movement.
- Text sits on a declared calm area (`--<piece>-mask` or an empty sky), and nothing in front of the subject crosses it.
- Position is driven by data or time, never invented. A vehicle that moves although nothing changed says something false.

### 1. strip-map (layouts)
- **Does:** draws a route or product roadmap as Ogilby ribbons: milestones are towns at their distance or date, side branches are stubs "to ...", risks or freezes are rivers crossing the road.
- **Seen:** Ogilby and Tokaido above.
- **Why:** order, spacing, progress and dependencies in one picture that wraps to any width, which columns of cards cannot do. `line-diagram` spaces stops evenly and keeps to about seven; this is to scale and holds dozens.
- **Data:** `<ol>` of `<li data-at="12.5" data-state="done|current|next|skipped" data-kind="town|ford|branch" data-side="left|right">`; `unit="week|km|mile"`, `now="14"`.
- **Build:** SVG per ribbon; `ribbons` count from a container query. The road is a gently wandering path from a seeded hash, x only, so distance stays readable along y (or print "not to scale across"). Mile ticks, `scale-bar` under it, legend in a cartouche that is the list itself. Tokens `--ink --line --surface`, `--accent` for travelled road only. Knobs `--strip-map-road`, `--strip-map-ribbon`, `--strip-map-wander`. Stops that are links tab in route order.
- **Motion:** travelled road draws once on view at 400 px/s, capped 4 s (the `draw-in` numbers); a marker then sits at `now`. No loop.
- **Slop risk:** parchment textures, ship and sea-monster decoration, a compass rose with no bearing data. Draw the rose only when bearings are given.

### 2. route-follow (motion)
- **Does:** moves an element along an SVG path at constant speed or to a given progress, turned to the tangent, with an optional travelled trail.
- **Seen:** [Mapbox's Tour de France write-up](https://mapbox.com/blog/building-cinematic-route-animations-with-mapboxgl): the route is revealed by moving a colour step along `line-progress`, the point is found by distance along the path, and the camera target is interpolated between frames so sharp turns do not shake it.
- **Why:** the engine for 1, 3, 4, 5 and 11, and useful alone for process diagrams and delivery tracking.
- **Build:** a Bezier's parameter is not distance ([Pomax, tracing at fixed distances](https://pomax.github.io/bezierinfo/#tracing)), so step by length: [`getPointAtLength`](https://developer.mozilla.org/en-US/docs/Web/API/SVGGeometryElement/getPointAtLength), or CSS [`offset-path`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/offset-path) with `offset-distance` and `offset-rotate` for HTML subjects. `progress="0..1"` for data, `speed` for ambient, `bank` opt-in. Trail by dash offset, as `draw-in` does. Text twin: `describe()` returning "62% of the way, between Reading and Newbury".
- **Motion:** data change eases over `--dur-4`. Banking uses `atan(v^2 / (g r))` ([bicycle dynamics](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics#Leaning); 10 m/s on a 10 m radius gives about 45.6 degrees); needs a metres-per-unit attribute, r from three path samples, smoothed with `1 - exp(-dt / 150 ms)` and clamped to 35 degrees. Side views never bank.
- **Slop risk:** dots orbiting logos, comet tails. Trail means "covered", nothing else.

### 3. road-atlas (layouts)
- **Does:** an engraved road map of places and roads: casing and weight by road class, town marks by size, a highlighted route, gazetteer and legend.
- **Seen:** USGS legend; Ogilby's town and river marks.
- **Why:** office or region pages, system landscapes ("towns" are services), a roadmap with real branches. `maps-wayfinding.md` #11 proposes a 45 degree schematic; this is the freeform, to-ground sibling, so build one of them on the other's node data.
- **Data:** places with author-given x, y, size; roads with class, via points and length. No auto layout.
- **Build:** SVG; roads as double strokes (ink casing, `--bg` core), dashes for planned; labels placed by author side. Route found from a list of place ids. Keyboard: arrow keys move along the route, each place announced. Twin: itinerary table. Cap about 60 places.
- **Motion:** route draws once; optional `route-follow` marker.
- **Slop risk:** a Google Maps clone (pins, pale blocks, blue route) or an invented fantasy map. No tiles, no real geography pretended.

### 4. line-running (layouts)
- **Does:** several services as Beck-style lines with stations as stages or events and a labelled disc for each run now on the line; a disrupted section is hatched.
- **Seen:** geOps discs; Beck's rules; `status-page` and `marey-chart` in the library.
- **Why:** answers "where is each job or release right now". `status-page` says what is broken; `marey-chart` shows history.
- **Data:** lines as ordered station ids on an author grid; runs `{id, line, from, to, progress}`; disruptions `{line, from, to, reason}`.
- **Build:** 0/45/90 paths as in schematic-network; discs carry the id as text, placed with `route-follow`. Status by hatch and word as well as colour. Twin and keyboard: a table of runs, focusing a row outlines its disc.
- **Motion:** discs move only when data arrives, easing over 600 ms; dwell at stations; no extrapolation unless labelled estimated.
- **Slop risk:** pulsing dots; copying a real operator's colours and roundel.

### 5. journey-track (components)
- **Does:** one journey in a card-width strip: origin, destination, a small vehicle at its progress, scheduled and expected times.
- **Seen:** geOps' promo panel (stop list beside a marked train); Space Elevator's readout.
- **Why:** order tracking, a migration or upload with a known end. The smallest useful route.
- **Data:** `from`, `to`, `progress`, waypoints, two `<time>`s.
- **Build:** native `<progress>` under an inline SVG; `route-follow` with `progress`; the vehicle is a slot. No keyboard needs.
- **Motion:** eases on update only.
- **Slop risk:** cute cars with faces. Use a plain side silhouette.

### 6. diorama (scenes)
- **Does:** a layer host: each child declares a depth and scrolls at `speed / depth`, looping without seams, with a subject held still.
- **Seen:** Firewatch ratios; [parallax scrolling (text)](https://en.wikipedia.org/wiki/Parallax_scrolling): farther layers move more slowly, and its sample uses three.
- **Why:** hero, 404, empty state, section header. All later scenes are content for it.
- **Data:** children with `data-depth`; `speed` in CSS px/s for depth 1.
- **Build:** each layer is a tile of period P repeated twice, `translateX(-(t * speed / depth) mod P)`, one rAF, transforms only, seeded content, unrelated periods so the whole rarely repeats. Proposed depths: sky static, far 16, middle 5, street 1.6, road 1. Screen speed falling as 1/distance is pinhole geometry (inference, not from a source). Farther layers get paler by `color-mix` toward `--bg` and coarser line spacing, not blur. Text twin: `aria-label` naming the scene.
- **Motion:** near speed 60 px/s by default, far layer then under 4 px/s. Pauses per the contract. Page scroll does not drive it by default.
- **Slop risk:** video-game parallax, sunset gradients, foreground props whipping past text. No layer nearer than the subject by default.

### 7. street-front (scenes)
- **Does:** a seeded row of engraved building elevations, to scale, as a diorama layer or a still divider.
- **Seen:** Ogilby and Tokaido draw structures in elevation beside the route.
- **Why:** footers, about pages, and as data: one building per project, storeys = releases.
- **Data:** `seed`, or a list of `{name, floors, width, href}`.
- **Build:** pure geometry function (testable in node) emitting SVG paths; hatched shaded face, varied bays, roofs and doors; 3 m storey as the drawing unit (assumption to verify in structures research). Data mode: buildings are links with visible names, twin is a table. Stroke tokens only.
- **Motion:** none of its own.
- **Slop risk:** evenly spaced windows (the zipper failure in `models.md`), lit-window glow.

### 8. ride-by (scenes)
- **Does:** a preset: a cyclist in profile rides a street; pressing rings the bell or looks over a shoulder.
- **Seen:** Firewatch composition; [cadence](https://en.wikipedia.org/wiki/Cadence_(cycling)): recreational riders typically turn 60 to 80 rpm.
- **Why:** the requested scene, a friendly portfolio or 404 hero.
- **Build:** `diorama` + `street-front` + bicycle from `machines`. 70 rpm. Ground speed = cadence x gear ratio x wheel circumference, scaled by the drawn wheel so it never skates; cite gear and wheel size in the machines research. Reduced motion: cranks near horizontal, mid-stride.
- **Motion:** street passes at the computed speed; the rider bobs at most 1 to 2 px.
- **Slop risk:** cute rider, bouncing loop. Needs a convincing 3D leg cycle or should not ship.

### 9. night-town (scenes)
- **Does:** roofs and a church tower under stars; a craft drifts over and pauses above one roof.
- **Seen:** Firewatch silhouettes; Space Elevator's objects at heights.
- **Why:** the UFO request; quiet backdrop for dark themes, and an empty state ("nothing detected").
- **Build:** still layers, seeded stars that do not twinkle, craft on `route-follow` with a path of 20 s or more, hover bob about 0.3 Hz. In light themes it is a day sky in line, not a forced black box.
- **Slop risk:** tractor-beam glow, gradient sky, gimmick. Lowest value of the scenes.

### 10. relief-ground (materials)
- **Does:** hachures or lit (Tanaka) contours from a height grid, as a still ground under strip-map or road-atlas.
- **Seen:** hachure and terrain pages above.
- **Why:** gives a route a place without tiles. `field-contour` draws plain lines only.
- **Data:** the same `elevation` grid as `field-contour`, or a seed labelled as invented.
- **Build:** reuse its grid and marching squares; SVG or one 2D canvas; strokes down the gradient, density by slope, none on flats, light from upper left. A `calm` path along the route where strokes thin out. No motion. Twin: the max and min in words.
- **Slop risk:** texture noise behind labels; contour wallpaper with no terrain.

### 11. hill-road (scenes)
- **Does:** a side-view road rising and falling over hills, a car following the road's slope; heights can come from a series.
- **Seen:** Firewatch layering; the elevation problem in `maps-wayfinding.md` #6.
- **Why:** the requested car scene, and a literal "uphill quarter" for reports.
- **Build:** `diorama` with a road layer from the series; car pitch from the slope under both wheels, wheel rotation = distance / radius. Print the vertical exaggeration when data-driven. Values need `elevation-profile` or a table beside it.
- **Slop risk:** bouncing toy car; decoration posing as a chart.

### 12. ascent (layouts)
- **Does:** a tall scale the reader scrolls, with the vehicle fixed at the side, a counter, and entries at their true values.
- **Seen:** Space Elevator.
- **Why:** timelines, depth or altitude explainers, a changelog with real time gaps.
- **Data:** `<ol>` of entries with `data-at`.
- **Build:** positioned list in normal document flow, `position: sticky` marker and `<output>` counter. Native scroll and keyboard, no scroll hijacking. Under reduced motion nothing changes except counter easing.
- **Slop risk:** long empty scroll; compress gaps only with a marked break.

## Refinements to existing pieces

Demos opened from the local server, paper theme, 1480 wide: line-diagram, draw-in, field-contour, scale-bar. Source read for draw-in.

1. **line-diagram:** the current stop is binary, so work between two stops looks like arrival. Add `data-progress="0.4"` on the current segment: partial accent line and a mark, with "40% of the way to eu-west" in text. Source: geOps places vehicles between stations.
2. **draw-in:** plays once on a clock; it cannot show a route drawn to today. Add `progress="0..1"` that holds the drawing at that point of its existing schedule. Source: Mapbox `line-progress` reveal.
3. **field-contour:** all major lines look alike and give no up or down. Optional `light` attribute for Tanaka-style weighting from the upper left in data mode. Source: terrain cartography page.
4. **scale-bar:** shows one length in two segments. Optional numbered subdivisions (`ticks="4"`) for long bars under routes. Source: Ogilby's numbered miles and furlongs.

## Pages opened

Rendered in Chrome:

- https://commons.wikimedia.org/w/index.php?search=Ogilby+Britannia+road+from+London+strip+map&title=Special:MediaSearch&type=image
- https://commons.wikimedia.org/wiki/File:John_Ogilby_-_The_Road_from_London_to_the_City_of_Bristol_(1675).jpg
- https://commons.wikimedia.org/w/index.php?search=T%C5%8Dkaid%C5%8D+bunken+ezu&title=Special%3AMediaSearch&type=image
- https://en.wikipedia.org/wiki/Britannia_(atlas) (text extraction)
- https://www.firewatchgame.com/
- https://neal.fun/space-elevator/
- https://mapbox.com/blog/building-cinematic-route-animations-with-mapboxgl
- https://en.wikipedia.org/wiki/Hachure_map
- https://en.wikipedia.org/wiki/Terrain_cartography
- https://en.wikipedia.org/wiki/Tube_map
- https://en.wikipedia.org/wiki/Parallax_scrolling (text extraction)
- https://en.wikipedia.org/wiki/Cadence_(cycling)
- https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics#Leaning
- https://pomax.github.io/bezierinfo/#tracing
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/offset-path
- https://developer.mozilla.org/en-US/docs/Web/API/SVGGeometryElement/getPointAtLength (text extraction)
- https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- https://mobility.portal.geops.io/
- https://www.usgs.gov/media/images/us-topo-map-symbol-guide-page-1-structures-transportation-hydrography
- https://github.com/orgs/github/projects/4247
- https://roadmap.sh/frontend (cookies rejected)

Failed: https://www.travic.app/ (certificate name error; not bypassed). No Michelin road map and no Swiss relief sheet was viewed, so nothing here rests on them. No motion was recorded frame by frame.

Injection attempts: none seen.
