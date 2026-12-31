# Green sea turtle

A green sea turtle flying under water, drawn as an engraved plate: seen from above and ahead: a low shell of shields streaked from their growth centres, with pale seams, polygonal plates on the flippers and neck, and on the head a laid-out set of shields: the long pair of prefrontals between the eyes, a column of postoculars behind each eye, small scales on the lids. The eye is large, dark and set low under a ledge of scales, over a short saw-edged beak. The front flippers go through the five timed stages of one 4.2 second beat, twisting as they go, while the hind pair trail and steer. Hover, focus or "Come up for air" and it lifts its head. Reach for it on a marine, beach or conservation page, an exhibit, or an empty register. Not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-turtle/creature-turtle.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-turtle.js"></script>

<creature-turtle style="max-width: 48rem"></creature-turtle>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (3.2 / 2.9). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it. There is no sound.
- Come up for air and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (fore flippers at the top of the stroke, head a little raised) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- One beat 4.2 s; five stages of 20, 19, 19, 28 and 14 percent; upstroke about half the downstroke’s speed; twist about -72 to +28 degrees; elbow to 28 degrees: van der Geest et al. 2022 (https://pmc.ncbi.nlm.nih.gov/articles/PMC9622894).
- Head shields, the blunt wedge of the head, the dark eye in its scaled lids and the serrated beak are drawn after green turtle photos and a drawing on Wikimedia Commons: [head scutes](https://commons.wikimedia.org/wiki/File:Chelonia_mydas_head_scutes.png), [side view, Burkhardt](https://commons.wikimedia.org/wiki/File:Chelonia_midas_(side_view_of_head).jpg), [underwater portrait](https://commons.wikimedia.org/wiki/File:Underwater_portrait_of_green_turtle.jpg), [head close-up](https://commons.wikimedia.org/wiki/File:Green_turtle_portrait,_fukui,_siladen,_2017_(34860103172).jpg). The shields' positions are estimated by eye, not measured.
- Width 0.67, head and neck 0.3, fore flipper 0.6 and hind 0.27 of shell length are estimated from a Borowski plate that looks like a young animal.
- Five vertebral and four costal shields a side for a green turtle is unverified. The flipper’s path between the cited numbers (including how high it rises), the shell’s shape, the striations, the plates and the breathing are design values.
