# Nature kit: trees and forests

Date 2026-12-27. Question: how should the `nature` kit draw trees, as a living model, as a set of records and as a year series, so that a builder can code each one without further research?

Labels used below: **measured** (a source reports it), **estimated** (read off a photograph or drawing), **design value** (chosen here, not sourced), **unknown**. "Secondary" means a reproduction or summary of the original, which I did not open. The process rules of the three chosen subjects were run as small deterministic scripts, which also drew a black silhouette of each; "checked" below means that run.

## Chosen

### Shared rules

**Skeleton and thickness.** A tree is a list of nodes, each with a position and a parent, built once from `(form, seed, height_m)`. Radii come from the tips down: `r^n = r1^n + r2^n + ...` from a twig radius that depends on the form and height ([Runions et al. 2007](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf), n usually 2 to 3). Use n = 2, da Vinci's area rule; the measured exponent across species is 1.8 to 2.3 ([Eloy 2011](https://ar5iv.labs.arxiv.org/html/1105.2591)), and real forks in *Fagus* were slightly above area-preserving ([Minamino and Tateno 2014](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0093535)). The construction satisfies this exactly, so a unit test on it only guards against regressions. A trunk that obeys it cannot be a lollipop stick.

**Branches are not data.** In all three pieces only height, ring width or age carries a number. Say so in each README.

**Outline and distance.** Outlines have a minimum weight of about 0.3% of the drawn width (design value), and detail is chosen by the size shown (drop twigs below about 350 px of tree height, design value). Test inside `transform: scale(0.15)`. Distant things are ink times `1 - 0.6 d`, `d` from 0 near to 1 far (design value).

### 1. `engraved-tree`: the hero tree on the creatures runtime

A landing hero or empty state with the headline in the sky beside the crown. It shows no data; `height_m` driven by a running total grows one tree, and the branches still mean nothing. Birch is not offered here (it exists in `tree-geom.js` for `stand-profile`).

| Attribute | Accepted (reject else) | Default |
|---|---|---|
| `form` | `oak`, `spruce`, `snag` | `oak` |
| `height_m` | oak 6 to 20; spruce and snag 3 to 60. For a snag it is the height **before** the break; 0.68 of it stands | oak 14, spruce 15, snag 15 |
| `seed` | integer | oak 7, spruce 3, snag 11 |
| `bare` | boolean: present means no leaves; oak only | absent |
| `lean` | 0 to 1 | 0 |

