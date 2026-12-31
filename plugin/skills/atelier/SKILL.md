---
name: atelier
description: Designs and builds HTML, CSS and JavaScript interfaces from a drop-in library of themes on one token contract, a theme forge that passes WCAG contrast, and pieces for motion, print textures, canvas backgrounds, charts, evidence figures (is a change real, which units differ, will a target be met), live instruments, app components, page layouts, type and network views, engraved buildings, streets, skylines and bridges, vehicles, spacecraft, science-fiction subjects, animals, trees, lakes, rivers and mountains. Use for design or restyling requests, a color theme or palette, a dashboard, a chart, an animation, a texture or background, a UI component or page layout, an animal, landscape, building, bridge, vehicle or spacecraft drawing; when a page or section looks generic, boring or AI-made, or should be more interesting or exciting; or when the user names a piece or theme from this library or asks to see it.
---

# Atelier

A router. Read the rules, find the subject's own image, then scan every piece's one-line summary. `atlas.json` is one long line, so print it with this command instead of opening it:

```bash
node -e "for (const n of require('${CLAUDE_PLUGIN_ROOT}/gallery/atlas.json').nodes) console.log(n.area, n.id, n.summary.slice(0, 90))"
```

Open the READMEs of the few that could carry the image; for a whole page, look in at least two kits. Then invoke or read the `SKILL.md` of each kit you use, because rules that hold for the whole kit are written only there.

## Rules that hold

### The look comes from the subject

A look picked from a menu of styles (a green terminal, paper and ink, a dark instrument panel) has been rejected. A theme here is a contrast-safe starting palette, never the answer.

- Write the direction from the page's subject first (with the `page-direction` skill if it is installed). Then retune the closest theme's accent, type or texture until the page could not be about anything else, or forge a theme from the subject.
- Two pages in one session never share a theme unchanged.
- A portfolio or project showcase takes no theme. Its pieces sit in a plain frame.
- Per screen: one theme (plus at most one nested for contrast), one moment fed by the project's own data (an instrument, a field or a hero chart), at most one material, and motion for entrances and state changes only. Nothing loops behind text people are reading.

### Aim higher than the request

The usual failure is a page assembled from pasted snippets: a theme taken from the table, three pieces dropped in at their demo defaults. Every page built that way looks like the gallery. For a new page or a restyle, work through these steps before building it, and show the user steps 1 to 3 in a few lines. To add a piece or two to a page that keeps its look, go straight to the install checklist.

1. **The goal beyond the goal.** One line on what the page is for, past what was asked. "A dashboard of build times" is for "a team that notices a slow build the day it lands". Find it in the project, its data and the conversation. It decides what the page's one moment is.
2. **What an expert in the subject would do.** Name concrete moves from the subject's own trade, not a job title. A timetable designer sets times in tabular figures on a fixed grid and marks delays in the margin. A museum label gives a date, a material and one sentence. Find two or three such moves, then the pieces, knobs and tokens that carry them.
3. **Three directions that differ.** One line each, each drawn from a different source in the subject: its materials, its instruments, its era, its documents. Beside them, write the generic page this request would get by default, and drop any direction close to it. Pick one and say why. Draw each direction as a quick running sketch with the project's real data and open them, so the user reacts to something real rather than a description. Keep sketches in a temporary folder outside the project, so real records don't end up in a commit. Where no browser can open for the user (a remote or headless session), give them screenshots or the file paths. Offer the gallery link too (see "Show the library"). Ask them to choose only when the choice changes what they get; otherwise state the pick and go on.
4. **Recombine, then retune.** No piece ships at its demo defaults. Use a piece for something its demo doesn't show (`field-contour` drawn from the project's own grid, `split-flap` for a job queue, a chart printed through `riso-overprint`), or pair kits that no single kit suggests. Change knobs, accent, type and `--ease-*` until the page could not be moved onto another subject.

**Test the image.** Someone should recognize it before reading a word, and it should make sense for this subject. If the subject already has a form (a map, a score, a ship), draw that form; don't swap it for a chart or a library piece. Pieces are material to adapt, and drawing your own is fine.

