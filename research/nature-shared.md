# Nature kit: shared parts, materials and rules

Written 2026-12-27. Question: which helpers and materials do two or more of the chosen nature subjects need, and what must exist before the first one is built?

"Proved" means a render or a script showed it. Everything else is a proposal. Subject sections are in `nature-trees.md`, `nature-rivers.md`, `nature-lakes-coasts.md`, `nature-mountains.md`, `nature-rocks.md` and `nature-caves.md`; the reasons behind the stroke rules, and what is out of copyright, are in `nature-engraving.md`.

## Where the kit lives

A new kit, `plugin/skills/nature/`, with `pieces/` and `assets/`. Runtime pieces load `creature-base.js`, `creature-geom.js` and `machine-geom.js` from `skills/creatures/assets/`, as `vehicles` and `craft` do. A kit does not load another kit's `assets/`, apart from that runtime. So nothing here uses `structures/assets/facade.js`; where a subject file suggests its `random` or `hatch`, use the versions below.

Start from `main` once the `vehicles` and `craft` kits have merged into it, because they bring materials 25 to 29 and `machine-geom.js`. If they have not merged, stop and ask; do not copy those files across.

Runtime work is its own task, finished by one builder before any piece starts: materials 30, 32 (bark), 36 and 37 (massive and far peak), the `water` inputs and the `outlineMin` option, all described below. Material 38 is a second runtime task, just before `mountain-stream`. A piece builder never edits `creature-base.js`; if one of these is missing, stop and say so. Piece builders add files only under `nature/`, and the first of them adds a minimal `SKILL.md` so the checker accepts the kit.

## Which subject needs what

| Subject | Drawn with | Helpers | Materials |
|---|---|---|---|
| `engraved-tree` | runtime | tree skeleton, gust, `loft` | 11, 32 (bark), 36 |
| `stand-profile` | SVG | tree skeleton, gust, tapered SVG path | none |
| `ring-section` | SVG | seeded random | none |
| `lake-view` | runtime | tree skeleton, gust | 11, 30, 32, 36, 37 far peak |
| `mountain-stream` | runtime | faceted boulder, needles | 11, 32, 37, 38; 28 for spray, not drawn |
| `river-gauge` | SVG | seeded random, hachure band, label column | none |
| `peak-plate` | 2D canvas | elevation grid decoder, sun position | none |
| `strata-column` | SVG | seeded random, uneven split | none |
| `basalt-columns` | runtime | weighted Voronoi, `prism` | 11, 37 |
| `cave-survey` | SVG | seeded random, hachure band, label placing | none |
| `cave-mouth` | SVG | seeded random, theme polarity | none |

## New files

### `nature/assets/tree-geom.js`

Pure, no DOM, tested in node. Used by `engraved-tree`, `stand-profile` and `lake-view`, so it is written once, with the first of them.

- `skeleton(form, {height_m, seed})` returns `{nodes: [{p: [x, y, z], parent, r}], tips: [index]}`. `form` is `oak`, `spruce`, `snag` or `birch`. `y` is up, metres, the base at the origin. Parents always come before children. The rules and accepted heights are in `nature-trees.md`.
- Radii run from the tips down, `r² = Σ r_child²`.
- `lean(nodes, amount)` shifts each node by `0.15 H · amount · (y/H)²`.
- `gust(t_s, {f_hz, damping, seed})` returns a displacement from -1 to 1; formula in the `engraved-tree` section. Multiply by `(y/H)²` and the tip travel.
- `clumps(skeleton)` returns `[{p, r_m, tips}]` for the oak's leaves; `boughs(skeleton)` returns the spruce's drooping sprays for material 39; `needles(skeleton)` returns cheap toothed blades for a spruce 70 to 150 px tall. Rules in the `engraved-tree` section.

The skyline is taken from finished triangles, not from nodes, so it belongs to `lake-view`.

### `nature/assets/nature-plate.js`

Small helpers for the SVG pieces. Pure functions that return numbers or path strings.