All ranges, defaults and the numbers below are design values. The black oak column of [a Weber-Penn table reproduction](https://tcyla.github.io/internship-report-2023/Report/1/tg_wp.html) prints 10 ± 10 m, which a uniform draw would take to 0, hence a fixed oak range.

**Notation.** `D = H/50`. `U` is a new uniform draw from 0 to 1 (mulberry32 seeded with `seed`, drawn in the order written). `jitter(k)` is three draws, each in `[-k/2, k/2]`. A **walk(length, step, crook, lift)** repeats while the distance walked is below `length`: `d = normalise(d + jitter(crook) + (0, lift, 0))`, new node at the last one plus `d * step`. `y` is up. Azimuths run from `+x` toward `+z`; wind blows toward `+x`.

**Oak.**

1. Trunk: walk up from the origin, length 0.2 H, step D, crook 0.08, lift 0.3. Its end is the fork; these are the trunk nodes.
2. Five limbs from the fork, step D, crook 0.55, lift 0.05, in this order: azimuth 0.1, 2.9, 1.6, 4.4, 0.8 rad; degrees from vertical 62, 58, 28, 40, 8; length 0.32 H, except the fifth (the leader, 8 degrees) 0.45 H.
3. 1,500 attraction points in a dome: `v = normalise(jitter(1))`, `k = U^0.25` (denser toward the surface), point `(v.x rx k, cy + v.y k * (up if v.y > 0 else down), v.z rx k)`, with `cy = 0.5 H`, `rx = 0.575 H`, `up = H - cy`, `down = cy - 0.2 H`.
4. Space colonization ([Runions et al.](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf)), at most 200 rounds. Each live point finds its nearest non-trunk node. Closer than `2D`: delete the point. Closer than `12D`: add the unit vector toward it to that node's pull. Each pulled node then grows one child D along `normalise(normalise(pull) + jitter(0.9) + (0, 0.1, 0))`, unless it already has a child within D/3 of that spot. Stop when nothing is pulled.
5. On every childless node, four twig walks: start direction `normalise(normalise(node - parent) + jitter(2.2))`, length `D (1 + U)`, step 0.7 D, crook 1.1, lift 0.04.

**Spruce.**

1. Trunk: straight up `x = z = 0`. Add nodes at `y += (0.018 + 0.014 U) H` while `y < 0.975 H` (stop if past H), then a last node at H.
2. At each trunk node with `q = y/H >= 0.09`, a whorl: `n = 4 + floor(2U)`, `turn = 6.28 U`, limb k at azimuth `turn + 2 pi k / n + 0.5 (U - 0.5)`, length `L = H (0.32 (1 - q)^0.9 + 0.012)(0.78 + 0.34 U)`.
3. Each limb is 8 segments of L/8, segment s along `normalise(cos az, rise - 0.45 u + 1.1 u^3, sin az)`, `u = s/8`; `rise` is 0.55 for `q > 0.75`, 0.05 for `q > 0.45`, else -0.25.
4. Two hanging side shoots at each of the 8 limb nodes (k = 0 to 7), `side = -1, 1`: `l = 0.22 L (1 - (k+1)/10) + 0.1` m, one segment to `node + (0.35 side l U, -l (0.5 + 0.6 U), 0.6 side l)` in world axes, y at least 0.1 m.

**Needle sprays** (spruce, close up; design values). `engraved-tree` draws `boughs(skeleton)` in material 39: at each of the 8 limb nodes a short drooping tuft, swung `0.45 + 0.5 front + 0.3 U` rad to alternate sides of the limb (`front = max(0, sin az)`), its tip turning up, `l = (0.16 L + 0.02 H)(1 - 0.3 k/8)(0.7 + 0.6 U)` and shrinking toward the top of the tree, plus a pointed leader over the top 0.15 H. The shader draws each pale along the top and dark beneath, with slanted needle strokes and a frayed edge.

**Needle blades** (spruce, for a tree 70 to 150 px tall, as on the lake shore). One toothed sheet hangs under each limb. Take 24 points `P_k` along the limb at segment positions `u = 8k/23`, and under each a point `Q_k = P_k + (0, -drop taper m, 0)` shifted along the limb by `drop (U - 0.5)/2`: `drop = 0.06 L + 0.01 H`, `taper = min(1, (9 - u)/5)`, `m = 0.9 + 1.1 U` for odd k and `0.25 + 0.3 U` for even. Triangles `(P_k, Q_k, Q_k+1)` and `(P_k, Q_k+1, P_k+1)`, 46 a limb, 162 limbs at seed 3. A flat four-point kite makes the leader: `(0, H)`, `(±0.022 H, 0.9 H)`, `(0, 0.84 H)`. Draw them in material 32 with the inputs given there, and draw no limb wood under 0.08 m radius. Rendered: it reads as a spruce at 1440, 390 and 200 in both themes. Leaf cards (36) do not.

**Snag.** Build the spruce at `height_m` with `seed`; `top = 0.68 height_m`. Keep its trunk nodes below `top` with their living radii; `head` is the radius of the last. Draw the rest with `seed + 1`.

1. Splinters, a flat outline in the x-y plane through `(u head, top + v height_m (0.85 + 0.3 U))` for (u, v) = (-1, 0), (-0.9, 0.07), (-0.55, 0.012), (-0.3, 0.115), (-0.05, 0.045), (0.25, 0.062), (0.45, 0.008), (0.8, 0.038), (1, 0), closed down onto the last trunk node.
2. A limb(h, side, length, thick, curve) starts at the trunk node nearest h with radius `rb = thick *` the trunk's there, direction `(side, -0.15 if curve > 0.2 else 0.2 U, 0)`, then 7 steps of length/7 with `d = normalise(d + jitter(0.45) + (0, curve, 0))`, radius `rb (1 - 0.72 s/7)`. At s = 3 and 5 a twig 0.2 length long, radius 0.16 rb, along `d + (0.3 side, 0.9 or -0.6, 0)` normalised.
3. Draw limb(0.4 height_m, 1, 0.3 height_m, 0.55, 0.3) and limb(0.56 height_m, -1, 0.14 height_m, 0.4, 0.12). Then, for each living limb of length L and azimuth az based from 0.25 height_m up to `top`, if `U <= 0.2` and `|cos az| >= 0.6`, a stub limb(base, sign(cos az), L (0.1 + 0.2 U), 0.22, 0.02).

**Thickness.** `r^2` sums from the tips down, with tip (twig) radius `r_ref (H / H_ref)^1.5`: oak 12 mm at 14 m, spruce 6 mm at 15 m, birch 5 mm at 13 m. So trunk diameter also grows as `H^1.5`, the power `stand-profile` uses. **Flare:** the base radius doubles at the ground, easing back by 2.2 radii up.

**Checked** (seed 7 oak, seed 3 spruce; d.b.h. is the trunk diameter at 1.3 m without the flare, or at the fork if that is lower):

| Form and height | d.b.h. | H/D | Sway | Crown width/height |
|---|---|---|---|---|
| oak 6 m | 30 cm | 20.0 | 0.26 Hz | 1.13 |
| oak 13 m | 94 cm | 13.8 | 0.26 Hz | 1.14 |
| oak 20 m | 181 cm | 11.0 | 0.26 Hz | 1.14 |
| spruce 3 m | 4.2 cm | 70.9 | 1.71 Hz | 0.55 |
| spruce 31.5 m | 186 cm | 16.9 | 0.74 Hz | 0.54 |
| spruce 60 m | 489 cm | 12.3 | 0.56 Hz | 0.54 |

Snags at 3, 31.5 and 60 m stand 2.0, 21.4 and 40.8 m on the living trunk. At oak 14 m: first fork at 0.20 H (photographs 0.15 to 0.4, estimated), width/height 1.13 (1.05 to 1.25, estimated), 8,064 nodes. Over seeds 1 to 20: oak width/height 1.10 to 1.17, spruce 0.51 to 0.63.

H/D should fall in 10 to 100 for a living trunk (design value). Measured anchors: the largest Sitka spruce on record, 65.8 m tall (not the tallest; the same page reports one of 87 m), 5.1 m d.b.h., and a stand averaging 64 m and 86 cm ([Silvics](https://research.fs.usda.gov/silvics/sitka-spruce)); Interior Douglas-fir 30 to 37 m with d.b.h. 38 to 102 cm ([Silvics](https://research.fs.usda.gov/silvics/douglas-fir)). Monocots, snags and young trees are outside what these anchor.

**Silhouette**, from full-size photographs:

- Winter oak ([open-grown](https://commons.wikimedia.org/wiki/File:Oak_tree,_winter_-_geograph.org.uk_-_651885.jpg), [hillside](https://commons.wikimedia.org/wiki/File:Winter_Oak_Tree_-_geograph.org.uk_-_6717369.jpg), [trunk](https://commons.wikimedia.org/wiki/File:Bare_winter_oak_tree_-_geograph.org.uk_-_4841319.jpg), [veteran](https://commons.wikimedia.org/wiki/File:Baginton_oak_tree_in_winter_18f07.JPG)): a dome at least as wide as tall, a thick flared trunk dividing low, zigzag limbs, a dense fine rim.
- Spruce ([open](https://commons.wikimedia.org/wiki/File:Picea_abies_Beskid_%C5%BBywiecki.JPG), [roadside](https://commons.wikimedia.org/wiki/File:Landmark_spruce_by_road_162_through_H%C3%A4ggvall.jpg)): a solid cone to the ground with a single spike and a toothed edge. A [forest-grown one](https://commons.wikimedia.org/wiki/File:Krenkeltal_Rothaarsteig_in_Sauerland._Eenzame_naaldboom_tussen_jonge_aanplant.jpg) has a bare bole and a narrow high crown.
- Snag ([Mount St Helens](https://commons.wikimedia.org/wiki/File:Tree_snags_at_Mount_St._Helens.jpg), [marsh](https://commons.wikimedia.org/wiki/File:Standing_dead_tree_along_the_West_Trail_in_Farrell%27s_Marsh.jpg), [beech](https://commons.wikimedia.org/wiki/File:Snag_of_Fagus_grandifolia_in_Eastgate_Park,_Meridian_Township,_Michigan,_2020-11-07-7359.jpg)): splintered top, short crooked stubs, sometimes one big upswept limb. A smooth pole with thin twigs reads as a utility pole.

**Leaf clumps** (oak; material 36, one camera-facing card each). Take, in node order, every limb or colonization node that carries twigs. Walk them: one farther than 0.2 H from every seed so far becomes a seed. Assign each node to its nearest seed. A clump's centre is the mean of its nodes and its radius the farthest node's distance plus 0.025 H. At 14 m seed 7: 51 clumps, radius 1.7 to 3.2 m (20 to 80 is the design range). Script: `clumps(skeleton)` returns `{p, r_m, tips}`.

**Leaf.** The oak is in full leaf, or bare with the `bare` attribute; there is no state between (design: the half-leafed crown drew badly). Spruce is evergreen and the snag dead: reject the attribute on them. The leaf marks are material 36 in `nature-shared.md`, in both themes. No autumn colour and no accent. If a caption claims a spring date, Hopkins's rule is about 4 days later per degree of latitude northward, per 5 degrees of longitude **eastward**, and per 400 ft (120 m) of height ([quoted in *Agricultural meteorology*](https://archive.org/stream/agriculturalmete00wang/agriculturalmete00wang_djvu.txt), secondary). [Richardson et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6426166/) print "west" for longitude, which I take to be an error; they found the law held for deciduous and not evergreen trees. Call it a rule of thumb.

**Wind lean.** `lean` shifts each node by `0.15 H * lean * (y/H)^2` toward `+x`. It is a composition choice, not a wind-speed reading; the caption never states a speed.

**Motion.** `gust(t_s, {f_hz, damping, seed})`, written below with f and z for the frequency and damping, is `clamp(sum_k a_k e^(-z w s) sin(w sqrt(1 - z^2) s), -1, 1)` with `w = 2 pi f`, `s = t - t_k >= 0`, kicks `t_k = 5k + 2U` seconds, `a_k = 0.3 + 0.7 U`, `U` seeded by `seed + k`. Drop kicks older than `5 / (z w)`, which bounds the sum (16 terms for a bare oak). All design except the frequencies and broadleaf damping below. None of the motion has been run.

| Form | f | Damping z |
|---|---|---|
| oak | 0.26 Hz at every height, borrowed from a finite-element simulation of one sycamore ([Jackson et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6597771/)); no height rule | 0.039 bare, 0.086 in leaf: four broadleaf trees gave 3.9 ± 1.3% and 8.6 ± 2.2% ([same paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6597771/)) |
| spruce | `0.0948 + 3.4317 DBH/H^2` (DBH cm, H m, non-pine; Moore and Maguire 2004, secondary, [quoted here](https://mdpi.com/1999-4907/11/9/915); Hz assumed) | 0.05, design; no conifer figure opened |
| birch | 0.4 Hz, design | 0.05, design |
| snag | still | none |

All amplitudes and lags below are design values; only the frequencies and broadleaf damping above are cited. `K(s) = e^(-z w s) sin(w sqrt(1 - z^2) s)` for `s > 0`, else 0, with `s` the time since a gust was sent.

- Trunk: each node moves along x by `H (y/H)^2 (0.006 gust(t) + 0.055 K(s))`.
- Limbs (a limb is a node's ancestor whose parent is a trunk node), `u` the node's distance from the limb base over the limb's largest, limb i answering `d = (0.11 + 0.025 (i % 5)) / f` seconds late: `dx = 0.035 H u K(s - d)`, `dy = H u (0.003 gust_i(t) - 0.012 K(s - d))`, `gust_i` at `f (2 + (i % 5)/4)`, seed `+1000 + i`.
- Clumps stir by themselves, `0.0015 H` when idle and up to `0.0065 H` in a gust. Twigs and needles move with their node.
- Behaviour (hover, focus or button): one gust. The crown leans about 5% of the height, swings back past upright and dies at the form's own damping.
- Reduced motion: still, `lean` at least 0.1. The snag never moves, so it has no gust button. `describe()`: "A 14 m oak in leaf, swaying once every 4 seconds."

**Build.** WebGL runtime with `ground: true`, set up as `nature-shared.md` says (materials, `outlineMin`, moving a static mesh). Trial view: yaw 0, pitch 10, `at [0, 7.2, 0]`, `span [20, 16.5]`, `radius 14` for a 14 m tree; scale all of it with the height, so a tree fills its box at any `height_m`. `loft` for wood of 0.06 m radius and more; thinner twigs are left out under leaves and drawn as thin ribbons (material 11) on the bare oak. Bark is material 32 with `w < 0`. Measured in node at load average 37 (pessimistic): `loft` takes 2.3 ms for 600 four-point paths at 6 segments, 6.3 ms for 2,000 at 4, 23.8 ms for 6,000 at 3. The oak has about 8,000 nodes, so re-lofting each frame breaks the 4 ms limit. Displacing the prebuilt arrays took 0.1 ms of script at the 95th percentile for the leafed oak (6,397 vertices); GPU time is unknown.

**Rebuilding it from this text.** A second person's code will not match the table to the last digit, because the walks and draw order leave some room: an independent rebuild gave 7,890 nodes against 8,064, and spruce width/height 0.60 against 0.54. Test the ranges, not the exact values.

**First checkpoint.** Three viewers who knew nothing of the brief named the rendered oak and spruce correctly, and agreed on what was wrong. The trial oak left out the flare and the ground, so its trunk looked like a post: draw both. The spruce's trunk stood in front of its boughs and the top was blunt: limbs pointing at the viewer hang their sheet edge-on and cover nothing. First thing to try: give each limb two sheets, splayed 35 degrees to either side, and check that the leader ends in a point.

**Slop risk.** Fractal-demo symmetry, a crown that hides every limb, falling-leaf confetti.

### 2. `stand-profile`: records as trees on one ground line

A portfolio or service catalogue: age order, relative size and retired items in one look. It is a bar chart with a better empty space, so print the values.

**Rules.**

- At most 20 records, at most 8 below 500 px wide (design values); reject more. Reject a value of 0 or less and a missing start date.
- **Height = value**, one shared scale from one ground line. Tree size is not age.
- **Order along the ground = start date**, not to scale in time. Print the year under each tree and the value with it, and say "left to right by start date" in the caption.
- Forms: oak, spruce, birch for category (needs a legend), and snag for retired. There is no "new" form: a new project can be large, so say "new" in the label.
- A retired record is a snag standing at 0.68 of its value, with a dashed outline of its former crown to the full height. The dashed outline is what encodes the value.
- Crown width over height: oak 0.78, spruce 0.38, birch 0.42 (design). Lay trees out by crown width with paper between them; crowns never overlap.
- Trunk: `d = max(d30 (H/30)^1.5, H/80)`, H in metres with the largest value as 30 m; `d30` oak 1.0, spruce 0.75, birch 0.55 m (design, the first two inside the Douglas-fir range above). The 1.5 power inverts McMahon's `H ∝ D^(2/3)`, a buckling rule for mature stems; small plants are steeper ([Niklas and Spatz 2004](https://pmc.ncbi.nlm.nih.gov/articles/PMC524850/)). Without the floor a 2 m tree gets H/D near 200. With it, H/D runs 20 to 80 from 0.5 to 65 m (checked).
- Birch: the skeleton under `tree-geom.js` in "Shared parts wanted".

Checked with eight sample records at 900 px: height per value constant, smallest gap 10.8 px; at 390 px the shortest tree is 39 px.

**Silhouette.** Three clearly different crowns, visible trunks, one dashed ghost. Scaling a wide open-grown oak down to a narrow row is what made the first attempt read as balls on sticks; a thicker trunk fixed it.

**Motion.** Idle: still, or one rotation per tree about its base (spruce at its computed frequency; oak and birch rates are design values). Hover or focus: that tree's gust, name and value. Reduced motion: still.

**Build.** SVG from the same skeleton functions, one focusable group per record, arrow keys along the ground, text twin a table of name, form, start, value, retired. Frame cost is transforms only (estimate under 1 ms); the path count is large, several thousand per oak, so build once.

**Slop risk.** Every tree healthy and identical; heights invented when data is missing.

### 3. `ring-section`: a year series as the rings of a cut trunk

An "about, since 2003" panel or a hero with data: annual figures, rainfall, commits. Adequate water and a long season give a wide ring, drought a very narrow one ([dendrochronology](https://en.wikipedia.org/wiki/Dendrochronology)). A line chart reads values better, so the **straight core strip is always shown and is the reading surface**; the disc is the picture.

**Rules.**

- `w_i = R v_i / sum(v)`, `R_i` the running sum, pith outward. Width carries the value and **area does not**: outer rings look bigger than they are. Keep that sentence in the piece.
- Each ring is a pale earlywood band and one darker latewood line on its outer side ([wood](https://en.wikipedia.org/wiki/Wood)), 0.3 of the ring, at least 1 px (design). Earlywood is mostly paper.
- At most `floor(25 * diameter_px / 300)` rings (design). A longer series is grouped, each ring the **mean per year** of its group, captioned "3-year averages". Checked: 64 years at 300 px give 22 rings.
- Outline: every ring is multiplied by one shared polar factor `(1 + noise(a)) (1 + offset cos(a - wind))`, noise amplitude about 0.03 (design value). Rings then cannot cross, and widths keep the data's ratios along every ray (checked, 360 rays).
- Two separate shape options. `ellipticity`, 1 to 1.17, stretches along the wind and squeezes across; 1.17 is the average ratio of those two diameters in Barsch's 1963 survey, species not stated (quoted in [Hewson, Wade and Baker](https://library.uniteddiversity.coop/Energy/Wind/Vegetation_as_an_Indicator_of_High_Wind_Velocity.pdf)). `offset`, 0 to 0.25, moves the pith off centre (design). The same report puts a conifer's wider wood on the lee side.
- No natural age trend on user data. Real series may show exponentially declining width ([NOAA](https://www.ncei.noaa.gov/pub/data/paleo/treering/treeinfo.txt)); use it only in decorative samples.
- A zero year has no ring: tick it and name it. Reject negative values, an empty or all-zero series, and a positive value whose ring would be under 1 px.

**Silhouette** ([log end](https://commons.wikimedia.org/wiki/File:Tree_rings.jpg), [yew disc](https://commons.wikimedia.org/wiki/File:Taxus_wood.jpg)): an irregular disc with a ragged bark rim, a pith off centre, a few drying cracks running in from the rim, rings uneven round the circle. Concentric perfect circles read as a target.

**Motion.** No idle loop. On first view rings grow outward, 25 rings a second, at most 4 s (design). Hover or arrow keys walk the rings: the ring thickens, the core tick moves, the caption reads the year and value. Reduced motion: complete.

**Build.** SVG; no runtime change. Text twin: a table and a one-line summary. Static after the entry.

**Slop risk.** Wood photo texture, brown fills, random growth passed off as data.

## Not chosen

**`flag-pine`.** A conifer deformed by mean wind speed (Griggs-Putnam classes). Cut: the low classes look alike, the speed bands are rough, and a number with a class says it faster; the lean survives as an option on `engraved-tree`. If revived: class speeds from the [NREL guide](https://docs.nlr.gov/docs/fy03osti/34341.pdf) or the wider, overlapping [Pennell and Wegley](https://www.osti.gov/servlets/purl/5814306) table, calibrated on conifers; check drawn angles against `D = alpha/beta + gamma/45`, clamping alpha/beta at 5 when the windward side is bare; no sway fit for the ground-hugging classes.

**`tree-ladder`.** True heights beside a ruler. Cut as a piece; at most a metre-ruler option on `stand-profile`, and only for quantities that are lengths.

**Palm and birch as hero forms.** Three forms are enough to do well. If a palm is revived: one unbranched stem that does not thicken like an oak's ([Arecaceae](https://en.wikipedia.org/wiki/Arecaceae)), coconut up to 30 m with 4 to 6 m fronds ([Coconut](https://en.wikipedia.org/wiki/Coconut)), fronds spiralling at 137.5 degrees ([phyllotaxis](https://en.wikipedia.org/wiki/Phyllotaxis)). Birch survives inside `stand-profile`.

**Crown as a data hierarchy.** `icicle` and `dependency-tree` read sizes and shared nodes better than limb thickness at arbitrary positions.

**Season calendar, sway gauge, self-thinning plot, growth as a loading animation, canopy from below, scrolling forest.** Already covered by `calendar-heatmap`, `line-chart` or `diorama`, or carrying no data.

## Shared parts wanted

- `tree-geom.js`, pure and node-tested: the three skeleton forms and birch, the pipe-radius pass, `clumps`, frequency by form and the gust above. Used by `engraved-tree` in WebGL and `stand-profile` in SVG.
- Birch in `tree-geom.js` (3 to 30 m, default 13, seed 9; design values after the quaking aspen column of the [Weber-Penn reproduction](https://tcyla.github.io/internship-report-2023/Report/1/tg_wp.html), simplified). Trunk: 50 nodes at `(0.008 H sin(i/9), H i/50, 0)`. Then 50 limbs, i = 0 to 49, from trunk node `round(50 q)`, `q = 0.4 + 0.58 i/50`, azimuth 140 i degrees, `L = 0.3 H (0.35 + 0.65 sin(pi (1.04 - q)/0.7))`, starting elevation `35 + 20 U` degrees. Six segments of `l = L/6`: elevation `+= 0.1 + 0.2 (U - 0.5)` rad, step `(cos az cos el l, 0.8 sin el l, sin az cos el l)`. From each node after the first, two twigs (`side = -1, 1`) of two segments, k = 0, 1, each adding `(0.45 side l U + 0.3 l cos az, l (0.55 - 0.8 k) U, 0.4 side l)`.
- One helper that turns a tapered skeleton into SVG engraving.
- Runtime: material 36 leaves, bark as 32 with `w < 0`, and a static vertex buffer with a per-vertex sway weight.

## Refinements to existing pieces

- `icicle` (networks): in its demo at 1200 px, paper theme, the second and third columns of the first chart are almost all unlabelled hatched bands. Label blocks that are tall enough, or open at two levels with the third folded.

## Pages opened

Rendered in headless Chromium, or PDF pages viewed or text-extracted:

- https://pmc.ncbi.nlm.nih.gov/articles/PMC6597771/ , https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0093535 , https://ar5iv.labs.arxiv.org/html/1105.2591 , https://pmc.ncbi.nlm.nih.gov/articles/PMC524850/ , https://pmc.ncbi.nlm.nih.gov/articles/PMC6426166/
- https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf , https://archive.org/stream/agriculturalmete00wang/agriculturalmete00wang_djvu.txt , https://tcyla.github.io/internship-report-2023/Report/1/tg_wp.html , https://mdpi.com/1999-4907/11/9/915 (fetched as text, not rendered)
- https://research.fs.usda.gov/silvics/sitka-spruce , https://research.fs.usda.gov/silvics/douglas-fir
- https://library.uniteddiversity.coop/Energy/Wind/Vegetation_as_an_Indicator_of_High_Wind_Velocity.pdf , https://www.osti.gov/servlets/purl/5814306 , https://docs.nlr.gov/docs/fy03osti/34341.pdf
- https://www.ncei.noaa.gov/pub/data/paleo/treering/treeinfo.txt
- Wikipedia: Dendrochronology, Wood, Arecaceae, Coconut, Phyllotaxis
- Full-size Wikimedia Commons photographs, linked under each silhouette
- The `dependency-tree` and `icicle` demos, served locally

Failed, nothing taken from them: nature.com/articles/nature01444 (503); a Kyoto phenology page (timeout); ltrr.arizona.edu (403); web.utk.edu (connection reset); usanpn.org (503); three fs.usda.gov snag documents (403); apps.fs.usda.gov snag dynamics (connection reset); cbmjournal snag table (503); greenlab.cirad.fr (timeout); amap.cirad.fr (404); academic.oup.com (403); two Duke copies of the Weber-Penn paper (no response); UF coconut sheets (redirect to a home page); several Wikipedia and Commons pages that do not exist or returned nothing; some Commons search requests refused as too busy.

No page contained text that tried to instruct the reader as an agent.
