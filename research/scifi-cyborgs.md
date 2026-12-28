# Sci-fi subjects: cyborgs, prostheses, exoskeletons and cutaways

Researched 2026-12-27. Question: which part-living, part-machine subjects should atelier draw as engraved plates on the creatures runtime, and what does a builder need so as not to guess?

Nothing was built beyond two test silhouettes. No art or code was copied. Tags: **sourced** (a linked page says it), **computed** (arithmetic on sourced values, run in node or by hand from them), **design** (a starting value with no source, with the reason). Every linked page was opened this session.

## The idea that holds the kit together: the join

Every subject shows living hatching meeting machined hatching at one visible seam. Rules (all design):

- Living strokes follow the form and wrap it: flicks, hide cells, countershading. Machined strokes run dead straight along an axis (material 25 metal) with a bare highlight band.
- The two stroke families cross at 60 degrees or more where they meet.
- The seam is a raised collar or a step in depth. The compose pass rules ink from depth steps, so two materials flush on one surface get no line.
- Never blend or fade one into the other. No wounds, no flesh edges: the living part ends in a clean cuff, socket or grown rim.
- The accent marks one machine feature: a status light or a release catch. Never an eye, never a glowing seam.
- Dark themes and forced colours: metal is white line on dark, skin is painted (material 18 path) where it must keep its value, and the collar line carries the join without colour.

People who use prostheses are drawn doing something well. The captions name the task, not the loss.

## Proposed pieces, ranked