- `random(seed)`: a seeded generator, 0 to 1. Every piece takes a `seed` and draws the same plate from it.
- `hachures(points, {depth, gap, seed})`: a narrow band of short strokes on one side of a line. Used by `river-gauge` (bed and banks) and `cave-survey` (walls).
- `polarity(element)`: 1 where ink is lighter than paper, read from the element's own tokens, since themes nest. Used by `cave-mouth`, and by any SVG piece with a large dark area.

Used by one piece each, so they stay in that piece: the uneven split (`strata-column`), the Voronoi cells (`basalt-columns`), the elevation decoder and sun position (`peak-plate`), the label rules (`river-gauge` keeps a column in order, `cave-survey` tries places round a point; they are different problems).

## Materials

Numbers 30 to 35 were assigned in `subjects-shared.md`; 36 to 39 were free on 2026-12-27. One builder at a time edits `creature-base.js`.

| No. | Name | State | First user |
|---|---|---|---|
| 30 | water, still, with a reflection | proved as the whole lake view at four wind speeds, paper and nocturne | `lake-view` |
| 32 | timber; bark and spruce needles are `w < 0` | proved on an oak and a spruce | `engraved-tree` |
| 36 | leaves, broadleaf only | proved on a 14 m oak; weak in the dark theme at 1440 | `engraved-tree` |
| 37 | rock | massive mode and the far peak proved. The bedded modes failed (they read as masonry) and are not to be built | `lake-view`, `basalt-columns` |
| 38 | flowing and white water | proved as stills; over the frame budget | `mountain-stream` |

39 is the spruce's needled bough (`engraved-tree`). No textured snow is proved; `peak-plate` leaves snow as bare paper with sparse strokes. Material 10 is not used for rock or sand.

What each edit to the runtime touches:

- 30 needs new uniforms, listed under its definition. A piece passes them as `water: {sinp, tanp, shore, peakz, wx0, wdx, rip, sky}` in the object its `build()` returns, beside `scroll`; a missing one is 0. Without a skyline, `sky` is all zero and the water is paper with a few hairlines.
- 36 discards the card's edge in the shading pass and in the depth pass, so the depth program needs the `lines` uniform. Without it the ground shadow has square corners.
- Distance is the fraction of the material number, `mat + 0.45 d`, and the shader ends with `ink *= 1 - 0.6 d`. Material 15 already uses its fraction for edges, so it takes no distance.
- The heavier outline is a new option in a piece's `view`, `outlineMin`, a share of canvas width. It defaults to 0, which leaves every existing piece as it is; nature pieces set 0.003.
- Moving a large static mesh: `build()` runs every frame and the runtime uploads what it returns. Build the arrays once, keep the rest positions, and in `build()` write displaced positions into a second array. Measure it. Add a vertex shader hook only if that breaks 4 ms of script a frame.
- Re-render every creature before and after. None may change.

## Rules every nature piece follows

- **Outlines** are at least 0.3% of the drawn width (in runtime pieces, through `outlineMin`).
- **Size.** Detail is chosen from the element's own width (`clientWidth`, as the runtime does now), about `max(3, min(4.2, width/200))` px a stroke. A piece cannot tell that a page has scaled it down with CSS, so it does not try. Inside `transform: scale(0.15)` the silhouette must still read; its texture may merge into tone. A page that wants a crisp thumbnail draws the piece at thumbnail width.
- **Distance** is ink times `1 - 0.6 d`, `d` from 0 near to 1 far. Never blur.
- **Bare paper does the work** in water, snow and sky. If a texture covers the plate evenly, it is wrong.
- **Dark themes.** Decide what is light in the scene, then print that. A dark sky ruled with strokes turns bright when ink is the light colour.
- **Data.** A piece says in its README which channel carries the number, or that it carries none.
- **Units.** Metres, degrees and seconds in the interface, except where a source uses its own (river stage in feet, with the unit printed).

## Material definitions

