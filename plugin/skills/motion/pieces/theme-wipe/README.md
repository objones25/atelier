# theme-wipe

Switches `data-theme` and reveals the new theme as a circle spreading from the button that was pressed. For a theme or light/dark control. Not for automatic theme changes (system preference, time of day), which should not draw attention.

## Use
Copy `theme-wipe.js` and `theme-wipe.css`.

```html
<link rel="stylesheet" href="theme-wipe.css">
<button id="dark">Nocturne</button>
<script src="theme-wipe.js"></script>
<script>dark.onclick = (event) => themeWipe('nocturne', { origin: event });</script>
```

## Knobs
`themeWipe(theme, { origin, target })`: `origin` is a click event or element; `target` (default `<html>`) is the element whose `data-theme` changes, so one section can switch alone. `--theme-wipe-dur` and `--theme-wipe-ease` default to the incoming theme's `--dur-4` and `--ease-in-out`, so phosphor opens in steps and eink flashes.

## Accessibility and motion
Under reduced motion, or without View Transitions, the theme swaps instantly. Focus stays on the button. Mark the chosen button with `aria-pressed`. The page does not take clicks while the circle grows.

## Source
[Same-document view transitions](https://developer.chrome.com/docs/web-platform/view-transitions/same-document).