For a large or high-stakes page, add range: after the first draft, review it in turn as an editor (what to cut), a hurried user of this data (what they can't find in five seconds) and a print designer (type, grid, rhythm), then fold the findings into one revision.

Before handing back, pass these checks. "Looks good" is not one of them.

- Screenshots at 1440 and 390, opened and looked at.
- A list of each piece used and what changed from its README snippet. A piece used unchanged needs a reason.
- Every number on the page comes from the project's data or is labelled as sample.
- Zero console errors, and `check-theme.mjs` prints "all 23 pairs pass" for the page's theme. In an existing app, that is the scratch copy described below.

### Install checklist

Adding pieces to an existing app or site? Keep its look, and do steps 1 to 4 this way:

- **Step 1:** always load `tokens.css`; pieces read its spacing, radius and motion tokens with no fallback. For the `[data-theme="brand"]` block, copy the shipped theme closest to the app, light or dark to match, and replace its colors and fonts with the app's variables. Keep its `color-scheme` line, because some pieces pick their colors with `light-dark()`. If the app switches between light and dark, write a block for each.
- **Step 2:** `check-theme.mjs` can't read `var()`. Make a scratch copy of the block with the app's real color values as oklch, hex or rgb, and check that. Correct a failing pair in the brand block too. The `theme_contrast` hook may ask for literal colors in the brand block; keep the variables there, since the scratch copy is the check.
- **Step 3:** skip it, unless you kept one of the theme's fonts.
- **Step 4:** put `data-theme="brand"` on an element around the pieces, not on `<html>`, so names both sides use (shadcn also has `--accent`) keep the app's values everywhere else.

If the request is to restyle the app, its theme does change: follow "Aim higher than the request" first. A new palette alone won't fix a page that looks generic.

Copy this checklist and tick it off:

```text
- [ ] 1. Theme: does the project already have CSS variables (Tailwind, shadcn --background, a brand file)?
        no  -> copy ${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css and a theme from its themes/ folder (or forge one)
        yes -> copy ${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css, then map the project's variables onto the contract in one [data-theme="brand"] block
- [ ] 2. Check the theme file: node "${CLAUDE_PLUGIN_ROOT}/scripts/check-theme.mjs" <theme.css>
        If any pair fails, change that foreground's lightness and repeat step 2 until it prints "all 23 pairs pass".
- [ ] 3. Add the Google Fonts <link> from the theme file's first comment.
- [ ] 4. Put data-theme="<name>" on <html> or on a section.
- [ ] 5. For each piece: copy the files its README (skills/<kit>/pieces/<piece>/README.md) lists, paste its snippet, swap in real data.
- [ ] 6. Load the page in a browser. Zero console errors; then once with reduced motion on.
        If a piece shows paper colors inside a dark theme, a theme file was loaded before tokens.css or a token is missing: go back to step 1.
```

Why each step:

- Step 1: tokens use zero specificity, so load order doesn't matter, and each themed element paints its own ground, ink and text face. Themes nest.
- Step 2: mapped brand colors are where contrast fails. This plugin's `theme_contrast` hook also runs it after every edit to a theme file and reports failing pairs.
- Step 3: without the link, text falls back to Georgia or the system font, and the theme loses its character.
- Step 5: JS pieces that read colors also need `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, loaded first as a classic `<script>`. Some kits share a core file (dataviz `assets/viz-core.*`, which evidence uses too, fields `field-base.js`, instruments `assets/instrument.js`, networks `assets/graph-core.js` with `net-ui.js`). Snippets are starting points: keep their structure and class names so the CSS applies, then retune knobs and content (step 4 of "Aim higher than the request").
- `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/base.css` is optional. It adds headings, links, focus rings, and each theme's structure (`--backdrop` grids and scanlines, `--heading-rule`). Panels you build use `border: var(--frame)`, so swiss and kinari drop their boxes while eink and brutalist draw hard ones.

## Kits

| Kit | Covers | Invoke | Folder |
|---|---|---|---|
| foundations | The token contract, themes, base styles, theme forge | `/atelier:foundations` | `${CLAUDE_PLUGIN_ROOT}/skills/foundations/` |
| components | App parts: command palette, toasts, data table, log tail, diff, menus, forms | `/atelier:components` | `${CLAUDE_PLUGIN_ROOT}/skills/components/` |
| dataviz | Small SVG charts: KPI tile, sparkline, bullet, horizon, heatmap, line, fan, forecasts that moved, limit bank, signal stack | `/atelier:dataviz` | `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/` |
| layouts | Whole pages: app shell, ops grid, long read, docs, settings, wall board, status page, strip map, shift desk, month close, public account | `/atelier:layouts` | `${CLAUDE_PLUGIN_ROOT}/skills/layouts/` |
| motion | Entrances, reorder and morph transitions, digit rolls, change fades, press feel, following a path, a route against its plan, a blocked button that shows why | `/atelier:motion` | `${CLAUDE_PLUGIN_ROOT}/skills/motion/` |
| type | Specimens, fitted headlines, editorial details, aligned numerals, footnotes, middle truncation, cross-references, clauses | `/atelier:type` | `${CLAUDE_PLUGIN_ROOT}/skills/type/` |
| fields | Canvas backgrounds and data fields: contour, flow, rain, dots, engraving, colour stripes, unit dots, arrival times on a map, ink-drop marbling | `/atelier:fields` | `${CLAUDE_PLUGIN_ROOT}/skills/fields/` |
| materials | Print and screen textures: grain, riso, halftone, dither, hatching, CRT | `/atelier:materials` | `${CLAUDE_PLUGIN_ROOT}/skills/materials/` |
| instruments | Live state: split-flap, dials, seven-segment, strip chart, receipt log, annunciator | `/atelier:instruments` | `${CLAUDE_PLUGIN_ROOT}/skills/instruments/` |
| networks | Linked data: neighbourhoods, paths, dependency trees, layer maps, matrices | `/atelier:networks` | `${CLAUDE_PLUGIN_ROOT}/skills/networks/` |
| structures | Engraved buildings, streets and bridges: progress bars (crane, lift bridge), a truss capacity gauge, status by flat, room or house, skylines by hour or by year, a cloverleaf queue, facade elevation | `/atelier:structures` | `${CLAUDE_PLUGIN_ROOT}/skills/structures/` |
| creatures | Animals as engraved natural-history plates, live in WebGL2: snake, shark, T. rex, eagle, octopus and others | `/atelier:creatures` | `${CLAUDE_PLUGIN_ROOT}/skills/creatures/` |
| evidence | Figures that work out a finding: real change or noise, units that differ, forecast record, retention, survival, what moved a total, target pace | `/atelier:evidence` | `${CLAUDE_PLUGIN_ROOT}/skills/evidence/` |
| vehicles | Road, rail and building-site vehicles as engraved plates, live in WebGL2: a New York subway car, a diesel switcher, an excavator, an aerial ladder truck | `/atelier:vehicles` | `${CLAUDE_PLUGIN_ROOT}/skills/vehicles/` |
| craft | Water, air and space craft as engraved plates, live in WebGL2: a schooner, a submarine, a light plane, a Zeppelin, the Apollo lunar module; and in SVG a freighter's load line, one value against several named limits | `/atelier:craft` | `${CLAUDE_PLUGIN_ROOT}/skills/craft/` |
| scifi | Science-fiction subjects as engraved plates, live in WebGL2: a pulse ship, a job orrery, a rail-swinging robot progress bar, a cyborg beetle and manta, an approval airlock. Its invented alien is in creatures | `/atelier:scifi` | `${CLAUDE_PLUGIN_ROOT}/skills/scifi/` |
| nature | Trees, a lake, a stream and real mountains as engraved plates, and a river gauge with its flood levels | `/atelier:nature` | `${CLAUDE_PLUGIN_ROOT}/skills/nature/` |

Each folder holds `SKILL.md` (the piece table and install steps) and `pieces/<piece>/` with `README.md` (snippet, knobs, accessibility), the files to copy and `demo.html`. If invoking the kit skill does nothing, read its `SKILL.md` from that folder. To find a piece by name, list `${CLAUDE_PLUGIN_ROOT}/skills/*/pieces/`.

In kit and piece files, CLAUDE_PLUGIN_ROOT means `${CLAUDE_PLUGIN_ROOT}/` and CLAUDE_SKILL_DIR means that kit's folder; neither is substituted in files you open.

For charts, read the tables in atelier's dataviz and evidence kits before choosing a form. If no row answers the question (how two measures relate, for example, needs a scatter plot), don't force the nearest piece: choose the form with a general chart skill if one is installed, and draw it with the theme's tokens. A general chart skill can also check the result.

## Themes

Sixteen, one file each in `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/themes/`.

| Theme | World | Mode |
|---|---|---|
| paper | editorial ink on warm stock | light |
| phosphor | green CRT terminal; motion in `steps()` | dark |
| blueprint | white linework on drafting blue, yellow pencil, grid backdrop | dark |
| riso | two-drum risograph print, offset shadows, dot backdrop | light |
| swiss | white, black, one red, no boxes, heavy heading rules | light |
| nocturne | instrument panel at night, amber indicator | dark |
| eink | greyscale reading device, hard boxes; motion flashes | light |
| museum | gallery wall and object label, oxblood, slow | light |
| almanac | 1970s annual report: cream, brown, orange, mustard, teal | light |
| kinari | Japanese quiet: unbleached stock, sumi, one vermilion, no boxes | light |
| broadsheet | newspaper: newsprint, double rules, grotesk headlines | light |
| brutalist | browser defaults, link blue, Times; no motion at all | light |
| fineliner | modern sheet drawn in black hairlines and one blue pen; pen-stroke easing | light |
| maison | fashion lookbook: ivory, one plum-black ink, Garamond, no boxes | light |
| crayon | white line on a black wall, one turquoise, outlines instead of fills, slow strokes | dark |
| affiche | exhibition poster: mint ground, black 2px frames, violet, fast hard cuts | light |

Forge a theme from a seed: `node "${CLAUDE_PLUGIN_ROOT}/scripts/forge-cli.mjs" --name <name> --seed "<subject>" [--dark] [--pairing editorial|instrument|grotesk|technical|print|terminal|book] > <name>.css`. It fills every token and repairs lightness until all 23 contrast pairs pass. A world with a concept (a print process, a device) is written by hand from the closest theme. Change its `--ease-*` and `--frame` too, because a world is also how it moves and how it draws a panel.

## Show the library

When the user wants to see the designs, or is choosing a direction and hasn't seen them this session, show them running. From the plugin:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/serve.mjs"                      # local gallery; --piece <name>, --theme <name>, --no-open
node "${CLAUDE_PLUGIN_ROOT}/scripts/bundle-gallery.mjs" <out.html>  # one self-contained page, to share
```

Details, and how to publish the bundle as a Claude artifact: [references/show-the-library.md](references/show-the-library.md).

## Rules for pieces you add or change

Each rule keeps a piece working in every theme.

- No color literals in a piece. Use tokens, `color-mix(in oklch, var(--accent) 30%, transparent)` or `oklch(from var(--accent) l c h / 0.5)`. A literal breaks at least one of the sixteen themes.
- A knob is a `--<piece>-<knob>` property that defaults to a token. Theme-level tokens for one page would leak into every other piece.
- Read tokens from the element, not `:root`, because themes can wrap one section.
- Two-series charts use `--viz-1` (always the accent hue) and `--viz-2`. Status needs a glyph, word or pattern as well as color, because eink is greyscale.
- Anything that animates has a `prefers-reduced-motion` branch with a static state that still makes sense. `--dur-*` drop to 0 under reduced motion, and brutalist sets them to 0 always.
- Charts and instruments carry a text twin (a hidden table, `aria-label` or SVG `<title>`) with the real numbers, and rate-limit `aria-live` updates.
- Canvas and WebGL pieces pause offscreen and on hidden tabs, cap work per frame, redraw on `atelier.onTheme()` and stop in `disconnectedCallback`.
- Text sits on a field or texture only when the field is dimmed (`--field-intensity`) or a surface is behind the text, because fields drop body text below 4.5:1 in several themes.

## Needs

Node 20 or later for the scripts (standard library only). Without Node the contrast hook stays silent, so check contrast in a browser instead. Google Fonts load from the network; offline projects self-host the families named in the theme file.