Four materials, one definition each, followed by what a render showed. Each was prototyped in a scratch copy of the runtime and drawn in the paper and nocturne themes at 1440, 390 and 200 px wide, and the 1440 drawing again scaled by CSS to 200 px. Renders used software WebGL. No motion was judged and no GPU frame time was measured.

Common to all four:

- `stroke(q, tone)`, `noise` and `hash` are the runtime's. `lines` is stroke periods per world unit, `unit / (--creature-line x px)`.
- `lit = clamp(pow(wrap, 1.2) * mix(0.42, 1.0, sh), 0, 1)`, `sh` being the shadow map; `flip` is 1 in dark themes.
- Distance: the material number is `mat + 0.45 d`, and the shader ends with `ink *= 1.0 - 0.6 * d`. Nothing else changes with distance. Rendered on three boulders at `d` 0, 0.5 and 1.
- Outline minimum: `edge = max(1, 0.85 * px, outlineMin * canvas.width)` in the compose pass, `outlineMin` 0.003 for nature and 0 for everything older. It is bold at 1440 (about 4 px) and is the only weight tried that still holds when the drawing is CSS-scaled to 200. 0.0015 looks like today's line.
- A CSS transform does not fire `ResizeObserver`, so a scaled-down drawing keeps its 1440 strokes. Bark and leaves then turn to speckle. See the size rule below.

### 30 water (still water with a reflection)

- Inputs: `u` = x in metres along the shore, `v` = z in metres toward the viewer, `w` = 0 for the water sheet. `w > 0` is mirrored geometry laid on the water (a reed stem) and sets the darkness directly.
- Uniforms: `sinp`, `tanp` of the camera pitch; `shore` (z of the far shore); `peakz` (z of the second skyline, -40 in lake-view); `wx0`, `wdx`; `vec4 sky[150]`, three rows of 200 heights in m (`water.sky` is a `Float32Array` of 400, or 600 with the third row)etres (row 0 far shore, row 1 peak), sample `i` of row `r` at `sky[(200r + i)/4][(200r + i) % 4]`, read with linear interpolation as `skyAt(x, r)`; `rip` (how much wind, 0 to 1); `scroll`. 100 vectors for the skylines leaves room under WebGL2's guaranteed 224 (counted, not tried on a device at that limit).
- Wind: `rip = e * clamp(ln U / ln 14, 0, 1)`, `U` in m/s, `e` the exposure factor, 0 to 1 (design value; renders used 1). `U = 0` gives 0; negative or non-numeric `U` throws. This gives 0 up to 1 m/s, 0.18 at 1.6, 0.53 at 4 and 1 at 14 and above.
- Stroke: `q = v sinp lines`, `row = floor(q)`.
- Height: `hs = max(z - shore, 0) tanp`, the height in metres that a flat at the shore shows at this point.
- Ripple: `lam = 3 + 5 rip` (metres); `x2 = x + 2 rip min(0.1 hs, 3) (noise(x/lam + scroll, 0.77 row) - 0.5)`; `jy = 2 rip min(0.25 hs, 4) (noise(x/lam - scroll, 0.53 row + 9) - 0.5)`. So the vertical throw is at most 4 m and the sideways one at most 3 m.
- Lookup: `h = max(hs + jy, 0)`, `hp = max((z - peakz) tanp + jy, 0)`. A height below zero is clamped to the waterline, where it reads the bank. `e = max(fwidth(z tanp), 1e-4)`; `tree = smoothstep(skyAt(x2,0) + e, skyAt(x2,0) - e, h)`; `peak` the same with row 1 and `hp`; `D = max(tree, 0.7 peak) * step(0.7, hs)`. The last factor is the paper gap at the waterline, about 5 px at 7.5 px per metre. `if (w > 0) D = w`.
- Breaks: `thr = clamp(0.85 - 0.45 rip - 0.2 rip min(hs/30, 1), 0.2, 0.9)`; `on = rip > 0 ? 1 - smoothstep(thr - 0.02, thr + 0.02, noise(0.09 u lines + scroll, 7.13 row)) : 1`. A break is bare paper. At 17.6 m of `hs` the share of a reflection broken away is about 0, 14, 41 and 82% at 1, 1.6, 4 and 14 m/s (computed from the noise).
- Ink: `stroke(q, D * (flip ? 0.3 : 0.62)) * on`. Open water adds a few hairlines: `few = step(0.86, hash(row, 3)) * smoothstep(0.48, 0.56, noise(0.045 u lines + scroll, 3.7 row))`, `ink = max(ink, stroke(q, 0.22) * few * (1 - step(0.02, D)))`.
- Outline: none (body flag 0). Depth pass: unchanged.
- Small size: nothing is dropped; at 200 px the reflection is a comb and still reads.
- Proved: the whole lake-view composition at 7.5 px per metre and 10 degrees, at 0.8, 1.6, 4 and 14 m/s in paper and nocturne: mirror, lightly broken, torn but recognisable, mostly gone. Stroke spacing stays even at 8 to 45 degrees (first render round, small scene). Darkness per vertex steps the edges, so the skyline is needed.
- Not proved: motion, curved or receding shores, rocks in the water, white water and falls. A skyline is one height per column, so the gap beside a trunk under a crown does not reflect.

