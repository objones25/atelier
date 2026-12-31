# Rabbit

A European rabbit sitting on its haunches, one ear forward and one turned, nose and whiskers twitching in bursts. Hover, focus or "Ears up and hop" and both ears rise, then it hops three times on the spot, hind feet together and forefeet one just after the other. Reach for it for a nature-reserve notice, a field guide, a spring page about wildlife or an empty state. Not an Easter graphic. Not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-rabbit/creature-rabbit.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-rabbit.js"></script>

<creature-rabbit></creature-rabbit>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the rabbit shows none).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3, or 2 in fur; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (1.46 / 1.32). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying whether it is sitting, listening or hopping, and the same line is shown under it. There is no sound.
- The action button and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, sitting with its ears uneven, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Ears 7-8 cm and tail 6.5-7 cm on 36-38 cm of head and body (https://en.wikipedia.org/wiki/European_rabbit).
- Half-bound, 3.5 strides a second at 12 km/h, each forefoot down about 0.45 of the stride (estimated from Fig. 9 of https://faculty.weber.edu/rmeyers/CVA/Simons%20Lungs.pdf). Hopping on the spot is a design choice; the rate is from running.
- Ankle 137 degrees at toe-off, the toe leaving last (https://peerj.com/articles/13611).
- Nose 2-120 twitches a minute in a healthy rabbit (https://pmc.ncbi.nlm.nih.gov/articles/PMC7150336); it twitches at 2 a second in bursts.
- The hind feet's 0.35 duty, the ear turns, the hop height, the outline and the coat are design values.
