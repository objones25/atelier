# Themes

## Tokens

The contract is `plugin/skills/foundations/assets/tokens.css`. A theme is one `[data-theme="<name>"]` block in `assets/themes/<name>.css` whose first comment holds its Google Fonts URL.

- Color: `--bg --surface --surface-2 --ink --ink-2 --ink-3 --line --line-strong --accent --accent-ink --accent-soft --focus --good --warn --bad --viz-1..6 --viz-seq-lo --viz-seq-hi`
- Type: `--font-body --font-display --font-mono`, weights, leading, `--text-*`
- Shape, all six in every theme: `--radius-control --radius-surface --radius-tag --corner-shape-control --corner-shape-surface --corner-shape-tag`. No two themes share the set (`scripts/shape-tokens.test.mjs`).
- Structure, set per theme because the defaults use `var()`: `--frame --heading-rule --heading-rule-gap --backdrop --backdrop-size --heading-overprint`
- Motion: `--ease-*` and `--dur-1..4`

## Contrast pairs

23 pairs, listed as `PAIRS` in `plugin/skills/foundations/pieces/theme-forge/forge.js`. `scripts/check.mjs` keeps its own copy.

- 4.5:1: `ink`, `ink-2`, `ink-3` on `bg` and `surface`; `ink`, `ink-2` on `surface-2`; `accent-ink` on `accent`; `ink` on `accent-soft`
- 3:1 on `bg`: `accent line-strong focus good warn bad viz-1..6 viz-seq-hi`

`--viz-1` has the accent's hue and `--viz-2` contrasts with it.

Check one file: `node plugin/scripts/check-theme.mjs <theme.css>`.

## Register a new theme

All of these, then `grep -rn "affiche" plugin scripts CONVENTIONS.md README.md` (the last theme added) to catch new lists.

- [ ] `plugin/skills/foundations/assets/themes/<name>.css`
- [ ] `plugin/gallery/demo-chrome.js`: `THEMES`, and its families in `FONTS`
- [ ] `plugin/skills/materials/pieces/riso-overprint/riso-overprint.css`: the multiply (light) or screen (dark) selector list
- [ ] `plugin/skills/motion/pieces/theme-wipe/demo.html`: the theme list
- [ ] `plugin/skills/fields/test/shoot.mjs`: the theme list
- [ ] `plugin/skills/foundations/SKILL.md`: the table, and the count in the text and description
- [ ] `plugin/skills/atelier/SKILL.md`: the table and count
- [ ] `plugin/gallery/dialects.html`: the count in the claim line
- [ ] `CONVENTIONS.md` and `README.md`: the list and count
- [ ] `npm run check` (rebuilds `manifest.json`), `node scripts/atlas-data.mjs`, `npm test`
