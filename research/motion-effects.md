# Motion and visual effects for a no-build design library

Researched 2026-12-24. Current releases on that date: Chrome 160, Firefox 162, Safari 27.3 ([Chrome version history](https://versionhistory.googleapis.com/v1/chrome/platforms/mac/channels/stable/versions?pageSize=1), [Firefox versions](https://product-details.mozilla.org/1.0/firefox_versions.json)).

Support figures are "first version that ships it" from [MDN browser-compat-data 8.1.14](https://unpkg.com/@mdn/browser-compat-data@latest/data.json) (2026-12-17), written as Chrome / Firefox / Safari. "BCD" below means that file. Nothing here was built or tested in a browser.

Complexity: S = under an hour, CSS mostly. M = a half day, some JS or filter tuning. L = days, shaders or new APIs.

## One rule for the whole library

Gate motion behind `@media (prefers-reduced-motion: no-preference)` so the still state is the default. Reduced motion does not have to mean no motion; a cross-fade is often fine ([Chrome view transitions guide](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)). Gate new APIs with `@supports` or a function check so the content works without them.

## Scroll and page motion

### 1. Scroll-bound reveal and progress
- Looks like: cards rise into place and a reading bar fills, both scrubbed by the scrollbar.
- Technique: `animation-timeline: view()` / `scroll()`, `animation-range`, `view-timeline`, `timeline-scope`.
- Complexity: S.
- Support: 115 / 159 / 26. Baseline newly available since Firefox 159, October 2026 ([web.dev](https://web.dev/blog/web-platform-10-2026)).
- Reduced motion: final state, no timeline. Keep the progress bar, since it moves only when the reader does.
- Source: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations

### 2. Scroll-triggered animations
- Looks like: an image un-clips at a set scroll point, plays at its own speed, and rewinds on the way back.
- Technique: `timeline-trigger: --t view() ...; animation-trigger: --t play-forwards play-backwards; trigger-scope`.
- Complexity: S.
- Support: 146 / no / no (BCD). The Chrome post says 145; trust BCD but recheck. Fallback is `IntersectionObserver` toggling a class.
- Reduced motion: element is already un-clipped.
- Source: https://developer.chrome.com/blog/scroll-triggered-animations (syntax also in https://css-tricks.com/css-scroll-triggered-animations-first-look/)

### 3. Theme toggle as a circular ink wipe
- Looks like: the new theme spreads as a circle from the clicked button.
- Technique: `document.startViewTransition()`, then animate `clip-path: circle()` on `::view-transition-new(root)` with `element.animate()`.
- Complexity: S.
- Support: 111 / 144 / 18.
- Reduced motion: skip the `clip-path` animation and keep the default cross-fade.
- Source: https://developer.chrome.com/docs/web-platform/view-transitions/same-document

### 4. Cross-document morphs for static sites
- Looks like: a thumbnail on the index grows into the hero of the next page, with no router.
- Technique: `@view-transition { navigation: auto; }` plus matching `view-transition-name`. Same origin only.
- Complexity: S.
- Support: 126 / 162 / 18.2. Firefox 162 shipped 2026-12-08, so this is two weeks old across all three.
- Reduced motion: wrap the at-rule in the `no-preference` query.
- Source: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using

### 5. Element-scoped view transitions
- Looks like: one list reshuffles with gliding items while the rest of the page stays clickable; two widgets can animate at once.
- Technique: `list.startViewTransition()`, `view-transition-name: match-element`, `view-transition-class`.
- Complexity: M.
- Support: `Element.startViewTransition` 147 / no / no. Fall back to the document version or an instant update.
- Reduced motion: update the DOM directly.
- Source: https://developer.chrome.com/docs/css-ui/view-transitions/element-scoped-view-transitions

## Easing and custom properties

### 6. Animated `@property` values
- Looks like: a conic border that orbits, gradient stops that glide, numbers that count up in pure CSS.
- Technique: `@property --a { syntax: "<angle>"; inherits: false; initial-value: 0deg }`, then keyframe `--a`.
- Complexity: S.
- Support: 85 / 128 / 16.4.
- Reduced motion: freeze at a good-looking initial value.
- Source: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property

### 7. Spring tokens with `linear()`
- Looks like: drawers and toggles that overshoot slightly and settle.
- Technique: simulate a damped spring once, sample about 23 stops into `linear()`, ship as `--spring-*` variables with a matching duration. The source uses stiffness 260, damping 24, mass 1: about 3% overshoot, 477 ms.
- Complexity: S.
- Support: 113 / 112 / 17.2.
- Reduced motion: `transition: none`. A spring has no calmer version.
- Source: https://www.crea-tech.uk/lab/spring-drawer (function: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/linear)

### 8. Staggers with no JS indexes
- Looks like: list items cascade in.
- Technique: `animation-delay: calc(60ms * (sibling-index() - 1))` with `animation-fill-mode: backwards`. The index starts at 1.
- Complexity: S.
- Support: 138 / 154 / 26.2.
- Reduced motion: no delay, no animation.
- Source: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-index

## Material effects

### 9. Grain gradient
- Looks like: soft gradients with sandy, printed noise.
- Technique: SVG `feTurbulence` as a background layer under or over a gradient, pushed with `filter: contrast() brightness()` or `mix-blend-mode`. Render the noise once and tile it; do not animate the filter full-screen.
- Complexity: S.
- Support: filters work in all three (BCD: `feTurbulence` is old everywhere).
- Reduced motion: static already.
- Source: https://css-tricks.com/grainy-gradients/

### 10. Gooey metaballs
- Looks like: menu dots or loaders that merge and pull apart like liquid.
- Technique: `feGaussianBlur stdDeviation=10` then `feColorMatrix` alpha row `0 0 0 18 -7`; apply to the container, keep text outside it.
- Complexity: S.
- Support: the source warns SVG filters on HTML elements were limited in Safari (article is from 2015). Test it; SVG shapes are the safer subject.
- Reduced motion: blobs hold their end positions.
- Source: https://css-tricks.com/gooey-effect/

### 11. Refracting glass
- Looks like: a panel that bends what is behind it at the rim.
- Technique: `backdrop-filter: url(#f)` with `feDisplacementMap` plus blur; plain `blur()` as the base.
- Complexity: M to L.
- Support: `backdrop-filter` 76 / 103 / 18. The `url()` displacement form is reportedly reliable only in Chromium; I did not verify that.
- Reduced motion: stop any morphing. Also honor `prefers-reduced-transparency` with a solid fill, and check text contrast.
- Source: https://blog.master.dev/liquid-glass-on-the-web/

### 12. Dither and e-ink
- Looks like: 1-bit images with crosshatch-like Bayer texture or organic Atkinson speckle.
- Technique: Bayer matrix threshold (per pixel, shader or canvas) or error diffusion (sequential, CPU canvas). Blue noise can be a precomputed 64x64 tile.
- Complexity: M.
- Support: canvas everywhere; `OffscreenCanvas` 69 / 105 / 16.4.
- Reduced motion: dither one still frame.
- Sources: https://surma.dev/things/ditherpunk/ and https://tympanus.net/codrops/2026/01/04/efecto-building-real-time-ascii-and-dithering-effects-with-webgl-shaders/

### 13. CRT overlay
- Looks like: scanlines, RGB mask, faint flicker and color fringe.
- Technique: `::before` stacked `linear-gradient`s, `::after` opacity flicker, two offset `text-shadow`s. Add `pointer-events: none`.
- Complexity: S.
- Support: basic CSS.
- Reduced motion: scanlines only. No flicker, ever, under this setting; the source loops it every 0.15 s, which is also a flash hazard worth toning down by default.
- Source: https://aleclownes.com/2017/02/01/crt-display.html

### 14. Riso misregistration
- Looks like: two spot-color halftone plates sitting a pixel or two off, drifting.
- Technique: `radial-gradient` dots with `background-size`, offset second layer, `mix-blend-mode: multiply` (my addition), tiny `translate` keyframes with different durations.
- Complexity: S.
- Support: `mix-blend-mode` 41 / 32 / 8.
- Reduced motion: keep the fixed offset, drop the drift.
- Source: https://jonathanstephens.us/play/riso/

## Shader backgrounds

### 15. Domain-warped noise field
- Looks like: slow marbled ink or aurora.
- Technique: one full-screen triangle, fragment shader `fbm(p + 4.0*q)` where `q` is two offset fbm calls; three color uniforms read from CSS tokens. Render at half resolution and pause off-screen.
- Complexity: M.
- Support: WebGL everywhere; no WebGPU needed.
- Reduced motion: draw one frame.
- Source: https://iquilezles.org/articles/warp/
- Shortcut option: Paper Shaders (mesh gradient, dot orbit), zero dependencies, Apache 2.0, has a vanilla package; pin the version. Using it with no build step was not checked. https://github.com/paper-design/shaders

### 16. Living engraving
- Looks like: drifting cell shapes filled with crosshatch strokes and grain, like an animated etching, recolored by a gradient map.
- Technique: warped UVs into Voronoi, eased sawtooth hatching, noise threshold, gradient-map texture, low-res pass. Source uses Three.js TSL; port to GLSL.
- Complexity: L.
- Support: GLSL port runs on WebGL. WebGPU is 144 / 141 partial / 26.
- Reduced motion: one frame.
- Source: https://tympanus.net/codrops/2026/12/03/procedural-organic-texture/

## Text

### 17. Scramble decode
- Looks like: a label resolves left to right out of random glyphs on hover or entry.
- Technique: `requestAnimationFrame` reveal; real text in `aria-label` or a visually hidden copy; monospace to avoid reflow.
- Complexity: S.
- Support: all.
- Reduced motion: do not attach the listeners.
- Source: https://craftofui.substack.com/p/muddling-your-words

### 18. Variable-font proximity
- Looks like: letters swell in weight as the cursor passes.
- Technique: split into spans, map pointer distance to `font-variation-settings` per letter. The source is React; the vanilla loop is about 30 lines (my estimate). Needs a variable font; segment with `Intl.Segmenter` (87 / 125 / 14.1).
- Complexity: M.
- Support: `font-variation-settings` 62 / 62 / 11.
- Reduced motion: fixed weight.
- Source: https://21st.dev/@danielpetho/components/variable-font-cursor-proximity.md

### 19. Ghost-trail type
- Looks like: outlined copies of letters trail behind, ripple, and travel down the page to land as solid letters elsewhere.
- Technique: cache glyphs to offscreen canvas, redraw in sine-shifted horizontal slices, place ghosts along Bezier paths by scroll position. The source drives it with GSAP; `requestAnimationFrame` would do.
- Complexity: L.
- Support: canvas 2D.
- Reduced motion: solid letters, no ghosts.
- Source: https://tympanus.net/codrops/2026/10/13/scroll-driven-ghost-trails/

### 20. Span-free text effects
- Looks like: a highlight sweep, typewriter cursor wash or search glow moving through live text without touching the DOM.
- Technique: `Range` + `new Highlight()` + `::highlight(name)`; only paint-level properties such as color, decoration and shadow.
- Complexity: S.
- Support: 105 / 140 (`::highlight` selector 149) / 17.2.
- Reduced motion: apply the final highlight at once.
- Source: https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API

## Watch list

### 21. HTML-in-canvas
- Looks like: a real, clickable form that ripples, dissolves or goes CRT, because the DOM itself is the shader texture.
- Technique: `drawElementImage`, the `paint` event, `canvas.requestPaint()`, `getElementTransform()`.
- Complexity: L.
- Support: 157 / no / no. Progressive enhancement only.
- Reduced motion: plain DOM.
- Source: https://developer.chrome.com/docs/web-platform/html-in-canvas

## Combinations to try (my ideas, untested, no source)

- **E-ink page turn:** a cross-document transition (4) that flashes once to inverted 1-bit (12) and settles. A single inversion only, and a plain fade under reduced motion.
- **Press registration:** riso plates (14) start 12 px apart and snap into register on a spring (7) as the block scrolls into view (1).
- **One grain token:** a single noise tile reused by gradients (9), glass (11) and shader output (15) so every surface shares a paper stock.
- **Ink theme swap:** the circular wipe (3) with a goo-filtered edge. Likely needs a mask instead of `clip-path`.

## Top 5 for the library

1. **Cross-document and same-document view transitions (3 + 4).** A few lines, now in all three engines, and a plain navigation when unsupported.
2. **Scroll-driven reveal (1).** Newly Baseline, CSS only, and replaces scroll-listener scripts.
3. **Spring tokens (7).** Every other component can use them; it is a set of variables, so it skillifies cleanly next to color palettes.
4. **Paper kit: grain, riso, dither (9, 14, 12).** Gives the library a look of its own, and the three share noise and halftone primitives.
5. **Domain-warp background (15).** One small shader driven by palette tokens covers many hero backgrounds.

Left out of the top 5 for reach: scroll-triggered (2), element-scoped transitions (5) and HTML-in-canvas (21) are Chromium only.
