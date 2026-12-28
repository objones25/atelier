# Sci-fi robots: engraved plates that do something a robot really can

Researched 2026-12-27. Question: which original robot subjects (not the industrial arm, quadruped or saucer of `machines.md`) should be drawn live on the creatures runtime, and what does a builder need to start?

No piece was built and no code or art copied. **design** marks a value with no source, with its reason. **computed** marks arithmetic run in node or python from linked or design values. All drawings, names and behaviours below are proposals, not descriptions of the cited robots.

Ranked by how readable and how useful on a page I judge each one; the order is judgement.

| # | Name | What it is | Pitch |
|---|---|---|---|
| 1 | `line-brachiator` | a maintenance robot | swings hand over hand along a rule on the page, and its place on the rule is the progress |
| 2 | `shoe-colossus` | a giant walking machine | a tower that walks by sitting down, lifting itself on two enormous shoes |
| 3 | `tensegrity-scout` | a planetary probe | six rods that never touch, held in a cage of cables, which walks by falling over |
| 4 | `module-shifter` | a shape-changing robot | nine identical blocks that turn from a four-legged walker into a caterpillar |
| 5 | `ball-steward` | a service robot | a tall attendant balancing on one ball that puts out three legs to rest |
| 6 | `swarm-sigil` | a robot swarm | a hundred three-legged discs that shuffle into the shape the page needs |
| 7 | `screw-serpent` | an ice-moon explorer | a snake that drives on counter-turning screws and braces itself in a crevasse |

## Proposed pieces, ranked

All are kit `machines`. Shared contract: a custom element with `describe()`, a button for the behaviour, keyboard focus, theme tokens only, a still under reduced motion, paused offscreen. Script cost is unmeasured for every one; the budget is 4 ms.

### 1. `line-brachiator`: a maintenance robot

**64 px:** a horizontal line with a body hanging under it from one raised arm, the other arm reaching with an open hook. Arms longer than the body.

