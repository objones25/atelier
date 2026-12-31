# Beaver

A beaver afloat: the water line is the drawing's main line, with the blunt head and low back crisp above it, the scaly paddle tail trailing, and below it only a few ink strokes for the belly and the webbed hind feet paddling in turn. Every few seconds the mouth opens on its incisors, the one part drawn in the accent (a beaver's are orange). Hover, focus or "Slap the tail" and it raises the tail and strikes the water, throwing drops and spreading rings. Reach for it for a wetland or river page, a field guide, a restoration story or a 404. Not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-beaver/creature-beaver.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-beaver.js"></script>

<creature-beaver></creature-beaver>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; only the incisors take it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3, or 2 in fur; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (1.86 / 0.78). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying whether it is paddling or slapping, and the same line is shown under it. There is no sound.
- The action button and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, floating with head, back and tail tip above the water, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Head and body 74-90 cm, tail 20-35 cm, scaly paddle tail, webbed hind feet; the tail slap signals danger (https://en.wikipedia.org/wiki/North_American_beaver). Upper incisors orange (https://animaldiversity.org/accounts/Castor_canadensis/).
- Swimming submerged, the tail waves up and down, more toward the tip, while the hind feet paddle (https://sicb.org/?p=42868). Here it swims at the surface.
- No beaver stroke rate or slap timing was found: the 2 Hz paddle, the 0.3 s raise, 0.1 s strike 1.5 s of rings and the mouth opening every 6 s are design values, as are the tail's width, the outline and the coat.
