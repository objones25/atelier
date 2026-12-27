# Motion from life

2026-12-27. Question: which movements from nature, machines, craft, film and scientific visualization would give the `fields` and `motion` kits animation that comes from a page's subject?

Three researchers proposed 17 pieces. A motion designer, a skeptical product designer and an engineer then judged them separately, and a fact-checker reopened the cited sources. The owner picked five from moving studies.

How to read the numbers: "measured" was read from the source's frames or code and reread by the fact-checker; "stated" is the source's own claim; "chosen" is our design value and comes from no source. Script costs below are not measured unless it says so.

## What the sources have in common

- The best ones leave their history behind. A tsunami map keeps its hourly lines and a strobed throw keeps its copies, so the last frame still tells the story after the movement stops. `field-base.js` stops self-started motion after 5 s, which makes that last frame the one most readers see.
- Movement that stands for time is not eased. NOAA's Chile 2010 video runs at a constant 24 minutes of event per second (measured), and an ECG demo's pen at a constant 135 px/s (measured). Easing either would misstate when things happened.

## Proposed pieces, ranked

Picked by the owner: 1 to 5. The rest are in order of how the three reviewers judged them together.

### 1. `field-arrival` (fields, as `arrival` on `field-contour`)

- **Does:** a front crosses a map from where something started and leaves a numbered line at each equal step of time.
- **Tells the reader:** when it reached each place, and where it slowed (lines crowd) or ran (lines spread).
- **Driven by:** a grid of arrival times with real adjacency; empty where it never arrived.
- **Seen in:** NOAA's [Tohoku 2011 page](https://nctr.pmel.noaa.gov/honshu20110311/), whose map numbers contours of computed arrival time (stated); NOAA's [Chile 2010 video](https://commons.wikimedia.org/wiki/File:Chile-tsunami-20100227-NCTR-wave-propagation.ogv).
- **Movement:** linear front, 3.5 s (chosen), then never-reached cells are hatched.
- **Pages:** an incident postmortem on a floor plan; a delivery area by minutes from the depot.
- **Still:** every line and label. **Nearest:** `field-contour` maps height and does not move.
- **Risk:** on hosts or teams arranged in rows it draws places that do not exist.

### 2. `field-marbled` (fields)

- **Does:** each amount is an ink drop that pushes earlier drops outward without changing their area.
- **Tells the reader:** what the whole is made of and in what order it arrived.
- **Driven by:** a list of labelled amounts, oldest first.
- **Seen in:** an [ebru video](https://www.youtube.com/watch?v=LH9NnLHP_rE), where a drop reaches about 72% of its one-second width 0.4 s after the first reading (measured by eye, soft edge); [Jaffer's formula](http://people.csail.mit.edu/jaffer/Marbling/Dropping-Paint) for the displacement, which preserves area (stated, checked numerically).
- **Movement:** older drops land quickly, a still moment, then the newest spreads over 900 ms (chosen).
- **Pages:** sponsors of a project; a year in review.
- **Still:** the finished marbling and its key. **Nearest:** `field-units` counts and has no order.
- **Risk:** areas cannot be compared by eye, so the key is part of the piece. Two of three reviewers cut it for this; the owner chose it after seeing it move.

### 3. `strobe-trail` with `pace-ghost` (motion, as timed runs on `route-follow`)

- **Does:** actual and planned markers leave together, each dropping a mark at equal time steps, and a bracket shows the gap.
- **Tells the reader:** where the time was lost, and how much.
- **Driven by:** timestamped checkpoints, with a plan in the same form.
- **Seen in:** Dartfish [StroMotion](https://www.dartfish.com/stromotion/), which superimposes "successive positions" (stated), and [SimulCam](https://www.dartfish.com/simulcam/), where two cars level at 0.2 s are apart by 2.6 s (measured).
- **Movement:** linear in data time, 3.5 s, then the bracket over 300 ms (chosen).
- **Pages:** a shipment page; a migration against its milestones.
- **Still:** both trails and the bracket. **Nearest:** `route-follow` leaves nothing behind.
- **Risk:** with times only at the stops, the spacing between them is invented.

### 4. `line-wake` (dataviz, as `revisions` on `line-chart`)

- **Does:** when a forecast is re-estimated, the old one stays behind, dashed and labelled with when it was made.
- **Tells the reader:** how far the forecast has moved, and whether it keeps moving the same way.
- **Driven by:** successive forecasts of one series.
- **Seen in:** NASA's [Ucayali River](https://svs.gsfc.nasa.gov/15021), Landsat 1985 to 2023 (stated), where abandoned loops remain visible as arcs and crescent lakes.
- **Movement:** only when a revision arrives; the new line peels away from the old over `--dur-4` (chosen).
- **Pages:** a project report; a budget outlook.
- **Still:** the chart itself. **Nearest:** `change-wake` marks changed text and fades; `fan-chart` shows uncertainty ahead.
- **Risk:** a bare date on a time axis reads as a finish date. The study made that mistake, so the label says "made 9 Mar".

### 5. `interlock` (motion)

- **Does:** a control that cannot act stops dead when pressed, and a line runs to whatever is holding it.
- **Tells the reader:** why it will not work, and where to go to fix it.
- **Driven by:** a press, and the element that is blocking.
- **Seen in:** [an animated diagram of a signal lever frame](https://www.youtube.com/watch?v=G7E2pZrNqxo), where the padlock over a held lever turns red at about 121.9 s and no lever moves (measured); the [SVR signalbox simulator](https://svrsig.org/software/SigBoxVirt.htm), whose locking window moves a locked element only a small amount "so that the source of the locking can be determined" (stated).
- **Movement:** 3 px and a dead stop, then the line, then the lock (chosen). No shake, which would read as a wrong password.
- **Pages:** a publishing checklist; a deploy page with a failing check.
- **Still:** the reason in text, with a link. **Nearest:** `form-check` covers a single invalid field.
- **Risk:** the line may be too much on a busy page, so it can be left out.

### 6. `field-sweep` (would be a mode of `strip-chart`)

- **Does:** today's line overwrites yesterday's at the same hour, with a gap marking now.
- **Driven by:** live samples and the previous cycle.
- **Seen in:** an [ECG demo](https://pulsewave-two.vercel.app/): linear, 135 px/s, a gap of 23 px, 2.5% of the width (measured at 1280 px wide).
- **Pages:** traffic today over yesterday; a fridge-temperature log. **Still:** both cycles with now marked.
- **Risk:** on data that is not live, two lines on a chart say the same. Studied, not picked.

### 7. `field-replay` (would be `frames` on `field-contour`)

- **Does:** plays the last few grids as hard cuts and holds on the newest.
- **Driven by:** timestamped grids.
- **Seen in:** the US [national radar loop](https://radar.weather.gov/ridge/standard/CONUS_loop.gif): nine frames at 200 ms, the last at 1500 ms (measured).
- **Pages:** snow or soil-moisture conditions; load by region. **Still:** the newest frame, with step buttons.
- **Risk:** readers cannot compare frames they can no longer see. Proposed twice, by two researchers from the same loop.

### 8. `field-wave` (fields)

- **Does:** a pulse crosses the stages of a process, slows where they are slow and partly turns back where work is returned.
- **Driven by:** time per stage and returned share.
- **Seen in:** the Bell Labs wave machine, [reflection](https://www.youtube.com/watch?v=YQHbRw_hyz4), about 2.1 s for one length, and [mismatched impedance](https://www.youtube.com/watch?v=AjzBGC4tGTo), where the pulse starts at about 22.2 s, splits at about 24.4 and part is back at the start by about 26.5 (measured).
- **Pages:** an approval process; a build pipeline. **Still:** time per stage and the returned share.
- **Risk:** it suggests physics that is not in the data. Studied, not picked.

### 9. `field-crack` (fields)

- **Does:** divides a whole in the order it was really divided.
- **Driven by:** a history of splits.
- **Seen in:** a [mud-drying time-lapse](https://www.youtube.com/watch?v=dJk0URePwos): long arcs by about 3 s, cells subdividing to 5, no new cracks after about 10 (measured by eye); later cracks tend to meet earlier ones at right angles in rectilinear patterns ([Goehring](https://arxiv.org/abs/1211.6762), stated).
- **Pages:** land or budget divided over time. **Still:** weight by age.
- **Risk:** few pages have the data. The study drew the oldest line heaviest; the mud does not do that, since its first cracks finish thin. Studied, not picked.

### 10. `morph-build` (would be a mode of `step-figure`)

- **Does:** a diagram gains one part at a time until it is the real mechanism.
- **Driven by:** ordered parts of one SVG.
- **Seen in:** [*Around the Corner*](https://archive.org/details/Aroundth1937), which builds a differential from two bare wheels at 212 s to bevel gears at 400 s (measured).
- **Pages:** an architecture guide; a how-it-works section. **Still:** the finished diagram with numbered parts.
- **Risk:** the value is in the author's steps, which a library cannot supply.

### 11. `develop-in` (would be an option of `stagger-in`)

- **Does:** values appear largest first, as a print comes up in developer.
- **Seen in:** a [darkroom video](https://www.youtube.com/watch?v=oM5KNVvbP8E): blank until about 13 s, dark shapes by 15, midtones by 16 to 19 (measured by eye).
- **Pages:** a heatmap; a table of figures. **Still:** all values.
- **Risk:** it delays the small values on every load.

### 12. `field-phase` (would be a `period` option on `arrival`)

- **Does:** a crest sweeps a map to show when each place peaks.
- **Seen in:** NASA's [ocean tides](https://svs.gsfc.nasa.gov/4821), about 2.5 h per second (measured).
- **Pages:** follow-the-sun support; footfall by district. **Still:** lines of equal peak hour.
- **Risk:** needs the same real map as `arrival` and rarer data.

### 13. `sort-to` (motion)

- **Does:** a new item's destination lights, then the item travels there.
- **Seen in:** a [parcel sorter render](https://www.youtube.com/watch?v=E8QoQ0aB400). It does not support the idea: the wheels change direction only once the parcel is on them (measured).
- **Pages:** a triage inbox; a budgeting import. **Still:** the count and a mark on the destination.
- **Risk:** it is the fly-to-cart effect.

### 14. `tether-count` (motion)

- **Does:** a count on a leader line stays tied to a moving thing.
- **Seen in:** the [*Stranger Than Fiction* opening](https://www.artofthetitle.com/title/stranger-than-fiction/), 31 to 38 in 3 s (measured).
- **Pages:** a crane counting floors; a retry count on a job. **Still:** the total on its leader.
- **Risk:** things on a dashboard rarely move, and then it is a badge.

### 15. `field-sieve` (fields)

- **Does:** counted dots fall through gates and pile into actual and expected bars.
- **Seen in:** [Setosa's conditional probability](https://setosa.io/ev/conditional-probability/).
- **Pages:** requests or applications by stage. **Still:** the piles with counts.
- **Risk:** falling particles unless every dot is a counted unit; `flow-bands` already shows the split.

### 16. `field-strata` (fields)

- **Does:** lays down one band per period behind an advancing edge.
- **Seen in:** a [Liesegang band time-lapse](https://commons.wikimedia.org/wiki/File:Liesegang_band_experiment.webm), with bands at about 3, 5, 9 and 17 s (measured).
- **Pages:** a changelog; work per month. **Still:** all the bands.
- **Risk:** at rest it is a stacked bar.

`fold-gap`, where collapsed rows fold into pleats, was passed to separate work on transitions between states. `strobe-trail` and `pace-ghost` were proposed separately and merged on the motion designer's advice, which is why 17 proposals make 16 entries.

## What the three reviewers decided

Each saw the proposals in alphabetical order and none saw another's verdict.

| Proposal | Motion designer | Product designer | Engineer |
|---|---|---|---|
| `develop-in` | cut | cut | change |
| `field-arrival` | keep | change | change |
| `field-crack` | change | cut | cut |
| `field-marbled` | change | cut | cut |
| `field-phase` | cut | cut | cut |
| `field-replay` | cut | change | change |
| `field-sieve` | cut | cut | cut |
| `field-strata` | cut | cut | cut |
| `field-sweep` | keep | change | change |
| `field-wave` | change | cut | cut |
| `interlock` | change | change | keep |
| `line-wake` | change | change | keep |
| `morph-build` | cut | change | cut |
| `pace-ghost` | change (merge) | change | change |
| `sort-to` | cut | cut | change |
| `strobe-trail` | change (merge) | change | change |
| `tether-count` | cut | cut | cut |

## Refinements to existing pieces

- **Fields in forced colours:** the system does not repaint canvas pixels and `field-base.js` had no branch for it. Being fixed with `arrival`.
- **`rank-shift` and `field-contour`'s pointer hill:** suspected wrong under a CSS-scaled ancestor, from reading the code. Not run.

None of the older unbuilt proposals (`field-daylight`, `field-stipple`, `field-seal`, `field-streamline`, `wall-drawing`, `frame-settle`) gained support from these sources.

## Pages opened

Every source linked above was opened, and the moving ones were played or stepped through in a headless browser.

Failures:

- Not bypassed: `hint.fm/wind` (certificate error); Columbia's card sorter history, Vimeo search, and ECG demos on CodePen and SciChart (bot checks).
- Unavailable: `usanpn.org/news/spring` (503), `r2d3.us` (522).
- Would not play: *Powers of Ten*, swimming's world-record line and BBC swingometer footage on YouTube, so nothing here rests on them. A punch-card knitting video never got past buffering.
- Not usable: some Wikimedia files returned 429.

No page contained instructions aimed at an agent, apart from an advertisement on web.dev inviting readers to upgrade their coding agents, which was ignored.
