# Atelier conventions

This repo is the lab and the home of **atelier**, a Claude Code plugin. `plugin/` is everything that gets installed: the router skill, one skill per kit, the gallery, the user-facing scripts and the contrast hook. Nothing in it may point outside it (`scripts/plugin-paths.test.mjs`). Dev tools are in `scripts/`; `research/` and `review/` stay outside the plugin. Each kit folder in `plugin/skills/` has a SKILL.md and its pieces; the gallery in `plugin/gallery/` shows every piece live. `npm run check` enforces everything below; `npm test` runs the unit tests. Kit browser tests sit beside their kit (`plugin/skills/<kit>/test*`) and run from the repo root with `node`. Bump `version` in `plugin/.claude-plugin/plugin.json` on release.

## Layout

```
plugin/skills/<kit>/SKILL.md                 frontmatter: name (= folder), description (when to use it)
plugin/skills/<kit>/pieces/<piece>/demo.html standalone demo
plugin/skills/<kit>/pieces/<piece>/<piece>.css and/or <piece>.js   the reusable part
plugin/skills/<kit>/pieces/<piece>/README.md what it is for, snippet, knobs, accessibility, versions
```

Piece folder names are kebab-case and unique across the library.

## The token contract

Pieces read only the tokens in `plugin/skills/foundations/assets/tokens.css` (colors `--bg --surface --surface-2 --ink --ink-2 --ink-3 --line --line-strong --accent --accent-ink --accent-soft --focus --good --warn --bad --viz-1..6 --viz-seq-lo --viz-seq-hi`; type `--font-body --font-display --font-mono --text-xs..3xl --weight-* --leading* --tracking-display`; `--space-1..8`; `--radius-s/m/l --border-w --shadow-1/2`; shape roles `--radius-control|surface|tag` with `--corner-shape-control|surface|tag` (buttons, panels, labels: use the pair; see the top of tokens.css); motion `--ease-out --ease-in-out --ease-spring --dur-1..4`; `--grain-opacity`).

- No color literals in a piece's `.css` or `.js`: no hex, `rgb()`, `hsl()`, `oklch(<number>...)`. Derive with `color-mix(in oklch, var(--accent) 30%, transparent)` or relative color `oklch(from var(--accent) l c h / 0.5)`. `transparent`, `currentColor`, `black`/`white` inside a `mask` are fine.
- Piece-specific knobs are custom properties named `--<piece>-<knob>` with a token default, e.g. `--sparkline-stroke: var(--accent)`.
- Scope every class under a piece prefix: `.sparkline`, `.sparkline__label`. No bare element selectors except inside the piece root.
- A piece must look right in all sixteen themes (paper, phosphor, blueprint, riso, swiss, nocturne, eink, museum, almanac, kinari, broadsheet, brutalist, fineliner, maison, crayon, affiche; brutalist has zero motion). Themes can wrap a section, so read tokens from the element, never from `:root`.

## JS pieces

- Classic scripts or ES modules, no build step, no dependencies. Expose one function or a custom element.
- Canvas/WebGL pieces get colors through `atelier.token(el, '--accent')` or `atelier.rgb(el, '--accent')` from `plugin/skills/foundations/assets/atelier.js`, and redraw on `atelier.onTheme(cb)`.
- Clean up: cancel animation frames and observers when the element leaves the DOM (custom element `disconnectedCallback`, or a returned `destroy()`).
- Pause animation when offscreen (IntersectionObserver) or when the tab is hidden.
- Every loop has a bound: cap particle counts, frame work and retries.

## Motion and accessibility

- Any piece that animates (transition, @keyframes, requestAnimationFrame, View Transitions) contains a `prefers-reduced-motion` branch in its own css or js and shows a meaningful static state there. Durations from `--dur-*` already drop to 0 under reduced motion.
- Decorative canvases get `aria-hidden="true"`. Anything that shows data has a text twin (visually-hidden table, `aria-label`, or `<title>` in SVG) with the real numbers.
- Never use color alone for status: add a glyph, label or pattern.
- Numbers use `font-variant-numeric: tabular-nums`.
- Interactive parts are reachable by keyboard and show `:focus-visible`.

## demo.html

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Piece name · atelier</title>
  <script src="../../../../gallery/demo-chrome.js"></script>
  <link rel="stylesheet" href="piece.css">
</head>
<body> ... at least two realistic uses of the piece, with real-looking data, not lorem ipsum ... </body>
</html>
```

The chrome script loads tokens, base, all themes, fonts and `atelier.js`, and adds the theme switcher. Demos must load with zero console errors.

## README.md (per piece)

1. One paragraph: what it is and when to reach for it (and when not to).
2. `## Use` with a fenced `html` snippet that works when pasted into a page that has tokens.css, plus the files to copy.
3. `## Knobs`: the `--piece-*` properties and JS options.
4. `## Accessibility and motion`: what screen readers get, what reduced motion shows.
5. `## Versions`: if you kept older versions (`<piece>.v1.css` beside the current one), say what changed and why the current one wins.
6. `## Source`: the research idea or reference URL it came from, if any.

## SKILL.md (per kit)

Paths to plugin files are written `${CLAUDE_SKILL_DIR}/...` (own folder) or `${CLAUDE_PLUGIN_ROOT}/...`.

Frontmatter `name` and `description` (third person, says when to use it, under 1024 chars). Body: when to reach for this kit, a table of pieces (name, one line, files), the steps an agent follows to install a piece into a project (copy files, add tokens or map the project's existing variables onto the contract), and the rules that keep it looking designed rather than generic.
