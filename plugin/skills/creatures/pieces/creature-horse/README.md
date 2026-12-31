# Horse

A bay horse moving in place at a walk, trot or canter, drawn as an engraved plate: short hairs that follow the muscles, black mane, tail and lower legs. Hover, focus or "Toss the head" and it throws its head up without changing pace. Reach for it where a pace can stand for a state (idle, working, rushing), or for a bridleway, stable or field notice, a history of motion studies or an empty state. The caption names the gait, but a reader who does not ride may not tell a trot from a canter by eye, so put the state in words beside it too. Not a mascot, and not under about 480 px wide if the face matters.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-horse/creature-horse.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-horse.js"></script>

<creature-horse gait="trot"></creature-horse>
```

## Knobs

- `gait` attribute or property: `walk` (default), `trot` or `canter`. Anything else throws.
- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the horse shows none).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3, or 2 in fur; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (3.3 / 2.44). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label naming the gait, its footfalls, speed and strides a second, and the same line is shown under it. There is no sound.
- Toss the head and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose from the middle of the chosen gait's stride and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Strides a second and the share of a stride each hoof is down (walk 0.95 and 60.6%, trot 1.64 and 44.2%, left canter 2.03 and 39.1%): table 1 of a 2020 sensor study (https://pmc.ncbi.nlm.nih.gov/articles/PMC7576586/table/Tab1).
- Footfall order, the left lead, and speeds of 7 km/h (walk), 13 km/h (trot) and 16 to 27 km/h (canter; 18 is used): https://en.wikipedia.org/wiki/Horse_gait.
- Proportions (length about equal to height, elbow about 0.55 of it, head about 0.4) and the outline were estimated by eye from a side view of a Quarter Horse (https://commons.wikimedia.org/wiki/File:Red_roan_Quarter_Horse_(cropped).jpg), and the joints from Blainville's drawing of a horse skeleton (https://commons.wikimedia.org/wiki/File:Description_iconographique_compar%C3%A9e_du_squelette_et_du_syst%C3%A8me_dentaire_des_mammif%C3%A8res_r%C3%A9cents_et_fossiles_(Equus_ferus_caballus).jpg).
- The canter's footfall timing within the stride, the bounce and rock of the back, how high the hooves lift, the head toss, the coat, the mane and the face are design values.
