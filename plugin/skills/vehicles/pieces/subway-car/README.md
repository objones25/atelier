# Subway car

A New York R160 A car as an engraved plate, at the proportions of the agency's data sheet: 18.35 m long and 3.66 m from rail to roof, four double-leaf doors a side, two trucks whose side frames cover the upper middle of each wheel, and the end of the next car across a 9 cm gap. It runs while the track and third rail pass under it. Hover, focus or "Stop at platform" and it brakes into a station, opens its doors onto a lit car, warns, closes them and leaves. Reach for it on a transit status page, a boarding or loading state, or a "this train does not stop here" 404. Under 560 px wide the plate closes in on the cab end and two doors instead of shrinking the whole car.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/subway-car/subway-car.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="subway-car.js"></script>

<subway-car style="max-width: 60rem"></subway-car>
```

## Knobs

- `kmh` attribute: running speed, 0 to 88.5 (the car's 55 mph), default 20. Above 39 km/h the axle caps are drawn at 4 turns a second while the ground keeps the true speed, and the caption gives both.
- The renderer's own: `--creature-ink`, `--creature-paper`, `--creature-accent` (the line roundel by the first door), `--creature-speed` (time scale; 0 holds the still), `--creature-scale`, `--creature-light`, `--creature-line`. The `paused` attribute freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the car is doing, and the same line is shown under it. There is no sound; the door warning is the lamp over each door and the caption.
- "Stop at platform" and "Pause motion" are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion, it draws one still (stopped at the platform, doors half open, the pose that shows what it is and what it does) and hides both buttons. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- Dimensions, performance and the drawing everything is read off: NYCT R160 car data sheet, https://www.nycsubway.org/img/cars/sheet-r160.jpg. Length, height, width, truck centres, wheelbase, wheel diameter, floor height, doorway size, acceleration, braking and top speed are printed on it. Door and window positions, the roof section, trucks and underfloor boxes are estimated from its drawing. Side window widths (1.28, 1.30, 1.32 m) follow the drawing; only the glints differ from pane to pane.
- Braking uses the sheet's emergency rate, 3.2 mph/s, the only one it gives. Door timing (2 s open, 3 s hold, 1 s warning, 2.5 s close), the default speed, third rail, sleepers, platform and columns are design values.
