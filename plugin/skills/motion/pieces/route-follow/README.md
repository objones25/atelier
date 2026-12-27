# Route follow

Puts something on an SVG path at a given fraction of its length, or moves it along at constant speed, turned to the direction of travel. Use it for a delivery or a job with a known share done, or a slow ambient loop around a diagram. Do not use it to suggest movement where nothing changes, or to orbit dots around a logo. For drawing the lines of a diagram once, use `draw-in`.

With `run`, it replays where something was over time, against a plan if there is one: how far behind, where it stopped and for how long. Use it only when positions are logged along the way. Do not use it when timestamps exist only at the stops, because the spacing of the marks between them would be invented; nor for several movers (use `marey-chart`), nor on a straight track with only a start and end date, where a target tick says as much.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/route-follow/route-follow.js` and `route-follow.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="route-follow.css">
<route-follow progress="0.4" trail>
  <svg viewBox="0 0 200 80">
    <path data-route d="M10 60C60 0 120 100 190 30" fill="none" stroke="currentColor"/>
    <text data-at="0" data-place="Depot" x="4" y="76" fill="currentColor">Depot</text>
    <text data-at="1" data-place="Yard" x="170" y="20" fill="currentColor">Yard</text>
    <path data-subject d="M9 0L-7 -6V6Z" fill="currentColor"/>
  </svg>
</route-follow>
<script src="route-follow.js"></script>
```

`[data-route]` is the path. `[data-subject]` is what moves: draw it around 0,0 pointing right, in the same coordinates as the route (no transforms between them).

### A timed run against its plan

```html
<link rel="stylesheet" href="route-follow.css">
<route-follow time-unit="h" interval="6"
  run="[[0,0],[18,0.24],[30,0.36],[60,0.36],[84,0.7]]"
  plan="[[0,0],[18,0.24],[30,0.36],[36,0.36],[84,0.96]]">
  <svg viewBox="0 0 600 300">
    <path data-route d="M30 190C110 250 190 240 270 180S430 70 570 130" fill="none" stroke="currentColor"/>
    <path data-at="0" d="M30 208V232" stroke="currentColor"/>
    <path data-at="0.36" d="M238 236V262" stroke="currentColor"/>
    <path data-at="1" d="M568 146V176" stroke="currentColor"/>
    <text data-at="0" data-place="the port" x="12" y="252" fill="currentColor">Port</text>
    <text data-at="0.36" data-place="customs" x="238" y="284" text-anchor="middle" fill="currentColor">Customs</text>
    <text data-at="1" data-place="the warehouse" x="594" y="198" text-anchor="end" fill="currentColor">Warehouse</text>
  </svg>
