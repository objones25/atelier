# Lift span

A vertical-lift bridge whose span rises between two towers while its counterweights fall. As a progress bar the span's height is the share done; with no value it is a status picture with a button that opens it for a boat. It says in words how far the span is and whether the road, or for a job the channel, is open. Use it for deploys, uploads and maintenance windows where "closed until done" is the point. Do not use it for a wait of a second or two.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/assets/truss.js`, `${CLAUDE_SKILL_DIR}/pieces/lift-span/lift-span.js` and `lift-span.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="lift-span.css">
<lift-span value="40" max="100" label="Deploy"></lift-span>
<script src="facade.js"></script>
<script src="truss.js"></script>
<script src="lift-span.js"></script>
```

## Knobs

- `value`, `max` (default 100): the data, live. Leave `value` off for the status picture. A value that is not a number throws, and the next good one is shown. `label`.
- `--lift-span-ink`, `--lift-span-paper`, `--lift-span-accent`.
- `el.describe()`, `el.raise()`, `el.pause()`, `el.play()`; `liftSpan.rig(rise_ft)` gives the rope, weight and sheave positions.

## Accessibility and motion

With a value the state line is a `role="progressbar"`, for example "40% done: span raised 30 of 75 ft, channel not yet open"; without one it is a status that changes when the span stops or starts. Focusing or pointing at the drawing shows the height risen. A car crosses while the road is open, the water drifts, and pausing, with the button or `el.pause()`, stops both and stands the span at the value; motion also stops offscreen and on hidden tabs. At 100% the words end on the channel being open to boats. A boat lies in the channel only while the span stands fully up: at 100%, or for 5 s after "Open the channel" has raised it. Under 100 px wide a simpler drawing is used, with the span shown from a third of its travel up so that it reads as a lift bridge at any value. When the value changes the gates drop first, then the span moves; the words change at once. A value that changes again under way does not restart the lift: the span heads for the newest one, within the same speed and acceleration. After the pause button, the span goes straight to the value. Under reduced motion and in a theme with no motion the span stands at its value (two thirds up with no value), and a boat shows only at full raise.

## Source

[HAER WA-100, City Waterway (Murray Morgan) Bridge, Tacoma, sheet 1](https://commons.wikimedia.org/wiki/File:City_Waterway_Bridge,_Spanning_City_Waterway_at_State_Route_509,_Tacoma,_Pierce_County,_WA_HAER_WASH,27-TACO,9-_(sheet_1_of_2).png): lift span 214 ft 3 in, side spans 189 ft, travel 75 ft, 60 ft clearance. Tower height 126 ft and truss depths 27 and 20 ft are estimated from its elevation. The caption's "at least 9 times faster" compares the 9 s on screen with another bridge: the [Danziger Bridge, New Orleans](https://heavymovablestructures.org/wp-content/uploads/2017/12/00358.pdf) raises its span the same 75 ft in under 2 minutes, locking included, at no more than 0.9 ft/s, so at least 83 s.

The 15 ft sheave is a design value, as none was found for Murray Morgan. It sits inside the published range of other lift bridges, from 10 ft 6 in ([Portsmouth Memorial](https://heavymovablestructures.org/wp-content/uploads/2017/12/Making-Waddell-Work-in-the-21st-Century.pdf)) to 17 ft ([Danziger](https://heavymovablestructures.org/wp-content/uploads/2017/12/00358.pdf)).

Design values, with no source: full travel shown in 9 s, the first and last 2.5 s of it speeding up and slowing; counterweights drawn 14 by 30 ft; gates, 1.5 s; the boat's 100 ft mast and 5 s wait with the channel open; a car at 37 ft/s on 2.3 ft wheels; the side and lift spans drawn as 8-panel Pratt trusses.
