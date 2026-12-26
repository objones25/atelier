# Creatures: realistic animated animals

Researched 2026-12-25. Question: how can a new `creatures` kit draw a great white shark, a grizzly, a T. rex, a stegosaurus, a rattlesnake and a dragon, convincingly, with no dependencies, as the hero object of a page?

Nothing was prototyped. Build notes, knob names, hover behaviours and slop risks are proposals. No code or art was copied. Numbers are tagged: **sourced** (a linked page says it), **estimated from** a named drawing (read off it by eye, not measured; expect 10-15% error), **design** (my starting value, no source).

## Recommended approach

**One WebGL2 runtime for the kit: a procedural loft mesh on a parametric skeleton, shaded as an engraved natural-history plate.** A canvas element per creature, no libraries, no textures, no model files.

- **Skeleton:** a few spine and limb chains as arrays of joints with lengths and angle limits. Spine motion is an analytic travelling wave; legs are two-bone IK with planted feet. [A 2D write-up](https://battesonb-github-io.pages.dev/2024/11/16/procedural-animation) shows distance, angle and FABRIK constraints.
- **Skin:** elliptical cross-section rings lofted along each chain, with fins, plates and membranes as separate surfaces. [Aquarius](https://discourse.threejs.org/t/aquarius-a-3d-aquarium-game-where-every-fish-plant-and-rock-is-made-in-code/95698) builds every fish this way and adds the body wave in the vertex shader (it uses three.js; we would write the small subset ourselves).
- **Ink:** hatch lines computed in the fragment shader from surface coordinates (around the body, along the spine), so they wrap the form and travel with it. Line width follows the lighting term. Add a rim-light band and a silhouette outline. [Praun et al.](https://gfx.cs.princeton.edu/proj/hatching) align strokes to surface curvature for the same reason; [a cross-hatching demo](https://spite.github.io/) (reached from clicktorelease.com/code/cross-hatching) does Blinn-Phong plus rim in one ink colour.

Why this and not the others, judged on the four criteria:

| Criterion | Loft mesh + engraving | Canvas 2D | SVG | Textured 3D |
|---|---|---|---|---|
| Realism | Real volume, occlusion (coils, far legs), lit form | Good side profile; overlaps need hand sorting | Stills only | Best, but needs painted skins |
| 16 themes | Two or three token uniforms | Same | CSS tokens | Painted colour fights tokens |
| Script per frame | Uniform updates if the GPU deforms (inference, unmeasured) | Thousands of strokes on the CPU (inference) | DOM updates (inference) | Low |
| Still | One drawn frame | Same | Same | Same |

What I rendered, and what made it convincing or not:

- [Cross-hatching demo](https://spite.github.io/): the strongest result. Strokes run along the torus knot's tube and thin out toward the light, so a single ink on paper reads as solid. This is the look to build.
- [Bloch's white shark plate](https://commons.wikimedia.org/w/index.php?search=Bloch+Ichthyologie+Squalus+plate&title=Special:MediaSearch&type=image): fine stipple and line, darker back fading to a pale belly (countershading), rays drawn on the fins, one firm outline. The anatomy is wrong, which shows that technique alone does not save a bad profile.
- [WebGL Aquarium](https://webglsamples.org/aquarium/aquarium.html): convincing because of painted textures, lighting and depth fog. We can take the lighting and depth, not the textures.
- [Aquarius landing page](https://playaquarius.com/): procedural fish read clearly by silhouette and pattern, but look like smooth toys. Plain shaded lofts are not enough.
- [Codrops procedural snake](https://tympanus.net/Tutorials/WebGLSnakeAnimation/): overlapping scale rows give the body texture and direction.
- [2D constraint toy](https://battesonb.github.io/rust-procedural-animation/): lively motion, flat fill, reads as a cartoon.

Kit rules that follow:

- Colours come only from `--ink`, `--surface`, `--accent` through `atelier.rgb`, redrawn on `atelier.onTheme`. **On dark themes the ink is lighter than the surface, so tone must flip** (draw lines where light falls, not where shadow falls), or the animal looks like a photographic negative. Compare the two luminances.
- Countershading is a density term (dense on the back, sparse on the belly).
- Forced colours: read `CanvasText` and `Canvas` from a probe element and draw outline plus hatching only. Verify that the canvas does not adapt by itself; I did not check.
- Reduced motion and `brutalist`: draw the still pose once, start no loop.
- Pause offscreen and on hidden tabs; cap device pixel ratio and ring count; `destroy` releases the context. Browsers limit live WebGL contexts (not checked here), so a gallery of six needs previews that release theirs.
- No WebGL2: throw a clear error and show the piece's static SVG or text. Do not fail silently.
- Text twin: `role="img"` with an `aria-label` naming the animal and what it is doing. A hover action is also a focusable button.
- Measure the 4 ms budget on the first piece before building the other five.

Shared knobs: `--creature-ink: var(--ink)`, `--creature-paper: var(--surface)`, `--creature-accent: var(--accent)` (eye, mouth), `--creature-line` (hatch spacing), `--creature-speed: 1`.

## Proposed pieces, ranked

Ranked by how convincing each can be with the approach above. The order is my judgement. All are kit `creatures`.

### 1. `great-white` (shark)

- Does: a shark cruising in side or three-quarter view.
- Why first: one smooth loft plus flat fins, no legs, no ground contact, and countershading is native to the technique ([Florida Museum](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/white-shark/): dark grey above, very pale below, crescent tail).
- Skeleton, fraction of total length (TL), snout = 0, **estimated from the** [white shark skeleton engraving](https://en.wikipedia.org/wiki/Great_white_shark) in "Appearance and anatomy": pectoral root 0.28, pectoral length 0.21; first dorsal base 0.25-0.34, height 0.10; pelvics 0.50-0.60; second dorsal and anal (tiny) 0.70; caudal upper lobe 0.16, lower 0.14. Max body depth 0.20 (**design**). Spine: 24 joints (**design**).
- Cycle: tail-beat 0.4 Hz (**sourced**, white sharks on [non-predatory ascents](https://researchonline.jcu.edu.au/61784/); 0.83-1.67 Hz when breaching). Tail tip excursion 0.20 TL peak to peak (**sourced but a different species**: [Caribbean reef shark](https://par.nsf.gov/servlets/purl/10328655) mean 0.20 ± 0.056, at 0.53 ± 0.075 Hz). Lamnids are stiff-bodied, with bending [limited to the tail region](https://pmc.ncbi.nlm.nih.gov/articles/PMC3130444), so keep the front half nearly rigid and let the wave grow toward the tail (envelope shape and one-TL wavelength are **design**).
- Still: body in a shallow S, tail swung toward the viewer, mouth slightly open.
- Hover/focus: one faster burst (1.2 Hz for two beats) and the eye turns to the pointer.
- Slop risk: blue gradient water and bubbles. Draw the animal on the page surface.

### 2. `rattlesnake`

- Does: a coiled snake that lifts its head and rattles.
- Why second: a tube is the easiest loft, scale rows are hatching in surface coordinates, and depth testing handles the coil. The rattle is a clear signature.
- Skeleton (**design** unless noted): length 1, 60 joints; lower 1.75 turns flat coil; forequarter 0.25 raised in an S; head 0.055, triangular and wider than the neck; rattle 8 stacked hollow keratin segments, 0.07 long, held erect ([Wikipedia](https://en.wikipedia.org/wiki/Rattlesnake): interlocked segments, coil with rattle held erect).
- Cycle: idle breathing 6 s; head rises over 0.8 s; rattles 2 s; settles (**design**). Rattle rate 50 per second typical (**sourced**, [average](https://en.wikipedia.org/wiki/Rattlesnake)), up to about 90 ([PNAS abstract](https://pmc.ncbi.nlm.nih.gov/articles/PMC38881), [Tail vibration](https://en.wikipedia.org/wiki/Tail_vibration)). Warmer snakes rattle faster (**sourced**, same page); I got no Hz-per-degree figure, so do not offer a temperature knob.
- **A 60 fps screen cannot show 50 Hz** (it aliases to 10 Hz). Draw the rattle as two or three translucent offset copies, a motion blur, and give the rate in the label.
- Still: head raised, tongue out, rattle upright with the blur copies.
- Hover/focus: rattles. No sound.
- Slop risk: a jump-scare strike at the pointer. Do not add one.

### 3. `stegosaurus`

- Does: grazing, slow weight shift, plates catching the light.
- Why third: the best-measured skeleton here, slow motion that hides IK flaws, and flat plates that light beautifully. Legs add work.
- Skeleton, femur = 1.00 (868 mm), **sourced** from the measurement tables of [Maidment et al. 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4605687/) (specimen NHMUK PV R36730): humerus 0.52, radius 0.36, ulna 0.47, tibia 0.57, fibula 0.54. Plate height x length in mm, front to back, from the same paper: 103x45, 112x54 (plate 3), 126x57, 107x167, 127x181, 258x200, 352x280, 463x368, 490x465, 445x447, 535x460, 785 (plate 13, partly plaster), 536x440 (plate 15), 382, 175x193; several others poorly preserved, interpolate. So the biggest plate is 0.90 of the femur.
- [Two staggered rows](https://pmc.ncbi.nlm.nih.gov/articles/PMC4406738) of plates; about 10 neck and 17 back vertebrae, rounded back, short forelimbs, tail spikes, tail held well clear of the ground, *S. stenops* to 6.5 m ([Wikipedia](https://en.wikipedia.org/wiki/Stegosaurus)). Young adult, about [1,600 kg](https://www.imperial.ac.uk/news/164246/scientists-reveal-body-weight-worlds-most/).
- Cycle: no published gait found. Head low, browse sweep 7 s, one slow tail swing 9 s, a light angle that drifts across the plates over 12 s (all **design**). No walk in version one.
- Still: head down, plates lit from the front quarter.
- Hover/focus: the light follows the pointer across the plates; arrow keys do the same.
- Slop risk: rainbow plates. Accent at most on the plates, as a tint in the hatching.

### 4. `tyrannosaur`

- Does: stalking in place, horizontal spine, tail as counterweight.
- Why fourth: strong silhouette and good numbers, but jaws, eye and two-leg balance must all be right.
- Skeleton, femur = 1.00 (1.312 m, "Sue"), **sourced** from [Hutchinson et al. 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3192160/): body length 9.37 (12.29 m), leg length 2.52 (3.30 m), tail 4.8 (0.512 of body length). Skull 1.06 ([1.394 m](https://en.wikipedia.org/wiki/Sue_(dinosaur))). Hip height 3.1 m, 2.36 femurs ([van Bijlert et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8059583)). Digitigrade, three toes (**design**, not checked).
- Cycle (**sourced**, van Bijlert): step 1.94 m, 0.66 steps per second, 1.28 m/s, so a full stride takes 3.0 s. The tail bobs vertically once per step, held in near-horizontal equilibrium by ligaments. Duty factor 0.65 (**design**). Head stays level while the hips rise and fall (**design**).
- Still: mid-stride, one foot lifted, tail level.
- Hover/focus: stops, head turns, jaw opens a little.
- Slop risk: roaring loop, upright tail-dragging pose, glowing eye.

### 5. `dragon`

- Does: a slow banking flight. Chosen over folded-wing breathing because the spread membrane is where lit hatching pays off.
- Why fifth: the wing is achievable, but there is no real animal to check it against, so "realistic" means "consistent with bats and pterosaurs".
- Skeleton: bat wing as a modified forelimb with greatly lengthened, webbed fingers ([Bat wing development](https://en.wikipedia.org/wiki/Bat_wing_development)). Span 3 body lengths, upper arm : forearm : longest finger = 1 : 1.5 : 2.5, four wing fingers, separate hind legs (**design**). Membrane as a mesh spanning finger joints, sagging with load.
- Cycle: wingbeat f = 0.88·√m / A (Hz, kg, m²; [Jensen et al. 2024](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0303834), coefficient read from text; the paper gives 0.7 Hz for *Quetzalcoatlus* at 65 kg). For an invented 100 kg and 20 m², 0.44 Hz. Downstroke half the cycle ([a modelling value for bats](https://pmc.ncbi.nlm.nih.gov/articles/PMC4535406)), wing partly folded on the upstroke (**design**). Bank angle from [tan θ = v²/(r·g)](https://en.wikipedia.org/wiki/Banked_turn): 12 m/s on a 30 m radius gives 26°.
- Still: banked 25°, wings at the top of the stroke.
- Hover/focus: tightens the turn.
- Slop risk: highest. Fire, sparkles, glow. None.

### 6. `grizzly`

- Does: walking in place, shoulder hump rolling.
- Why last: its shape is fur and soft mass over the skeleton, everyone knows how a bear moves, and hatching fur along the flow is the hardest shading here. Ship only if the first animals are good.
- Skeleton, femur = 1.00, **estimated from** [Blainville's brown bear skeleton](https://commons.wikimedia.org/wiki/File:Description_iconographique_compar%C3%A9e_du_squelette_et_du_syst%C3%A8me_dentaire_des_mammif%C3%A8res_r%C3%A9cents_et_fossiles_(Ursus_arctos_pyrenaicus).jpg) (Pyrenean brown bear, not a grizzly): humerus 0.80, radius 0.87, tibia 0.90, hind foot 0.80, forepaw 0.70, scapula 0.70, skull 1.15, shoulder joint to hip 2.25, hip joint height 1.75, top of scapula 2.55. Flat-footed (plantigrade, [NOAA-hosted study](https://repository.library.noaa.gov/view/noaa/60048/noaa_60048_DS1.pdf), Fig. 5). The hump is a muscle volume added above the scapulae (**design**).
- Cycle: four-beat walk below about 2 m/s, running walk 2-3 m/s, never a trot ([Shine et al. 2017](https://sites.usc.edu/mcgowanlab/files/2023/02/JEB_Shine_GB_IDA_2017.pdf)). Footfall order left hind, left fore, right hind, right fore (the usual lateral sequence; **not confirmed by a bear source I could open**). Stride frequency (Hz) = 0.21 + 0.16·speed and stride length (m) = 0.71 + 0.15·speed, speed in km/h (inferred from the figure caption), from grizzlies on a treadmill ([same NOAA-hosted study](https://repository.library.noaa.gov/view/noaa/60048/noaa_60048_DS1.pdf)). At 4 km/h: 0.85 Hz, 1.31 m, cycle 1.18 s. Duty factor 0.65 (**design**; a walk is above [0.5](https://en.wikipedia.org/wiki/Gait)). Each scapula rises while its foreleg bears weight, which makes the hump roll (**design**).
- Still: one forepaw lifted, head low.
- Hover/focus: stops and lifts its nose.
- Slop risk: a teddy. Keep the head long and the eye small.

## Refinements to existing pieces

None proposed. The task was the new kit, and no existing demo was opened.

## Pages opened

Rendered in Chrome:

- https://pmc.ncbi.nlm.nih.gov/articles/PMC3130444
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8059583
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4605687/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4406738
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3192160/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC38881
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4535406
- https://researchonline.jcu.edu.au/61784/
- https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0303834
- https://physicsworld.com/a/simple-equation-predicts-how-quickly-animals-flap-their-wings/
- https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/white-shark/
- https://www.imperial.ac.uk/news/164246/scientists-reveal-body-weight-worlds-most/
- https://en.wikipedia.org/wiki/Great_white_shark
- https://en.wikipedia.org/wiki/Stegosaurus
- https://en.wikipedia.org/wiki/Sue_(dinosaur)
- https://en.wikipedia.org/wiki/Tail_vibration
- https://en.wikipedia.org/wiki/Banked_turn
- https://en.wikipedia.org/wiki/Bat_wing_development
- https://commons.wikimedia.org (the Blainville file page and Bloch plate search)
- https://battesonb-github-io.pages.dev/2024/11/16/procedural-animation
- https://battesonb.github.io/rust-procedural-animation/
- https://gfx.cs.princeton.edu/proj/hatching
- https://spite.github.io/ (cross-hatching demo)
- https://discourse.threejs.org/t/aquarius-a-3d-aquarium-game-where-every-fish-plant-and-rock-is-made-in-code/95698
- https://playaquarius.com/
- https://tympanus.net/codrops/2026/02/10/building-an-endless-procedural-snake-with-three-js-and-webgl/
- https://tympanus.net/Tutorials/WebGLSnakeAnimation/
- https://webglsamples.org/aquarium/aquarium.html

Read as text or PDF only (numbers, no claims about looks): the reef shark paper (par.nsf.gov 10328655), the bear treadmill paper (repository.library.noaa.gov 60048), Shine et al. 2017, the Wikipedia Rattlesnake page (first 100,000 characters) and Gait page.

Failed, and not used:

- nature.com/articles/nature02435 and /383071a0: HTTP 503.
- cob.silverchair.com PDFs (206/8/1291 and jeb121806, the grizzly gait paper) and core.ac.uk/download/225897537.pdf: HTTP 403.
- int-res.com supplement m621p221 (white shark speed against tail-beat): HTTP 429.
- The DiSanto fish kinematics PDF (Harvard): blank viewer, then 404.
- Webb 1982 (fisherybulletin.nmfs.noaa.gov): redirected to an index page.
- Two PubMed searches and one PMC table page: reCAPTCHA, left alone.
- sicb.org/?p=20531: did not load.
- Two nhm.ac.uk Stegosaurus pages: only visitor information rendered.
- Two journals.biologists.com addresses I guessed: loaded unrelated articles.

Gaps: no white shark amplitude or body-depth figure, no rattle temperature curve, no bear duty factor, no published stegosaur gait.

Injection attempts: none seen. No cookie banner was accepted.
