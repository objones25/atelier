# Submarine

A US Balao-class fleet submarine of the Second World War as an engraved plate, seen three-quarter from the starboard side in a section of the sea, with a depth scale. The marker measures her keel depth amidships. She has the long flat casing, raked bow, stepped fairwater with its periscope shears, deck gun, bow planes that rig out, twin screws and single rudder of the class. A dive runs in the order of the fleet submarine manual: the vents open, the bow planes rig out, she takes a down angle through the planes, the casing goes under, the vents shut at 45 ft and she levels off; surfacing rigs the planes in and blows the ballast. Depth is what the planes, the angle and the ballast make of it. Hover, focus or the button (it reads "Dive", "Hold at" or "Rise to periscope depth" by where she is) sends her to 19 m and back to the page's depth; a dive was chosen because it moves every part the drawing has. Reach for it for a focus or waiting state where depth is the gauge, or a 404. It is not an exact progress bar. On a narrow plate it draws fewer, bolder lines and leaves off rails, limber holes and torpedo doors.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and `${CLAUDE_SKILL_DIR}/pieces/submarine/submarine.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="vehicle-geom.js"></script>
<script src="creature-base.js"></script>
<script src="submarine.js"></script>

<fleet-submarine style="max-width: 68rem"></fleet-submarine>
<fleet-submarine depth="19" style="max-width: 44rem"></fleet-submarine>
```

## Knobs

- `depth` attribute or property: keel depth in metres, 0 to 120 (the class's 400 ft test depth). Up to the 4.65 m surfaced draught she is on the surface. A change makes her dive or surface there; on first load she is already at it. Anything else throws a `RangeError`.
- `faint` attribute: what is under the water fades to a half-tone shade with no inked edges, so at `depth="19"` the periscope and its feather are what stand out. At small sizes she reads pale and grainy, so the demo's 404 does not use it.
- The scale is true down to periscope depth, 19 m, and below it a metre is drawn as 0.27 m, so that 120 m fits the picture. The boat herself is always drawn at full size. The line under the drawing says so.
- A dive or surfacing is shown 4 times faster than life; waves and screws run in real time. The screws are drawn at no more than 180 rpm, and the caption gives both rates when they differ.
- The shared runtime's `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, the depth marker only), `--creature-speed` (0 holds the still), `--creature-scale`, `--creature-light` and `--creature-line`. The `paused` attribute freezes it.

## Accessibility and motion

- The drawing is `role="img"`, and the line under it says what she is doing, the angle, the keel depth and the screws. The scale's numbers are hidden from screen readers; the line gives her keel depth and says that the scale is compressed below 19 m.
- The dive button and "Pause motion" are buttons with a visible focus ring. A dive once started runs to the end.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion it is a still: level at the set depth, or, with none set, mid-dive with the casing awash and 5 degrees down. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- [Booklet of General Plans, USS Sand Lance SS-381](https://legacy.maritime.org/doc/plans/ss381.pdf): dimensions from plate 2; profile and fittings estimated from plates 3 to 5. Its plates disagree on some heights by up to 0.5 m; plate 4's were used.
- Fleet submarine manual, [chapter 18](https://web.archive.org/web/2022id_/https://maritime.org/doc/fleetsub/chap18.htm) (the dive), [chapter 14](https://web.archive.org/web/2022id_/https://maritime.org/doc/fleetsub/chap14.htm) (planes, 27 degrees each way) and [chapter 6](https://web.archive.org/web/2022id_/https://maritime.org/doc/fleetsub/chap6.htm) (280 rpm).
- [Balao class](https://en.wikipedia.org/wiki/Balao-class_submarine): test depth 400 ft. Dive times are compared with those given for the [Gato class](https://en.wikipedia.org/wiki/Gato-class_submarine).
- Design values, not measured: the section shape below the waterline (the plans have no body plan), the height of the widest point, the down angle of 7 degrees, speeds, how fast tanks fill and planes move, rpm in proportion to speed, four blades to a screw, the shear that keeps her level in a three-quarter view (the water line stays horizontal while her deck and fairwater are turned to the viewer), a flat rather than wave-shaped cut at the water, the screws' and stern planes' spread from the centreline, the waves, light, light shafts in the water, bubbles and camera. In dark themes her hull takes finer, unstriped strokes and her guns are painted light, so both read in white line.
