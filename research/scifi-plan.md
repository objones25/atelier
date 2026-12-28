# Sci-fi plan: one ranking, kit split and first build

Written 2026-12-27. Question: which of the 37 subjects in the six `scifi-*.md` files should be built first, in which kit, and what has to exist before that?

## How the ranking was made

Twelve subjects have a silhouette. Fresh viewers with no project context each saw one image: three viewers at 64 px and one at 400 px. A subject passes when at least two of three name its category at 64 px and nobody takes it for a film or game design. The other 25 subjects have no silhouette, so their order is judgement.

A separate fact-check compared 90 rows of numbers with their sources: 78 matched, 9 did not and were corrected, and 3 were read off drawings that the checker did not re-measure. Numbers outside that sample are unchecked.

## Ranking

| # | Subject | File | State |
|---|---|---|---|
| 1 | `pulse-ship` | ships | passed, 3 of 3 |
| 2 | `courier-beetle` | cyborgs | passed, 3 of 3 |
| 3 | `job-orrery` | devices | passed, 2 of 3; the third said candelabrum |
| 4 | `mended-manta` | cyborgs | read as a manta by all; the machine wing shows only when large |
| 5 | `airlock-gate` | devices | read as an astronaut in a capsule; one of three said airlock |
| 6 | `line-brachiator` | robots | passed as a robot arm on a rail; the swing shows only when large |
| 7 | `creature-coil-colony` | aliens | not drawn yet |
| 8 | `creature-print-creeper` | aliens | not drawn yet |
| 9 | `ice-ark` | ships | not drawn yet |
| 10 | `isophote-hole` | worlds | not drawn yet |
| 11 | `grip-hand` | cyborgs | not drawn yet |
| 12 | `module-shifter` | robots | not drawn yet |
| 13 | `creature-house-weaver` | aliens | not drawn yet |
| 14 | `droplet-hauler` | ships | not drawn yet |
| 15 | `mirror-wheel` | worlds | not drawn yet |
| 16 | `fusion-probe` | ships | not drawn yet |
| 17 | `sprint-blade` | cyborgs | not drawn yet |
| 18 | `docking-port` | devices | not drawn yet |
| 19 | `rod-bank` | devices | not drawn yet |
| 20 | `ball-steward` | robots | not drawn yet |
| 21 | `swarm-sigil` | robots | not drawn yet |
| 22 | `clasp-hand` | cyborgs | not drawn yet |
| 23 | `throat-globe` | worlds | not drawn yet |
| 24 | `hull-board` | devices | not drawn yet |
| 25 | `flip-fighter` | ships | not drawn yet |
| 26 | `ankle-spring` | cyborgs | not drawn yet |
| 27 | `bola-liner` | ships | not drawn yet; its researcher expects a weak silhouette |
| 28 | `screw-serpent` | robots | not drawn yet; close to a real robot |
| 29 | `cryo-berth` | devices | not drawn yet; closest to known film designs |
| 30 | `shoe-colossus` | robots | read as an oil rig; one redraw left |
| 31 | `creature-quilt-frond` | aliens | read as farm crops; one redraw left |

Set aside: `ring-sail`, `creature-harp-floater`, `skylight-town` and `tether-climber` failed at 64 px twice. `tensegrity-scout` reads as NASA's SUPERball, and `creature-spar-tumbler` is the same mechanism. `skylight-town` and `tether-climber` were read correctly at 400 px, so they could return as page-wide plates that are never shown small.

No alien has passed. Draw and test `creature-coil-colony` and `creature-print-creeper` before building one.

## Kit split

One new kit, `scifi`, for everything drawn on the WebGL2 engraving runtime. A person looking for a spaceship or a cyborg looks by genre, and the helpers these subjects share live beside the runtime in `skills/creatures/assets/`, so splitting by geometry would gain nothing.

Exceptions go where their renderer and purpose already are: the aliens in `creatures`; `isophote-hole` in `fields`; `throat-globe` in `motion`; `hull-board` in `instruments`. The `scifi` `SKILL.md` and the router list them.

## First build

`pulse-ship`, `courier-beetle` and `job-orrery`. They share little: a hard machine driven by springs, a living body with machine parts, and an instrument that shows real data. Between them they test most of what later subjects need, and none needs a new material.

| Subject | Uses | Has to be written |
|---|---|---|
| `pulse-ship` | `lathe`, `prism`, `truss`, `row`; metal, vapour | a pulse clock driving two damped springs |
| `courier-beetle` | `loft`, `tension`, `twoBone`, `prism`, `lathe`, `bar`; existing hide and membrane materials, metal | nothing shared |
| `job-orrery` | `lathe`, `bar`; metal | `gear` and `meshAngle`; a base in metal until timber (32) exists |

`pulse-ship` was recognised as Project Orion, the published study it is drawn from. That is its source, and its caption should say so.

## What has to exist first

1. `machine-geom.js` and materials 25 to 29. As of 2026-12-27 both exist only as uncommitted work in another branch, which exports `prism`, `box`, `lathe`, `bar`, `wheel`, `wheelAngle`, `displayRate`, `truss` and `row`. Building starts after that branch merges. `sweep`, `hinge` and `cable` are planned there but not written.
2. Shared by several subjects, so written once with tests: a timed beat player, the damped spring clock, and small thruster puffs.
3. Later, when the first subject needs them: a raised join collar, a cut-open shell, a digit rig, a travelling wave, and stamping one part many times.

New materials asked for, three against a limit of four, none numbered yet: frost (`ice-ark`), gel (`creature-coil-colony`, `creature-house-weaver`) and living skin (`grip-hand`, `sprint-blade`, `ankle-spring`).

## Not known

- Script time per frame, for every subject. The budget is 4 ms.
- Whether the engraving rules look right; nothing has been rendered on the runtime.
- Motion timings, which are nearly all design values.
- Originality beyond the 12 silhouettes: comparisons with films and games are mostly from memory.