**Grounding.** Brachiating primates alternate support between the arms, and slow continuous-contact swinging is often compared to a pendulum; faster "ricochetal" swinging has a flight phase ([Brachiation](https://en.wikipedia.org/wiki/Brachiation)). A two-link laboratory brachiator with 0.5 m arms and about 4.8 kg total mass was controlled as a swinging system ([Nakanishi et al.](https://kodlab.seas.upenn.edu/uploads/Kod/Nakanishi00.pdf)). A simulated gibbon gives a full segment table ([Reda et al., Table 1](https://arxiv.org/html/2205.03943)).

| Part or motion | Value | Basis |
|---|---|---|
| Upper arm, forearm, hand | 0.26, 0.26, 0.08 m | gibbon model, Reda Table 1 |
| Torso | 0.31 m | same table (torso with head) |
| Total mass | 9.75 kg | computed from the table's link masses |
| Legs | replaced by a 0.25 m boom and battery box | design: a counterweight, and it stops the figure reading as a monkey |
| Half swing (one handhold) | 0.74 s | computed: half a simple-pendulum period, effective length 0.55 m (design) |
| Handhold spacing | 0.7 m | design: inside the 1.2 m two-arm span |
| Travel speed | 0.95 m/s | computed: 0.7 / 0.74 |
| Elbow range | 0 to 140 degrees | design |
| Shoulder and wrist | free rotation | design; gibbons have freely rotating wrists ([Brachiation](https://en.wikipedia.org/wiki/Brachiation)) |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: hangs from one hand, body swaying 4 degrees at the pendulum period (design), the free arm folded; every 8 s it taps the rule. The weight is under the gripping hand.
**Behaviour** (button, or a new `value`): beats in seconds.
- 0.00 the free arm folds, body drawn back 25 degrees (design).
- 0.20 the body swings forward under the gripping hand, battery box lagging the torso by 0.1 s.
- 0.55 free arm unfolds ahead.
- 0.74 hook closes on the next tick of the rule; a 2 px dip in the rule.
- 0.80 rear hook opens; repeat until it reaches `value`, then settle with two decaying swings.

**Still:** mid-swing, both arms spread, one hooked (the silhouette below).

**Engraving.** Arms: metal (25), strokes along each link; joint drums get rings. Torso: strokes around the barrel. Battery box: flat prism faces, one stroke direction per face, vented with unevenly spaced louvres. Hooks: dark (8). Rule: ink line (11). Accent: the battery's charge strip only. In forced colours the form comes from outlines.

**Uses.** A release progress bar ("Migration, sample data: 7 of 12 tables"). A section divider on a docs page that travels to the heading in view.
**Text twin:** "Maintenance robot hanging from the line at 58 percent, swinging to the next hold."

**Hardest part:** keeping the gripping hand fixed on the rule while the body swings (forward kinematics rooted at the hand, root swapping at each catch). **Looks cheap when** it moves like a CSS pendulum at constant rate, or the hands slide. Cure: integrate a damped pendulum for the lag parts, and test that the gripping point is stationary through each swing.

**Originality.** Nearest: a claw machine, a factory gantry gripper, or a film's spider-like repair droid. Different because it has two equal arms, no legs or face, and locomotion is its whole act.

### 2. `shoe-colossus`: a giant walking machine

**Status, 2026-12-27: needs a redraw.** Three of three blind viewers read an oil rig at 64 px.

**64 px:** a tapering tower on a wide flat drum, flanked by two long skis held up on big round cranks. It has no legs.

**Grounding.** Walking draglines move on two shoes beside a circular tub, driven by eccentrics: each step lifts, swings and sets down, and the tub rests and slides on the ground between ([Dragline excavator](https://en.wikipedia.org/wiki/Dragline_excavator), [How a dragline walks](https://dibind.com/bobs-desk/walking-dragline-mechanism-athabasca-oil-sands)). Why not legs: weight grows with the cube of size and support area with the square ([Square-cube law](https://en.wikipedia.org/wiki/Square%E2%80%93cube_law)).

| Part or motion | Value | Basis |
|---|---|---|
| Tub diameter | 26.8 m | [P&H 9020XPC](https://www.komatsu.com/en-za/products/draglines/9020xpc) |
| Shoes (max) | 26.8 x 5.2 m; 38.1 m across both | same page |
| Clearance under raised shoes | 0.6 m | same page |
| Step length | 2.3 m | same page |
| Height | 68 m | Big Muskie's height ([article](https://en.wikipedia.org/wiki/Big_Muskie)); design choice to borrow it |
| One step | 35 s | one operator's account of a Marion machine gives 30 to 40 s ([Dibblee](https://dibind.com/bobs-desk/walking-dragline-mechanism-athabasca-oil-sands)) |
| Speed | 3.9 m/min | computed: 2.3 m / 35 s. The same account says about 3 m/min; Big Muskie 4.5 cm/s is 2.7 m/min |
| Eccentric radius | 1.15 m | design: half the step |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Real rate, stated in the caption. Idle is the step itself:
- 0 s shoes lift and swing forward (10 s).
- 10 s shoes touch; dust puffs at both ends.
- 14 s the eccentric takes the weight: the leading edge of the drum rises, the rear edge drags, the tower leans 1 degree (design), hanging chains and ladders swing 1 s late.
- 28 s the drum settles; a long low dust ring.
- 31 s shoes unload; pause to 35 s.

**Behaviour** (button): it stops, sits, and the whole upper works turns 90 degrees on the drum over 12 s (design), windows coming round one row at a time, then walks off on the new heading. Draglines rest on the tub with shoes retracted while the upper works rotates (Dibblee).

**Still:** shoes high and forward, drum on the ground, tower upright.

**Engraving.** Drum: strokes around the circumference, dense at the sides. Tower: coursed panels, strokes along each panel, windows as uneven small darks (`row`). Shoes: flat prisms, hatched along their length, underside darker. Cranks: lathed discs with one asymmetric weight so rotation reads. Dust: vapour (28). Scale comes from tiny ladders, a railing and one parked vehicle. Accent: one beacon.

**Uses.** A long-running job or migration page where slowness is the point ("Archive transfer, sample: day 3 of 11"). A hero for an about page about something built to last.
**Text twin:** "Walking tower lifting its shoes, step 4, moving 2.3 metres every 35 seconds."

**Hardest part:** reading as 68 m, not as a toy. **Looks cheap when** it bounces or moves quickly. Cure: real timing, fine detail against huge plain masses, delayed secondary motion, a low ground line. Risk: 2.3 m is about 1/17 of the width, so motion is subtle; the lifting shoes must carry it.

**Originality.** Nearest: Howl's castle, the Jawa sandcrawler, Mortal Engines' cities, four-legged war walkers. Different because it has no legs or tracks and no weapons, and alternately sits on its belly and rows forward on two shoes.

### 3. `tensegrity-scout`: a planetary probe

**Status, 2026-12-27: set aside.** A blind viewer took it for NASA's SUPERball.

It reads as NASA's SUPERball and overlaps `creature-spar-tumbler` in `scifi-aliens.md`, so it fails the originality check.

**64 px:** six thick sticks with fat caps, visibly not touching, inside a thin faceted cage, a small payload floating in the middle.

**Grounding.** NASA Ames built SUPERball, a six-strut icosahedron that rolls by changing cable lengths, meant as a lander and rover in one ([NTRS 20140010029](https://ntrs.nasa.gov/citations/20140010029)). Numbers below from [Sabelhaus et al., ICRA 2015](https://best.berkeley.edu/wp-content/uploads/2015/07/ICRA_2015_SUPERball.pdf). The same paper names a suspended central payload as a future goal.

| Part or motion | Value | Basis |
|---|---|---|
| Struts, cables | 6, 24 | paper; count re-derived by computation |
| Strut length | 1.7 m | paper's comparison table (it also calls 1.7 m the diameter) |
| Cable length | 1.04 m | computed: 0.612 x strut, ideal icosahedron |
| Gap between parallel struts | 0.85 m | computed: strut / 2 |
| Outer diameter | 1.90 m | computed: 1.118 x strut |
| Mass | 21 kg, 3.5 kg per strut | paper |
| Actuated cables | 12; 0.42 m retraction | paper (`delta l_act`) |
| Cable speed | 0.2 m/s | paper's design requirement |
| One retraction | 2.1 s | computed |
| Rolls | one cable is enough to start a roll from an actuated face | paper |
| Resting height of centre | 0.74 m | computed: 0.433 x strut, on a three-cable face |
| Tip from that face to a neighbouring one | 39 degrees | computed from ideal geometry |

**Vertex recipe** (computed): struts join (0,+-1,+-2) and its cyclic permutations to the same point with the third coordinate negated; cables join pairs at distance sqrt(6); strut length is then 4.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: the cage breathes as one cable shortens 3 percent and returns (design), the payload swinging late on its lines. **Behaviour**, a punctuated roll:
- 0.0 one base cable shortens; the cage squashes and leans.
- 2.1 centre of mass passes the face edge; the frame falls (gravity easing, 0.5 s, design).
- 2.6 impact: cables flex, struts overshoot and settle over 0.6 s; payload bounces last.
- 3.2 motor pays out the cable; ground has advanced one face. Repeat, alternating turn direction.

**Still:** leaning, one cable visibly short, about to tip.

**Engraving.** Struts: metal (25), lines along the axis. End caps: lathed, rubber (27) feet. Cables: ink line (11), two weights so near cables are heavier than far. Springs: tight rings at one strut end. Payload: chrome (35) sphere with an instrument bar. Accent: the one cable being pulled, which is also marked by its shortened length, so colour is not the only cue.

**Uses.** A 404 page ("Signal lost. Probe still rolling."). A background-job state: rolls while running, rests when done; sample data "Indexing, sample: 3 of 9 shards".
**Text twin:** "Tensegrity probe pulling one cable short, about to roll onto its next face."

**Hardest part:** plausible deformation without a physics engine: keep struts rigid and solve node positions by a few bounded relaxation passes over cable rest lengths. **Looks cheap when** it becomes a spinning wireframe ball, or struts appear to touch. Cure: rest on a face, fall face to face with a pause, test minimum strut-to-strut distance, and vary cable weight by depth.

**Originality.** Could be taken for a molecule model, a sculpture or a geodesic dome. No film or game robot I know of has floating rods (not searched). The payload and the face-to-face flop keep it a machine.

### 4. `module-shifter`: a shape-changing robot

**64 px:** a chain of rounded two-lobed blocks, first standing on four stubby legs, then lying as one segmented line.

**Grounding.** M-TRAN modules are two semi-cylinders joined by a link, each rotating 180 degrees by its own servo ([M-TRAN specs](https://www.wevolver.com/specs/m-tran), describing the magnetic first design). M-TRAN III modules are 65 x 65 x 130 mm, 420 g, 2 degrees of freedom, 6 connectors, 50 built ([Table 1 here](https://fab.cba.mit.edu/classes/865.18/discrete/micro/solder_cubes.pdf)); it can change from a four-legged walker to a caterpillar ([Self-reconfiguring modular robot](https://en.wikipedia.org/wiki/Self-reconfiguring_modular_robot)).

| Part or motion | Value | Basis |
|---|---|---|
| Module | 1 x 1 x 2 units (65 mm unit), 420 g | M-TRAN III, sourced |
| Joint range | 180 degrees each half | sourced (first design) |
| Modules | 9: one spine plus four 2-module legs | design: smallest symmetric walker |
| Total mass | 3.8 kg | computed: 9 x 0.42 |
| Joint speed | 90 degrees per 1 s | design |
| Walk gait | 1.6 s cycle, diagonal pairs | design |
| Caterpillar wave | 1.2 s period, 60 degrees phase between modules | design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: walks in place on a scrolling floor, then stops and looks by lifting one end module. **Behaviour** (about 9 s, design): 0 crouch flat; 1 rear legs swing in line; 3 the freed connector latches (a 1-frame click mark); 4 front legs follow; 6 the chain straightens; 7 a ripple runs head to tail and it crawls off. The end modules lag each turn by 0.15 s. At every instant the module graph stays connected.

**Still:** halfway, two legs folded into the spine and two still standing.

**Engraving.** Rounded halves: strokes around the curve; flat connector faces: prism with four dark pin dots; link: dark. Alternate halves get the painted material (18) light and dark, as the real modules distinguish the two halves by connector polarity. Accent: the latch face currently docking.

**Uses.** A responsive-layout or plugin page: the robot's shape mirrors the chosen mode. A settings empty state ("No modules connected").
**Text twin:** "Nine-block robot halfway from walker to caterpillar, five blocks in the line."

**Hardest part:** a transformation that never passes blocks through each other. Author it as keyframed joint angles plus dock events, and test connectivity and non-overlap for every frame. **Looks cheap when** blocks teleport or cross-fade. Cure: every move is a hinge rotation from a docked neighbour.

**Originality.** Could read as Transformers or Big Hero 6 microbots. Different: nine visible identical units with their seams, no hidden parts, no humanoid form.

### 5. `ball-steward`: a service robot

**64 px:** a tall slim column standing on a single small ball, two thin arms held out.

**Grounding.** CMU's ballbot is human sized and balances on one ball driven by rollers, with a yaw drive and three legs that lower when it is off ([Carnegie Mellon, 2006](https://www.cs.cmu.edu/news/2006/carnegie-mellon-researchers-develop-new-type-mobile-robotthat-balances-and-moves-ball-instead), [Ballbot](https://en.wikipedia.org/wiki/Ballbot)). Table from [Shomin, CMU dissertation, 2016](https://publications.ri.cmu.edu/resolve/2018/01/Navigation-and-Physical-Interaction-with-Balancing-Robots-ilovepdf-compressed.pdf).

| Part or motion | Value | Basis |
|---|---|---|
| Height | 1.5 m | thesis |
| Ball diameter | 185 mm in the text; its table gives radius 0.106 m (212 mm) | sources disagree; draw 0.2 m |
| Body mass, ball mass | 65.9 kg, 2.44 kg | thesis |
| Centre of mass above ball centre | 0.73 m | thesis |
| Lean in normal operation | within 5 degrees | thesis |
| Acceleration at full lean | about 0.86 m/s² | computed: g tan 5, a flat approximation |
| Ball turn at 0.5 m/s | 0.8 rev/s | computed, 0.2 m ball |
| Arms | two, 2 joints each, 0.6 m | joints sourced ([Ballbot](https://en.wikipedia.org/wiki/Ballbot)); length design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: tiny corrective leans (under 1 degree) with the ball rolling under before the body follows; a head ring yaws slowly. **Behaviour** (hover):
- 0.0 it leans away from the direction of travel first, ball nipping back.
- 0.4 leans in 5 degrees and glides 0.6 m, arms trailing.
- 1.8 leans back to brake; arms swing forward to counter.
- 2.6 bows 4 degrees, offering the tray.
- 3.4 after 5 s more of no input, three legs lower, it takes their weight and the sway stops.

**Still:** legs up, leaning into motion, tray level.

**Engraving.** Column: lathed, strokes vertical with a bare highlight band; panel seams as ink lines. Ball: strokes on tilted latitude bands plus one asymmetric patch so rolling reads. Arms: metal tubes. No face: a single dark sensor slot that goes all round. Accent: the tray's one object.

**Uses.** An onboarding or help panel attendant. A toast host: the tray carries the message count ("Sample: 2 notices").
**Text twin:** "Attendant balancing on a ball, leaning forward to roll left with a tray."

**Hardest part:** the lean must lead the motion (inverted pendulum). Test that body acceleration and lean have the same sign, and that the ball moves opposite first. **Looks cheap when** it slides upright like a sprite, or gets eyes. Cure: the rule above and no face.

**Originality.** Nearest: BB-8 (a dome on a large ball) and WALL-E's EVE. Different: tall and thin on a ball a seventh of its height, with legs that come down.

### 6. `swarm-sigil`: a robot swarm

**64 px:** the sigil itself (an arrow, a tick, a ring) with a grainy edge of dots.

**Grounding.** Kilobots are small discs on three rigid legs that move by vibration, talk by infrared off the table, and self-assemble into given shapes; 1,024 were run together ([Harvard SEAS](https://seas.harvard.edu/news/self-organizing-thousand-robot-swarm)). About 1 cm/s forward and 45 degrees/s turning; neighbours reached up to 10 cm, about 6 robot radii ([Rubenstein et al., ICRA 2012](https://users.cs.northwestern.edu/~mrubenst/ICRA12.pdf)). 3.3 cm tall, standing 2 cm off the surface ([Kilobot](https://en.wikipedia.org/wiki/Kilobot)).

| Part or motion | Value | Basis |
|---|---|---|
| Diameter | 33 mm | computed from "10 cm is about 6 radii" |
| Count | 120 | design: frame time and legibility |
| Speed | 1 diameter/s (about 3 times a Kilobot) | design; caption gives both |
| Turn | 45 degrees/s | sourced |
| Movement rule | only robots on the group's rim move, sliding along neighbours | design, a simplification of edge following |
| Reform time | 20 to 40 s | design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: a resting shape; a slow blink travels neighbour to neighbour (synchronisation is among the behaviours listed on the Kilobot page). Vibration is far above 15 Hz, so it is not drawn. **Behaviour:** on a new `shape`, rim robots peel off in a queue, travel round the edge and lock into the new outline from a seed pair; stragglers jam briefly and are passed. **Still:** mid-queue, half of each shape.

**Engraving.** Each: a lathed disc with rings, a dark motor cap, three legs as short ink lines, a shadow. View tilted 35 degrees so height reads. Accent: the two seed robots.

**Uses.** A build status glyph (tick, cross, ellipsis, always with its word). A loading mark that gathers into the section number.
**Text twin:** "120 small robots rearranging from a ring into an arrow, 70 in place."

**Hardest part:** moving without overlap and finishing in bounded time: precompute slots and paths per pair of shapes, cap steps. **Looks cheap when** it is particles flying to targets. Cure: no crossing through the middle, rim-only movement, visible legs and jams.

**Originality.** Could read as Big Hero 6 microbots or a particle-text effect. Different: flat on a surface, individually drawn, slow and queueing.

### 7. `screw-serpent`: an ice-moon explorer

**64 px:** a snake with a saw-toothed edge and a blunt instrument head, braced in a zigzag.

**Grounding.** JPL's EELS has ten identical body modules; neighbours join with twist and bend, and each carries counter-rotating screws, left and right handed, that give axial thrust when counter-turned and sideways force when turned together ([Paton et al., EELS field tests](https://www-robotics.jpl.nasa.gov/media/documents/IEEE_EELS_Athabasca.pdf)). The first prototype climbed snow slopes up to 35 degrees, and screw pitches of 15 and 30 degrees were tried (same paper).

| Part or motion | Value | Basis |
|---|---|---|
| Length, mass | 4 m (4.4 m also reported), 100 kg | [EELS](https://en.wikipedia.org/wiki/Exobiology_Extant_Life_Surveyor), [TechCrunch](https://techcrunch.com/2024/03/26/nasas-snake-robot-is-designed-to-search-out-life-in-the-icy-oceans-of-a-saturn-moon) |
| Modules | 10, 30 degrees of freedom | paper |
| Module pitch and diameter | 0.36 m, 0.25 m | design: length / 11 and a slender ratio |
| Screw thread pitch angle | 30 degrees | paper's steeper test screw |
| Screw rate | 0.5 rev/s, 2 flights | design; 2 x 0.5 is well under the aliasing limit of 12 |
| Bend range | 60 degrees | design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) Idle: head scans side to side, body settles in a slow wave. **Behaviour:** 0 screws start, body advances in an S; 2 reaches a gap between two ice walls; 3 bends into a zigzag, elbows press the walls in turn; 5 climbs, ice chips falling, tail last. **Still:** braced between the walls.

**Engraving.** Screw flights: helical ribbons, hatched across; alternating modules mirrored, giving a herringbone. Joints: dark bellows rings. Head: glass (26) lenses, metal bar. Ice walls: angular masses with sparse strokes, paper left pale. Accent: the lidar's lens ring.

**Uses.** A deep-search or crawl progress page. A 404 ("Nothing down here yet").
**Text twin:** "Screw-driven snake robot braced between two ice walls, climbing."

**Hardest part:** helical flights that stay legible at small size. **Looks cheap when** it is a rattlesnake in metal (the kit already has one) or a row of drill bits. Cure: straight rigid modules with visible joints, angular bends, no tongue or eyes.

**Originality.** It follows a real JPL robot closely, the least original of the seven. Also near sandworms and drill machines. Change the head, proportions and module detail; do not trace JPL art.

## Shared parts and gaps

Planned in `subjects-shared.md` (`machine-geom.js`, still being built): `prism`, `lathe`, `sweep`, `wheel` (not needed here), `truss` (colossus railings), `hinge`, `cable`, `cylinder2pin`, `row`, `displayRate`. Existing: `twoBone` (arms), `ghosts` (dust), `append`, `paint`.

Materials, no new ones: 8, 11, 18, 25 metal, 26 glass, 27 rubber, 28 vapour, 35 chrome.

Missing helpers:
- `instance(mesh, part, transform)`: stamp one prebuilt part many times (swarm, modules, struts). Highest value.
- A twisted ribbon (helix flight): `sweep` needs a per-station roll angle.
- Chain kinematics rooted at any joint (brachiator catch, serpent bracing, module docking).
- `cable` needs a minimum drawn width, or tensegrity cables vanish in thumbnails.
- A bounded relaxation solver for the tensegrity nodes; keep it inside that piece.

## Weak spots

- Least certain: the colossus step time (one blog-style account of one Marion machine) and everything marked design on `module-shifter` timing.
- SUPERball's paper gives 1.7 m as both diameter and strut length; ideal geometry gives a 1.90 m diameter for a 1.7 m strut.
- The ballbot thesis gives the ball as 185 mm and as radius 0.106 m.
- M-TRAN joint range comes from a description of the first design, not M-TRAN III; its size and mass come from a third party's comparison table.
- EELS length is 4 m or 4.4 m by source; no module diameter found.
- Kilobot diameter is inferred, not stated.
- The Kilobot paper's "rim only" rule is my simplification; I did not read the 2014 Science paper.
- No source for any engraving result: the drawing rules are proposals.

## Pages opened

Loaded in headless Chromium (text read; a few screenshots viewed): ntrs.nasa.gov/citations/20140010029; wevolver.com/specs/m-tran; Wikipedia (Self-reconfiguring modular robot, Big Muskie, Dragline excavator, Ballbot, Brachiation, Froude number, Miura fold, Jaquet-Droz automata, Square-cube law, Kilobot, Tensegrity, Preferred walking speed, Exobiology Extant Life Surveyor); spectrum.ieee.org origami wheels article; cs.cmu.edu ballbot release; ri.cmu.edu ballbot pages; robotics.jpl.nasa.gov EELS system page; seas.harvard.edu swarm article; komatsu.com 9020XPC and 9020C pages; dibind.com dragline article; arxiv.org 2205.03943, 1911.05168, 2304.02887; techcrunch.com EELS article.

Read as PDF text: SUPERball ICRA 2015, Kilobot ICRA 2012, SNU magic-ball wheel 2013, Nakanishi brachiation, ballbot thesis, ballbot centroidal-planning paper (par.nsf.gov 10293234), EELS field-test paper, EELS NASA summary, Soldercubes paper.

Failed, not used: nasa.gov SUPERball page (404); three jpl.nasa.gov EELS pages (403); k-team.com and ssr.seas.harvard.edu (certificate errors); mining.komatsu (certificate error); unit.aist.go.jp M-TRAN pages (404); JEB article (403, bot check, not bypassed); eudl.eu PDF (403); Komatsu spec-sheet PDFs (404); clarinet.msl.ri.cmu.edu and msl.ri.cmu.edu ballbot PDFs (no response); JPL IROS PDF (over size limit); dartslab.jpl.nasa.gov (DNS); kilobotics.com (reset); lirias.kuleuven.be (404); arxiv 2304.02887v2 HTML and a Spectrum ballbot URL (404); Wikipedia "Walking dragline" (404).

Injection attempts: none seen.
