# Ladder truck

A rear-mount aerial ladder fire apparatus as an engraved plate, at the proportions of Sutphen's SLR 108. It sets its outriggers, which take the weight off the tyres, raises four nested sections on two lift cylinders, turns them on the turntable and slides them out together: each inner section moves the same distance on the one around it, as a cable reeving makes it. `progress` sets how far the ladder is out, so it suits a rollout or incident status. Without it the truck deploys, waits, stows and waits, which suits a 404 or empty state. Hover, focus or "Replay deployment" beds it and sets it out again, because that shows the whole mechanism in order; a replay ends at the progress value. Drag sideways to see it from any side. Under about 400 px wide a deployed truck is small and the ladder is what reads, so keep the number in text.

The ladder swings 90 degrees to the near side and the camera sits high, which foreshortens its 31 m so that truck and lattice are drawn large. The camera makes one pull back while the ladder is raised and then holds still through the swing and the extension, so the extension and two `progress` values read against the same frame. Only the truss nearer the eye is drawn in full, and the four sections alternate solid and ruled so they can be told apart. Seen from in front or behind, the eye comes down and the truck stands on flat strokes of its own.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js`, `creature-base.js` and `turntable.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and `${CLAUDE_SKILL_DIR}/pieces/ladder-truck/ladder-truck.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="vehicle-geom.js"></script>
<script src="creature-base.js"></script>
<script src="turntable.js"></script>
<script src="ladder-truck.js"></script>

<ladder-truck progress="0.6" style="max-width: 60rem"></ladder-truck>
```

## Knobs

- `progress`: 0 to 1, the share of the ladder's extension, from 11.8 m to 31.2 m. A change slides the sections there at the piece's pace. Anything else throws a `RangeError`.
- `start`: `bedded` begins with the truck on its wheels and the ladder down, then deploys after 10 s, or at once when `progress` is set. For a page that should not open on the deployed view; with reduced motion it is the still. Anything else throws a `RangeError`.
- `turn`: the view, in degrees round from the front-left rest view. Dragging and the "Turn" slider set it.
- `paused` freezes it. The renderer's own knobs apply: `--creature-ink`, `--creature-paper`, `--creature-accent` (the reflective band on the body), `--creature-speed` (0 holds the still), `--creature-scale`, `--creature-light`, `--creature-line`.

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it: the stage of the move, the ladder's elevation, swing, extension and length, the side it is seen from and the speed-up.
- "Replay deployment", "Pause motion", the "Turn" slider and "Front view" work from the keyboard with a visible focus ring.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion it is a still: deployed, two thirds out or at the `progress` value, or bedded with `start="bedded"`.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- Length, travel height, cab height, width, wheelbase, jack spread, reach (108 ft up, 98 ft 8 in out) and the side view the outlines are estimated from (p.2): https://dealers.sutphen.com/wp-content/uploads/sutphen-slr-108-literature.pdf
- Ladder section widths, handrail heights, elevation range (-10 to 77 degrees), the nested wire-rope construction and the front tyre code, from another maker's truck: https://metrofire.ca.gov/files/64e75b3d5/7.25.2024+Board+Attachment+Item+3+-+Ladder+Truck+Aerial+Proposal+Package+-+17+July+24.pdf
- A ladder of this size must go from bedded to full elevation and extension and turn 90 degrees within 120 s with its stabilizers set (NFPA 1901, 2016, 19.2.12): https://miweblink.metro-inet.us/LakeElmoPublic/0/edoc/340115/Fire%20apparatus%20standards.pdf
- Jacks set in under 45 s on E-ONE's HP 100: https://www.greenwoodev.com/GEV/wp-content/uploads/2021/05/HP-100-Platform_site.pdf
- Design values, not from a source: each section's length; the split of the move into 30 s jacks, 30 s raise, 25 s turn and 45 s extend, and playing it at 3 times that; the 40 degree elevation and 90 degree turn it stops at; rung pitch (0.36 m, fewer drawn when small) and truss layout; how far the jacks lift it; the lift and extension cylinders' sizes; and every body detail, door, hose and light.
- The turntable sits behind both rear axles and the bedded ladder overhangs the bumper, as the drawing has them.