### 32 bark

- Inputs: `u` metres along the limb, `v` metres round it (angle x mean radius), `w` negative (minus the mean radius, and minus 100 more for wood among foliage, which is then not outlined, and minus 50 more for a trunk that runs up into leaves, which is outlined against the paper only; `w >= 0` is sawn timber, which belongs to `subjects-shared.md` and was not rendered).
- Stroke: `q = 0.8 v lines + 0.9 noise(0.12 u lines, 0.2 v lines)`.
- Tone: `flip ? 0.06 + 0.7 lit^2 : clamp(1.02 - 1.15 lit, 0.08, 0.92)`.
- Breaks: `dash = noise(u lines / 5 + 9 hash(floor(q), 1), 5.7 floor(q))`; `ink = stroke(q, clamp(tone (0.5 + dash), 0, 0.94)) * (1 - smoothstep(0.6, 0.68, dash) * step(tone, 0.6))`.
- Outline: ruled (body flag 1). Depth pass: unchanged.
- Small size: dashes merge into a few long lines at 200 px; `stroke` itself goes flat when unresolved.
- Proved: reads as engraved bark on a trunk and limb in both themes at 1440 and 390, and on the oak's branching wood. A thin trunk shows a hard-edged pale patch where `tone` crosses 0.6, and a broad straight trunk leans toward drainpipe. Thin limbs poking through leaves get an outline on both sides and can look like cut sticks.
- Spruce needles also use 32, on geometry: under each limb, 24 points along the limb hang `drop * taper * (odd ? 0.9 + 1.1r : 0.25 + 0.3r)` below it, `drop = 0.06 L + 0.01 H`, `taper = min(1, (9 - s)/5)` with `s` from 0 to 8 along the limb, `r` seeded, each shifted along the limb by up to `drop/4`. Join them to the limb as a toothed blade with `u` = metres down from the limb, `v` = metres along it plus a random offset per limb, `w = -1`, normal (0, 0.35, 1) normalized, plus a kite for the leader. Draw no limb wood under 0.08 m radius.
- Proved for needles: reads plainly as a spruce at 1440, 390 and 200 in both themes, and at 70 to 150 px tall on the lake shore. Leaf cards strung along the limbs read as snowy broadleaf clumps, so do not use 36 for conifers.
- Not proved: forks as one surface (tubes just intersect), knots, smooth-bark bands.

### 36 leaves

