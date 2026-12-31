# Flying fox

A flying fox in flapping flight, seen from ahead and above: the wing membrane hangs from the arm and four long finger bones back to the ankle, a deep chest carries the flight muscles under a pale mantle, and the face, turned side-on, is a fox’s: tall ears, a large dark eye, a tapering muzzle. Hover, focus or "Bank into a turn" and it rolls toward the side the pointer is on. Reach for it as the subject of a night-wildlife page, a field guide, a reserve notice or a 404. It is a fruit bat, not a Halloween shape: don't use it for one. Not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-bat/creature-bat.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-bat.js"></script>

<creature-bat></creature-bat>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the bat shows none).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3, or 2 in fur; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (6.5 / 5.7). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying whether it is level or banking and its wingbeat, and the same line is shown under it. There is no sound.
- The action button and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, wings at the top of the stroke, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Downstroke 0.56 of the beat in *Pteropus vampyrus*, wings folding on the upstroke; mass 1.08 kg (https://pmc.ncbi.nlm.nih.gov/articles/PMC3385481). Ankle down on the downstroke and up on the upstroke (https://pmc.ncbi.nlm.nih.gov/articles/PMC4032239).
- 2.9 wingbeats a second is computed, not measured: f = 0.88·sqrt(m)/A with an assumed aspect ratio of 6.8 (formula: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0303834). No measured flying-fox figure was found.
- Arm and finger lengths were estimated from a photo of a *Pteropus samoensis* skeleton on Wikimedia Commons. The head, fur, wing camber, turn angle and outline are design values drawn by eye.
