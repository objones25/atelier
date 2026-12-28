# Line brachiator

A progress bar with a maintenance robot under it. It has a torso, two equal arms ending in hooks and a battery box on a short boom, and no legs or face. Give it a new `value` and it swings hand over hand along the rule to that place: each swing is an integrated pendulum under the gripping hook, the battery box trails the body, and at each catch the other hand takes the weight. A lower value swings it back. The number above the rule is always the real value; the fill on the rule goes where the gripping hand is, hand over hand, and arrives with it, while the line under the drawing says the robot is on its way. Under reduced motion, or paused, the fill is at the value at once. Reach for it for a migration, release or staged rollout that takes long enough to watch. It is not for a spinner or for progress of unknown length. Give it at least 340 px of width; it looks best from 600 px.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/line-brachiator/line-brachiator.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="line-brachiator.js"></script>

<line-brachiator label="Release 4.2 (sample data)" value="40"></line-brachiator>
```

- `value` (attribute or property), 0 to 100. Leave it off, or set it to `null` or an empty string, when there is no figure: the robot is not drawn and the text says "No value yet". Anything else throws a `RangeError`, and the last good value stays.
- `label` names the bar, "Progress" by default.
- The first value places the robot there. Later values make it travel; one that arrives mid-swing is taken up after the next catch. If nothing is moving (paused, offscreen, reduced motion), the robot is simply at the new value.

## Controls

Under the drawing are "Give it a swing" and "Pause motion". In an app, hide the first and keep the second, so the idle motion can still be stopped:

```css
line-brachiator .creature__act { display: none; }
```

To hide both, give the page its own pause control first and point it at the `paused` property, then hide the pair:

```js
pauseButton.addEventListener('click', () => { bar.paused = !bar.paused; });
```

```css
line-brachiator .creature__bar .creature__bar { display: none; }
```

## Knobs

- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; only the battery's charge strip takes it, and the strip is decoration, not a charge reading).
- `--creature-speed` 1 (0 holds the still pose), `--creature-scale` 1 (0.3 to 3; above 1 crops), `--creature-light` -38, `--creature-line` (stroke spacing in px, at least 3).
- The rule takes `--line-strong` and the ink; the figures take `--ink` and `--ink-2`. The `paused` attribute or property freezes the robot.

## Accessibility and motion

- The drawing is a `progressbar` named by `label`, with `aria-valuenow` (absent when there is no value) and an `aria-valuetext` sentence that is also shown under it. There is no sound.
- "Give it a swing" (or hover) pumps the idle sway and reaches the free arm out; it never changes the value. It and "Pause motion" are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion (brutalist), there is one still per value: late in a swing with both arms out, or hanging at rest at 100. Both buttons are hidden. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- Forced colours use `CanvasText` and `Canvas`.
- Needs WebGL2. Without it the element throws and says so; the label, the number and the rule stay.

## Source

- Upper arm 0.26 m, forearm 0.26 m, hand 0.08 m, torso 0.31 m and the link masses come from the simulated gibbon in Table 1 of Reda et al. (https://arxiv.org/html/2205.03943). Its legs' mass is moved into the boom and battery box. The masses are recorded and tested; the motion below does not use them.
- The half swing, 0.74 s, is computed as half the period of a simple pendulum 0.55 m long. The integrated swing runs a little longer at wide angles.
- Everything else is a design value: the 0.55 m length, the 0.7 m handhold spacing, the angles, the 20 degree draw-back and the pumping that makes up the rest of the swing, the chest's turn, the damping, the battery box's lag, the idle sway and tap, the boom's 0.25 m and the whole outline.
