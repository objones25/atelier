---
name: nature
description: Trees, a lake view and a mountain stream drawn as engraved plates, live in WebGL2 and coloured only from theme tokens, as dependency-free custom elements (an oak in or out of leaf, a spruce, a dead snag, swaying in gusts; a far shore under a peak whose reflection the wind breaks up; flowing water over a ledge between boulders; a real named mountain lit by the sun; a river in section at its measured stage; a year of day, twilight and night for one place). Use when a landing hero, about page, empty state or 404 should have a real tree, a lake, a river or a named mountain as its subject, or a flood or field-station page should show a river's level against its flood stages and past crests, or a page should say whether it is light at a given hour through the year. Not for charts of several values, icons, game sprites, or animals (the creatures kit).
---

# atelier nature

Living and weathered things that are not animals, as engraved plates with their own proportions and motion.

| Element | What it does | Action on hover, focus or click | Files |
| --- | --- | --- | --- |
| `<engraved-tree>` | an oak, a spruce or a snag rooted in grass, swaying | a gust (none for the snag) | `pieces/engraved-tree/`, `assets/tree-geom.js` |
| `<lake-view>` | a far shore, a peak, reeds and their reflection, broken by the `wind` reading | a gust | `pieces/lake-view/`, `assets/tree-geom.js` |
| `<mountain-stream>` | a boulder stream with a small drop, foam, a pool and standing waves; no data | a leaf rides the reach | `pieces/mountain-stream/`, `assets/tree-geom.js` |
| `<peak-plate>` | Grand Teton, Half Dome or Mount Shasta from real elevation data, lit by the real sun (2D canvas, no WebGL2) | runs the day | `pieces/peak-plate/`, `assets/solar.js`, `assets/dem-grid.js` |
| `<river-gauge>` | a river cut across at one gauge: stage, staff gauge, flood levels, past crests, forecast (SVG, no WebGL2) | a crest raises the water to it | `pieces/river-gauge/` (load order in its README), `assets/nature-plate.js` |
| `<daylight-year>` | a year of night, twilights and day for one place in its clock time, with shifts or flights on top (SVG, no WebGL2) | picks a day | `pieces/daylight-year/`, `assets/solar.js` |

## Install

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

`<peak-plate>`, `<river-gauge>` and `<daylight-year>` do not use the steps below; their files and load order are in `pieces/peak-plate/README.md`, `pieces/river-gauge/README.md` and `pieces/daylight-year/README.md`.

1. Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; `${CLAUDE_SKILL_DIR}/assets/tree-geom.js`; and `${CLAUDE_SKILL_DIR}/pieces/engraved-tree/engraved-tree.js` `${CLAUDE_SKILL_DIR}/pieces/lake-view/lake-view.js` or `${CLAUDE_SKILL_DIR}/pieces/mountain-stream/mountain-stream.js`.
2. Load them as classic scripts in this order: `atelier.js`, `creature-geom.js`, `machine-geom.js`, `creature-base.js`, `tree-geom.js`, then the piece.
3. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme.
4. Give the element a width; its height follows from the view. Needs WebGL2.

## Taste rules

- One tree per view, on calm ground, with the words beside the crown and not over it.
- Set `--creature-paper` to the colour behind the element, or the plate shows as a panel.
- The branches carry no data. Only `height_m` may stand for a number.
