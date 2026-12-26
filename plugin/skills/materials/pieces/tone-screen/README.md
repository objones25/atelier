# Tone screen

`<tone-screen>` redraws a photograph in two token colors as ordered (Bayer 8x8) dither, a halftone dot screen or an engraved line screen whose strokes swell with tone. For article art, thumbnails on low-bandwidth or e-ink views, and heroes that must match the theme. Not for images where color carries information, or for screenshots of text.

## Use
Copy `tone-screen.js` and `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js` and load them after `tokens.css`.

```html
<script src="atelier.js"></script>
<script src="tone-screen.js" defer></script>
<tone-screen src="harbour.jpg" screen="lines" cell="6" alt="The harbour at dawn"></tone-screen>
```

## Knobs
- `screen`: `bayer` (default), `dots`, `lines`.
- `cell`: pixel size of one dot or line pitch, 1 to 24 (defaults 2, 7, 6).
- `src`, `alt`. The source must be same-origin, a `data:` URL, or served with CORS headers.
- `--tone-screen-ink: var(--ink)`, `--tone-screen-paper: var(--bg)`.

Marks cover shadows when the ink is dark and highlights when the ink is light, so photos never turn into negatives on dark themes. Redraws on resize and theme change. Drawing width is capped at 1600px.

## Accessibility and motion
The element is `role="img"` labelled by `alt`; the canvas is hidden from assistive tech. If the image cannot load, the alt text is shown and the error is logged. Still image, so there is no motion to reduce. A fine line screen can moire when the page is zoomed or scaled.

## Source
Dithering: https://surma.dev/things/ditherpunk/
