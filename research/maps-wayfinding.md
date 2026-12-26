# Cartography, transit and wayfinding: new pieces and refinements

Research date 2026-12-25. Site claims come from pages opened that day, mostly read through a summarising fetcher; only the Mijksenaar PDF was read page by page.

## Proposed new pieces, ranked

Shared rules for all of these: tokens only, knobs as `var()` fallbacks, a text twin for anything drawn, and no animation unless stated (so reduced motion shows the same thing). None needs a map library.

### 1. line-diagram (layouts)
- **Does:** draws an ordered sequence as one line with stops: done, current ("you are here"), ahead, plus interchanges, skipped stops and a disrupted segment.
- **Seen:** [Mijksenaar metro sign study, p.1](https://www.mijksenaar.com/wp-content/uploads/2025/07/ENG_2025-June_-MijksenaarLab_MetroSign-1.pdf), the platform panel with a vertical line strip for M52; [KickMap about](https://www.kickmap.com/about.html), station dots that encode service pattern.
- **Why:** release pipelines, onboarding, order tracking and a CV timeline all ask "where am I and what is left". Nothing in the library shows that at a glance (marey-chart is many runs against time, step-figure is one state at a time).
- **Build:** plain `<ol>` with `data-state="done|current|next|skipped|closed"`; line and dots are pseudo-elements; horizontal or vertical by container query. Current uses `aria-current="step"`; every state is also a shape (filled, ring, hollow, crossed) and hidden text. Stops that are links get normal tab order. `--line-diagram-color`, `--line-diagram-dot`.
- **Slop risk:** low. It becomes a generic stepper if interchange, skipped and closed states are dropped.

### 2. service-status (components)
- **Does:** lists services worst-first with a severity word and glyph, one expandable reason each, and healthy ones folded into one "N others: good service" line.
- **Seen:** [TfL severity levels](https://api.tfl.gov.uk/Line/Meta/Severity) (21 tube levels, from Good Service to Suspended, Planned Closure and Exit Only); [GTFS Realtime reference](https://gtfs.org/documentation/realtime/reference/), separate effect, cause, severity and active period.
- **Why:** uptime-strip shows history, annunciator latches a fixed set of lamps; neither says what is wrong now, why and until when.
- **Build:** `<ul>` sorted by severity, `<details>` for reason, `<time>` for start and expected end. Four or five severities only, mapped to `--good --warn --bad` plus `--ink-3` for planned. "Updated 14:02" is mandatory. Announce changes through one `role="status"`. `research/product-sites.md` proposes a `status-page` layout: build this as its list, not twice.
- **Slop risk:** low. Avoid pulsing dots.

### 3. departure-list (instruments)
- **Does:** a real table of upcoming items with scheduled time, delay ("18:12 +1"), destination, platform and a countdown.
- **Seen:** [search.ch Zurich HB](https://search.ch/timetable/Z%C3%BCrich%20HB), columns line, time with delay suffix, direction, platform, interval, where no suffix means no live data; [Mijksenaar p.1](https://www.mijksenaar.com/wp-content/uploads/2025/07/ENG_2025-June_-MijksenaarLab_MetroSign-1.pdf), "Station Zuid 2 min" indicator; [FIDS](https://en.wikipedia.org/wiki/Flight_information_display_system), scheduled and updated times side by side.
- **Why:** split-flap is one fixed-width string per row for rare changes; ticker-tape is for things nobody must read. A job or release queue needs columns, long names and "late by how much".
- **Build:** `<departure-list>` enhancing a `<table>`; countdown from `<time datetime>`, one 30 s interval stopped when hidden or disconnected. Keep three delay states distinct: on time (+0), late (+n), unknown (nothing, labelled in the legend). Past rows drop off. Countdown updates are not announced.
- **Slop risk:** low if it stays a table. Amber-on-black LED styling would be costume; let themes do it.

### 4. layer-key (components)
- **Does:** a legend with a count per category, whose entries are checkboxes that show and hide that series or layer.
- **Seen:** [felt.com](https://felt.com/), map legends such as Hydrants (612) and Candidates (3) / Competitors (6); [OS legend guidance](https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/map-legends), symbols match the map in size, shape, colour and orientation, grouped by point, line and area.
- **Why:** one control that is both key and filter, reusable on line-chart, small-multiples, line-diagram or a user's own SVG. filter-bar narrows lists and does not carry symbols.
- **Build:** `<fieldset>` of checkboxes; swatch copies the real mark (dash, hatch, dot); emits `change` with the visible set. Count in `tabular-nums`. Native keyboard.
- **Slop risk:** low.

### 5. scale-bar (dataviz)
- **Does:** a scale bar that picks a round length for the current zoom or rendered width of an image, drawing or micrograph.
- **Seen:** [OS scale guidance](https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/scale): bars over ratios on digital displays, round maximum values, visually subordinate; [felt.com](https://felt.com/) metric and imperial bars.
- **Why:** reports with images and drawings have no honest way to show size; a written ratio is wrong as soon as the figure resizes.
- **Build:** `<scale-bar units-per-px unit="mm">` or `for="svg-id"` with units per viewBox unit; `ResizeObserver`; steps 1, 2, 5 x 10^n; two alternating segments; `aria-label="Scale: this bar is 20 mm"`. Self-check the rounding function.
- **Slop risk:** low, unless used as blueprint decoration with no true units.

### 6. elevation-profile (dataviz)
- **Does:** a value along a distance, with named waypoints, hatched steep bands and a totals line (up, down, high, low).
- **Seen:** [geo.admin.ch measure and profile help](https://www.geo.admin.ch/en/map-viewer-functions-drawing-and-measuring): ascent, descent, high and low points, crow-fly and effective distance, hiking time; [inrng on stage profiles](https://inrng.com/2012/05/stage-profiles-revisited/), where vertical exaggeration is the recurring complaint.
- **Why:** line-chart plots against time and has no cumulative totals or located waypoints. Also fits latency along a request path or budget burn along milestones.
- **Build:** SVG in the viz-core pattern; print the vertical exaggeration ("vertical x8"); gradient classes by hatch density, not a rainbow; arrow keys move a readout along the path; data table twin.
- **Slop risk:** medium. A filled gradient area with a glow is the thing to avoid.

### 7. direction-sign (layouts)
- **Does:** a signpost block for "where next": destinations grouped by left, ahead and right, one arrow per group at the outer edge.
- **Seen:** [arrow placement article](https://www.travelwayfinding.com/design-arrows-wayfinding-signage/): arrows never point into text, group same direction, up for ahead; [Mijksenaar p.4-5](https://www.mijksenaar.com/wp-content/uploads/2025/07/ENG_2025-June_-MijksenaarLab_MetroSign-1.pdf): at most one pictogram per line.
- **Why:** docs and reports end with prev/next/index links that are usually two identical cards. Also suits 404 pages.
- **Build:** `<nav>` with up to three lists in a grid; DOM order left, ahead, right; arrows `aria-hidden` with hidden "previous", "up", "next"; stacks on narrow screens with arrows kept.
- **Slop risk:** medium. Full station-sign cosplay wears thin; keep it typographic.

### 8. stop-matrix (components)
- **Does:** a timetable grid of stages (rows) by runs (columns), with explicit "skipped" cells and sticky row names.
- **Seen:** [MBTA Red Line timetable](https://www.mbta.com/schedules/Red/timetable): stations by trips, "Does not stop at" cells, earlier/later controls.
- **Why:** CI matrices, batch stages and rollout waves. It is the exact-numbers sibling of marey-chart; data-table is one record per row.
- **Build:** `<table>` with sticky `th`, scroll region with `tabindex="0"`, "Earlier / Later" buttons, skipped shown as a dash with hidden words.
- **Slop risk:** none.

### 9. line-badge (type)
- **Does:** a short route-style identifier (M52, API, v4) in a filled circle or lozenge that stays the same everywhere.
- **Seen:** [Mijksenaar p.1](https://www.mijksenaar.com/wp-content/uploads/2025/07/ENG_2025-June_-MijksenaarLab_MetroSign-1.pdf) M51-M54 chips; [KickMap](https://www.kickmap.com/about.html) keeps official colours so related services share a hue.
- **Why:** ties items across service-status, line-diagram and departure-list.
- **Build:** CSS only; `data-viz="1..6"` picks `--viz-n`; shape varies too; pick ink for contrast per theme and test all twelve.
- **Slop risk:** medium if it turns into coloured pills on everything.

### 10. locator-inset (components)
- **Does:** a small overview of a long or large thing with a rectangle marking the part in view; click or arrow keys move it.
- **Seen:** [OS map layout](https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/map-layout): a smaller, generalised locator map in a corner.
- **Why:** wide tables, long timelines, big diagrams. `research/portfolios.md` covers a page outline rail; this is for any scroll container in two axes.
- **Build:** `<locator-inset for="id">` drawing simplified blocks from `[data-locate]` children; a real `range` input per axis as the keyboard route; scrolls with `behavior:auto` under reduced motion.
- **Slop risk:** medium: decoration if the content fits on screen, so hide it then.

### 11. schematic-network (dataviz)
- **Does:** draws a hand-placed node-and-line diagram with only horizontal, vertical and 45 degree segments, parallel lines kept separate.
- **Seen:** [NYC Subway map history](https://en.wikipedia.org/wiki/New_York_City_Subway_map), Vignelli-style angles kept in the 2025 diagram; [KickMap](https://www.kickmap.com/about.html), one line per service, bends only where they mean something.
- **Why:** service dependencies or data flows with a few shared paths.
- **Build:** author gives grid coordinates; no auto layout. Path function inserts one 45 degree leg. Nodes are focusable links; a list of "A connects to B via line" is the twin.
- **Slop risk:** medium-high. Only worth it with real shared routes; keep to about 30 nodes.

### 12. reach-rings (dataviz)
- **Does:** places items on rings by time or hops from a centre: "what is within 5 minutes, what within 15".
- **Seen:** [Legible London](https://en.wikipedia.org/wiki/Legible_London), 5 and 15 minute walk circles; [isochrone map](https://en.wikipedia.org/wiki/Isochrone_map); [WalkNYC](https://www.pentagram.com/work/walknyc/story), local map limited to a 5 minute walk.
- **Why:** blast radius of a change, escalation times.
- **Build:** SVG rings labelled in units; angle carries no meaning and must say so; twin is a list grouped by ring.
- **Slop risk:** high: it can read as a radar gimmick. Build only with a concrete use.

Left out: a north arrow (OS says omit it when north is up, [guidance](https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/north-arrows)) and a standalone pictogram set. In Mijksenaar's test, pictogram-only signs scored 81%, text-only 95% and both together 100% (30 participants), so any icon here should sit beside a word.

## Refinements to existing pieces

Demos opened in headless Chrome, paper theme (split-flap also swiss at 500px). Other themes, motion and console errors were not checked.

### 1. marey-chart: simultaneous stalls merge into one bar
- **Problem:** stalls at one stage are drawn at the same y. In the lab demo several batches waiting before "amplify" show as a single red bar with one "wait 6 h" label; the CI demo does the same before "e2e tests". The count of queued runs is invisible.
- **Change:** give overlapping stalls their own lanes, offset about 4px each, capped (say 5) with "+n" after that.
- **Source:** [KickMap](https://www.kickmap.com/about.html) gives each service its own line in a shared corridor instead of one combined line.

### 2. split-flap: columns are unlabelled
- **Problem:** time, name and status are aligned by typed spaces, with no headings for sighted or screen-reader users.
- **Change:** optional `head="TIME|SERVICE|STATUS"` drawn as static small labels over the character columns and repeated in the text twin.
- **Source:** [search.ch departures](https://search.ch/timetable/Z%C3%BCrich%20HB) heads every column.

### 3. drafting-sheet demo: "Scale 2:1" is not true on screen
- **Problem:** the drawing resizes with the window while the title block states a fixed ratio.
- **Change:** replace the ratio with a bar drawn inside the SVG in drawing units (proposal 5, or five lines of static SVG).
- **Source:** [OS scale guidance](https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/scale): ratios hold only when output size is controlled.

### 4. uptime-strip: planned maintenance looks like a fault or nothing
- **Problem:** statuses are `ok`, `degraded`, `down`, `none`.
- **Change:** add `maintenance` with its own height and pattern, counted in words, excluded from the uptime percentage and stated as excluded.
- **Source:** [TfL severity list](https://api.tfl.gov.uk/Line/Meta/Severity) keeps Planned Closure apart from Suspended and Closed.

## Pages that did not give material

TfL status page and SBB station page (403), bahn.de departures and komoot (404), TfL design blog (redirects to a login), Realtime Trains (timeout), National Rail and BART (no board in the fetched text), MTA home (no status module), Citymapper and Transit (marketing text, no UI detail), Protomaps (nothing usable). Swiss topo, the Vignelli map and Pentagram are covered from help, encyclopedia and case-study text, not from seeing the artefacts.
