# Review brief

atelier is a design library whose lab is this repo; it ships as a Claude Code plugin from plugin/. Read CONVENTIONS.md and plugin/skills/atelier/SKILL.md first. Pieces live at plugin/skills/<kit>/pieces/<piece>/ (demo.html, README.md, css/js). Demos take `?theme=<paper|phosphor|blueprint|riso|swiss|nocturne|eink>` and `&bare` (no switcher).

Tools in the repo root:
- `node scripts/shot.mjs <path> <out.png> <theme> [width] [height]` takes a full-page screenshot (Playwright is installed).
- `node scripts/a11y.mjs [filter]` runs axe-core and writes review/a11y.json.
- `node scripts/check.mjs --quick` runs the structural, contrast and console checks.

Save screenshots to review/screens/<your-role>/. Do not edit any file under plugin/skills/, plugin/gallery/, or scripts/. You report; builders fix.

Findings go in review/<your-role>.md, grouped by kit, then piece. Each finding says:
- severity: blocker (broken, inaccessible, or embarrassing), fix (clearly worse than it should be), nit
- evidence: screenshot path, axe rule id, or the command and its output
- the concrete fix in one or two lines

End with a ranked "top 10 fixes across the library" list and a "cut" list of pieces that don't earn their place (with reasons). Be direct. A finding without evidence doesn't count.
