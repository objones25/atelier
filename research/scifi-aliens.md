# Sci-fi subjects: aliens

Researched 2026-12-27. Question: which alien animals, plants and colony organisms should atelier draw as live engraved plates, and what does a builder need so as not to guess?

Nothing was prototyped and no art or code was copied. Tags: a link means that page says it; **computed** is arithmetic on linked values (run in node); **design** is a starting value with no source. Behaviour, hatching, uses, originality and risk notes are proposals and judgement. No subject has eyes: each has one other organ that a viewer reads as front and attention.

All are living things, so they belong in `creatures`.

## Proposed pieces, ranked

| # | Piece | What it is | Why here |
|---|---|---|---|
| 1 | `creature-spar-tumbler` | a rolling animal of six bones that never touch, slung in tendons | nothing like it in the library; rigid geometry, sourced mechanism |
| 2 | `creature-harp-floater` | a gas-giant sky animal trailing a strung net | strongest silhouette; real atmosphere numbers |
| 3 | `creature-coil-colony` | a swimming colony wound into a spiral of graded bells | measured pulse and steering timings |
| 4 | `creature-print-creeper` | a heavy-world quilted grazer that leaves footprints | footprints make it a working activity marker |
| 5 | `creature-quilt-frond` | a plant of inflated fractal fronds | best empty state; cheap |
| 6 | `creature-house-weaver` | an animal that spins a lace house around itself | determinate progress; hardest to draw |
| 7 | `creature-sling-strider` | a three-legged low-gravity walker with a three-petal throat | added after silhouette tests; reads as a living alien |

### 1. `creature-spar-tumbler`

**Status, 2026-12-27: set aside.** Its silhouette read as a cat in a cage, the redraw was withdrawn, and it uses the same mechanism as `tensegrity-scout` in scifi-robots.md.

**Pitch.** An animal with no spine: six bowed bone spars held apart by tendons, with the soft body slung in the middle. It walks by shortening tendons until it topples onto the next face. Category: a rolling alien animal.

**Silhouette at 64 px.** A cage of crossed bones that do not touch, hooked at one end, clubbed at the other, with a dark bud hung off-centre.

**Front and attention.** The hung bud ends in a flared, ribbed horn. It swings on its four suspensory tendons to point at the pointer; the lip flares when it "listens".

