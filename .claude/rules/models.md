# Models: animals, machines, vehicles, buildings

Rules for 3D subjects drawn live as engraved plates, like the `creatures` kit. They come from building the first six animals and from the owner's reviews. [pieces.md](pieces.md) and [testing.md](testing.md) still apply.

## Where they live

- Living things go in `plugin/skills/creatures/`. Road and rail vehicles go in `vehicles`, ships, aircraft and spacecraft in `craft`, buildings and bridges in `structures`, invented and speculative machines (robots, cyborgs, ships, devices) in `scifi`, real robots in a future `machines` kit; invented animals stay in `creatures`; trees, water, rock and mountains in `nature`; all load the same runtime from `skills/creatures/assets/`, with hard-surface geometry in `machine-geom.js`. Don't fork the renderer: there is one engraving style across every model.
- `creature-geom.js` holds pure geometry, tested in node. `creature-base.js` holds the element and the WebGL2 renderer. A new material is a new number, listed in the header comment of `creature-base.js`.
- A material number never changes meaning once a piece uses it. The header comment of `creature-base.js` lists every number in use (22, 23 and 24 are the turtle's; 25 to 29 are the hard surfaces in `machine-geom.js`: metal, glass, rubber, vapour, foil; 30, 32 and 36 to 39 are landscape: still water, bark, leaves, rock, flowing water, needles); a new material takes the next free number below 40, and 40 and up is plain countershaded skin. A runtime change re-renders every creature's still before and after and reports the difference.
- One builder at a time edits those two files. Builders working in parallel add new files under `assets/` or keep shared code inside their own piece, and report any runtime change they need.

## Research before geometry

- Every subject has a section in `research/` with its proportions and motion, each with a URL opened in the session:
  - animals: segment ratios, joint positions, posture from current reconstructions, gait or beat frequency;
  - machines: real dimensions, joint ranges, gear ratios, wheel size against speed.
- Label numbers read off a drawing "estimated from <drawing>", not "measured".
- Unit tests assert the motion numbers against the cited values (steps per second, tail-beat Hz, wingbeat, rpm). The test name says the source.

## Drawing

- Shape the silhouette first. Proportions come from the cited numbers; nothing gets made smaller or cuter.
- Mass lives where the real thing carries it. Thin limbs were the most common failure: a T. rex's thighs and hips, a bear's forelimbs and hump. Limbs grow out of the body, not attached as tubes with rounded caps.
- Hatching follows the form:
  - along the body for hide;
  - short tapered flicks in the direction the hair lies for fur;
  - sagging between bones for membranes;
  - along panels for metal.
  - Stripes that ignore the form read as a zebra or a fingerprint.
- Vary repeated parts: teeth, scales, plates, rivets, windows. Even spacing reads as a zipper or a paper fan.
- Colours come only from tokens. The accent touches one feature at most (plates, a tongue, a warning light), never a cartoon eye.
- Eyes are small, dark and set under the brow.
- Frame the subject to fill its box through the whole cycle. Check the extremes of the motion (wingtips, tails, swinging arms) so nothing is cropped.

## Motion

- Each model has an idle loop and one behaviour on hover, focus or its button.
- Motion slower than the screen uses the real rate. Motion faster than about 15 Hz (a rattle, a hummingbird's wings, a propeller) is shown at a displayable rate, with crisp parts in every frame. It is never drawn as ghosted or blurred copies (the owner rejected the blurred rattle). The caption gives both rates.
- Wheels and feet don't skate. Ground speed equals wheel or stride speed.
- Spokes, propellers and gear teeth alias once their count times revolutions per second nears 30. Draw the pattern at a displayable rate while the wheel's ground speed stays true.
- Judge motion from a strip of consecutive frames over one cycle, then by watching it live. A still says nothing about the motion.

## Contract

- A custom element, with `describe()` as a text twin of what the subject is doing right now.
- Reduced motion shows a still chosen for its pose (mid-stride, wings up), not a frozen frame.
- It works in all 16 themes and in forced colours. It pauses offscreen and on hidden tabs, cleans up on disconnect, and every loop is bounded.
- Script time is at most 4 ms per frame at 1440, measured and reported. Aim for 3.5 ms so a busy machine stays under.
- Pieces in the `nature` kit may take up to 9 ms per frame at 1440, script plus canvas flush, at p95 (owner's decision, 2026-12-27): overlapping leaf cards cost pixel shading, and 4 ms would mean a visibly plainer tree. Script time still stays under 4 ms. Report the machine, its load and `lunar-lander` timed in the same run.
- Measure frame time in GPU Chrome as script plus canvas flush, the flush forced through a 1x1 side canvas. Never call `getImageData` on the visible canvas each frame: Chrome then moves that canvas to the CPU, and the city skyline read 4.5 ms that way against 1.3 ms in use. Software WebGL, as the harness runs it, is several times slower; report it separately and don't fix to it.
- The demo shows two realistic uses: a hero with a headline on calm space, and a 404 or empty state. Sample data is labelled as sample.

## Faces

The face is what the owner judges first: the chameleon and T. rex passed, the orca, sea turtle and octopus read as derpy.

- Build the head skull first. Eye socket, brow, cheek, jaw hinge and snout length come from landmarks of the real skull, so the eye sits in a socket under a brow, not on the surface.
- Eyes are small, set back, partly covered by a lid. They have no white unless the species shows one, and the iris is a mid-tone in the hatching.
- The mouth line follows the jaw hinge: a whale's gape rises toward the eye, and a turtle has a beak, not a smile.
- The head grows out of the neck. A ruled line round it makes a ball on a stick.
- Never paint an iris in the accent: it floats off the head (the dragon's did).
- A shark's or whale's gape at rest is all but shut; a level or rising corner at rest reads as a grin.
- Every creature marks its head with `C.mark` so `headLandmarks()` works; `creature-heads.test.mjs` fails without it.
- Judge the face from a crop at the size it is shown, in three themes, next to the chameleon's.

## Refining an existing model

1. Diagnose from crops: face, a mid-behaviour frame and a frame strip. Name each problem as a cause from the failures table or the faces list, not as a feeling.
2. Fix the cause with the shared parts in `creature-geom.js`, not a piece-only patch, when another creature has or will have the same part.
3. Compare before and after in paper, nocturne and riso, and re-render the other creatures if the runtime changed.
4. Add the failure and its cure to the table below if it is new.

Tools:

- `node scripts/creature-stills.mjs <names> --out <dir>` draws stills, face crops, frame strips and frame times; `--compare <before> <after>` puts two runs side by side.
- `npm run goldens` fails when a creature's still no longer matches `scripts/creature-goldens/` (about 40 s). After a change that is meant to be seen, look at it, then run `node scripts/creature-goldens.test.mjs --update`.
- The atlas derives two things from each creature, and both go stale when its shape changes: the placeholder silhouettes in `plugin/gallery/silhouettes.js` (rerun `node scripts/atlas-silhouettes.mjs`; `scripts/portraits.test.mjs` fails until you do) and the props `portraits.js` drops by hand-set thresholds (`dropProps`; look at the portrait after changing a branch, flower or sea floor).
- The glass helmet is fitted by each piece's hand-set `helmetFit` (`r`, `at`, `neck`, `collar`). After changing a head or neck, check the collar across the whole idle loop and the hover behaviour, not only the still: on the chameleon and turtle it cut across the body.

## Checkpoint

- Before polishing, send screenshots at rest and mid-behaviour in paper, nocturne and riso at 1440, a frame strip, and a self-critique that names what still looks wrong.
- Give the owner working links. `npm run serve` serves `plugin/` as the root, so a demo is at `/skills/<kit>/pieces/<name>/demo.html`. Check each link loads before sending it.

## Failures already seen

| Failure | Cure |
|---|---|
| Blurred rattle | crisp segments at a displayable rate |
| Rattle taller than the body | real proportions, tapered |
| Thin legs and thighs | mass from the reference |
| Even teeth | varied length and spacing |
| Red cartoon eye | small, dark, under the brow |
| Hide in stripes | strokes along the form |
| Fur like a fingerprint | short flicks in the direction of the hair |
| Wolf-faced bear | dished profile, short muzzle, round ears |
| Flat grey wing panel | membrane tension and raised bones |
| Cropped wingtips | frame the whole cycle |
| Moiré in thumbnails | check at the size it will be shown |
| Eyes as white goggles with black rims | no white sclera unless the animal has it; iris in mid-tone hatching, dark pupil, skin lid |
| Strobing ground during fast motion | streaks longer than one frame's travel |
| Bear as a hairy cushion on stubs, camel hump | deep chest, hump blending into the back, legs long enough for the mass |
