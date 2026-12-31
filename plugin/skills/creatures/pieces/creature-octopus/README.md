# Octopus

An octopus on the sea floor, drawn as an engraved plate: eight arms of different lengths with two rows of suckers where they curl up, webbing between them, warts and flaps of skin on a breathing mantle, and two small eyes sunk in raised turrets of the same skin, each with a mid-toned iris, a level bar pupil and a heavy lid (the far one looks further aside, partly hidden by its turret). It crawls by recruiting arms in no fixed order; hover, focus or "Jet away" and it lays its skin smooth, trails its arms and shoots off mantle first, then settles. In the jet the arms draw into one tapered bundle with three tips coming apart and a ripple running down it, and the floor's pebbles become streaks, because at that speed dots would strobe. Reach for it for something about many things at once, escape, or the sea: an aquarium notice, a 404 for something that got out. It needs room for its arms: not under about 360 px.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-octopus/creature-octopus.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-octopus.js"></script>

<creature-octopus></creature-octopus>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (8.45 / 3.6). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it with its speed. There is no sound.
- Jet away, and Pause motion, are buttons with a visible focus ring.
- The view follows the animal: the floor and its pebbles go past at crawling or jetting speed.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still crawling pose and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Crawl 1.54 mantle lengths a second (7.3 cm/s), jet 45.3 cm/s, and the jetting posture (mantle first, arms straight and together, skin smooth): Huffard 2006, on Abdopus aculeatus (https://birdsheadseascape.com/download/research/Locomotion-in-octopus.pdf).
- Arms about four mantle lengths: https://en.wikipedia.org/wiki/Common_octopus. Dorsal pair shorter and two sucker rows: http://www.fao.org/4/ac479e/ac479e34.pdf.
- Arms recruited with no rhythm: Levy and Hochner 2017 (https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2017.00164/full).
- The arm schedule, arm paths, breathing rate (0.5 a second), about 40 suckers drawn an arm, and the outline are design values.
