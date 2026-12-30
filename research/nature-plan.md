# Nature kit: the plan

Written 2026-12-27. Question: which nature subjects should be built, in what order, and what shows they are ready?

Eleven subjects, in a new `nature` kit. The maintainer approved the list on 2026-12-27. As of 2026-12-29 the first five are built and `cave-mouth` is cut. Each subject's section is in the file named beside it; helpers and materials are in [nature-shared.md](nature-shared.md).

## Build order

| # | Subject | What a visitor sees | Data | Drawn with | Section |
|---|---|---|---|---|---|
| 1 | `engraved-tree` | an oak, spruce or dead snag swaying in wind | none | runtime | [trees](nature-trees.md) |
| 2 | `lake-view` | a lake with trees, a peak and reeds, the reflection breaking as wind rises | wind speed, printed | runtime | [lakes](nature-lakes-coasts.md) |
| 3 | `mountain-stream` | boulders, one small drop, a pool | none | runtime | [rivers](nature-rivers.md) |
| 4 | `peak-plate` | a real named mountain, lit by the real sun | optional places on a real route | 2D canvas | [mountains](nature-mountains.md) |
| 5 | `river-gauge` | a river in section with its flood levels | river stage | SVG | [rivers](nature-rivers.md) |
| 6 | `cave-mouth` (cut) | the way out of a cave, seen from inside | none | SVG | [caves](nature-caves.md) |
| 7 | `strata-column` | beds of rock as a project's history, gaps included | dated periods | SVG | [rocks](nature-rocks.md) |
| 8 | `cave-survey` | a cave drawn from its survey, in plan and side view | survey legs | SVG | [caves](nature-caves.md) |
| 9 | `basalt-columns` | a causeway of touching columns | none by default | runtime | [rocks](nature-rocks.md) |
| 10 | `stand-profile` | up to 20 records as trees on one ground line | one number and a date each | SVG | [trees](nature-trees.md) |
| 11 | `ring-section` | a series of years as tree rings, with a straight core strip to read | yearly values | SVG | [trees](nature-trees.md) |

