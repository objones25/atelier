---
name: model
description: Research and build a live 3D engraved-plate model (an animal, robot, vehicle, machine or building) on the creatures runtime, tests first.
argument-hint: "<subject and its behaviour, e.g. 'orca breaching' or 'steam locomotive pulling away'>"
disable-model-invocation: true
---

Build a model of: $ARGUMENTS

Follow `.claude/rules/models.md`, `.claude/rules/pieces.md` and `.claude/rules/testing.md`.

1. **Research.** If `research/` has no section for this subject, dispatch a `subject-researcher`. Read the result and spot-check two numbers against their sources yourself.
2. **Check the spec.** Give a fresh agent only the research section and the rules, and ask what it would have to guess to build it. Send back the gaps that would change the shape, motion or meaning. After two rounds, take what is still open to the owner. The first two nature specs both failed this, one of them on a wrong formula.
3. **Build.** Dispatch a `piece-builder` with the research section, the kit (`creatures` for living things, `vehicles` for road and rail, `craft` for water, air and space, `structures` for buildings and bridges, `scifi` for invented or speculative machines, otherwise `machines`), the idle loop and the one behaviour. It writes tests first for the motion numbers. Tell it who owns the runtime files if another builder is working in the kit.
4. **Checkpoint.** The builder stops at a first version. Look at its screenshots and frame strip yourself. Name what still looks wrong against the failures table in the rules, and send it back once if the silhouette or mass is wrong.
5. **Show the owner.** Give working links (`/skills/<kit>/pieces/<name>/demo.html` under `npm run serve`) checked with curl, your critique, and both frame times (script and whole frame). After approval, send the builder back to finish, saying the look is approved.
6. **Integrate:** kit `SKILL.md` row, the topic in `scripts/atlas-data.mjs`, `node scripts/atlas-data.mjs`, a golden still (`node scripts/creature-goldens.test.mjs --update` after looking at it), the atlas silhouettes (`node scripts/atlas-silhouettes.mjs`), and `node scripts/qa-pieces.mjs --changed`. A subject in a new kit starts with `/kit`.

A model takes several rounds. Budget for them: the owner judges the face first, and the turtle's took three. Between rounds, re-render the face crop next to the chameleon's and say plainly what still looks wrong.
