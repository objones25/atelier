# spring-lab

Three damped springs (gentle, snappy, bouncy) compiled to CSS `linear()` easings, with a curve explorer. Use it for things that move in space: drawers, toggles, panels, pills. Not for color or opacity, where overshoot does nothing or clips. Under a `steps()` theme (phosphor, eink) the same spring is redrawn as a staircase with the theme's frame count.

## Use
Copy `spring-lab.js` and `spring-lab.css`.

```html
<link rel="stylesheet" href="spring-lab.css">
<div class="spring-snappy" id="drawer" style="translate:-100% 0">Rollout detail</div>
<script src="spring-lab.js"></script>
<script>
  addEventListener('load', () => {
    springLab.apply();
    requestAnimationFrame(() => drawer.style.translate = '0 0');
  });
</script>
```

## Knobs
- Classes `spring-gentle`, `spring-snappy`, `spring-bouncy` transition `translate`, `scale` and `rotate`.
- `springLab.apply(el = <html>, presets)` writes `--spring-<name>` and `--spring-<name>-dur` on `el`, rewrites them on theme change, and returns a stop function.
- `springLab.solve(el, {stiffness, damping, mass})` returns `{easing, duration_ms, settle_s, frames}` for your own spring.
- `solve()` and copied tokens always carry the spring's real duration. `apply()` writes it as `min(<real>, var(--dur-3) * 1000)`, so a page or theme that zeroes `--dur-3` also zeroes the springs.
- Without the JS the classes use the theme's `--ease-spring` and `--dur-*`.

## Accessibility and motion
Under reduced motion the classes declare no transition and `apply()` durations resolve to 0 through `--dur-3`, so elements jump to their end state. If you paste exported tokens into your own transitions, put those behind `prefers-reduced-motion: no-preference`.

## Versions
`spring-lab.v1.js` sampled 23 evenly spaced stops. Its worst error against the true spring was 0.0125 for gentle and snappy and 0.0391 for bouncy (4% of the travel, visible as a flattened overshoot). v2 places stops where the curve bends (Ramer-Douglas-Peucker, with positions) and stays within 0.0040 using 18, 19 and 26 stops. It also adds the stepped redraw for `steps()` themes, which v1 ignored. Check: `node spring-lab.test.mjs`.

## Source
[linear() on MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/linear), [spring drawer](https://www.crea-tech.uk/lab/spring-drawer).