- Geometry: one camera-facing card per clump, 1.25 card radii each way. Clumps come from `clumps()` in the tree module. The card radius `w` is a share `k` of the clump's `r_m`: **0.5** for a tree shown large, 0.65 for trees about 70 px tall (design values). At `k = 1` the crown is a solid ball with no sky holes and no limbs.
- Inputs: `u`, `v` position on the card in radii (`v` up), `w` card radius in world units.
- Edge, in both the shade and depth passes: `if (length(u, v) >= 0.74 + 0.5 noise(uv w lines / 2.2 + 37 w)) discard`. The depth program needs `lines` too.
- Place tone: `t = clamp(0.42 - 0.6 v + 0.16 u + 0.3 (noise(2.5 uv + 19 w) - 0.5) + 0.12 (1 - sh), 0, 1)`. Surface normal is not used.
- Marks: `p = uv w lines / 2.4 + 91 w`. In each cell of `p`, two marks at hashed points, tilted up to 1.1 rad either way, half length `L` 0.35 to 0.8. With `s = x / L` along the tilted mark (`|s| < 1`), the centre line is `y + c s^2 - 0.15 = 0`, `c` 0.25 to 0.55, so the tips hang, and the half width is `(0.04 + 0.17 tone) (1 - s^2)(1 - 0.4 s)`. They fall to flat `0.8 tone` when a cell is unresolved.
- Tone: light themes `clamp(1.1 t, 0.06, 0.92)`, then solid ink where `t + 0.3 (noise(1.3 p) - 0.5) > 0.7`. Dark themes `clamp(1 - 1.15 t, 0.16, 0.85)` and no solid: the floor keeps the underside visible.
- Outline: none (body flag 0.9, alpha 0.6, as fur).
- Wood under it: one tube per chain (follow the thickest child, start a new tube at each other child), 10 sides, material 32, chains under 0.06 m radius left out (0.1 for far trees).
- Small size: marks shrink to dots at 200 px; the solid masses and limbs carry the form.
- Proved: the 14 m oak (51 clumps, 6397 vertices) at 1440, 390 and 200 in both themes: separate clumps, sky holes and limbs between in paper. In nocturne at 1440 the clumps merge into an even field, and limbs cut by leaf cards leave ragged outlined pieces; 390 reads better than 1440. Without the depth-pass discard the ground shadow has square card corners.
- Not proved: wind seen in motion, turning the camera, other seeds or heights. The light-theme underside is heavy.
- Sway: keep the built arrays as typed arrays and per frame set `x = rest_x + gust * travel * (y/H)^2` for every vertex. For this oak the loop took under 0.1 ms and the whole `draw()` call 0.1 ms of script at the 95th percentile (headless Chromium on an Apple M4 Pro, load average over 20, timer step 0.1 ms; GPU time not measured). Lake-view's 163,408 vertices took 0.4 ms median and 0.5 ms at the 95th percentile the same way.

### 37 rock

- Geometry makes flat faces; `polygons()` is not used. Each face writes `u` metres down the face's fall line (its x axis if level), turned by up to 0.26 rad at random; `v` metres across, scaled by the face's on-screen foreshortening, plus a random offset up to 3; `w` the mode: -1 massive, 0 to 0.49 soft bed, 0.5 to 1 hard bed.
- Stroke: `q = v lines + 0.7 noise(0.07 u lines, 0.15 v lines)`; `piece = floor(u lines / 9 + 5 hash(floor(q), 4))`.
- Tone: `flip ? 0.04 + 0.75 lit^2 : clamp(0.98 - 1.05 lit, 0, 0.76)`; `shade = smoothstep(0.14, 0.3, tone)` (dark: 0.1, 0.26).
- Massive: `nick = stroke(q/3, 0.1) * step(0.78, hash(floor(q/3), piece))`; `ink = mix(nick, stroke(q, tone) * step(0.12, hash(floor(q), piece)), shade)`; in light themes add `stroke((0.643 v + 0.766 u) lines, clamp(2 (tone - 0.55), 0, 0.45))` by `max`.
- Hard bed: `col = floor(q/4)`; `joint = stroke(q/4 + 0.6 hash(col, 2), 0.09 + 0.12 shade) * step(0.4, hash(col, piece))`; `ink = max(joint, stroke(q/2, clamp(0.6 tone, 0, 0.45)) * shade * step(0.15, hash(floor(q/2), piece)))`.
- Soft bed: `ink = stroke(q/5 + 0.4 noise(0.1 q, 0.04 u lines), 0.05) * step(0.45, hash(floor(q/5), piece))`, then `max` with `stroke(q, clamp(0.6 tone, 0, 0.45)) * shade`.
- Outline: ruled (body flag 1), at the minimum above; it carries the form of lit faces. Depth pass: unchanged.
- Small size: nicks and joints vanish at 200 px, leaving shaded faces and outline.
- Proved: massive mode on jittered icosahedra reads as faceted rock at 1440 and 390 in both themes.
- Not proved: bedded modes. The test stack reads as ribbed masonry, so do not build bedded rock on this without another round. Cracks, scree and natural meshes were not tried.

