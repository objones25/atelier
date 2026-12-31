# Orca

An adult male orca, drawn as an engraved plate: black above and white below, the eye patch, the grey saddle and the tall straight dorsal keep their values in every theme. It swims on flat, swept-back flukes that beat up and down, and every 23 seconds rolls up to blow: a column of mist climbs and drifts aft while a broken water line draws itself behind it. Hover, focus or "Surface and blow" and it surfaces at once. Reach for it as the subject of a whale-watching, marine or conservation page, or an empty sightings log. Not under about 480 px wide, and not as decoration.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-orca/creature-orca.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-orca.js"></script>

<creature-orca style="max-width: 48rem"></creature-orca>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (4.75 / 3.05: the box leaves room above for the blow). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, and the same line is shown under it. There is no sound.
- Surface and blow and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (cruising under water, flukes at the top of the stroke, no water line) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Tail beat 0.55 Hz on average and 23.4 s under water in cruising formations: Spina et al. 2024 (https://whaleresearch.com/_files/ugd/760f65_1f08c6f86bf648edbcb4bc7a6146de1e.pdf).
- Fluke sweep 0.2 of length was found for **smaller toothed whales** (Fish 1998, as summarised in https://pmc.ncbi.nlm.nih.gov/articles/PMC8317509).
- Male dorsal about 1.8 m, black and white pattern with eye patch and saddle: https://en.wikipedia.org/wiki/Orca. Dorsal 0.30, pectoral 0.2 and depth 0.22 of length are estimates from a drawing, on an assumed 6 m male.
- The fluke’s shape and stiffness, the surfacing timing, the mist, the outline and the pattern’s edges are design values drawn by eye.
