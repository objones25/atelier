# Interchange

A full cloverleaf in plan, with traffic, that answers one question: where is the queue forming? Give it vehicles per hour for the twelve movements. Cars follow each other and change lanes by published driver models, so a queue appears only when the input asks more of a lane than the model can carry. Use it to explain a capacity limit or a shared bottleneck.

It is an illustrative model of an older, tight cloverleaf, not a forecast, and it is not calibrated against field data. Its loops carry up to 1,720 veh/h, well above the 800 to 1,200 a state manual expects.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js` and, from `${CLAUDE_SKILL_DIR}/pieces/interchange/`, `interchange-sim.js` (the model), `interchange.js` (the element) and `interchange.css`. Load them in that order. The page needs `tokens.css` and a theme; load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js` first if it switches themes.

```html
<link rel="stylesheet" href="interchange.css">
<interchange-plan label="Junction 7" seed="1"
  volumes='{"westbound":{"through":2600,"left":1000,"right":200},"southbound":{"through":1800,"left":500,"right":250},"eastbound":{"through":1900,"left":500,"right":250},"northbound":{"through":1700,"left":1000,"right":200}}'></interchange-plan>
<script src="facade.js"></script>
<script src="interchange-sim.js"></script>
<script src="interchange.js"></script>
```

## Knobs

- `volumes` (attribute, or the `el.volumes` property): `westbound`, `southbound`, `eastbound`, `northbound`, the direction of travel on arrival, each with `through`, `left`, `right` from 0 to 5,000 veh/h. Traffic keeps to the right. Anything else throws.
- `seed` (default 1), `label`.
- Two sliders under the plate scale the given volumes: all traffic, and left turns (the loops).
- `--interchange-paper`, `--interchange-pavement`, `--interchange-edge`, `--interchange-ground`, `--interchange-car`, `--interchange-worst`.
- `el.describe()` returns the status sentence. Below 140 px wide the element draws only a road-and-four-loops mark. Below 380 px the plan is cropped to the crossing and its four weaving lanes, 220 m across, with a locator of the whole plan in one corner, so cars stay readable; below 700 px the queue labels move to a numbered key under the plan.
- `interchangeSim.create({ volumes, seed })` runs the model without a page: `step()` advances 0.25 s; `queues()`, `speed(approach)`, `totals`.

## What counts as a queue

A queue is the largest run of vehicles under 5 m/s on one road (a mainline's lanes taken together, or one ramp) with no more than 40 m between neighbours; a run of fewer than 5 is not reported. Its length, in the words and on the bracket, is from the nose of the first to the tail of the last, rounded to 5 m. Vehicles stopped further back, beyond a gap of more than 40 m, are another stop-and-go wave and are not in it. A bracket is clipped to the plate, and vehicles still waiting to enter are counted separately.

## What the model does

Intelligent Driver Model car following and MOBIL lane changes with the parameters of [Treiber and Kesting's MOBIL paper](https://mtreiber.de/publications/MOBIL_TRB.pdf), stepped with the ballistic update of [Treiber and Kanagaraj](https://arxiv.org/pdf/1403.4881). Cars only; no trucks, no grades.

Measured on one approach with through, loop-exit and loop-enter traffic in the ratio 24:5:5, five seeds, 30 minutes, each figure the mean number of vehicles queued (under 5 m/s on the road or waiting to get on) after the first 10 minutes: queues start at about 3,800 veh/h (fewer than 5 vehicles queued at 3,400; 4 to 46 at 3,800; 36 to 92 at 4,000). The same 3,800 veh/h with no loop traffic does not queue. A plain two-lane approach saturates at about 4,000 veh/h, so queues form without any loop traffic too: they wait to get on while the road still moves. At 4,180 veh/h, counting only vehicles stopped on the road and excluding the entry queue, three seeds (15 minutes, the first 5 discarded) gave 37 to 68 with loops and 0 without. On the full plate with all twelve movements (same ratio on each approach) queues start at about 3,400 veh/h per approach, often at the outer-ramp merge before the weave. No driver missed an exit in any of those runs; if one does, the plate says so.

## Geometry

Sourced, each held by a test: 3.6 m lanes ([WSDOT 1232](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1232.pdf)); 75 m loop radius ([NCDOT ch. 8](https://connect.ncdot.gov/projects/Roadway/Roadway%20Design%20Manual/08.%20Interchanges.pdf)); 235 m acceleration lane and 91 m taper ([WSDOT 1360](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/1360.pdf)). The 171.6 m weave follows from the loops and is far short of the 305 m asked of new cloverleafs ([SCDOT ch. 10](https://scdot.org/business/pdf/roadway/revisedChapters/Chapter%2010%20-%20Interchanges.pdf)).

Design values with no source: the mainline's 1.8 m median offset; 150 m outer-ramp radius; 45 degree diagonals; 5.4 m drawn ramp width; deceleration lane and its taper; bridge extent; trees and embankment hachure.

Design rules in the traffic: car length 4.5 m; desired speeds 29 m/s on the road, 13.4 on loops, 17.9 on outer ramps, each driver within 10%; exiting drivers arrive in the outer lane and ease down along the exit lane; no driver sheds speed above their limit faster than 2 m/s²; mandatory merges accept harder braking the further along the lane they are; drivers give way to a waiting merger; a driver stopped 60 s gives up the exit; discretionary lane changes are considered once a second; an entry queue holds at most 2,000 per movement.

## Accessibility and motion

The status sentence names the longest queue and changes with the plate, the key and the table. Before the model has run (an instance below the fold that has not been scrolled to), the sentence, table and `describe()` say so. Screen readers get one copy of the sentence, announced politely at most every 4 seconds, and brought up to date after a pause. "Volumes and queues" holds the twelve volumes and, per approach, the longest queue, vehicles waiting to enter, speed and missed exits. A queue is marked by bunched cars and a numbered bracket that matches a label; the accent only repeats which one is longest. Where the lower road passes under the deck, its queue carries on as dashed hidden lines. The sentence and the tables always cover the whole plan, cropped or not. Sliders and the pause button are native controls. Traffic runs at 4 times real time after a 5 minute run-up. Under reduced motion and in brutalist there is one still after 10 minutes of traffic; switching to or from such a theme restarts the run. It stops offscreen and on hidden tabs.