**Far peak** (`w = -2`, `d = 0.5`), a separate mode for a mountain behind trees. The massive mode drew bold striped bands on large faces and is not used for it.

- Inputs: flat faces; `u` = screen height in metres (`y cos p - z sin p`), `v = x - slant * u`, where `slant` is the face's own downhill direction as drawn (change in x over change in `u` from its top edge to its foot, plus up to 0.15 either way).
- Paper gap round the crowns: `y0 = y - (z - shore) tanp`; `top` = the largest of `skyAt(x - 1, 0)`, `skyAt(x, 0)`, `skyAt(x + 1, 0)`; if `y0 < top + 1` write no ink but keep body flag 1, so no line is ruled along the gap. The gap is 1 m, about 7 px at 7.5 px per metre.
- Strokes: `qp = v lines`, `cut = floor(u lines / 14 + 5 hash(floor(qp), 4))`, `on = step(0.12, hash(floor(qp), cut))`, `shade = smoothstep(0.62, 0.45, lit)`. `ink = stroke(qp, flip ? 0.22 (1 - shade) : 0.34 shade) * on`, then `max` with `nick = stroke(qp/3, 0.07) * step(0.82, hash(floor(qp/3), cut))` times `flip ? shade : 1 - shade`. Then the distance rule.
- Outline: ruled along the ridge.
- Proved: in paper a nearly bare peak with one shaded gully and sparse fall-line nicks; in nocturne lit faces carry fine lines and the gap shows as a dark halo. Not proved: any other polyline.

### 38 flowing water

For `mountain-stream`. It cannot share 30, which reflects a skyline and has no clock.

Geometry: a grid of 211 x 73 vertices, `x` along the reach (-7 to 21.5 m), `z0` across. Streamlines are deflected round rocks as `z = flowZ(x, z0)` (potential flow round a disc; ledge rocks use 0.45 of their radius, or the falling strokes wiggle like cloth). Surface height is the section's depth profile plus waves, pillows and a foam mound. The surface falls 0.8 m from the upper run to the foot of the drop. Mesh is static; only the leaf's vertices change.

| Input | Meaning |
|---|---|
| `u` | travel time to this point, s: the sum of `dx / V(x)`, `V = q/h`, `q` = 1 m2/s |
| `v` | `z0 / sqrt(half_width(x) / 4)`, so strokes converge upstream without becoming too fine; times 0.6 on a plate under 520 px |
| `w` | darkness 0 to 1, per vertex: banks, broken reflections on the upper run, under each rock, wake, tongue, drop |
| `nrm.x` | foam field `f`; foam where `F > 0.5` |
| `nrm.y`, `nrm.z` | standing-wave phase in cycles, and its envelope 0 to 1 |
| uniform `clock` | seconds (`extra.clock`, 0 if absent) |

Tapered dashes along the streamlines, `a = (u - clock) / 0.35`:

    q     = 0.55 v lines + 0.35 noise(3 v, 1.5 u);  row = floor(q)
    s     = a (0.3 + 0.4 hash(row, 2)) + 19 hash(row, 1);  s += 0.7 noise(0.8 s, 3.1 row)
    k     = floor(s);  t = fract(s) / (0.3 + 0.6 hash(k, row))
    taper = t < 1 ? sqrt(sin(pi t)) : 0
    ink   = stroke(q, clamp(w * (flip ? 0.64 : 0.82), 0, 0.9) * taper) * step(hash(k, row + 31), 0.95 w + 0.1) * step(0.06, w)
    few   = hash(row, 3) < 0.72 ? 0 : smoothstep(0.54, 0.6, noise(0.6 a, 3.7 row))
    ink   = max(ink, stroke(q, 0.22) * few * (1 - 0.5 env))

