# Veiled chameleon

A veiled chameleon on a branch, drawn as an engraved plate: casque, granular skin with tubercles, flank bars, grasping feet and a curled tail. It walks with a hesitant sway, each eye looking about on its own; hover, focus or "Catch the fly" and both eyes settle on the fly before the tongue shoots out 1.5 body lengths and brings it back. Reach for it for a subject about looking closely, patience or a sudden catch: a search page, a reptile-house talk, an empty log. Not for anything about changing colour (one ink cannot show it), and not under about 360 px wide.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-chameleon/creature-chameleon.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-chameleon.js"></script>

<creature-chameleon></creature-chameleon>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`: the tongue only).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (9.5 / 3.9). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

The frame is wide because the tongue needs the room. Under 600 px the view sits close to the animal and draws back for the strike.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the animal is doing, including where each eye is looking; the same line is shown under it. There is no sound.
- Catch the fly, and Pause motion, are buttons with a visible focus ring.
- The real tongue takes about 50 ms to reach full length, three frames at 60 a second. It is drawn over 180 ms, eleven frames with the whole tongue sharp in each, and the caption gives both figures.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, a forefoot raised and one eye looking back, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Walk: about 17 cm/s, a stride of about 1.6 s, stance 0.6 of it, pelvis yawing 55 to 60 degrees, snout-vent length 18.1 cm: Higham and Jayne 2004 (https://biomechanics.ucr.edu/Higham_Jayne_2004a.pdf). The stride length, 27 cm, is speed times stride time.
- Tongue reach of 1.5 snout-vent lengths: Anderson 2016 (https://pmc.ncbi.nlm.nih.gov/articles/PMC4698635). The 50 ms is computed from that paper's longest reach and top speed.
- Independent eyes and both forward before a strike: https://en.wikipedia.org/wiki/Chameleon.
- The footfall order, the rocking, the eye timing, the drawn tongue timing, the outline and the fly are design values.
