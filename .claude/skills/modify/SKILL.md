---
name: modify
description: Makes a new atelier piece as a variation of an existing one, such as a polar bear from the grizzly, a sloth from the bear's rig, or an existing piece rebuilt in a different drawing style, so the library gains range without copied code. Use when the owner asks for a variant, version, cousin, re-skin or another style of an existing piece or model, or for more variety in a kit.
argument-hint: "<existing piece> -> <variant, e.g. 'creature-grizzly -> polar bear'>"
disable-model-invocation: true
---

Make a variant: $ARGUMENTS

## 1. Decide what the variant is

- **A different subject on the same rig** (grizzly to polar bear, orca to humpback): a new piece. It is a new animal, so it gets its own research, as in `/model`: real proportions and motion with a URL each. Look for where the variant's body differs from the parent's (head, neck, ears, limb ratios), and build those differences: recolouring the grizzly white is not a polar bear.
- **The same subject in another style** (engraving to woodcut, line to stipple): a style that more than one piece can use goes in the kit's `assets/` as an option, for example a new material number in `creature-base.js` or a `style` attribute. Make a new piece only when the structure changes, not only the rendering.
- **A colour, size or speed change**: a knob (`--<piece>-<knob>`) or an attribute on the existing piece, never a new piece. Themes already supply colour.

Test: put the variant and its parent side by side at the size they are shown. If a viewer could not tell them apart except by colour, it is a knob, not a piece.

## 2. Share, don't copy

Never copy a parent's whole file and edit it. Move what both use (a skeleton, a gait, a skull, a facade grammar) into the kit's `assets/` with tests, and have both pieces call it. The parent's still must not change: `npm run goldens` stays green for every existing creature.

Material numbers never change meaning; a new one takes the next free number below 40 and is listed in the header of `creature-base.js`.

## 3. Build and register

Build as `/model` does for models, or `/build` for other pieces: tests first, the variant's own idle loop and behaviour, and its own demo with two realistic uses. The name is unique across kits (`creature-polar-bear`). Then register it as in `/model` step 5: kit `SKILL.md`, atlas topic, a golden still, the atlas silhouettes.

## 4. Check the range

Show the variant next to its parent in paper, nocturne and riso, and say what makes it read as its own subject. When several variants are made at once, line them all up: variants that differ only in a seeded parameter read as uniform units (`showcase-pages.md`).
