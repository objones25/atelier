---
name: structures
description: Buildings, houses, neighbourhoods, skylines, bridges and highway junctions drawn as engraved line plates, live and themed only from tokens, as dependency-free custom elements. Progress bars (a tower crane, a lift bridge), a capacity gauge (a truss bridge), status of many parts (an apartment block, a cutaway house, a street of houses), skylines that follow the sun or a release history, a cloverleaf traffic queue, and a facade elevation for a hero or 404. Use when a page wants architecture, a street, a bridge or a road as its subject. Not for geographic maps, floor plans or precise charts.
---

# atelier structures

Buildings drawn with line alone: weight follows the depth behind an edge (ground, outline, openings, detail), recesses and cornices carry a hatched shadow, and there are no gradients or glows. Bridges, streets and the road junction are drawn the same way.

| piece | answers | element |
|---|---|---|
| crane-progress | how far along is it, floor by floor | `<crane-progress value max>` |
| elevation-plate | one building's front, drawn from a few numbers | `<elevation-plate bays floors>` |
| city-skyline | what time is it there, and who is still up | `<city-skyline time date lat>` |
| skyline-years | what was added when, and how big it was | `<skyline-years unit noun>` with a table |
| slab-block | which of these units (2 to 370) need attention | `<slab-block label>` with a list |
| cutaway-house | which part of a system (up to 8) is affected | `<cutaway-house label>` with a list |
| street-lots | who is there, what kind, and who is active (up to 40) | `<street-lots bands unit>` with a list |
| lift-span | how far along is it, and is the way open | `<lift-span value max>` |
| truss-span | how close to the limit, and which member governs | `<truss-span load capacity unit>` |
| interchange | where is the queue forming | `<interchange-plan volumes>` |

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Choosing between similar pieces

- Progress: crane-progress when the job has steps worth naming (one floor each). lift-span when the point is "closed until done", or the share is a plain number.
- Skylines: city-skyline tells the time of day with a sampled city, so its buildings are not your data. skyline-years draws your own dated items, height for size.
- The state of many things: cutaway-house for up to 8 unlike parts people can picture as rooms. slab-block for many alike, addressable units with a status. street-lots when each record has a category and a quantity and is active or not; it shows no warning or urgent states.
- For numbers that must be compared or read off exactly, use a chart from the dataviz kit.

## Install

1. Copy `${CLAUDE_SKILL_DIR}/assets/facade.js` (the drawing grammar and element helpers, needed by every piece) and the piece's `.js` and `.css` from `${CLAUDE_SKILL_DIR}/pieces/<piece>/`. lift-span and truss-span also need `${CLAUDE_SKILL_DIR}/assets/truss.js`; street-lots also needs `street-lots-house.js` and interchange `interchange-sim.js`, both in the piece's folder.
2. Load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or map the project's variables onto the contract.
3. crane-progress, city-skyline, skyline-years, lift-span, truss-span and interchange redraw on a theme change through `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; load it first if the page switches themes.
4. Script order: `atelier.js` (if used), `facade.js`, then `truss.js`, `street-lots-house.js` or `interchange-sim.js` if the piece has one, then the piece.

## Taste rules

- One plate per view is the subject. Do not put a skyline behind text people are reading.
- The accent marks one thing per plate: the floor, the part or the building being looked at.
- Keep the captions that say what is sampled, sped up or invented.
- No sunsets in gradient, neon windows, twinkling, hard-hat mascots or confetti.
