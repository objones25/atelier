# Great white shark

A great white cruising, drawn as an engraved plate on the bare page: no water, no bubbles. The tail sweeps and the wave grows toward it while the front half stays nearly rigid. Hover, focus or "Make a pass" and it turns toward you with two quick tail beats, following the pointer. Reach for it as the subject of an ocean story, a dive or conservation page, an exhibit or an empty state about the sea. Not as a threat graphic for unrelated warnings, and not under about 480 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-shark/creature-shark.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-shark.js"></script>

<creature-shark></creature-shark>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; nothing on this animal is painted with it).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (4.8 / 2.6). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the shark is doing, and the same line is shown under it. There is no sound.
- Make a pass and Pause motion are buttons with a visible focus ring. Turning to follow the pointer adds nothing the button does not show.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still (mid-turn, tail swung toward you, mouth all but shut) and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Tail-beat 0.4 Hz: white sharks on non-predatory ascents (https://researchonline.jcu.edu.au/61784/).
- The tail tip's sweep, 0.2 of total length peak to peak, was measured on **Caribbean reef sharks**, not white sharks (https://par.nsf.gov/servlets/purl/10328655).
- Bending limited to the rear: https://pmc.ncbi.nlm.nih.gov/articles/PMC3130444. Dark back, pale belly, crescent tail: https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/white-shark/
- The wave's shape, the burst rate (1.2 Hz), the outline and the fins are design values drawn by eye.
