---
name: wave
description: Builds several atelier pieces at once with parallel builders, from research to a pull request, with a stop for the owner to judge the look. Use when adding a batch of pieces, a new kit's first pieces, or a set of related subjects. For one piece use build, and for one 3D model use model.
argument-hint: "<the pieces or subjects, and the kit>"
disable-model-invocation: true
---

Build this wave: $ARGUMENTS

If the `objones:agent-crew` skill is installed, load it for how to run parallel agents. This skill holds only what is particular to this repo. Work in one worktree for the wave ([parallel-work.md](../../rules/parallel-work.md)).

1. **Choose.** Show the owner a table: piece, the question it answers or the use it has, what drives it, the renderer, and whether its research is ready. Wait for a yes.
2. **Research.** One `subject-researcher` per missing subject. When two studies meet, such as houses and the lots they stand on, settle the conflicts yourself and write the decision into both files.
3. **Check the specs.** Do step 2 of [`/model`](../model/SKILL.md) for each one.
4. **Brief.** Fill in [brief.md](brief.md), save it outside the repo, and send one `piece-builder` per piece or tightly related pair. Code that two pieces share is written and tested before either starts.
5. **Checkpoint.** Builders stop at a first version. Open their pictures yourself, send back what is plainly wrong, then give the owner checked links, your critique and the frame times. Nothing is polished until the owner approves the look.
6. **Finish.** Start each approved piece's builder again with the list of changes and "the look is approved".
7. **Whole-library checks.** When every builder has stopped, run `node scripts/check.mjs --quick` once.
8. **Review.** `/review` with reviewers who built none of it. Fix each finding with a failing test first.
9. **Integrate** with one `integrator`. `/release` when the owner asks.
