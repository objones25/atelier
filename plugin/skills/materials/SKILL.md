---
name: materials
description: Surface materials and print effects to lay over or under any element - paper/film grain, risograph overprint, halftone dot fills, two-tone dithered/halftone/engraved images, hatch patterns for charts, CRT scanlines with phosphor bloom, letterpress deboss, cut-paper heroes and empty states, scroll-driven press registration, and graph-paper/blueprint backgrounds. Use when a UI, dashboard, chart or hero looks flat or generic and needs a physical, printed or screen texture, or charts must stay readable without color.
---

# materials

| Piece | What it does | Files |
| --- | --- | --- |
| paper-grain | Speckle over or under a surface | `${CLAUDE_SKILL_DIR}/pieces/paper-grain/paper-grain.css` |
| riso-overprint | Two misregistered inks, type and bars | `${CLAUDE_SKILL_DIR}/pieces/riso-overprint/riso-overprint.css` |
| halftone-fill | Dot screen driven by a 0-1 value | `${CLAUDE_SKILL_DIR}/pieces/halftone-fill/halftone-fill.css` |
| tone-screen | Photo redrawn as dither, dots or engraved lines | `${CLAUDE_SKILL_DIR}/pieces/tone-screen/tone-screen.js` + foundations `atelier.js` |
| engraving-hatch | Six color-free chart patterns, hatched shadow | `${CLAUDE_SKILL_DIR}/pieces/engraving-hatch/engraving-hatch.css` |
| hatch-patterns-svg | The same six patterns as SVG fills | `${CLAUDE_SKILL_DIR}/pieces/hatch-patterns-svg/hatch-patterns-svg.js` |
| press-reveal | Plates slide into register on scroll | `${CLAUDE_SKILL_DIR}/pieces/press-reveal/press-reveal.css` |
| letterpress-deboss | Pressed type, wells and keys | `${CLAUDE_SKILL_DIR}/pieces/letterpress-deboss/letterpress-deboss.css` |
| heading-overprint | Second ink behind headings, by theme token | `${CLAUDE_SKILL_DIR}/pieces/heading-overprint/heading-overprint.css` |
| cut-paper | Layered cut-outs for heroes and empty states | `${CLAUDE_SKILL_DIR}/pieces/cut-paper/cut-paper.css` |
| crt-screen | Scanlines, vignette, bloom | `${CLAUDE_SKILL_DIR}/pieces/crt-screen/crt-screen.css` |
| drafting-sheet | Graph, dot, iso, ledger paper and title block | `${CLAUDE_SKILL_DIR}/pieces/drafting-sheet/drafting-sheet.css` |
| drawing-pens | Four stroke weights and three line types for SVG diagrams | `${CLAUDE_SKILL_DIR}/pieces/drawing-pens/drawing-pens.css` |
| pen-stroke | Seeded hand-drawn lines, boxes and ellipses that say "estimate" | `${CLAUDE_SKILL_DIR}/pieces/pen-stroke/pen-stroke.js` |

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Install
1. Copy the piece's files into the project. Read its README for the snippet and knobs.
2. Load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` first (and a theme file if wanted). If the project has its own variables, map them instead: `--bg --surface --ink --ink-3 --line --line-strong --accent --bad --viz-2 --viz-seq-hi --grain-opacity --font-mono`, plus `--space-*`, `--radius-m`, `--dur-4`, `--ease-spring` where used.
3. On your own dark theme set `--riso-overprint-blend: screen`.
4. `crt-screen` belongs inside `data-theme="phosphor"` and a real blueprint inside `data-theme="blueprint"`; load those theme files.
5. For a textured page rather than a panel, the drafting-sheet and riso-overprint READMEs give `--backdrop` values.
6. Open the page and look at it at 100% zoom; textures alias differently when scaled.

## Taste rules
- One material per surface, and one loud material per screen.
- Texture goes on large quiet areas. Behind small text, use `paper-grain--under` or none.
- A texture should mean something: halftone for quantity, hatch for category, drafting paper for drawings, CRT for a live machine.
- Numbers stay in real text on a solid chip or beside the fill.
- `::before`/`::after` collide: paper-grain uses after; halftone-fill and the hatch shadow use before; crt-screen and press-reveal use both. Nest elements to combine.
