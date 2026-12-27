# Diesel switcher

An EMD GP38-2 as an engraved plate, at the proportions of the builder's brochure: 18.03 m over the coupler faces, 4.68 m above the rails, two four-wheel trucks 10.36 m apart, a narrow hood with walkways and handrails outside it, a full-width cab, a short low nose and a fuel tank slung between the trucks. It stands at idle with its radiator fans turning and a little exhaust. Hover, focus or "Open hood" and the near hood skin turns to a ghost panel by panel, engine first, showing the blower, main generator, V16 and compressor, with the coupling between generator and engine turning. Reach for it on a data pipeline or build "engine room" hero, or an empty queue.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/diesel-switcher/diesel-switcher.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="diesel-switcher.js"></script>

<diesel-switcher style="max-width: 60rem"></diesel-switcher>
```

## Knobs

- `kmh` attribute: 0 to 104.6 (the locomotive's 65 mph), default 0, standing. Above 0 the sleepers pass and the axle caps turn; above 39 km/h the caps are drawn at 4 turns a second while the ground keeps the true speed, and the caption gives both.
- The renderer's own: `--creature-ink`, `--creature-paper`, `--creature-accent` (the headlight housing), `--creature-speed` (time scale; 0 holds the still), `--creature-scale`, `--creature-light`, `--creature-line`. The `paused` attribute freezes it.

## Accessibility and motion

- The drawing is `role="img"` with a label saying what the locomotive is doing, and the same line is shown under it.
- "Open hood" and "Pause motion" are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0`, or in a theme with no motion, it draws one still with the hood ghosted over the engine and generator, and hides both buttons. It stops offscreen and on hidden tabs.
- Forced colours use `CanvasText` and `Canvas`. Needs WebGL2.

## Source

- Specifications (length, bolster centres, wheelbase, width, height, wheel size, gearing) and the cutaway side elevation on p.9: EMD, "Motive Power Dependability from EMD", about 1982, https://dieselshop.us/Motive%20Power%20Dependability%20from%20EMD%20%5Bca%201982%5D.pdf. Heights and the positions of parts are read off that drawing by eye.
- 645 idle speed: https://en.wikipedia.org/wiki/EMD_645. Top speed: https://en.wikipedia.org/wiki/EMD_GP38-2.
- Design values: every width across the hood, cab and radiator (there is no end view), six-bladed fans drawn at 1 turn a second (their real speed is not stated here), the coupling mark at 1 turn a second against the engine's 5.25 at idle, the exhaust, and the panel-by-panel opening.