**Grounding.** Six-rod tensegrity rolling robots. [Kim, Agogino and Agogino](https://pmc.ncbi.nlm.nih.gov/articles/PMC7301328): rods compressed only, cables tensed only; a step is deform, rotate and strike, recover; the path zigzags because every face is a triangle. NASA Ames built this form for [planetary exploration](https://ntrs.nasa.gov/citations/20140010029) (SUPERball).

| Quantity | Value | Source |
|---|---|---|
| Spars / tendons | 6 / 24 | [Kim et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7301328) |
| Spar length L, hardware | 65 cm | same |
| Actuator segment, relaxed to shortened | 30 cm to 20 cm | same |
| Whole robot mass | 2.7 kg | same |
| Faces | 8 closed triangles, 12 open | same; computed |
| Vertices | cyclic permutations of (±L/2, ±L/4, 0) | computed |
| Diameter across spar ends | 1.118 L (73 cm) | computed |
| Tendon length at rest | 0.612 L (40 cm) | computed |
| Gap between parallel spars | 0.5 L | computed |
| Turn per tip, closed to open face or back | 39.2° | computed |
| Spar bow, outward | 0.05 L | design: enough to read as bone, not as a toy strut |
| Spar thickness, club end / waist | 0.09 L / 0.04 L | design: mass at one end, so it reads as grown |
| Bud body / with horn / width | 0.36 L / 0.65 L / 0.22 L | design: largest dark mass; the horn reaches the cage face so the front reads |
| Deform / tip / settle | 0.7 s / 0.45 s / 0.8 s | design: slow muscle, gravity-led fall, damped tendons |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle (6 s loop): tendons take up in a slow wave (length ±3%, design), spars drift a few degrees, the horn sweeps 30° and back.
- Hover, focus or button, one two-tip step:
  1. 0.0 s the horn turns toward the viewer.
  2. 0.4 s four tendons shorten (the paper's closed-to-open step drives four edges); the cage skews and the weight moves to one edge.
  3. 1.1 s it tips 39° onto the open face. The bud swings late, overshoots.
  4. 1.55 s it carries through the second 39° onto a closed face (in the paper the held deformation carries the centre of mass across, and momentum only helps; don't build or test a momentum-only tip).
  5. 2.0 s strike: spar ends stop, tendons ring twice (amplitude halving), the bud settles last.
- Turn about the real contact edge, so feet never skate. Alternate step direction for the zigzag, and after two steps out, take two back so it stays framed.
- **Still:** mid-tip on one edge, horn raised.

**Engraving.** Spars: material 17 raised bone, strokes along each spar, three or four unequal growth rings near the club. Tendons: material 11 ink lines, drawn as a pair where slack is being taken up, so load reads without colour. Bud: 6 pebbled hide, strokes ringing the horn. **Accent:** the inner lip of the horn.

**Uses.** (1) Hero for an exploration or robotics-adjacent docs site, headline on the calm side. (2) Empty search state: "Nothing here yet. It will keep looking." Sample data: "Survey unit 4, 12 steps today (sample)".

**`describe()`.** "A six-spar tumbler tipping onto its next face, its sensing horn turned toward you."

**Hardest part.** Reading depth through 30 crossing members. Cheap version: a wireframe icosahedron or an atom logo. Cure: line weight by depth, spars with strong shading and cast shadows on the ground, unequal bone ends, tendons much thinner than spars, a camera yaw where no two spars align.

**Originality.** It could be taken for a sculpture, a molecule model or the NASA robot it comes from; as a creature I know of no film or game design it repeats (unverified, from judgement). What differs: bone, a hung body, one horn that looks at you.

### 2. `creature-harp-floater`

**Status, 2026-12-27: set aside.** Two silhouettes failed the blind test at 64 px (the second read as a creature hanging from party balloons). The silhouette line describes that second drawing; everything else describes the first, an arch with a keel.

**Pitch.** A living balloon the size of a town: three gas cells in a rising arch, a curtain of taut feeding strings, and a heavy keel bar that trims it like a sail. Category: a gas-giant sky animal.

**Silhouette at 64 px.** A bunch of unequal gas bladders on top, a small hunched body slung below with its head down, loose strings trailing downwind, and a tiny far twin for height. This outline replaces the arch and keel described elsewhere in this section.

**Front and attention.** The low prow carries three short barbels that taste the wind. The prow cell dips and the barbels curl toward what it attends to.

**Grounding.** Sagan and Salpeter proposed floaters, sinkers and hunters in Jupiter's atmosphere (1976; read here only through [a secondary account](https://www.centauri-dreams.org/2009/02/25/edwin-salpeter-and-the-gasbags-of-jupiter/), which says Sagan later described floaters as kilometres across). A balloon in hydrogen air has very little lift, so it must be huge.

| Quantity | Value | Source |
|---|---|---|
| Air density / temperature at 1 bar | 0.16 kg/m³ / 165 K | [NASA Jupiter fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html) |
| Composition, molar mass | 89.8% H2, 10.2% He, 2.22 | same |
| Gravity at 1 bar / scale height | 25.92 m/s² / 27 km | same |
| Lift, pure H2 cell at ambient temperature | 0.0147 kg/m³ | computed |
| Lift, same cell 30 K warmer | 0.037 kg/m³ | computed |
| Smallest sphere radius that floats, 1 kg/m² skin | 204 m unheated, 81 m at +30 K | computed (r ≥ 3σ/lift) |
| Overall length Ln, on the page | 500 m | design, above the minimum |
| Cell diameters, prow to stern | 0.18, 0.28, 0.40 Ln | design: graded, so it has a direction |
| Arch rise, prow to crown | 0.45 Ln | design |
| Strings | 6 to 9, longest 0.55 Ln, unevenly spaced | design |
| Keel bar | 0.75 Ln, falls toward the stern | design |
| Swing period of the keel on 275 m strings | about 20 s true, 9 s shown | computed (2π√(275/25.92) = 20.5 s); 9 s is design, shortened to read |

The caption gives both periods.

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: the whole animal rises and sinks 1% of Ln over 14 s (design). Cells swell a little out of phase, stern last. The keel lags the arch by a quarter period; strings bow into the lag.
- Hover, focus or button, a feeding stroke:
  1. 0 s barbels curl toward the viewer.
  2. 1 s the prow cell deflates slightly; the nose drops 8°.
  3. 3 s the stern cell swells; the keel swings forward under it.
  4. 4 to 6 s strings bow one after another, stern to prow, and gather toward the prow.
  5. 7 s small motes caught on the strings slide up toward the prow.
  6. 9 s relax; the keel overshoots once.
- **Still:** strings bowed, nose slightly down.

**Engraving.** Cells: the proposed gel material (below), dense at the rim, nearly bare in the centre, meridian strokes; seams as deep folds. Strings: ink lines with irregular knots. Keel: 6 pebbled hide, strokes along it. Far cloud bands as two or three `ghosts` streaks give scale, with a tiny flock of far floaters. **Accent:** the barbel tips.

**Uses.** (1) Hero for a weather, cloud-hosting or long-horizon project page. (2) Status page "All systems aloft" with sample uptime.

**`describe()`.** "A harp floater drifting level, its strings bowing as the keel swings."

**Hardest part.** Scale and translucency. Cheap version: a balloon with a comb under it, or a jellyfish. Cure: the asymmetric arch, visible wrinkles and seams under tension, strings that curve with the swing, a far smaller twin and cloud bands.

**Originality.** Gas-bag aliens appear in Cosmos art, the film *Nope* and Avatar material (judgement; the secondary account above also cites Avatar). This one has no dome, no mouth-eye and no streaming ribbons; the strings are fixed at both ends.

### 3. `creature-coil-colony`

**Pitch.** Hundreds of small animals acting as one: swimming bells strung along a stem that winds into a spiral, smallest at the leading tip, with fine fishing lines hanging from the old end. Category: a colony organism in an alien sea.

**Silhouette at 64 px.** A thick coiled body with an open three-lipped head at the leading end, domed bells with short tentacles along its outer side, and thin lines swept back.

**Front and attention.** The leading tip: a small float crest with two hooked bracts. The tip uncoils and points; the small bells near it fire first.

**Grounding.** Real siphonophores split the work by age. In *Nanomia bijuga* [young apical bells make most of the turning torque and old basal bells most of the thrust](https://pmc.ncbi.nlm.nih.gov/articles/PMC4569723). The colony [turns by firing one apical bell, and escapes in reverse by firing all together](https://pmc.ncbi.nlm.nih.gov/articles/PMC6784285). A siphonophore [coiled in a ring about 47 m long](https://en.wikipedia.org/wiki/Siphonophorae) has been reported. To keep it from being a redrawn Earth animal, the bells are three-lipped and the stem is a spiral.

| Quantity | Value | Source |
|---|---|---|
| Bells, real colony | 4 to 12; mean 9 | [Costello et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4569723), [Sutherland et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6784285) |
| Jet / refill / cycle | 0.14 s / 0.23 s / 0.37 s (2.7 Hz) | [Sutherland et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6784285); Hz computed |
| Turning speed | 104 ± 41 deg/s | same |
| Jet angle to stem, youngest / oldest | 68° / 41° | [Costello et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4569723) |
| Bells on this piece | 14 | design |
| Stem curve | logarithmic spiral, 1.6 turns, growth 0.18 per radian | design |
| Bell width, tip to base | 0.05 to 0.2 of coil diameter | design |
| Lines | 5, up to 1.2 coil diameters, uneven | design |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: asynchronous pulsing, each bell on the 0.37 s shape (fast squeeze, slow refill) with a long rest between, small bells more often. The coil recoils a little on each large jet. Lines trail with a delay that grows along their length.
- Hover, focus or button:
  1. 0 s all bells stop; the lines go slack.
  2. 0.5 s one tip bell pulses twice; the tip swings toward the viewer (about 40° per pulse, design from the turning speed).
  3. 1.3 s the tip uncoils one third of a turn.
  4. 2.0 s all bells squeeze together; the colony jumps back and the coil tightens.
  5. 2.4 to 4 s lines overtake, then fall back into place; asynchronous pulsing returns.
- **Still:** tip uncoiled, alternate bells contracted.

**Engraving.** Bells: gel material, three rim lips as keratin edges, strokes meridional. Stem: beaded, strokes ringing it. Lines: ink with tiny unequal side hooks. **Accent:** the float crest.

**Uses.** (1) "How the team fits together" hero: each bell a sample service. (2) Loading or queue state: bells fire in order. Sample data: "14 workers, 3 busy (sample)".

**`describe()`.** "A coiled colony of 14 bells swimming slowly, its leading tip turned left."

**Hardest part.** Fourteen translucent bells overlapping. Cheap version: a string of bubbles or an ammonite. Cure: visible gaps and stem between bells, strict size grading, an opening and rim on every bell oriented by its jet angle, the coil seen near face-on.

**Originality.** Might recall deep-sea footage or a fossil ammonite. It differs from the film and game habit of glowing jellyfish by having no light at all, and by being many bodies with visible joints.

### 4. `creature-print-creeper`

**Pitch.** A low quilted animal for a heavy world: it creeps one body length, settles, digests the ground under it, and moves on, leaving its print behind. Category: a high-gravity grazing animal.

**Silhouette at 64 px.** A lobed, many-legged body with its front third reared, a wide cowl hung with curled feelers, and two quilted prints behind.

**Front and attention.** The single unpaired front segment lifts as a hood over a fringe of feelers. Nothing under it needs drawing.

**Grounding.** *Dickinsonia*: quilted segments that [widen toward one end, with one unpaired "anterior-most" unit](https://en.wikipedia.org/wiki/Dickinsonia), perhaps offset left to right (disputed), a few mm to 1.4 m long and only a few mm thick. Fossil trails of [up to 12 footprints, spaced about a body length apart](https://hakaimagazine.com/news/one-of-earths-oldest-animals-may-have-wriggled-around-like-an-earthworm/). Feet are an invention: a millipede-style travelling wave, with [about three waves along the body in one studied species](https://arxiv.org/html/2504.04173). A physics estimate puts [the human limit near 4 g](https://arxiv.org/abs/1808.07417); a sprawled animal this low is a reasonable answer to that.

| Quantity | Value | Source |
|---|---|---|
| Length Lc / width / height | 1 m / 0.7 Lc / 0.12 Lc | design; far thicker than the fossil, or it vanishes side-on |
| Segments | 18 pairs, half a segment offset, widening forward | design, after the fossil |
| Hem feet | 27 a side | design (the millipede study tracked 27 to 28) |
| Waves along the body | 3 | [millipede study](https://arxiv.org/html/2504.04173) |
| Step frequency / speed | 1.2 Hz / 0.05 Lc per second | design; a heavy animal, slow |
| Creep per move | 1 Lc | [footprint spacing](https://hakaimagazine.com/news/one-of-earths-oldest-animals-may-have-wriggled-around-like-an-earthworm/) |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: breathing ripple runs segment to segment, front to back, 5 s; feelers tap the ground in uneven order.
- Hover, focus or button:
  1. 0 s hood lifts 25°, feelers spread.
  2. 1 s the foot wave starts at the tail; the body hugs the ground.
  3. 1 to 21 s the wave carries it one body length (1 Lc at 0.05 Lc/s); the print appears behind. The camera pans with it, so it stays framed.
  4. 21 s the hood lowers and the dome settles with a small spread of the hem.
  5. 24 s the oldest print leaves the frame.
- Keep at most 4 prints. Ground speed equals wave speed times stride, so feet do not skate.
- **Still:** hood up, two prints behind.

**Engraving.** Quilts: material 23-style polygon plates or 19 scutes, strokes curving across each segment, pale seams; the offset midline zigzags. Hem and feet: short unequal flicks. Prints: ground material, stroke direction rotated, so they read without tone. **Accent:** feeler tips.

**Uses.** (1) Activity or "last visited" trail: one print per sample event. (2) 404: prints lead off the plate's edge and the creeper is half gone.

**`describe()`.** "A quilted creeper moving forward, two footprints behind it."

**Hardest part.** A thin thing at a readable camera angle. Cheap version: a trilobite, a woodlouse or a rug. Cure: camera pitched 30°, deep shadow under the hem, the offset zigzag midline, the hood.

**Originality.** Close kin of woodlouse-like aliens in many games. The offset quilting, lack of eyes and legs, and the footprints are what separate it.

### 5. `creature-quilt-frond`

**Status, 2026-12-27: needs a redraw.** Three of three blind viewers read farm crops at 64 px.

**Pitch.** A plant built like a mattress folded into a fern: every branch is an inflated tube carrying smaller copies of itself, on a bulb that grips the ground. Category: an alien plant.

**Silhouette at 64 px.** Three beaded fronds of unequal height on swollen gripping bulbs, the tallest curled at its tip.

**Front and attention.** The broad face of the tallest frond. It twists to face the pointer and curls its tip toward it.

**Grounding.** Rangeomorphs: [self-similar, alternate branching, modelled to four orders, fractal dimension 1.6 to 2.4](https://pmc.ncbi.nlm.nih.gov/articles/PMC4246981), in shapes from tall fronds to flat mats, some with spiral twist; they likely fed through their surface. Fossil *Charnia* run [1 cm to 66 cm](https://en.wikipedia.org/wiki/Charnia). Touch response borrows from [plants that move visibly](https://en.wikipedia.org/wiki/Rapid_plant_movement) and [Mimosa's fold-and-slow-reopen](https://en.wikipedia.org/wiki/Mimosa_pudica).

| Quantity | Value | Source |
|---|---|---|
| Branching | alternate, 3 orders drawn | [Hoyal Cuthill and Conway Morris](https://pmc.ncbi.nlm.nih.gov/articles/PMC4246981); 3 is design, the fourth is below a pixel |
| Frond heights | 1.0, 0.7, 0.45 m | design |
| Primary branches per frond | 14 to 18, alternate | design |
| Branch angle from stem / length ratio per order | 45° / 0.35 | design |
| Curl / reopen | 1.2 s / 6 s | design: quick fold, slow recovery |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: sway in a slow current, tips lagging bases, fronds out of step (period 7 to 9 s, design).
- Hover, focus or button: 0 s the tall frond twists its face to the viewer; 0.8 s branches inflate from base to tip in sequence; 2.5 s the tip curls like a fist opening in reverse (1.2 s); neighbours follow 0.3 s apart; 4 to 10 s uncurl, slowest at the tip.
- **Still:** tall frond half curled.

**Engraving.** Every tube takes rings across its axis with a pale crest, so it reads as inflated. Third order as short paired flicks. Bulbs: 6 pebbled hide. **Accent:** the growing bud at each tip (one feature).

**Uses.** (1) Empty state: a bare bulb and one young frond, "Nothing planted yet". (2) Growth meter: frond height and branch count from a sample value, with the number beside it.

**`describe()`.** "Three quilted fronds swaying, the tallest curled at its tip."

**Hardest part.** Triangle count and moiré. Cheap version: a fern or a fractal demo. Cure: build the branches once with `append` and bend the finished mesh per frame; fat rounded first order; unequal branches.

**Originality.** Alien flora in films tends to glow and recoil; this one does neither by light. It could be taken for a museum Ediacaran diorama, which is where it comes from.

### 6. `creature-house-weaver`

**Pitch.** A small three-armed animal that spins a lace house many times its size, pumps water through it, and throws it away when clogged. Category: a filter-feeding sea alien and its house.

**Silhouette at 64 px.** Three unequal lace lobes round a dark three-armed spiral.

**Front and attention.** The three hooked arms meet in a mouth boss. The boss tilts to the viewer and one arm lifts.

**Grounding.** Giant larvaceans build mucus houses [over 1 m across while themselves 3 to 10 cm long, beat their tails to pump, discard clogged houses, about daily](https://pmc.ncbi.nlm.nih.gov/articles/PMC5415331). The tenant's plan is changed to three-fold symmetry after [*Tribrachidium*](https://en.wikipedia.org/wiki/Tribrachidium), whose lobes twist into weak spirals.

| Quantity | Value | Source |
|---|---|---|
| Pumping beat | 0.40 to 1.26 Hz | [DeepPIV table](https://pmc.ncbi.nlm.nih.gov/articles/PMC5415331) |
| Water filtered | 42.9 L/h average, 76.2 maximum | same |
| Tenant : house | about 1 : 10 to 1 : 33 | computed from a 3 to 10 cm animal in a house over 1 m, [DeepPIV paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC5415331) |
| On the plate, tenant : house | 1 : 4 | design; the true ratio leaves the face unreadable |
| Lobes | 3, unequal (1.0, 0.85, 0.7) | design |
| Lace strands | at most 120 | design, for frame time |

**Motion.** (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)
- Idle: arms beat in turn at 0.7 Hz, the lace ripples one beat behind, motes drift in along three funnels.
- Hover, focus or button: 0 s pumping stops; 0.5 s the old house slumps and sinks (2 s); 2 s the bare tenant turns its boss to you; 3 to 8 s it swings its arms and strands appear one by one, hoops first, then ribs; 8 s the lobes puff open and pumping restarts.
- With a `value` attribute, the house is built to that fraction and stays.
- **Still:** house two thirds built.

**Engraving.** Lace: ink lines, nearer strands heavier; lobe skin as the gel material at the rim only. Tenant: 6 pebbled hide, strokes along the spiral lobes, denser than anything else on the plate. **Accent:** the mouth boss.

**Uses.** (1) Build or index progress (sample: "Indexing, 64%"). (2) Clear-cache or reset confirmation: the old house drops away.

**`describe()`.** "A house weaver at 64 percent of a new lace house."

**Hardest part.** Lace without noise. Cheap version: a biohazard or fidget-spinner logo. Cure: lobes unequal and seen at three quarters, strands following the surface, the tenant solid and off-centre.

**Originality.** The house is a real larvacean's idea; three-fold alien bodies are common in fiction. Together with building as the behaviour, I know of no prior design (judgement).

### 7. `creature-sling-strider`

Added after the silhouette tests, as a stronger pictured subject than the house weaver.

**Pitch.** A three-legged walker for a light world: its knees ride high above a slung body, and it noses the ground with a throat that opens in three petals. Category: a low-gravity walking animal.

**Silhouette at 64 px.** Three knees above a hanging body, and a curved neck ending in three petals.

**Front and attention.** The three-petal throat, with two feeler threads at its centre. It lifts from the ground and opens toward the viewer. No eyes.

**Grounding.** Three-fold symmetry has a real precedent in [*Tribrachidium*](https://en.wikipedia.org/wiki/Tribrachidium), a 3 to 40 mm Ediacaran animal; the legs and throat are inventions. Gait follows the Froude number, Fr = v²/gL: the human [walk to run transition is about 0.5](https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/) from 1 g down to about 0.4 g and rises to 0.9 at 1/6 g.

| Quantity | Value | Source |
|---|---|---|
| Gravity | 1/6 g | design: lunar |
| Hip height L | 1.5 m | design |
| Knee height | 1.7 L | design: knees well above the body |
| Feet | 3, at 120°, three toes each | design, after the three-fold plan |
| Thigh / shin thickness at the thick end | 0.27 L / 0.15 L | design: mass near the body |
| Neck length | 1.3 L | design: reaches the ground |
| Walking speed at Fr = 0.25 | 0.78 m/s | computed (√(0.25 × 9.81/6 × 1.5)) |
| Step order / swing time | one leg at a time, round the circle / 0.9 s | design: two feet always down |

**Motion.**
- Idle: the body swings gently in its sling (5 s), the throat sweeps the ground and opens and shuts a little.
- Hover, focus or button: 0 s the throat lifts off the ground; 0.8 s the petals open to the viewer; 2 s one leg lifts, swings and plants (0.9 s), the body lagging behind the hips; the other two legs follow in turn; 5 s the neck lowers again. It turns a third of a circle and stays framed.
- Planted feet stay fixed in world space while the hips move.
- **Still:** one foot raised, petals open.

**Engraving.** Legs: 6 pebbled hide with rings at the knees. Body: hide, strokes following the sag, lighter underside. Petals: keratin edges, hatching from throat to tip. **Accent:** the two throat threads.

**Uses.** (1) Hero for a space or research project page. (2) Search state: it noses along the ground, "Looking" (sample query shown).

**`describe()`.** "A sling strider with one foot raised, its three-petal throat open toward you."

**Hardest part.** Three legs and a neck crossing each other. Cheap version: a camera tripod or a harvestman spider. Cure: camera yaw that keeps the neck clear of the legs, thick thighs, the sagging body, visible toes.

**Originality.** Three-legged walkers recall *The War of the Worlds* tripods, and petal mouths recall the *Stranger Things* creature (judgement). This has knees above the body, no machine parts, no head with eyes and no upright stance.

## Shared parts and gaps

- Already there: `loft`, `tube`, `blob`, `ghosts`, `append`, `shear`, `comb`, `tension`; materials 6, 11, 16, 17, 19, 23.
- Planned in `subjects-shared.md` (`machine-geom.js`), not yet committed: `cable`, `row`, `hinge`, `lathe` (horn, bells).
- Missing:
  - **tensegrity pose:** the 12-vertex table, tip about a contact edge, slack and take-up per tendon (pure, testable);
  - **travelling wave:** phase per index, shared by creeper feet, strings, bells and fronds;
  - **alternate branching** generator (fronds);
  - **log spiral path** (coil), a few lines, can stay in the piece.
- One new material, described, no number: **gel**. Hatching weighted by the angle to the viewer: dense at the silhouette, open in the middle, a few meridian strokes, one firm rim. Floater, colony and house use it. It does not blend: what lies behind shows only where the gel leaves paper and the builder draws the inner parts in front. Glass (26) is close, but its frame and diagonal glints read as a window.
- Frame budget: nothing is measured. The colony and the house have the most lines; both have caps above.

## Refinements to existing pieces

None. I did not open existing demos, so I propose no change to them.

## Weak spots

- Kim et al. say all their robots are about 1 m across; 65 cm rods in this geometry give 73 cm (computed). The 1 m probably reflects the 12-rod robot.
- No sourced step timing for any tensegrity robot; all roll timings are design.
- Sagan and Salpeter's paper was not opened (the archive page asked for a human check). Its contents come from a blog.
- The floater's lift assumes a pure H2 cell and ignores water, ammonia and clouds. Its shape and size are design.
- The coil borrows timings from a 2 cm animal; the piece implies no real scale.
- The creeper's leg frequency and speed are design; the millipede study's frequency did not survive text extraction. Footprint spacing comes from a magazine report of the study, not the paper.
- Whether *Dickinsonia* segments are offset is disputed.
- Originality claims are from judgement; no film or game page was opened to check them.

## Pages opened

Rendered in headless Chromium. Screenshots were looked at for the two Haeckel plates only; the rest were read as rendered text.

- https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html
- https://www.centauri-dreams.org/2009/02/25/edwin-salpeter-and-the-gasbags-of-jupiter/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4569723
- https://pmc.ncbi.nlm.nih.gov/articles/PMC6784285
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7301328
- https://ntrs.nasa.gov/citations/20140010029
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5415331
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4246981
- https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/
- https://en.wikipedia.org/wiki/Dickinsonia
- https://en.wikipedia.org/wiki/Tribrachidium
- https://en.wikipedia.org/wiki/Charnia
- https://en.wikipedia.org/wiki/Siphonophorae
- https://en.wikipedia.org/wiki/Radiolaria
- https://en.wikipedia.org/wiki/Larvacean
- https://en.wikipedia.org/wiki/Mimosa_pudica
- https://en.wikipedia.org/wiki/Rapid_plant_movement
- https://en.wikipedia.org/wiki/Epibaion
- https://en.wikipedia.org/wiki/Millipede
- https://arxiv.org/abs/1808.07417
- https://arxiv.org/html/2504.04173
- https://ar5iv.labs.arxiv.org/html/2104.01203
- https://hakaimagazine.com/news/one-of-earths-oldest-animals-may-have-wriggled-around-like-an-earthworm/
- https://www.montereybayaquarium.org/animals/animals-a-to-z/giant-siphonophore
- https://commons.wikimedia.org/wiki/File:Haeckel_Spumellaria.jpg
- https://commons.wikimedia.org/wiki/File:Haeckel_Siphonophorae_7.jpg
- https://commons.wikimedia.org/wiki/File:Haeckel_Cyrtoidea.jpg
- https://commons.wikimedia.org/wiki/File:Haeckel_Discomedusae_8.jpg

Failed:
- https://ui.adsabs.harvard.edu/abs/1976ApJS...32..737S/abstract (human check; not bypassed)
- https://www.nature.com/articles/s41586-020-2345-2 (503)
- https://www.nature.com/articles/35054166 (503)
- https://www.sciencenews.org/article/larvaceans-underwater-snot-palaces-boast-elaborate-plumbing (403)
- https://ntrs.nasa.gov/api/citations/20190001649/downloads/20190001649.pdf (starts a download; not taken)
- https://www.mbari.org/animal/giant-larvacean/ and https://www.mbari.org/animal/erenna-sirena/ (404)
- https://www.giss.nasa.gov/research/briefs/archive/2007_kiang_01/ (404)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7055052/ and https://pmc.ncbi.nlm.nih.gov/articles/PMC3040855/ (guessed ids; unrelated papers, not used)

Prompt injection: none seen. Wikipedia donation banners and ordinary site chrome were ignored.
