---
name: foundations
description: Installs atelier's design-token contract (color, type, space, shape, motion) and its sixteen themes into a web project, or forges a new theme from a seed hue or project name. Use before adding any other atelier kit to a project, when a page or dashboard needs a coherent theme, light and dark, or a brand-like identity that passes WCAG contrast, or when mapping a project's existing CSS variables onto atelier's.
---

# Atelier foundations

Every atelier kit reads one set of CSS custom properties. Install that set once and any kit drops in, and any theme can restyle all of them.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Files

| File | What it is |
|---|---|
| `${CLAUDE_SKILL_DIR}/assets/tokens.css` | The contract with defaults (same values as paper). Required. |
| `${CLAUDE_SKILL_DIR}/assets/themes/<name>.css` | Sixteen themes, each scoped to `[data-theme="<name>"]`. The first comment line has its Google Fonts URL. |
| `${CLAUDE_SKILL_DIR}/assets/base.css` | Optional reset that applies tokens to body, headings, code, links and focus. |
| `${CLAUDE_SKILL_DIR}/assets/atelier.js` | Small helper JS kits use: `atelier.token()`, `atelier.rgb()`, `atelier.onTheme()`, `atelier.reducedMotion()`. |
| `${CLAUDE_SKILL_DIR}/pieces/theme-forge/` | Seed to a full theme that passes contrast; UI plus a pure `forge.js`. |

## Themes

| Theme | World | Mode | Type |
|---|---|---|---|
| paper | editorial ink on warm stock | light | Fraunces / Newsreader / IBM Plex Mono |
| phosphor | green CRT terminal; motion moves in `steps()` | dark | JetBrains Mono |
| blueprint | white linework on drafting blue, yellow pencil | dark | Space Grotesk / IBM Plex Mono |
| riso | two-drum risograph: fluorescent pink, medium blue, offset shadows | light | Bricolage Grotesque / Space Mono |
| swiss | white, black, one red, zero radius | light | Archivo / IBM Plex Mono |
| nocturne | instrument panel at night, amber indicator | dark | Instrument Serif / Geist / Geist Mono |
| eink | reading device, greyscale; motion flashes | light | Literata / IBM Plex Mono |
| museum | gallery wall and object label, oxblood accent, slow motion | light | Source Serif 4 / Libre Franklin / IBM Plex Mono |
| almanac | 1970s annual report, supergraphic oranges and teal | light | Libre Franklin / IBM Plex Mono |
| kinari | Japanese quiet, sumi and one vermilion, no boxes | light | Shippori Mincho / Zen Kaku Gothic New / IBM Plex Mono |
| broadsheet | newspaper, navy spot color, column rules | light | Schibsted Grotesk / Newsreader / IBM Plex Mono |
| brutalist | browser defaults, link blue, zero motion | light | Times (system) / Courier Prime |
| fineliner | modern sheet, black hairlines and one blue pen; strokes accelerate and settle | light | Inter Tight / IBM Plex Mono |
| maison | fashion lookbook, ivory and one plum-black ink, no boxes | light | EB Garamond / Jost / IBM Plex Mono |
| crayon | white line on a black wall, one turquoise, outlines instead of fills, long slow strokes | dark | Outfit / IBM Plex Mono |
| affiche | exhibition poster: mint ground, black 2px frames, violet, hard cuts and a small overshoot | light | Familjen Grotesk / IBM Plex Mono |

All sixteen pass the 23 WCAG 2 pairs that `${CLAUDE_PLUGIN_ROOT}/scripts/check-theme.mjs` measures (body text 4.5:1 on bg, surface and surface-2; marks 3:1).

## Install into a project

1. Copy `${CLAUDE_SKILL_DIR}/assets/tokens.css` and the theme files you want. Load tokens first, then themes.
2. Add the theme's Google Fonts `<link>` (URL in the theme's first comment). Load every family the theme names, or text falls back to Georgia or system fonts.
3. Put `data-theme="<name>"` on `<html>` or on any section. Themes nest, so a dark nocturne panel can sit inside a paper page.
4. If the project already has variables (Tailwind theme, shadcn `--background`, a brand file), don't duplicate them. Map them onto the contract in one block, `[data-theme="brand"] { --bg: var(--background); --ink: var(--foreground); --accent: var(--primary); ... }`, and fill the rest from the closest theme or the forge.
5. Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/check-theme.mjs <theme.css>`, or the project's own contrast check. The script can't read `var()`, so check a mapped block through a scratch copy with the real color values. Mapped brand colors are the most common source of failures.

## Make a new theme

- Quick identity (sets color, type, radii, corner shapes, frame, heading rule and backdrop, but not motion; it won't make a generic layout interesting): open `${CLAUDE_SKILL_DIR}/pieces/theme-forge/demo.html`, or call `forgeTheme({ name, hue: hueFromText(projectName), ... })`. It repairs lightness until all pairs pass.
- A world with a concept (a print process, a device, a place): write it by hand, starting from the closest existing theme. Change the motion tokens too, because character is also how things move (`steps()` for terminals, `steps(2, jump-none)` for e-ink).

## Taste rules

- One accent. It marks the moment, the active state and focus, and little else. Status colors are not decoration.
- Neutrals are tinted toward the world's hue (warm paper, blue drafting film), never pure grey unless the world is swiss or eink.
- Don't add tokens per page. If a kit needs a knob, it is `--<piece>-<knob>` defaulting to a contract token.
- Don't use the theme's display face for UI labels or numbers; use body or mono with `tabular-nums`.
