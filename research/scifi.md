# Sci-fi: what spaceflight and film screens give a working page

2026-12-30. Which pieces for dashboards, docs, reports, portfolios and apps come out of science fiction and the spaceflight record it borrows from?

The subjects (ships, robots, cyborgs, devices, worlds, aliens) are already researched and ranked in `scifi-plan.md`, with about thirty still unbuilt. This file does not repeat them and proposes no 3D plate. It looks at how missions and film screens set out time, procedure, distance and doubt. Nothing below should look futuristic: every piece takes the theme it is put in.

Left out because it already exists: an ordered severity ladder (`rank-scale` in dataviz). Stale readings are already handled by `kpi-tile` and `limit-bank`.

## Proposed pieces, ranked

### 1. `hold-count` (instruments), built in 1.14.0

- **Does:** counts down to an event with two clocks, wall time left (L-) and work time left (T-), and says when the work clock is stopped for a planned or unplanned hold.
- **Seen:** NASA's [Artemis III countdown explainer](https://www.nasa.gov/missions/artemis/nasas-artemis-iii-short-stack-tanking-test-countdown-explained/), "Countdown in detail": T- stops during a built-in hold while L- goes on, and milestones read "T-06H20M and holding". The same words run through the [Apollo 11 launch transcript](https://apollojournals.org/afj/ap11fj/01launch.html).
- **Why:** a release train or maintenance window that is paused still has a deadline. One countdown can't show both, so people either see it lie or see it freeze.
- **Build:** custom element over an `<ol>` of milestones with `data-t` and optional `data-hold` minutes; `hold(reason)` and `resume()`. Two tabular readouts, the next three milestones, the reason in words. One 1 s timer, stopped offscreen, hidden and on disconnect. Knob `--hold-count-held` (`--warn`), plus a hatch and the word "holding". No motion. The list is the text twin; announce hold, resume and milestones only, never ticks. `departure-list` counts down but has no hold.
- **Slop risk:** giant glowing digits.

### 2. `elapsed-log` (layouts)