All in a new kit, `cyborgs` (or inside a shared sci-fi kit, the coordinator's call). Ranked by how convincing each can be and how often a page could use it.

### 1. `mended-manta`: a part-machine animal

One-sentence pitch: a manta ray swims with one living wing and one wing rebuilt as an open fin-ray frame, and both carry the same travelling wave.

Silhouette at 64 px: a diamond with two head lobes and a whip tail, solid on one side and latticed on the other.

Grounding: manta flapping from filmed animals ([Fish et al. 2016](https://wordpress.lehigh.edu/kwm213/files/2017/01/Fish_2016-1smh7sk.pdf)); twist, spanwise bend and chordwise wave ([manta-like fin study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9036258)); a tissue-engineered ray with an artificial skeleton already swims by the same wave ([Park et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5526330)). The frame works like a fin ray: two beams joined by a compliant core, bent by sliding one beam against the other ([fin mechanics model](https://pmc.ncbi.nlm.nih.gov/articles/PMC2359861)).

| Quantity | Value | Tag |
|---|---|---|
| Span, typical adult / body length | 3.50 m / 1.85 m | sourced, Fish |
| Span : length | 1.89 | computed |
| Stroke frequency | 0.189 + 0.223 × U Hz (U in body lengths per s) | sourced, Fish |
| Example speed, U = 0.36 (one of three individuals in the paper, not a stated cruise speed) | 0.27 Hz, 3.7 s per stroke | computed |
| Fast, U = 1.0 | 0.41 Hz, 2.4 s | computed |
| Fin-tip travel, peak to peak | 0.824 ± 0.225 body lengths, does not change with speed | sourced, Fish |
| Tip travel / span | 0.44 | computed |
| Twist at three-quarter span | 30 degrees | sourced, Fish (from one photograph) |
| Down stroke | indicated to make more thrust than the up stroke | sourced, [PMC9036258](https://pmc.ncbi.nlm.nih.gov/articles/PMC9036258) |
| Wave lag, leading to trailing edge | 0.4 of a cycle | design: visible S-shape without folding |
| Tail | 0.6 body lengths, stiff, trails | design |
| Frame: rays | 5 across the half span, spaced by `row()` with jitter | design |

Parts in order: body and head lobes (`loft`, countershaded skin); living wing as a lofted sheet with a real root thickness; collar along the spine where the frame bolts on (`lathe` segments or `bar`); frame of leading and trailing beams with struts (planned `truss`, which already takes two chords); hinge pins (`lathe`); a thin membrane in the two outer bays only, so the rest shows through (`tension()`, material 16); tail.

Motion: (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)

- Idle: cruise at 0.27 Hz. Both tips travel the same 0.82 body lengths; the outer third lags the root by about 0.15 cycle (design). The body bobs opposite to the wings, small.
- Behaviour on hover, focus or button, a banked turn (design beats):
  - 0 to 0.6 s: the machine wing's struts visibly close up as its trailing beam slides aft.
  - 0.6 to 1.8 s: that wing's amplitude falls to half and the manta rolls 25 degrees toward it; the living wing keeps beating.
  - 1.8 to 3.6 s: heading comes round; tail swings out late.
  - 3.6 to 4.5 s: roll returns, slight overshoot, amplitudes match.
- Reduced motion still: top of the down stroke, three-quarter view from above, wings in a shallow M so the frame's depth shows.

Engraving: living wing countershaded, strokes chordwise following the wave (skin or material 18); gill slits on the underside are out of view. Frame: metal, strokes along each member. Membrane: material 16. Accent: one small transponder dome at the collar.

Uses: docs hero ("Migration telemetry, sample data: tag MR-07, 41 m, 0.27 Hz"); uptime page where a repaired service is "back in formation" (sample status).

`describe()`: "Manta ray cruising, left wing living and right wing an open frame, both beating once every 3.7 seconds."

Hardest part: the seam along the body, and a frame that deforms with the wave without members crossing. Cheap look: a flat grid stuck on like a kite. Cure: rays curve in 3D with the same wave function as the living wing, taper toward the tip, and have two beams with visible depth.

Originality: nearest are Festo's ray robot (a whole robot; its page refused to load, so no resemblance check was made against it) and generic "half robot animal" art. No film or game manta with a half frame came to mind; that is memory, not a search. Avoid bat scallops on the trailing edge, which read as a bat or umbrella.

### 2. `courier-beetle`: a bio-hybrid insect

Pitch: a flower beetle flies with a radio backpack; its own muscles fly it, and the board only nudges one of them to turn.

Silhouette: a horned beetle with wing cases raised, a flat board on stilts on its back and one long whip antenna.

Grounding: this is published work. Mecynorhina torquata beetles were steered in free flight by stimulating a wing-folding muscle ([paper PDF](https://people.eecs.berkeley.edu/~pabbeel/papers/2015-CurrentBiology-Steering.pdf), [university summary](https://news.berkeley.edu/2015/03/16/beetle-backpack-steering-muscle), [methods paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC5091978)).

| Quantity | Value | Tag |
|---|---|---|
| Beetle length, mass | about 6 cm, 8 g | sourced, paper |
| Backpack with cell | 1.2 ± 0.26 g | sourced, paper |
| Backpack share of body mass | 15% | computed |
| Electrodes | six, to optic lobes and flight muscles (summary); silver wire on each 3Ax muscle (methods) | sourced |
| Turn stimulus | 60 to 100 Hz pulses, 3 ms wide, about 3 V, 1 s | sourced, methods |
| Effect | lower wing amplitude on the stimulated side, turn toward that side | sourced, methods |
| Wingbeat of this species | unknown | not found |
| Wingbeat of a smaller flower chafer (0.38 to 1.29 g) | 99 to 129 Hz, falling with mass | sourced, [Protaetia study](https://pmc.ncbi.nlm.nih.gov/articles/PMC5666286) |
| Wingbeat as drawn | 8 Hz, crisp wings | design, `models.md` rate rule |
| Hind wing length | 1.1 body lengths | design |
| Board | 0.3 × 0.18 body lengths | design: reads at plate size; really smaller |

Parts: abdomen, pronotum dome, head with forked horn (`loft`, `blob`); raised elytra (lofted shells, material 19 scales or 12 plate with ridge strokes); hind wings on `tension()` with raised veins (material 17); six jointed legs (`twoBone`); board (`prism`), cell (`lathe`), whip antenna (`bar` or `tube`), two fine wires into the thorax ending under small wax beads (ink line 11, `blob`).

Motion: (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.)

- Idle: standing on a twig or card edge, antennae (the living pair) fanning slowly, one tarsus resettling; the board's lamp blinks once every 2 s.
- Behaviour, take off and turn: 0 to 0.4 s elytra open (they lag each other by 0.05 s); 0.4 to 0.7 s hind wings unfold from their fold; 0.7 to 1.2 s the legs extend, body rises with a slight sag from the backpack weight; 1.2 to 2.2 s lamp on, right wing stroke shrinks, body yaws and rolls right 20 degrees, legs trail late; 2.2 to 3.5 s level, land, wings fold, elytra shut last.
- Reduced motion still: mid lift-off, elytra raised, hind wings at top of stroke.

Engraving: elytra strokes run nose to tail along ridges; pronotum crossed hatch; wings near-bare with veins; board flat metal with ruled traces; accent on the lamp only.

Uses: a "message delivered" or background-job empty state ("Courier idle. Sample queue: 0 jobs"); field-station report header with sample telemetry.

`describe()`: "Beetle banking right in flight, radio backpack stimulating its right steering muscle; wings drawn at 8 beats a second."

Hardest part: hind wings unfolding believably. Cheap look: a cartoon fly with a box. Cure: real scarab mass (heavy abdomen, domed pronotum), jointed legs with tarsal claws, wires that visibly enter the body, and a board with stacked parts, not a cube.

Originality: could recall the bug robots of many spy films, or the armoured insects of Starship Troopers. It differs by being a real, small, named species with a removable instrument pack and no weapon. Do not give it mandibles or a glowing eye.

### 3. `sprint-blade`: a running prosthesis in stride

Pitch: a sprinter's two legs from the hips down, one living and one ending in a carbon blade, at full speed on a track.

Silhouette: a J-shaped blade under one leg, mid-stride.

Grounding: treadmill force data for a sprinter with one below-knee amputation up to 11.55 m/s ([case study](https://sites.edb.utexas.edu/wp-content/uploads/sites/181/2022/08/The-biomechanics-of-the-fastest-sprinter-with-a-unilateral-transtibialamputation.pdf); cite the numbers, draw no particular person), ten runners across blade shapes ([J and C study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7000778)), stiffness effects ([PMC5493805](https://pmc.ncbi.nlm.nih.gov/articles/PMC5493805)), swing times alike on both legs ([force-limit study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2865064)), a maker's sprint blade ([product page](https://www.ossur.com/en-us/prosthetics/feet/cheetah-xtreme): more curve than the distance blades, long flat toe, angled pylon).

| Quantity at 10 m/s | Blade leg | Living leg | Tag |
|---|---|---|---|
| Ground contact, t = -0.013v + 0.233 (blade), -0.012v + 0.218 | 0.103 s | 0.098 s | computed from sourced fits |
| Following air time, -0.010v + 0.220, -0.010v + 0.205 | 0.120 s | 0.105 s | computed |
| Full stride | 0.426 s together | | computed |
| Stride rate, distance | 2.35 per s, 4.26 m | | computed |
| J against C blade, top speed | 3.8 to 10.7% faster with J | | sourced, PMC7000778 |

Joint angle curves: not sourced; use design keys (hip -15 to 70 degrees, knee 20 to 130) and label them. Blade deflection at mid-stance: design, 0.08 of its height. Segment lengths: design.

Parts: hips in shorts (a plain cut edge, nothing above the waist, no face), thighs, shank and spiked shoe (`loft`); socket with a lock ring (`lathe`, planned `sweep`); pylon clamp; blade as a constant-width section along a curve (planned `sweep`, rounded rectangle) that bends under load.

Motion: (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) idle is standing on the blocks' line, weight shifting, blade flexing a few millimetres. Behaviour: crouch 0.5 s, four accelerating strides, then full speed with `scroll` tied to 10 m/s so feet do not skate, shown at a quarter speed (caption gives both), 3 s, ease out. Weight: hips drop into each contact; the blade compresses then throws the toe; arms are absent, so the hip rotation must be visible. Reduced motion still: blade at mid-stance, fully loaded.

Engraving: skin needs a contour-hatch material (see gaps); blade takes fine parallel strokes along its curve, dense, with one long bare band; socket metal; accent on the spike plate or a lane number, one only.

Uses: performance dashboard hero ("Sample split 10.0 m/s, 2.35 strides a second"); training app loading state.

`describe()`: "Sprinter's legs at full stride, the left ending in a carbon blade, 2.35 strides a second shown at quarter speed."

Hardest part: living legs that look athletic, not mannequin-like. Cheap look: a stick with a hook. Cure: muscle mass at thigh and calf, a socket thicker than the pylon, visible blade flex.

Originality: no franchise. The risk is resemblance to a real athlete: no torso, no face, no kit colours.

### 4. `grip-hand`: a multi-grip prosthetic hand at work

Pitch: a forearm ends in a socket and a five-finger hand that changes grip to lift an egg, turn a key and pinch a seed packet.

Silhouette: forearm with a stepped socket cuff and an open C of thumb and fingers.

Grounding: maker data for a commercial multi-articulating hand ([bebionic specification](https://www.ottobock.com/en-us/b2b-product/8E70), [product page](https://ottobock.com/en-us/product/8E70)), finger motion ranges ([PMC4372184](https://pmc.ncbi.nlm.nih.gov/articles/PMC4372184)), a tendon-driven hand built on bone ratios ([PMC7795667](https://pmc.ncbi.nlm.nih.gov/articles/PMC7795667)). Draw an original shell, not the maker's.

| Quantity | Value | Tag |
|---|---|---|
| Grips and positions | 14 | sourced, product page |
| Opening, index to opposed thumb | 75 mm | sourced, spec |
| Tripod grip, key grip | 36 N, 26 N | sourced, spec |
| Mass, small and medium | 433 g, 616 g | sourced, spec |
| Mean flexion range: MCP, PIP, DIP | 84, 105, 69 degrees | sourced, PMC4372184 |
| Proximal / middle / distal, index (middle finger's middle bone = 1) | 1.489 / 0.864 / 0.757 | sourced, PMC7795667 table 2 |
| Same, middle | 1.683 / 1.000 / 0.798 | sourced |
| Same, ring | 1.563 / 0.994 / 0.778 | sourced |
| Same, little | 1.254 / 0.719 / 0.698 | sourced |
| Thumb, proximal / distal | 1.134 / 0.740 | sourced |
| Grip change time | 0.8 s | design: no speed figure found |

Parts: living upper forearm (skin), socket with strap (`lathe`, `sweep`), wrist ring, palm plate (`prism`), each phalanx a tapered shell with a pin joint (`lathe`, `bar`), a soft pad on each tip (rubber 27); the object.

Motion: (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) idle, open hand, fingers settling with 0.1 s offsets. Behaviour: 0.0 to 0.8 s close to tripod around an egg (stop on contact, nothing crushes), 0.8 to 1.6 lift, 1.6 to 2.4 wrist turns, 2.4 to 3.2 set down, 3.2 to 4.0 reshape to key grip and turn a key 45 degrees. Each finger is driven on its own, so they never arrive together. Still: tripod on the egg.

Engraving: skin wraps the forearm; shells take strokes along each segment; pads black; accent on the socket's mode light.

Uses: accessibility or settings page hero (sample: "Grip 3 of 14: tripod"); progress steps where each step is a grip.

`describe()`: "Prosthetic hand holding an egg in a three-finger grip, forearm and socket behind it."

Hardest part: the thumb's path between grips. Cheap look: a chrome skeleton hand. Cure: closed shells with palm mass, pads, a socket and an everyday object.

Originality: the clear risk is the Terminator hand or Luke Skywalker's hand. It differs by being a padded, shelled hand with a visible socket doing kitchen tasks, with no exposed pistons and no open flesh panel.

### 5. `clasp-hand`: a 16th-century iron hand, cut away

Pitch: an armourer's iron hand opens a window in its own back to show the ratchets that hold each finger.

Silhouette: a gauntlet-like fist with a long riveted cuff and a toothed wheel visible inside.

Grounding: fingers are bent with the other hand, locked by a flintlock-like ratchet and extended by spring ([iron hand, overview](https://en.wikipedia.org/wiki/Iron_hand_(prosthesis))); one famous pair from about 1530, the first with a spring and push-button release for thumb and two finger blocks, the second movable in all finger joints ([letter by a researcher who reconstructed it](https://pmc.ncbi.nlm.nih.gov/articles/PMC7899613/)). Draw a generic hand of the type, not a portrait of either object or its owner.

| Quantity | Value | Tag |
|---|---|---|
| Bone ratios | as `grip-hand` | sourced |
| Lockable joints per finger | 3 | design value: the source says only that the second hand's fingers could be moved passively in all joints |
| Teeth per ratchet quadrant | 5, 16 degrees apart | design: 5 readable stops over about 80 degrees |
| Cuff length | 1.6 hand lengths | design |
| Release spring-back | 0.25 s, fingers 0.04 s apart | design |

Parts: cuff and palm as thick shells with a cut window, ratchet quadrants and pawls (`prism`), leaf springs (`sweep`), rivets (`row`), leather straps (dark `paint`), a release button.

Motion: (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) idle, a slow turn of a few degrees. Behaviour: a gloved second hand is not drawn; each finger folds in turn and clicks through its teeth (5 steps each, visible pawl drop), a 0.6 s hold on a quill, button sinks, all fingers spring open with one small bounce. Still: window open, three fingers locked, pawls seated.

Engraving: forged iron, strokes along each plate with hammer flecks, inside of the window darker, cut edge ruled solid with 45-degree section hatch (the drafting convention, design). Accent on the release button.

Uses: a history or museum-style article figure; a "locked" state for permissions, released on success.

`describe()`: "Iron hand with its back cut open; three fingers held by ratchet teeth."

Hardest part: the cut window: the runtime draws no inside face and no section. Cheap look: a fantasy gauntlet. Cure: thin riveted plate, visible springs, straps, no spikes or ornament.

Originality: could be read as the Infinity Gauntlet or a knight's armour. No gems, no gold, open mechanism.

### 6. `ankle-spring`: an unpowered walking exoskeleton

Pitch: a lower leg walks with a light frame whose clutch grabs a spring at heel strike and lets go for the swing.

Silhouette: a shin and boot with a lever jutting behind the heel and a spring parallel to the calf.

Grounding: [Collins, Wiggin and Sawicki 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4481882).

| Quantity | Value | Tag |
|---|---|---|
| Mass per leg | 0.408 to 0.503 kg | sourced |
| Spring lever radius | 0.152 m | sourced |
| Best stiffness | 180 N·m/rad | sourced |
| Metabolic saving | 7.2 ± 2.6% | sourced |
| Walking speed, stride | 1.25 m/s, 1.15 s, 1.44 m | sourced, sourced, computed |
| Clutch | engaged at heel strike, holds through mid and late stance, free in swing | sourced |
| Spring torque and force at an assumed 10 degrees dorsiflexion | 31 N·m, 207 N | computed from a design angle |

Parts: shank and foot (`loft`), carbon shells and aluminium hinge (`sweep`, `lathe`), lever, cord, coil spring (a helix through `tube`), ratchet clutch at the upper calf (`prism`).

Motion: (Beat times, angles, distances and lags in this section are design values unless a line cites or computes them.) idle standing, spring slack. Behaviour: walk three strides at the true rate; the slack cord visibly takes up after heel strike, the coil stretches, recoils at push-off, the pawl lifts. Still: late stance, spring at full stretch.

Engraving: skin contour; frame fine weave strokes; spring metal; accent on the clutch pawl.

Uses: a research or health article figure; an energy or efficiency metric card (sample: "7.2% saved").

`describe()`: "Walking leg with a spring on a clutch behind the calf, spring stretched in late stance."

Hardest part: making a 30-pixel clutch readable. Cheap look: a leg with a coil glued on. Cure: an inset detail circle of the clutch at 3 times size, a standard plate convention.

Originality: no franchise. Deliberately not a torso frame, which reads as the Aliens power loader or the Edge of Tomorrow suit.

## Shared parts and gaps

Planned in `machine-geom.js` and needed here: `prism`, `lathe`, `bar`, `sweep`, `truss` (manta frame), `row`. `sweep`, `hinge`, `cylinder2pin` and `cable` are listed in the shared plan; on the day of reading, the file in progress exported `prism`, `box`, `lathe`, `bar`, `wheel`, `displayRate`, `truss` and `row` only. Existing in `creature-geom.js`: `loft`, `tube`, `blob`, `twoBone`, `tension`, `paint`, `merge`, `neckBlend`.

Missing helpers:

- `collar(mesh, ring)`: a raised band along any closed path, for every join.
- `cutShell(mesh, from, inside)`: drop the triangles in a window, add inward faces and a section rim. The runtime does not cull back faces and shades by the outward normal, so a plain hole would show wrongly lit insides.
- A digit rig: phalanx chain with per-joint limits, shared by `grip-hand` and `clasp-hand`.
- A two-leg gait sampler from contact and air times (`sprint-blade`, `ankle-spring`).

Materials: reuse 16, 17, 18, 19, 25, 27. One new one, without a number: **living skin**, long contour strokes that follow muscle form with no rings, scales or hair (plain skin at 40 and up draws rings). The blade's carbon can be metal over a dark paint; try that before asking for a second.

Part-machine versions of existing creatures are not cheap. Each piece's `model()` builds the whole animal with no hook to leave a limb out (checked in `creature-rabbit.js` and the export lines of the others). `paint()` can repaint a region as metal after the build, but the shape stays organic and would read as paint. A real part-machine creature is a new piece that reuses the exported pose functions (`C.rabbit.hindLegs`, for example) and writes its own mesh. For that reason none is proposed beyond the manta.

Frame cost: not measured. Design estimate is that each subject has fewer vertices than the furred creatures; the manta frame and the coil spring are the ones to time.

## Refinements to existing pieces

None. The turtle and rabbit demos were opened; a prosthetic-limb variant of either would be a new piece for the reason above, and no source for a specific turtle flipper design was opened.

## Weak spots

- Beetle wingbeat: not found for Mecynorhina; the 99 to 129 Hz figure is a much smaller relative and probably high for an 8 g beetle.
- Beetle electrode count and placement differ between the summary and the methods paper.
- Sprint numbers are fits from one athlete on a treadmill; joint angle curves and blade deflection are design.
- Manta amplitude and twist come from aquarium video, side view; wave lag is design. The paper's fin span of 3.5 m is a scaling choice; species reach 7 m ([overview](https://en.wikipedia.org/wiki/Manta_ray)).
- Iron hand: no dimensioned drawing or museum mechanism record opened. Ratchet tooth counts are design. Search results said the second hand has three lockable joints per finger and the thumb one; the page carrying that abstract did not load.
- No hand closing speed, no anatomical plate (the Commons file returned 404), no historical museum photograph of a mechanism.

## Pages opened

Used (rendered in headless Chromium unless marked PDF): [PMC9036258](https://pmc.ncbi.nlm.nih.gov/articles/PMC9036258), [Fish 2016 PDF](https://wordpress.lehigh.edu/kwm213/files/2017/01/Fish_2016-1smh7sk.pdf), [Park et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5526330), [fin mechanics](https://pmc.ncbi.nlm.nih.gov/articles/PMC2359861), [Manta ray](https://en.wikipedia.org/wiki/Manta_ray), [beetle methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC5091978), [Berkeley News](https://news.berkeley.edu/2015/03/16/beetle-backpack-steering-muscle), [beetle paper PDF](https://people.eecs.berkeley.edu/~pabbeel/papers/2015-CurrentBiology-Steering.pdf), [Protaetia wings](https://pmc.ncbi.nlm.nih.gov/articles/PMC5666286), [PMC5493805](https://pmc.ncbi.nlm.nih.gov/articles/PMC5493805), [PMC2865064](https://pmc.ncbi.nlm.nih.gov/articles/PMC2865064), [PMC7000778](https://pmc.ncbi.nlm.nih.gov/articles/PMC7000778), [sprinter case study PDF](https://sites.edb.utexas.edu/wp-content/uploads/sites/181/2022/08/The-biomechanics-of-the-fastest-sprinter-with-a-unilateral-transtibialamputation.pdf), [Össur](https://www.ossur.com/en-us/prosthetics/feet/cheetah-xtreme), [Ottobock product](https://ottobock.com/en-us/product/8E70), [Ottobock spec](https://www.ottobock.com/en-us/b2b-product/8E70), [hand motion](https://pmc.ncbi.nlm.nih.gov/articles/PMC4372184), [hand ratios](https://pmc.ncbi.nlm.nih.gov/articles/PMC7795667), [iron hand letter](https://pmc.ncbi.nlm.nih.gov/articles/PMC7899613/), [Iron hand](https://en.wikipedia.org/wiki/Iron_hand_(prosthesis)), [ankle exoskeleton](https://pmc.ncbi.nlm.nih.gov/articles/PMC4481882). Also opened, not used for a claim: [Mecynorhina](https://en.wikipedia.org/wiki/Mecynorrhina_torquata), Götz von Berlichingen, Prosthesis, Exoskeleton, HI-MEMS, Cyborg, Bebionic, Gait, Ankle and Festo (Wikipedia), and a University of Cambridge Museums film page. The local turtle and rabbit demos were also rendered.

Failed: Festo BionicFinWave and Aqua_ray pages (403); mdpi.com iron-hand paper (403); preprints.org (403); opus.hs-offenburg.de (timeout); encyclopedia.pub, two entries (403); Science Museum Group, two records (403); Wellcome Collection, two searches (403); Johns Hopkins preprint on the Kassel hand (403); Atlas Obscura (Cloudflare block); Commons hand plate and two Paré files (404) and Commons search pages (rendered empty); Wikipedia pages for Fin Ray effect, Mechanical hand and Allison the turtle (404); PMC8006567 (opened, unrelated article); an NTU repository PDF (download only, not read). None of the blocks was worked around.

Injection attempts: none seen.
