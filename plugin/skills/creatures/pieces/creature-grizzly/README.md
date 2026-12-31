# Grizzly bear

A grizzly walking in place, drawn as an engraved plate in short tapered hairs that lie the way the coat does and thicken in shadow: the shoulder hump, the highest point of the back, rolls as each forepaw takes the weight, the face is dished, with a short broad muzzle and small round ears, and the claws are long. Hover, focus or "Stop and sniff" and it comes to a stand and lifts its nose. Reach for it as the subject of a park or trail notice, a field guide, a wildlife story or an empty state about the outdoors. Not a mascot, and not under about 480 px wide, where the coat turns to grey.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_SKILL_DIR}/pieces/creature-grizzly/creature-grizzly.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="creature-grizzly.js"></script>

<creature-grizzly></creature-grizzly>
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; the bear shows none).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38 (degrees from the viewer, negative is the left), `--creature-line` (stroke spacing in px, at least 3, or 2 in fur; by default 3 to 4.2, finer on a narrower drawing).
- `--creature-aspect` (2.4 / 1.6). The `paused` attribute or property freezes it. The `still` attribute shows the still pose alone, with no caption or buttons.

Knobs can be set on the element or any parent. After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the bear is doing, with its speed and stride, and the same line is shown under it. There is no sound.
- Stop and sniff and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), it draws one still pose, a forepaw lifted and the head low, and hides both buttons. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- `play()` starts the action from a script, and `creature-actionend` follows when it is over.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and shows a line saying so.

## Source

- Stride frequency 0.21 + 0.16·v Hz and length 0.71 + 0.15·v m (v in km/h), grizzlies on a treadmill (https://repository.library.noaa.gov/view/noaa/60048/noaa_60048_DS1.pdf). At 4 km/h: 0.85 Hz, 1.31 m.
- The footfall order (left hind, left fore, right hind, right fore) is the usual lateral sequence, not confirmed by a bear source. Limb-bone ratios (tibia 0.9, humerus 0.8, radius 0.87 of the femur), hip height and shoulder-to-hip distance were estimated from Blainville's drawing of a Pyrenean brown bear skeleton (https://commons.wikimedia.org/wiki/File:Description_iconographique_compar%C3%A9e_du_squelette_et_du_syst%C3%A8me_dentaire_des_mammif%C3%A8res_r%C3%A9cents_et_fossiles_(Ursus_arctos_pyrenaicus).jpg).
- The 0.65 duty factor, the outline, the hump's muscle, the heavy bowed legs, the face and the coat are design values drawn by eye.
