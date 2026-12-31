# Dragon

A dragon in a banking turn, drawn as an engraved plate: the wing is a bat's, its membrane stretched and scalloped between four raised finger bones, the strokes hanging from bone to bone and thinning toward the trailing edge, folding on the upstroke, with the tail swinging into the turn. Hover, focus or "Tighten the turn" banks it harder; the pointer's side of the drawing picks which way. Reach for it as the subject of a story, a fantasy or natural-history exhibit, or a 404. It is the one creature here with no real animal behind it, and it needs height and room: not under about 480 px wide, and not as decoration.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-dragon/creature-dragon.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-dragon.js"></script>

<creature-dragon style="max-width: 48rem"></creature-dragon>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (10.25 / 7.9: the box holds the whole wingbeat cruising; in a harder or opposite turn the frame eases out to keep the wings inside it). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying how far it is banked and how fast the wings beat; the same line is shown under it, and says the animal is invented.
- Tighten the turn and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, banked 25° with the wings at the top of the stroke, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Wingbeat f = 0.88·√m / A (Jensen et al. 2024, https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0303834): 0.44 Hz for an invented 100 kg on 20 m².
- Bank angle tan θ = v² / (r·g) (https://en.wikipedia.org/wiki/Banked_turn): 12 m/s on a 30 m radius cruising, 20 m held.
- Bat-like wing (https://en.wikipedia.org/wiki/Bat_wing_development). Bone ratios 1 : 1.5 : 2.5, downstroke half the cycle, the fold, the outline and the hide are design values drawn by eye. The drawn wing is not measured to equal 20 m².