Five of the first six are scenery, because a kit of cut sections would read as diagrams (the designer's point). If the list has to be shorter, cut from the bottom.

**The two exemplars are `engraved-tree` and `lake-view`.** Between them they use the tree skeletons, the wind, and four of the materials (30, 32, 36 and the far-peak mode of 37). The lake also shows tree, water and mountain together. If these two fail their checkpoints, stop and rethink the kit.

## Steps

1. **Needs the maintainer:** wait for the `vehicles` and `craft` kits to reach `main`, then branch from it. They bring materials 25 to 29 and `machine-geom.js`.
2. One builder adds materials 30, 32 (bark), 36 and 37 (massive and far peak), the water inputs and the `outlineMin` option to `creature-base.js`, and re-renders every creature to show none changed.
3. `engraved-tree`, with `tree-geom.js`. Checkpoint: the bare oak's twigs, the trunk's flare and ground, the spruce's front, the dark theme.
4. `lake-view`. Checkpoint: the water in motion, and the peak, which now reads nearly bare.
5. `mountain-stream`, after the runtime builder adds material 38. The stroke was found in a scratch trial (below). Checkpoint: first bring the frame time under 4 ms, then watch the water move.
6. The other runtime piece and the SVG pieces. The SVG pieces depend only on `nature-plate.js`, except `stand-profile`, which needs `tree-geom.js`, so several builders can work at once.
7. `cave-mouth` was conditional, and its first checkpoint failed: see Cut.

## Boundaries with other kits

| Kit | It keeps | `nature` keeps |
|---|---|---|
| `fields` | backdrops and measured fields behind content; `field-contour` for maps of height or depth, `field-tide` for its waves | a picture of one place or thing, framed |
| `structures` | anything built, dams, bridges and piers included; its `facade.js` | ground, rock, water and trees; no buildings in the lake view |
| `creatures` | every animal, coral and the shared runtime | plants and landscape; no animals in v1 |
| `dataviz` | reading values precisely | the five data pieces, which show what kind of thing the number is and print the value |

## What the reviewers objected to, and how it was settled

A field scientist, an engraver and a page designer each reviewed all the proposals without seeing the others' reviews. No researcher disputed a finding on a chosen subject.

| Subject | Objection | Settled by |
|---|---|---|
| `engraved-tree` | Hopkins's rule had longitude backwards (scientist); a 0 m oak was possible (scientist); leaf flicks look like dandelions (engraver); ship three forms, not five (designer) | later eastward, with both sources quoted; oak limited to 6 to 20 m; hanging curved marks over dark undersides; oak, spruce, snag |
| `lake-view` | the wind rule wiped out the reflection in a light breeze (scientist); strokes turned grey at a low camera (engraver); make it the kit's composed landscape (designer) | the slope formula was replaced twice, finally by a rule chosen from renders; strokes spaced in screen space; peak, trees and reeds added |
| `mountain-stream` | deep-water waves don't exist in a shallow rapid, unsound (scientist); too many even dashes and brick-like cliffs (engraver); one stream plate, not two (designer) | waves for the real depth, none at Froude 1 or more; more bare paper and larger boulders; `boulder-run` and `falls-plate` merged |
| `peak-plate` | shading by compass direction alone can't follow the sun (scientist); a low bump under a big sky (engraver); no invented positions on a real ridge (designer) | slope and direction together against the sun's position; a crop of about 25 degrees with a real height grid; funnel use dropped |
| `river-gauge` | stage can be negative, so the river drew dry (scientist); flood labels collide on a phone and full hatching is wallpaper (engraver); add a small size and a forecast (designer) | the base must lie below the lowest stage; labels pushed 14 px apart, hatching only along the bed; both added |
| `cave-mouth` | ring hatching strobes like op art (engraver); hatching may turn into a black blob when small (designer) | strokes run down the wall; conditional on its checkpoint |
| `strata-column` | gaps couldn't be computed from one age a unit (scientist); it drew brickwork (engraver); three modes triple the work (designer) | each unit has a from and to, or a stated gap; two or three beds a unit with broken joints; column only |
| `cave-survey` | the data format is unfamiliar (designer); labels collide on a phone (engraver) | a plain list of legs with one full sample; labels tried in several places |
| `basalt-columns` | a 3D bar chart, never (designer); smoothing the cells too long spoils the side counts, and Devils Tower isn't basalt (scientist) | a scene with no data by default; weighted cells whose side counts are tested; Devils Tower removed |
| `stand-profile` | small trees came out too thin and a broken snag can't show its height (scientist); crowns merge into a hedge, narrow the oak to 0.6 (engraver); at most 20 (designer) | a minimum thickness and a dashed outline of the former height; space between crowns; 20, or 8 on a phone |
| `ring-section` | the wind makes an oval trunk, not an off-centre one (scientist); 64 years turn black (engraver); rings are hard to compare (designer) | an oval; years grouped above about 25 rings per 300 px; the straight core strip is always shown |

Departures from a reviewer:

- `stand-profile` keeps the oak at 0.78 as wide as it is tall. Drawn at 390 px, both widths leave the same 10.8 px smallest gap, and at 0.6 the oak looks squeezed.
- `basalt-columns` stays although the designer would never use it, because the engraver rated it strong and it is the kit's only close-up of rock. It lost its bar-chart role.
- `basalt-columns` runs ten smoothing passes, not three, because its cells are weighted; the side counts still pass.
- `strata-column` and `ring-section` both show history. The designer picked that pair, since one shows eras of unequal length and the other regular years.

## Cut

| Subject | Reason |
|---|---|
| `flag-pine` | its lower wind classes look alike; the lean is now an option on `engraved-tree` |
| `tree-ladder` | a ruler, not a piece |
| `meander-belt` | the river's course would be invented, and overlaid courses look like string |
| `catchment` | looks like a winter tree; `icicle` reads the same data better |
| `boulder-run`, `falls-plate` | merged into `mountain-stream` |
| `cave-mouth` | built three ways on 2026-12-29. The outline reads as a cave at every size, but the rock never does: even strokes make a picket fence, a face per block makes striped cobbles, and ridged cells make low-poly crystals. A new try needs strokes that turn with each face, which the 25-degree rule in its spec forbids |
| `lake-level` (reserve) | same picture as `river-gauge` |
| `tide-shore` (reserve) | sound science, but it is coast and `threshold-curve` answers the question |
| `lake-year` | a temperature chart reads better |
| `surf-beach` | coast; looks like a safety forecast; drew as contour lines |
| `lake-ice` | someone might walk on the estimate |
| `glacier-tongue` | a line chart shows the retreat; its moraine rule was wrong |
| `cinder-cone` | readers would see volume where only area is to scale |
| `trail-section` | a line chart with a numeric axis |
| `barchan-field` | desert, with no data |
| `geode-section` (reserve) | drew well, but `quota-meter` reads the same data better |
| `ammonite-section` | a chamber's size shows its position more than its value |
| `rock-outcrop` | drew as a masonry wall |
| `rock-arch` | decoration, and the erosion rule would not make an arch |
| `stalagmite-record` | a third history piece; its shape formula was wrong |
| `drip-column` | a third progress meter |
| `scallop-wall` | looks like fish-scale wallpaper |
| Mount Hood, in `peak-plate` | viewers saw only a generic volcano |

Out of scope, but noticed: the wave strokes in `field-tide`, `strip-map` and `creature-beaver` could use the new water stroke once it is in the runtime.

## Evidence

### 1. Links

A script requested every cited URL, 178 in all; 169 answered normally. Of the other nine, a browser opened three pages, a fourth (Reclamation's Lake Mead table) answered on a later try, two are PDFs that download, and one is a URL template with placeholders. Two stayed blocked:

| URL | Result | What rests on it |
|---|---|---|
| [USGS copyright page](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | blocked in the browser too | nothing alone; opened earlier through another fetcher |
| [National Map licence FAQ](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map) | blocked in the browser too | the credit wording for `peak-plate`; a fact-checker opened it and matched the wording. The elevation data's public-domain status is also on the [tile project's attribution page](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), which opens |

### 2. Fact-check

Two fresh checkers opened the source of the numbers the chosen subjects use: 145 claims, of which 128 matched, 13 did not and 4 were not found. All 17 were corrected, removed or marked as design values. The rules added afterwards (tree thickness, leaf clumps, needles, the lake's wind) are design values chosen by drawing, and are labelled so.

### 3. Process rules

Each rule ran as a script outside the repo, `node <subject>.mjs`. The final run: 219 checks, no failures. A check counts as cited when its range names a source, and as design when we chose the range ourselves, so passing it only shows that the code does what the text says.

| Subject | Cited | Design | A sourced result: output, range |
|---|---|---|---|
| `engraved-tree` | 9 | 35 | spruce sway 1.03 Hz at 15 m, from the conifer fit; the range (under 2 Hz) is ours |
| `lake-view` | 11 | 8 | reflected height at 100 m and 10 degrees: 17.63 m, against 17.63 m by tracing the ray |
| `mountain-stream` | 13 | 6 | depth after the jump 0.787 m, ratio inside 3.1 to 5.9 for a Froude number of 2.55 |
| `peak-plate` | 32 | 0 | Grand Teton 4,193 m, against 4,199 m published; the 40 m tolerance is ours |
| `river-gauge` | 6 | 7 | the record low of -6.2 ft still shows water |
| `cave-mouth` | 4 | 10 | light at a depth of 4.5 radii 4.7%, equal to the formula |
| `strata-column` | 15 | 8 | Kaibab 455 ft, range 350 to 610 |
| `cave-survey` | 1 | 13 | no leg's plan length exceeds its tape length |
| `basalt-columns` | 12 | 6 | six, five and seven sides: 48.8, 25.2 and 19.4%, against 53, 27 and 18%, within 8 points |
| `stand-profile` | 1 | 10 | height over diameter 20 to 80, range 10 to 100 |
| `ring-section` | 1 | 11 | oval ratio 1.20, range 1.12 to 1.22 |

Two limits. The peak checks also name a source where the tolerance is ours. The oak's branching exponent is 2 by construction, so its check proves nothing.

### 4. Silhouettes

Three viewers, with no project context, saw flat black shapes under numbered filenames, mixed with eight objects such as scissors and an umbrella. All three named all 11 subjects. No redraw was needed.

- They were only fairly sure of `mountain-stream` and `cave-mouth`, and two of the three of `cave-survey`.
- 17 of the 25 images were natural subjects, which may have helped them.
- An earlier round was thrown out because the viewers could see the project's name.
- Three silhouettes changed a little afterwards: the stream by 1.7% of pixels, the spruce by 1.9% and the lake by 2.5%. They were not tested again.

Three new viewers then saw the engraved lake, oak and spruce, and named all three with high confidence. They agreed on two faults, which are in the tree section: a trunk like a post, and a spruce trunk showing in front of its branches.

### 5. A fresh builder

A fresh agent got one exemplar's section and the shared file, plus the existing code, and listed what would stop it from building. Both exemplars were tried.

- **First try: both failed.** `engraved-tree` had seven blocking questions and `lake-view` six. The worst were a wind formula that erased the reflection, trunks that ignored the tree's height, and no rule for placing leaves.
- **Second try, with new agents:** `lake-view` had none. `engraved-tree` had two, neither about the design. One was who edits the runtime, which the shared file now settles. The other still stands: which branch to start from, because `vehicles` and `craft` are not on `main`.

The second tree agent also coded the skeletons from the text alone: its oaks came out 20.4, 13.8 and 11.2 times as tall as thick, against 20.0, 13.8 and 11.0 in the section. The small details both agents asked about were added afterwards, and no third agent has read that final wording.

### 6. Only research files changed

`git diff --stat origin/main` is empty and `git status` lists only new `research/nature-*.md` files.

### 7. Flowing water

The kit depended on a stroke nobody had drawn, so it was tried in a scratch copy before any building. Dashes along the current, timed by how long the water takes to get there, read as flow; arcs across it read as fish scales. The mushroom-shaped boulders of the flat silhouette were replaced by rocks that are widest under the water. Six viewers with no context all named a boulder stream with a small waterfall and pool. `mountain-stream` stays.

What is still wrong with it:

- It takes 11 ms a frame, script plus canvas flush at the median, against a limit of 4 ms. Likely cuts are a coarser water grid, fewer needles, and not uploading the banks again each frame.
- The pool and tail hardly move, and water away from the fall can read as a path.
- The foam has a hard edge, and the bank boulders look like a string of beads.

## Not proved

- Anything in motion, in forced colours, or timed on a graphics card. Script time is 0.1 ms a frame for the oak and 0.5 ms for the lake (95th percentile, headless).
- The leafed oak in the dark theme: its clumps merge at 1440 px.
- `cave-mouth`, `basalt-columns` and `peak-plate` with their final strokes in the library's themes.
