# African bush elephant

A bull elephant walking in place, drawn as an engraved plate: broken creases run round the trunk, legs and barrel over a net of cracks, the ears are wrinkled sheets that sway as it walks and the tusks are left pale. The view draws back a little when the trunk goes up. Hover, focus or "Raise the trunk" and it stands, lifts the trunk and opens its ears. Reach for it on a conservation, reserve or field-study page, or an empty state about tracking wildlife. Not a mascot, and not under about 480 px wide, where the engraving turns to grey.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-elephant/creature-elephant.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-elephant.js"></script>

<creature-elephant></creature-elephant>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the elephant shows none).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3).
- `--creature-aspect` (6.6 / 4.4). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the elephant is doing, and the same line is shown under it. There is no sound.
- "Raise the trunk" and "Pause motion" are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion, it draws one still pose, mid-stride, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Stride 2.07 s, forefeet down 72 to 75% and hind feet 69 to 73% of it: Asian elephants 2.20 to 2.76 m at the shoulder walking at 0.8 to 1.2 m/s (https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13553407/fullTextXML, Table 1). Scaled to a 3.2 m African bull by dynamic similarity (time grows as the square root of height): 2.4 s, at 1 m/s. No African bush walking figures were read.
- Lateral sequence, limbs about a quarter stride apart: Hutchinson et al. 2006 (https://doi.org/10.1242/jeb.02443), abstract only; the full text was behind a bot check.
- 3.2 m at the shoulder, concave back, ears up to 2 m that cover the shoulder, forward-curved tusks: https://en.wikipedia.org/wiki/African_bush_elephant.
- Outline, head, leg columns and ear shape were estimated by eye from https://commons.wikimedia.org/wiki/File:Elephant_Profile.jpg, https://commons.wikimedia.org/wiki/File:African_elephant_side_view_portrait.jpg and https://commons.wikimedia.org/wiki/File:Elephant_skeleton.jpg.
- Trunk motion, ear flapping, tail swing and the raised pose are design values.
