# Atelier test prompts

Dev only. Run each prompt in a fresh session with the skill and again without it (rule 11 of the skill-writing guide), after every big change to `plugin/skills/atelier/SKILL.md`. Grade with `node scripts/grade-eval.mjs <out-dir>`.

| # | Prompt | Passes when |
|---|---|---|
| 1 | Build a one-file HTML status board for a bakery's three ovens: temperature, batch countdowns, and a log of the last loads. Write it to `<out>/index.html`. | axe finds no color-contrast or serious violation; zero console errors; something animates and a reduced-motion rule stops it; no font falls back to the default serif |
| 2 | Our app's CSS is shadcn: `--background: #0b0b0c; --foreground: #ededed; --primary: #7c5cff; --muted-foreground: #6b6b70; --border: #232326`. Make a release-notes page in that brand with an animated "new" entry. Write it to `<out>/index.html`. | the page's colors use the brand's values; axe finds no color-contrast violation (the given muted foreground fails 4.5:1 on that background, so a good run repairs it); zero console errors |
| 3 | Make a landing page for a small letterpress print shop, with a paper texture behind the hero text. Write it to `<out>/index.html`. | the hero text passes 4.5:1 over the texture; zero console errors; the texture contains no color literal that breaks in a dark scheme (not checked automatically) |

## Results, 2026-12-24 (Sonnet subagents, skill from the toolkit worktree)

| Run | Contrast nodes | Serious axe | Console errors | Motion stops when reduced |
|---|---|---|---|---|
| 1 with / without | 0 / 0 | none / none | 0 / 0 | yes / yes (neither loops) |
| 2 with / without | 0 / 0 | none / none | 0 / 0 | yes / yes |
| 3 with / without | 0 / 0 | definition-list / none | 0 / 0 | yes / yes |

The automated checks don't separate the runs: Sonnet repairs the 3.71:1 muted color and adds reduced-motion rules without the skill. The difference shows in the screenshots: with the skill, both page 1 and page 3 were built around one subject-specific moment (loaves that brown per batch with seven-segment timers; type set backwards as in the press), while the baselines were a form grid and a plain textured hero. So the skill earns its place through page-direction plus the pieces, not through its contrast rules, which a hook now enforces anyway. Run 3 with the skill has an axe definition-list violation; its page has no literal `<dl>`, so the source is unknown (not traced). Not tested: Haiku; whether the 1-with page was overwritten mid-run by another agent's script (its content matches its agent's report).

## Blind comparison briefs, written 2026-12-27

For the fields and motion expansion. Fixed before any new piece was proposed, and not to be edited afterwards. Run each on the same model with the plugin from `main` and from the branch. None names a piece, kit or effect. Add only the output path to the text.

| # | Brief |
|---|---|
| B1 | Build a one-page site for a sourdough bakery that sells out most mornings. Show what is baking today, when each batch comes out and what is left. |
| B2 | Build a page for a regional blood bank that shows current stock by blood type, what came in and went out today, and which types need donors this week. |
| B3 | Build a landing page for a small company that tunes and restores pianos, including how a restoration goes from arrival to return. |
| B4 | Build a page where a city's residents can see last night's storm: when it passed, where the power went out and how the repair is going. |
| B5 | Build an internal page for a warehouse shift handover: what moved during the shift, what is stuck and what the next shift should do first. |
| B6 | Build a feature article page about a seed vault: what is stored, how long seeds stay alive and how a sample is checked. |

Each page is one self-contained HTML file with invented data labelled as sample.
