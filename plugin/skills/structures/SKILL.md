---
name: structures
description: Buildings and cityscapes drawn as engraved line plates, live and themed only from tokens, as dependency-free custom elements. A tower crane that builds floor by floor as a determinate progress bar, a building's front elevation drawn line by line for portfolio and docs heroes or a 404, and a skyline whose light, shadows and lit windows follow date, hour and latitude. Use when a page wants architecture as its subject, a progress indicator with real units, or a header that carries the time of day. Not for maps, floor plans or charts.
---

# atelier structures

Buildings drawn with line alone: weight follows the depth behind an edge (ground, outline, openings, detail), recesses and cornices carry a hatched shadow, and there are no gradients or glows.

| piece | answers | element |
|---|---|---|
| crane-progress | how far along is it, floor by floor | `<crane-progress value max>` |
| elevation-plate | one building's front, drawn from a few numbers | `<elevation-plate bays floors>` |
| city-skyline | what time is it there, and who is still up | `<city-skyline time date lat>` |

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Install

1. Copy `${CLAUDE_SKILL_DIR}/assets/facade.js` (the facade grammar, needed by all three) and the piece's `.js` and `.css` from `${CLAUDE_SKILL_DIR}/pieces/<piece>/`.
2. Load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or map the project's variables onto the contract.
3. crane-progress and city-skyline redraw on a theme change through `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; load it first if the page switches themes.
4. Load `facade.js` before the piece.

## Taste rules

- One plate per view is the subject. Do not put a skyline behind text people are reading.
- The accent marks one thing per plate: the floor, the part or the building being looked at.
- Keep the captions that say what is sampled, sped up or invented.
- No sunsets in gradient, neon windows, twinkling, hard-hat mascots or confetti.