</route-follow>
<script src="route-follow.js"></script>
```

- `run`: JSON `[[time, share of route], ...]`, the actual positions. 2 to 2000 checkpoints. Times are numbers (convert timestamps to, say, hours since the start) and strictly increase. Shares run from 0 to 1, start at 0 and never go back, and are read to 1e-9. The position between two checkpoints is taken as linear, so log often enough for that to be true.
- `plan`: optional, same form. Without it there is one run and no lateness.
- `interval`: required, the time between marks. Close marks mean slow. A stop is a bar along the lane, long while the marker sits on it. A finished one shrinks to a length that grows with the time held, no more than that share of the run (12 px at least, so many short stops can claim more); it is labelled with how long it was held; only each run's four longest are labelled, and the rest counted ("and 96 more stops"). A run that would need more than 100 marks takes a whole multiple of the interval, and the text twin says so. Hold bars are not capped: every stop draws one.
- `time-unit`: written after every time, for instance `h`, `min` or `d`.
- `now`: optional, defaults to the run's last time. A run whose last checkpoint is before `now` must already be at 1, since nothing is known after it. A plan may end short of 1: past its last checkpoint its marker rests there and leaves no more marks.
- Lateness compares `now` with the span during which the plan is where the run is: one moment while the plan moves, longer across a planned wait. Past the span the run is that much behind, short of it that much ahead, and inside it "on plan", so a planned wait counts as neither. Behind grows evenly while the run is held past the planned departure. A lead can step up as the run leaves a stop where the plan has yet to wait, because it has then gained that wait. Reaching the plan's last share counts as arriving, whether that is 1 or short of it: from then on lateness is the run's arrival there against the plan's. At share 0 everyone is on time until the plan leaves. Once the run is past the share where its plan ends (or the plan never leaves 0), lateness is unknown: `routeFollow.lateness` returns `null`, no bracket is drawn, and the text twin says where the plan ends. Invalid input still throws.
- Bad input throws a `RangeError`. `progress`, `duration`, `trail`, `bank` and `[data-subject]` do not go with `run`. The route is one unbroken shape (a path with several subpaths throws) inside an `<svg>` with a `viewBox`; transforms on or around it are followed. It is hidden: the piece draws the lanes, marks and markers beside it.
- Our design values: data time plays linearly over 3.5 s, then the gap is bracketed in 0.3 s. It plays once when seen and has a Replay button; `pause-button` makes that button pause while it plays, and `paused` works as usual.
- A label sits next to its mark, or farther off with a leader back to it. One with no free spot at all goes to the line under the drawing (a marker's name is left to the key there). Put `[data-at]` text near its point but clear of the lanes, with a short tick (give the tick the same `data-at`) if there is a gap. Lanes are offset copies of the route, 10 CSS px either side: they cross themselves on very tight turns, and two legs of a route closer than about 40 px interleave.
- Colours: `--route-follow-actual` (accent), `--route-follow-plan` (ink), `--route-follow-lane` (line-strong), `--route-follow-halo` (bg; set it to `--surface` on a card).
- `routeFollow.timeline({ run, plan, interval, now })`, `.lateness(run, plan, now)` (positive is behind), `.describeRun(timeline, places, unit)` and `.layoutRuns(table, timeline, { u, box, places, unit, measure })` work without the element.

## Knobs

- `progress` (0..1): data. Set the attribute or `el.progress`; the change eases over `--dur-4`. `el.place(p)` moves without easing.
- `duration` (seconds for the whole route): time, at constant speed. It settles after 5 s; `pause-button` adds a control and keeps it going, `endless` keeps it going when the page has its own control wired to `paused`. `loop` starts again at the end.
- `trail`: draws the part covered, in `--route-follow-trail` (accent) at `--route-follow-trail-width` (4px). Not for a path with `vector-effect="non-scaling-stroke"`.
- `bank` (speed in metres per second) with `metres-per-unit`: sets `--route-follow-bank` on the subject to atan(v² / gr), signed, clamped to `bank-max` (35) degrees. The script does not rotate anything with it; the subject decides, for instance `transform: scaleY(cos(var(--route-follow-bank)))` on the wings of a top view. Side views should not bank.
- `[data-at][data-place]` on any element inside: named places, with `data-at` as the fraction of the route.
- `el.describe()`: "62% of the way, between Reading and Newbury".
- `routeFollow.table(points)`, `.locate(table, distance)`, `.lean(table, distance, options)`, `.describe(progress, places)` work without the element.

## Accessibility and motion

The element adds a visually hidden sentence with the position in words, unless it sits inside `aria-hidden="true"`, where the page is expected to say it. It is not announced on change. Give the SVG its own `<title>` if the drawing itself needs a name.

The drawing is yours, and SVG paint is not replaced in forced colours: set its `fill` and `stroke` to `CanvasText` and `Canvas` there. The trail and button are handled.

For a timed run the hidden sentence gives the position, the lateness, the actual run's longest stop and the mark interval, for instance "At 84 h: 70% of the way, between customs and the warehouse. 20.8 h behind plan. Longest stop 30 h, at customs. Marks every 6 h." With several stops it names the four longest and counts the rest; it names the plan's the same way once it has more than four. Inside `aria-hidden="true"` there is no Replay button either. Plan and actual differ by outline against fill as well as colour, and forced colours are handled for everything the piece draws. Under reduced motion, in a theme with no motion and in print it shows the finished picture with no button.

Under reduced motion and in a theme with no motion (brutalist) a `progress` route jumps straight to its value, and a timed one is a still at `progress`, or at the end of the route if there is none, with no pause button. It pauses offscreen and on hidden tabs.

## Source

Moving by length because a curve's parameter is not distance: [Pomax, tracing at fixed distances](https://pomax.github.io/bezierinfo/#tracing). Point on a path: [`getPointAtLength`](https://developer.mozilla.org/en-US/docs/Web/API/SVGGeometryElement/getPointAtLength). Lean angle: [bicycle and motorcycle dynamics](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics#Leaning). Leaving copies of successive positions to show a movement: [Dartfish StroMotion](https://www.dartfish.com/stromotion/). Two runs superimposed to show the gap: [Dartfish SimulCam](https://www.dartfish.com/simulcam/). Neither gives a rate; the timing here is our own.