Standing waves (no clock, so they hold still). Each crest is a row of tapered patches:

    cyc   = floor(ph + 0.29)
    g     = 0.85 v + 0.7 noise(1.3 v, 7.3 cyc) + 0.37 cyc;  j = floor(g)
    t     = fract(g) / (0.55 + 0.43 hash(j, cyc));  bulge = t < 1 ? sin(pi t) : 0
    d     = ph - 0.21 - cyc + 0.1 (hash(j, cyc + 5) - 0.5) - 0.05 bulge
    thick = env * bulge * (0.06 + 0.15 hash(cyc, j + 9))
    lee   = smoothstep(thick, 0.25 thick, abs(d))        // 0 where thick < 0.01
    ink  *= 1 - 0.7 step(0.2, lee)
    ink   = max(ink, stroke(1.15 d lines + 0.6 noise(2.5 v, 3 cyc), lee * (flip ? 0.62 : 0.84)) * step(0.06, lee))

Flecks carried off the foam:

    fleck = f < 0.04 ? 0 : smoothstep(-0.02, 0.02, noise(1.7 a + 11 hash(row, 5), 5.3 row) - 1 + 1.6 f)
    ink   = max(ink, stroke(q, 0.6) * fleck)

White water, `p = (x, 1.6 z)` in world units, `boil = 0.3 (sin(5 clock + 1.7 x), cos(3.7 clock + 2.1 z))`:

    F      = f < 0.03 ? 0 : f + 0.34 (noise(2.6 p + boil) - 0.5) + 0.2 (noise(6.5 p - boil) - 0.5)
    rim    = smoothstep(0.23, 0.27, F + 0.2 (noise(9 xz) - 0.5)) * step(0.3, noise(1.4 a, 0.6 q))
    inside = smoothstep(0.5 - aa, 0.5 + aa, F)
    curls  = leafMarks(3.2 p + boil, 0.22) * step(0.5, noise(1.7 p + 3)) * smoothstep(0.95, 0.6, F)
    white  = flip ? 1 - max(curls, leafMarks(2 p + 7 - boil, 0.5) * step(0.55, noise(2.3 p))) : curls
    where F > 0.2: ink = mix(mix(ink, flip ? 0 : 1, rim), white, inside)

Output is `vec4(ink, 0, 0, 1)`: no outline, ink on the page, and no shadow read. The lip is a broken ribbon in material 11 bowed across the gap at x = 6.75 - 0.22 (z/1.6)^2.

- Boulders: a polytope cut from 5 to 8 side planes, a top and a floor, with every edge and corner chamfered 0.3 to 0.46 of the way to the face centre and the normal turning across the chamfer. Material 37 massive, unchanged; each face hatches down its own fall line, turned by up to 0.8 rad. The shading normal is turned from the light, more in light themes. In dark themes the boulders get distance 0.6 more, or they compete with the foam.
- Banks: soft timber (32, `w` under -100) over a hummocked slope, contour strokes with paper between, sparse tufts, and a broken shadow in material 11 at the waterline. A small plate takes level strokes of one tone.
- Rejected: short arcs across the flow over the whole surface (fish scales); crests ruled right across the stream (a barrel rim); sharp faceted boulders (cut gems); smooth round ones (potatoes, and ringed like snail shells).
- Measured: script plus canvas flush 8.1 to 8.2 ms median, 8.3 to 8.6 ms p95 at 1440 (320 frames a run, three runs, GPU Chrome, Apple M4 Pro, load average about 6), against a 9 ms limit. Script p95 0.3 ms.
- Not proved: motion watched live, spray, a turning camera.
