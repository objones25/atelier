---
name: scifi
description: Science-fiction subjects drawn as engraved plates, live in WebGL2 and coloured only from theme tokens, as dependency-free custom elements (a nuclear pulse ship, a clockwork orrery of scheduled jobs, a rail-swinging robot progress bar, a cyborg beetle, a mended manta ray, an approval airlock). Use when a page about space, launches, robotics, repair or research needs such a subject, or when job schedules, rollout progress or a two-stage approval deserve one large instrument. Not for real spacecraft (the craft kit), real animals (the creatures kit, which also holds the invented alien), dense dashboards, lists of many items or icons.
---

# atelier scifi

Invented or speculative machines and mended animals, drawn on the engraving runtime the creatures use. Three of them show real data.

| Element | What it is for | Action on hover, focus or click | Minimum width | Files |
| --- | --- | --- | --- | --- |
| `<pulse-ship>` | a release, a launch or a queue that works in beats; drawn after Project Orion, a study never flown | fires six charges; dispatches `pulse` after each | 360 px | `pieces/pulse-ship/` |
| `<job-orrery>` | up to eight scheduled jobs that can collide, on an ops or status page (`data` property) | winds forward 24 h, resting at each collision | 320 px | `pieces/job-orrery/` |
| `<line-brachiator>` | a progress bar for a migration or rollout long enough to watch (`value` 0 to 100) | gives its sway a swing; never changes the value | 340 px, best from 600 | `pieces/line-brachiator/` |
| `<airlock-gate>` | one two-stage approval, such as a deploy waiting on checks (`data` property); it approves nothing | replays the passage | 400 px | `pieces/airlock-gate/` |
| `<courier-beetle>` | a courier, a background job, an empty queue or a field-station report | takes off, makes one steered turn and lands | 320 px | `pieces/courier-beetle/` |
| `<mended-manta>` | a page about tracking, repair or recovery; an invented animal | banks toward its rebuilt wing | 340 px | `pieces/mended-manta/` |

None is meant for icon sizes: shrunk that far they turn to noise or read as something else.

For an invented alien, `<creature-sling-strider>` is in the creatures kit (`/atelier:creatures`).

## Install

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

1. Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and the piece's script from `${CLAUDE_SKILL_DIR}/pieces/<piece>/`.
2. Load them as classic scripts in this order: `atelier.js`, `creature-geom.js`, `machine-geom.js`, `creature-base.js`, then the piece.
3. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or define on your root the ones the runtime reads: `--ink --ink-2 --surface --accent --line-strong --focus --font-body --text-s --text-xs --space-1 --space-2 --space-3 --border-w --radius-control --corner-shape-control --dur-3`.
4. Give the element a width of at least its minimum; its height follows from the view. Needs WebGL2.
5. Read the piece's README for its data shape, events and knobs.

## Building a new subject

Follow "Building a new subject" in the craft kit's `SKILL.md` (`${CLAUDE_PLUGIN_ROOT}/skills/craft/SKILL.md`): the file shape, `machine-geom.js`, the materials and the checks are the same. A speculative subject still cites what it is drawn from, and labels the rest as design values.

## Taste rules

- One plate per view, as the subject, on calm ground. Never behind text.
- The page should be about the voyage, the machine or the data it shows. A robot on a billing page is decoration.
- Where a plate shows data, the caption and table carry it too; don't remove them.
- Say what is invented. Don't use a mended animal where a reader expects a field drawing.
