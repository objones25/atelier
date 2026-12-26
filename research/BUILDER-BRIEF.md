# Builder brief (shared by every kit builder)

You are building one kit of **atelier**, a design library built in this repo and shipped as the atelier Claude Code plugin in plugin/. Each kit is a skill other agents load to drop your pieces into real dashboards and apps, so the README snippet and SKILL.md instructions matter as much as the demo.

Read first, fully:
- CONVENTIONS.md (the rules; the checker enforces them)
- plugin/skills/foundations/assets/tokens.css and one or two files in themes/ (see the folder)
- plugin/skills/foundations/assets/atelier.js and plugin/gallery/demo-chrome.js
- The research files in research/ relevant to your kit (cite their source URLs in READMEs; do not invent URLs)

Stay inside your own folder `plugin/skills/<your-kit>/`. Do not edit foundations, gallery, scripts, CONVENTIONS.md or other kits. If something shared is broken or missing, say so in your final report instead of patching it.

Quality bar:
- Each piece earns its place: a designer would reuse it. Prefer fewer, finished pieces over many thin ones.
- It must look deliberate in every theme, including phosphor (mono, steps easing) and eink (greyscale). Check by loading demos with `?theme=<name>` (screenshots with Playwright are welcome; `node_modules/playwright` is installed in the repo root).
- Avoid AI-template tells: no purple gradients, no glow-everything, no gradient text, no emoji labels, no uppercase tracked micro-labels everywhere, no generic "Lorem"/"Acme" data. Demos use realistic, specific content (a deploy queue, a lab's sensor readings, a newsroom's publish log).
- Demos show at least two realistic contexts for the piece (e.g. in a dense dashboard row and as a hero element).
- Versions: for at least one piece, build a v1, critique it honestly, build a better v2. Keep `<piece>.v1.css`/`.v1.js` next to the current file and explain in the README `## Versions` section what changed and why.

Before you finish:
1. Run `node scripts/check.mjs --quick`. Fix every failure that names your kit's pieces. Ignore failures in other kits (they are being built in parallel).
2. Write `plugin/skills/<your-kit>/SKILL.md` per CONVENTIONS.md: frontmatter name equals folder, description says when an agent should use it; body has the pieces table, install steps (copy which files, require tokens.css or map the project's own CSS variables onto the contract) and taste rules.

Final report (under 15 lines): pieces built (one line each), which has versions and why v2 wins, check output for your pieces, anything shared that was broken, and what you'd build next.
