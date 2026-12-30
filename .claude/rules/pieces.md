# Piece contract

Condensed from [CONVENTIONS.md](../../CONVENTIONS.md), which wins on any difference.

- [ ] Folder `plugin/skills/<kit>/pieces/<name>/`, kebab-case, name unique across kits.
- [ ] `demo.html`, `<name>.css` and/or `<name>.js`, `README.md`, a test file.
- [ ] Only tokens from `plugin/skills/foundations/assets/tokens.css`. No color literals.
- [ ] Knobs are `--<piece>-<knob>` with a token default, used as `var()` fallbacks, never declared on the piece.
- [ ] Classes scoped under the piece prefix.
- [ ] Tokens read from the element, not `:root`, because themes nest.
- [ ] No dependencies, no build step. One function or one custom element.
- [ ] Animation has a `prefers-reduced-motion` branch with a meaningful still state.
- [ ] Cleans up in `disconnectedCallback` or `destroy()`; pauses offscreen and on hidden tabs; every loop bounded.
- [ ] Full keyboard use with `:focus-visible`. Data has a text twin. Status never by color alone.
- [ ] Works in every theme and in forced colors; passes axe; no console errors.
- [ ] `demo.html` uses `gallery/demo-chrome.js` and shows two realistic uses, data labelled as sample.
- [ ] README: purpose, `## Use` with an `html` snippet that runs, `## Knobs`, `## Accessibility and motion`, `## Source` if there is one.

## Standards from review

Each of these failed in a built piece and was caught late. Check them before handing back.

- Text in the accent colour meets 4.5:1 on `--surface` as well as `--bg` in every theme. `--accent` is only guaranteed 3:1, so small accent text (links, numbers, labels) mixes toward ink: `color-mix(in oklch, var(--accent) 70%, var(--ink))`. Riso failed at 3.76:1.
- A number and its unit never split across lines ("5 °C", "9.2 °C", "12 kB"). Join them with a no-break space or `white-space: nowrap`, and check at 390 and at the in-between widths (1024 to 1280).
- Native controls take the theme: `accent-color` on checkboxes, radios and ranges. `check.mjs` fails on the browser's default blue.
- Positioning (tooltips, marks, pop-ups) is correct under a CSS-scaled ancestor. The gallery shows every demo scaled, so a piece is tested inside `transform: scale(0.5)`.
- A piece's styles never reach outside its own prefix, and a page's body class never collides with a piece or panel class. `.atlas a` once styled the whole atlas page.
- Hidden affordances (copy buttons, handles) take no layout space when hidden, so they can't wrap a line or leave a blank one.
- Demos: the hero is capped to a readable width, and sample data is plausible and labelled as sample. An unslop pass follows the last visual change, and anything it changes is reported.
- A piece cites its sources by URL in its README or test names, never by a path into `research/`, because `plugin/` may not point outside itself.
- Once three pieces carry the same helper, it moves into the kit's `assets/` with tests, and the copies are deleted in the same change.
- Every text that describes the drawing (key, caption, table, `describe()`) is written from one snapshot of the state. A traffic key updated every frame and its sentence every four seconds, so a pause left "steady" above "growing".
- Labels placed by measuring text are placed again when a font or stylesheet arrives late. `skyline-years` put them in different places from one load to the next.
- Input that can't be read is shown as unknown and never counted as good, so a summary doesn't say "all clear" over a value it failed to parse.
- SVG `fill` and `stroke` are not replaced in forced colours, and the harness skips contrast there. Set them to `CanvasText` or `Canvas` in a `forced-colors: active` block and look at a forced-colours screenshot. Strip-map's labels vanished until this was done.
