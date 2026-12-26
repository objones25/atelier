# Theme forge

Makes a new atelier theme from a seed hue, or from any text such as a project name. It fills all 30 color tokens plus fonts and corner radii, measures every text and UI pair against WCAG 2, and moves the lightness of any color that misses until it passes. Use it when a project needs its own identity but should still wear every kit. Don't use it to make a theme with a strong concept (riso, phosphor). Write those by hand in `themes/`; the forge makes good neutral-plus-accent themes, not worlds.

## Use

Open `demo.html`, tune, copy the CSS into `${CLAUDE_SKILL_DIR}/assets/themes/<name>.css`, then put `data-theme="<name>"` on any element. To forge in code (build script, Node or browser):

```html
<script type="module">
  import { forgeTheme, hueFromText } from './forge.js';
  const { css, report } = forgeTheme({ name: 'harbor', hue: hueFromText('harbor ops'), chroma: 0.14, accentHue: 28, dark: false, pairing: 'instrument', radius: 'soft' });
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
</script>
```

Files: `forge.js` (pure, no DOM), and `theme-forge.js` + `theme-forge.css` for the UI.

## Knobs

`forgeTheme(options)`: `name`, `hue` 0-359, `chroma` 0-0.3 (0 = greys), `accentHue`, `dark`, `pairing` (editorial, instrument, grotesk, technical, print, terminal, book), `radius` (sharp, soft, round). Returns `{ css, tokens, report, adjusted, fontsUrl }`. `adjusted` lists every repair, e.g. "accent darkened 6% for accent-ink".

## Accessibility and motion

The forge guarantees the same 23 pairs that `${CLAUDE_PLUGIN_ROOT}/scripts/check-theme.mjs` measures (body text 4.5:1 on bg, surface and surface-2; UI and chart marks 3:1). The forge's sweep test covers 2,160 seeds (every 5 degrees of hue, 5 chromas, both modes, 3 accent offsets). The forge clamps out-of-gamut colors to sRGB, but browsers map them by lowering chroma. So check a forged theme in the browser after you add it. The preview's only motion is a color transition, which is off under reduced motion.

## Source

The OKLab to sRGB matrices are Björn Ottosson's, from https://bottosson.github.io/posts/oklab/ (not re-opened this session).