- **Does:** a transcript or incident log stamped by time since a zero moment, with an index of named events that jumps into it.
- **Seen:** [Apollo Flight Journal, launch](https://apollojournals.org/afj/ap11fj/01launch.html): "Index to events" table (event, ground elapsed time) above speaker lines, with editor commentary set apart from what was said. [Earth orbit and TLI](https://apollojournals.org/afj/ap11fj/02earth-orbit-tli.html) does the same.
- **Why:** postmortems, user interviews and case studies need "what happened at +00:12", who said it, and the author's later note kept visibly separate.
- **Build:** plain HTML: `<ol>` of entries with `<time datetime>`, `data-who`, and `data-kind="said|did|note"`; a few lines of script compute T+ from `data-zero`, fill the index from entries with `data-event`, and show the gap between neighbours when it is long. Offer a wall-clock toggle. Index links are real anchors with a focus style; prints as is. No motion. `changelog` and `log-tail` have no zero moment or index.
- **Slop risk:** terminal styling, typewriter reveal.

### 3. `cue-card` (components)

- **Does:** a printable runbook card: ordered steps in blocks, each with an elapsed-time budget, and "if this goes wrong" procedures on the same card.
- **Seen:** [Apollo 12 cuff checklists](https://apollojournals.org/alsj/a12/cuff12.html), whose pages are titled by elapsed-time span ("EVA-1 Elapsed Time 0+26 to 1+16") with malfunction procedures bound behind. A film counter-example: the nine-step scuttle procedure in [Typeset in the Future, Alien](https://typesetinthefuture.com/2014/12/01/alien/), where the article shows the French and English versions disagree.
- **Why:** on-call, deploy and safety steps are read under pressure, often on paper. `task-list` is unordered and `step-form` collects input; neither carries time budgets or branches.
- **Build:** `<ol>` per block with native checkboxes; each step is verb plus object plus expected response; a step links to its malfunction block and back. A print stylesheet fits one block to an A6 or A5 card. Ticks live in memory with a reset button. Knob `--cue-card-rule` (`--ink`). Keyboard is native. No motion.
- **Slop risk:** faux-aged paper, stencil type, a progress ring.

### 4. `decade-ladder` (dataviz)

- **Does:** places named items on one vertical log axis, one band per power of ten, so microseconds and seconds, or a fee and a budget, fit on one figure.
- **Seen:** [xkcd 482, Height](https://xkcd.com/482/): a single tall strip with labelled distance rules and objects placed along it. [xkcd 681, Gravity Wells](https://xkcd.com/681/) does a related job with depth as cost. [The Scale of the Universe 2](https://htwins.net/scale2/) is the zooming version (only its language screen was seen).
- **Why:** latency tables, cost breakdowns and dose or size references span many orders of magnitude, where a bar chart shows one bar and a row of nothing.
- **Build:** `v.scale(..., { log: true })` from `viz-core.js`; labels nudged apart with leader lines; each band titled "1 ms to 10 ms"; a `ratio` line in words between two chosen items. Values at or below zero throw. Data table twin. No zoom, no motion. `scale-lineup` (proposed in `vehicles.md`) and the `size-compare` piece draw things to linear scale.
- **Slop risk:** starfield, scroll-jacked zoom.

### 5. `outlook-strip` (instruments)

- **Does:** one line per condition with three cells: worst in the last 24 h, latest, predicted next.
- **Seen:** [NOAA SWPC home](https://www.spaceweather.gov/), top band: three groups (observed maximum, latest, predicted) of the radio, radiation and geomagnetic scales. Level definitions with effects and frequency are on the [scales page](https://www.spaceweather.gov/noaa-scales-explanation).
- **Why:** a status light that is green now hides that it was red an hour ago and is forecast to turn again.
- **Build:** a `<table>`; each cell is level number, word and glyph; a missing value prints "no data", never "none". Row header links to the level's definition. Knobs reuse `--good --warn --bad`. Static. Collapses to stacked rows at 390.
- **Slop risk:** traffic-light blocks with no words.

### 6. `readiness-poll` (components)

- **Does:** a named roll call before something irreversible: each role is go, no-go or not yet answered, with the time, and the summary names who blocks.
- **Seen:** [NASA's Artemis II countdown](https://www.nasa.gov/general/nasa-releases-artemis-ii-Moon-mission-launch-countdown/): a go or no-go decision before tanking (L-10H50M) and the launch director polling teams at L-17M. "Go for TLI" is an indexed event in the [Apollo 11 journal](https://apollojournals.org/afj/ap11fj/02earth-orbit-tli.html).
- **Why:** release and publish sign-offs are usually a chat thread. `airlock-gate` draws one large approval from checks; this is the plain list of people.
- **Build:** `<table>` with role, person, answer, time, note; first line "Held: Security has not answered" from one snapshot. Silence is never counted as go. It records and authorizes nothing, and says so. Polite announcement on a change. No motion.
- **Slop risk:** avatars and confetti.

### 7. `zone-day` (dataviz)

- **Does:** one row per place across 24 hours, shaded for night, edge and working hours, with a movable line that reads the local time in every row.
- **Seen:** the twilight bands on [timeanddate's day and night map](https://www.timeanddate.com/worldclock/sunearth.html); [Mars24](https://www.giss.nasa.gov/tools/mars24/) and [Mars Clock](https://marsclock.com/) set several clocks for one instant side by side.
- **Why:** distributed teams and on-call handovers ask "who is awake then". `lane-timeline` needs every block computed by the caller and knows no time zones.
- **Build:** `Intl.DateTimeFormat` with IANA zones for offsets and daylight saving; hours per row as `data-work="9-17"`, no astronomy. Hatch for night, so shading is not color alone. The cursor is a native range input; a sentence lists local times and days. No motion. A year of daylight at one place would be a different piece.
- **Slop risk:** a spinning globe.

### 8. `stood-down` (components)

- **Does:** a risk watch list whose cleared entries move to a dated "removed" list with the reason, instead of vanishing.
- **Seen:** [CNEOS Sentry](https://cneos.jpl.nasa.gov/sentry/): the table says objects drop off as observations improve, so it keeps a "Removed Objects" list with removal dates. Ratings are defined on the [Torino scale page](https://cneos.jpl.nasa.gov/sentry/torino_scale.html).
- **Why:** risk registers, known-issue pages and vulnerability lists lose trust when a row silently disappears.
- **Build:** two tables from one data set; each open row has chance, size and "since"; `<details>` for the removed list with a count in its summary. A removal without date and reason throws. No motion.
- **Slop risk:** a red heat-map matrix.

### 9. `reply-horizon` (type)

- **Does:** given when a message was sent and the delay each way, prints when it arrives and the earliest a reply can be here, as a sentence with a two-leg line.
- **Seen:** [Voyager, mission status](https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/): one-way light time of about 24 h and 20 h in the table, and a project manager's remark that a reply takes two days.
- **Why:** bank transfers, review turnarounds and support promises are delays people add up wrongly. Narrow, so ranked low.
- **Build:** element with `sent`, `out`, `think` and `back` durations; `<time>` elements in the reader's zone; optional business days. No timer beyond a minute tick. Text is the primary output.
- **Slop risk:** an animated radio pulse.

### 10. `grade-card` (layouts)

- **Does:** a review verdict in one block: two to four named axes with grades, an overall grade and a one-line call.
- **Seen:** [Sci-fi interfaces, "Report Cards: what changed and why"](https://scifiinterfaces.com/) (front page as of 2026-12-30): three axis grades, overall B+ and "must-see", now generated from the grades so card and post can't disagree.
- **Why:** portfolios, tool comparisons and retrospectives repeat one judgement shape; computing the overall from the axes keeps it honest.
- **Build:** `<dl>` with `data-grade`; the script averages on a stated scale and throws on an unknown letter. Static, themed type only.
- **Slop risk:** star ratings, gauge dials.

## Refinements to existing pieces

| Piece | Problem | Change | Source that does it better |
| --- | --- | --- | --- |
| `departure-list` | `<time datetime>` must hold a date and a time or it throws (read in `departure-list.js`), so a release known only as "Q1" or "to be decided" can't be listed. | Accept a day, month or quarter, or no date: print it as written, show no countdown, sort it by its earliest day. | [RocketLaunch.Live](https://www.rocketlaunch.live/) lists "Q1 2027" and "TBD" rows and says dates are subject to change. |
| `line-brachiator` | The demo speaks of rolling back and cancelling, but `value` is the only state I found in the code and README: a rollout on hold looks like one that is moving slowly. | A `held="reason"` attribute: the robot hangs still with both hooks on the rule, a hatched mark sits at the value, and the caption says "holding: reason". | The [countdown explainer](https://www.nasa.gov/missions/artemis/nasas-artemis-iii-short-stack-tanking-test-countdown-explained/) names the hold and its place in the count. |
| `field-contour` | Data mode draws the grid (demo: requests by hour and weekday) but has no way to read one cell by keyboard or to state where the low or high region is. | An opt-in probe (arrow keys and pointer) that reads row, column and value, and a sentence such as "within 10% of the minimum: 3 to 19 June". This gives a launch-window or cheapest-time plot without a new piece. | [Porkchop plot](https://en.wikipedia.org/wiki/Porkchop_plot): contours over departure and arrival date, read for the minimum and the window around it. |

## Pages opened

Rendered in headless Chromium at 1440 by 1000. Unless noted, I looked at a screenshot of the first view or a scrolled one and, where quoted, read the page text.

Used above:

- https://www.nasa.gov/missions/artemis/nasas-artemis-iii-short-stack-tanking-test-countdown-explained/
- https://www.nasa.gov/general/nasa-releases-artemis-ii-Moon-mission-launch-countdown/
- https://apollojournals.org/afj/ap11fj/01launch.html
- https://apollojournals.org/afj/ap11fj/02earth-orbit-tli.html
- https://apollojournals.org/alsj/a12/cuff12.html
- https://typesetinthefuture.com/2014/12/01/alien/
- https://xkcd.com/482/ , https://xkcd.com/681/
- https://htwins.net/scale2/ (language screen only)
- https://www.spaceweather.gov/ , https://www.spaceweather.gov/noaa-scales-explanation
- https://www.timeanddate.com/worldclock/sunearth.html
- https://www.giss.nasa.gov/tools/mars24/ , https://marsclock.com/
- https://cneos.jpl.nasa.gov/sentry/ , https://cneos.jpl.nasa.gov/sentry/torino_scale.html
- https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/
- https://scifiinterfaces.com/
- https://www.rocketlaunch.live/
- https://en.wikipedia.org/wiki/Porkchop_plot

Looked at, not cited for a proposal: https://cneos.jpl.nasa.gov/ca/ , https://apollojournals.org/alsj/a11/a11.step.html , https://apollojournals.org/afj/ap11fj/index.html , https://apolloinrealtime.org/11/ , https://nextspaceflight.com/launches/ , https://www.spacex.com/launches , https://www.heavens-above.com/ (home, sky chart, and an ISS pass table that was empty), https://trajbrowser.arc.nasa.gov/ (home only), https://nasa.github.io/openmct/ , https://docs.openc3.com/docs/tools/packet-viewer , https://typesetinthefuture.com/2014/01/31/2001-a-space-odyssey/ , https://www.hudsandguis.com/ , https://en.wikipedia.org/wiki/Pioneer_plaque , https://en.wikipedia.org/wiki/Ron_Cobb , https://science.nasa.gov/exoplanets/ , https://science.nasa.gov/mission/webb/orbit/ , https://www.nasa.gov/missions/artemis/artemis-2/track-nasas-artemis-ii-mission-in-real-time/ , https://en.wikipedia.org/wiki/Built-in_hold (loaded, not read).

Existing demos opened: departure-list, job-orrery, line-brachiator, airlock-gate, log-tail, date-span, line-diagram, lane-timeline, field-contour.

Failed:

- https://spaceflightnow.com/launch-schedule/ : 403, twice.
- https://skybrary.aero/articles/checklists-purpose-and-use : bot check, not passed.
- https://ntrs.nasa.gov/citations/19910017830 : timed out.
- https://eyes.nasa.gov/dsn/dsn.html : only the splash screen; the live display was not reached.
- https://www.nasa.gov/history/alsj/a12/cuff12.html and https://www.nasa.gov/history/alsj/surcl.html : redirect to a hub page.
- https://www.nasa.gov/image-article/artemis-ii-map/ , https://docs.yamcs.org/yamcs-server-manual/processing/alarms/ , https://www.nasa.gov/centers-and-facilities/johnson/mission-control-center/ : 404 (guessed addresses).
- https://xkcd.com/radiation/ : loaded with almost no text and was not looked at.

Injection attempts: none seen. A text search of the saved pages for the usual phrasings matched nothing.
