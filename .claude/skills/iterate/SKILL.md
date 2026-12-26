---
name: iterate
description: Raises an existing atelier piece or model that is below the bar (poor quality, generic, derpy, or showing AI tells) through diagnosed rounds with before and after evidence. Use when the owner says a piece looks bad, sloppy, generic, derpy or AI-made, or asks to polish, refine or redo an existing piece, face, demo or atlas object.
argument-hint: "<piece> [what the owner said about it]"
disable-model-invocation: true
---

Iterate on: $ARGUMENTS

The owner's words are the brief. Quote them, and judge every round against them, not against QA: passing QA says nothing about taste.

## 1. Diagnose before touching code

Render the piece as the owner saw it, at the size it is shown, then at full size. A defect read off a scaled-down screenshot once sent a builder after nothing.

- Models: `node scripts/creature-stills.mjs <name> --out <dir>` for the still, the face crop and a frame strip. Put the face crop next to the chameleon's.
- Pieces and pages: screenshots in paper, nocturne and riso at 1440 and 390, and an unslop audit (`unslop:unslop`) listing each sign with where it lives.

Name each problem as a cause, never as a feeling: an entry in the failures table or faces list of `.claude/rules/models.md`, an unslop sign, or a rule in `.claude/rules/showcase-pages.md` or `pieces.md`. "Derpy orca" became "gape corner rises at rest, eye has a white sclera". A problem that matches none of them is new: describe what you see and what the real subject or a better site does instead, with a URL.

## 2. Fix the cause where it lives

- A part another piece shares or will share (a skull, an eye, a facade, a helper) is fixed in the kit's `assets/` with a test, not patched in one piece.
- One builder edits a shared runtime file at a time. A runtime change re-renders every creature's still before and after.
- Don't trade one AI tell for another (glow for grain, stripes for noise).

## 3. Show before and after

Before and after side by side, in paper, nocturne and riso, at the size the owner sees it (`creature-stills.mjs --compare <before> <after>` for models). Then a short verdict that names what is still wrong. The owner should never find the weak spot first.

After a change that is meant to be seen: look at it, then `node scripts/creature-goldens.test.mjs --update`, and `node scripts/atlas-silhouettes.mjs` if a creature's shape changed.

## 4. Rounds and stopping

Expect two or three rounds: the turtle's face took three. Each round fixes the named causes only.

If the same approach fails twice, stop and change approach or ask. Hatching the turtle's lids read first as rings, then as eyelashes; a third try at hatching would have been waste.

When the cure is new, add the failure and its cure to the table in `models.md` (models) or to "What the owner rejected" in `showcase-pages.md` (gallery pages).

Close with `node scripts/qa-pieces.mjs --quick --piece <name>`, then `--piece <name>` at all widths, `npm run goldens` for creatures, and `node scripts/check.mjs --quick`.
