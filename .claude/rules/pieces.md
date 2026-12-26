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
