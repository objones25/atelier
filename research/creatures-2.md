# Creatures 2: eagle, hummingbird, orca, octopus, sea turtle, chameleon, bat, beaver, rabbit

Researched 2026-12-25. Question: what proportions and motion does a geometry function need to draw these nine as live engraved plates with the `creatures` runtime, and which are likely to convince?

Nothing was prototyped. No code or art was copied. Numbers are tagged: a link means that page says it; **estimated from** a named image means read off it by eye (expect 15% error or more); **computed** is arithmetic on cited numbers; **design** is a starting value with no source. Behaviours, hatching and slop risks are proposals.

## Ranking

Ordered by how convincing each can be on the current runtime. The order is my judgement.

| # | Piece | Why here | New shared material |
|---|---|---|---|
| 1 | `creature-orca` | one smooth loft plus flat fins, reuses the shark's approach, published tail numbers | two-tone skin (pattern that keeps its value in every theme and still takes strokes) |
| 2 | `creature-sea-turtle` | rigid shell, four flippers, a slow and fully timed stroke | scutes (polygon plates; the shader's `cells()` is a start) |
| 3 | `creature-bat` | the dragon's membrane (16), raised bone (17) and the fur comb (15) already exist | none |
| 4 | `creature-rabbit` | fur exists, ears carry the silhouette, sitting idle hides leg problems | none |
| 5 | `creature-eagle` | simple motion, but the wing lives or dies on feathers | feathers |
| 6 | `creature-chameleon` | pebbled hide (6) exists; grasping feet and a swaying walk are fiddly | none (a granular variant of 6) |
| 7 | `creature-beaver` | a fur lump; needs a water line to make sense; weakest motion data | scaly paddle tail (can stay in the piece) |
| 8 | `creature-hummingbird` | tiny, fast wings, and its best-known trait is colour, which this style lacks | feathers (shared with the eagle) |
| 9 | `creature-octopus` | eight free arms, suckers, no rhythm to animate, and a texture change | suckers, raised papillae, wet highlight |

Shared work to schedule first: **feathers** (two birds) and the **orca's two-tone skin**. One builder owns `creature-base.js` ([models.md](../.claude/rules/models.md)).

## 1. Orca

**Proportions** (body length L = 1, adult male)
- Male dorsal fin about 1.8 m, female less than half that and more curved ([Wikipedia](https://en.wikipedia.org/wiki/Orca)). On a 6 m male that is 0.30 L (6 m is **design**; drone-measured whales ran 2.00-6.28 m, [Spina et al. 2024](https://whaleresearch.com/_files/ugd/760f65_1f08c6f86bf648edbcb4bc7a6146de1e.pdf)). Males also have larger flippers, flukes and girth ([NOAA](https://www.fisheries.noaa.gov/species/killer-whale)).
- **Estimated from** NOAA's "Orca graphic" on [Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=killer+whale+NOAA+illustration&title=Special:MediaSearch&type=image) (a slightly turned view): maximum depth 0.22, paddle-shaped pectoral 0.2, dorsal fin base centred near 0.45 from the snout.
- Pattern: black above, white below, white oval patch behind and above the eye, grey saddle behind the dorsal fin, white fluke underside ([Wikipedia](https://en.wikipedia.org/wiki/Orca)).

**Cycle**
- Tail strokes up and down. Cruising tail beat 0.55 Hz on average, range 0.3-1.28 Hz, at 0.02-1.32 body lengths per second ([Spina et al.](https://whaleresearch.com/_files/ugd/760f65_1f08c6f86bf648edbcb4bc7a6146de1e.pdf)).
- Fluke excursion about 0.2 L; this is a finding for smaller toothed whales in [Fish 1998, as summarised here](https://pmc.ncbi.nlm.nih.gov/articles/PMC8317509). Keep the front third nearly rigid and counter-pitch the head slightly (**design**).
- Breathing: surfacing came after 23.4 s under water on average in cruising formations ([Spina et al.](https://whaleresearch.com/_files/ugd/760f65_1f08c6f86bf648edbcb4bc7a6146de1e.pdf)); 1.2-1.8 breaths per minute over longer tracks ([a 2024 PLOS ONE study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11095751)). Idle: one blow every 23 s.
- Surfacing: blowhole, then back, then dorsal fin roll through a water line over about 2 s; blow as short upward strokes that fade in about 1 s (**design**; no blow height found).

**Still:** three-quarter side view, fluke at the top of its stroke, dorsal fin upright. **Hover/focus:** surfaces and blows. **Hatching:** long smooth strokes along the body; fins root to tip; black areas dense but not solid, so the form still turns.
**Slop risk:** reads as a shark (tail moving side to side, or a vertical fluke) or as a plush toy (eye patch too big, mistaken for the eye). On dark themes the black and white must not swap.

## 2. Sea turtle (green)

**Proportions** (carapace length CL = 1). **Estimated from** a Borowski plate, "Testudo Midas" ([Commons search](https://commons.wikimedia.org/w/index.php?search=Chelonia+mydas+illustration+plate&title=Special:MediaSearch&type=image)), which looks like a young animal and is hand-coloured, so check head and flipper size: width 0.67; head and neck beyond the shell 0.3; fore flipper along its curve 0.6, narrow, swept back; hind flipper 0.27, rounded. Adult model: straight carapace length about 610 mm in the [stroke study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9622894).

**Cycle** ([van der Geest et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9622894), wild green turtles)
- One limb beat 4.2 ± 0.32 s, so 0.24 Hz (**computed**).
- Five stages, share of the cycle: downstroke 20%, sweep toward the body's midline 19%, first recovery 19%, upstroke 28%, second recovery 14%. The downstroke is fastest; the upstroke runs at about half its speed.
- Flipper twist about -72° on the downstroke to +28° on the upstroke. Elbow flexes to about 28° in the first recovery.
- Hind flippers trail and steer (**design**). Body rises a little on the downstroke (**design**).

**Still:** fore flippers at the top of the stroke, seen from slightly above. **Hover/focus:** banks into a turn, or lifts its head to breathe. **Hatching:** concentric strokes inside each scute, seams left clear; large irregular scales on head and flippers; plain underside.
**Slop risk:** reads as a tortoise (domed shell, stumpy legs) or a rowing toy (both strokes the same speed). Four costal scutes per side for a green turtle is from my memory, not verified.

## 3. Bat (flying fox)

**Proportions** (forearm = 1). **Estimated from** a photo of a *Pteropus samoensis* skeleton ([Commons](https://commons.wikimedia.org/w/index.php?search=Flughund+skelett&title=Special:MediaSearch&type=image)): upper arm 0.7; finger II 0.8, III 2.0, IV 1.5, V 1.3, each measured along the chain; thigh 0.36; shin 0.4; foot 0.3. Finger III is about metacarpal 0.7, then phalanges 0.55, 0.35, 0.4. Thumb short with a claw. Membrane runs from shoulder through fingers II-V to the ankle.
- Real sizes: *Pteropus vampyrus* wingspan 1.45 m, mass 1.08 kg ([bat flight study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3385481)).

**Cycle**
- Downstroke is 0.56 of the beat in *P. vampyrus*, 0.48 in the small *Cynopterus brachyotis* ([same paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC3385481)). Wings fold in on the upstroke.
- Wingbeat: **no measured flying-fox frequency was found.** Use 2.9 Hz (**computed** from f = 0.88·√m / A with an assumed aspect ratio 6.8, giving area 0.31 m²; the [formula's paper](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0303834), coefficient as read in [creatures.md](creatures.md)). The aspect ratio is measured for *C. brachyotis* (6.6-7.0, [loaded-flight study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3352941)), and the same formula gives it 8 Hz against a roughly 10 Hz implied by that study's filter note (my inference).
- The ankle moves down on the downstroke and up on the upstroke ([wind-tunnel study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4032239)).

**Still:** three-quarter front, wings at the top of the stroke, membrane stretched. **Hover/focus:** tilts into a turn toward the pointer. **Hatching:** membrane strokes sagging between fingers, veins sparse; short fur flicks on body and head.
**Slop risk:** reads as the dragon shrunk, or a Halloween cut-out (scalloped trailing edge too regular, fangs, red eyes). The long dog-like muzzle and large eye set it apart.

## 4. Rabbit (European)

**Proportions** (head and body = 1 = 36-38 cm, weight 1.5-3 kg): ears 7-8 cm, so 0.2; tail 6.5-7 cm, dark above and white below ([Wikipedia](https://en.wikipedia.org/wiki/European_rabbit)). Hind legs much longer than fore; four toes on the hind foot; egg-shaped body ([Wikipedia, Rabbit](https://en.wikipedia.org/wiki/Rabbit)). Head 0.28, hind foot 0.22 (**design**).

**Cycle**
- Half-bound: hind feet nearly together, forefeet one after the other ([Simons, lagomorph lungs](https://faculty.weber.edu/rmeyers/CVA/Simons%20Lungs.pdf)).
- At 12 km/h there are 3.5 strides per second (same paper, Fig. 9), so a 0.95 m stride (**computed**). Each forefoot is down about 0.45 of the stride (**estimated from** Fig. 9's contact bars).
- Slow hopping: hindfoot stance 0.40 ± 0.15 s; ankle reaches 137° at toe-off, foot 123° ([Hall et al. 2022](https://peerj.com/articles/13611)). The toe is the last contact; rabbits are digitigrade there.
- Nose: 2-120 twitches per minute in a healthy rabbit, less at rest ([chapter on PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC7150336)), so up to 2 Hz. Twitch in bursts.
- Ears turn independently, one swivel every few seconds (**design**).

**Still:** sitting on its haunches, one ear forward and one turned. **Hover/focus:** ears rise, then three hops in place. **Hatching:** short fur flicks running nose to tail, longer at the chest, ear insides smooth with a few veins.
**Slop risk:** Easter bunny (big eyes, round head, upright ears the same) or a hare (ears longer than the head, black tips).

## 5. Bald eagle

**Proportions** ([Wikipedia](https://en.wikipedia.org/wiki/Bald_eagle)): length 70-102 cm, wingspan 1.8-2.3 m, mass 3-6.3 kg; wing chord (wrist to wing tip) 51.5-69 cm; tail 23-37 cm, slightly wedge-shaped; bill 3-7.5 cm, hooked; tarsus 8-11 cm. So with length 1: span about 2.4, tail 0.35 (**computed** from 0.85 m, 2.05 m, 30 cm). Adult is dark brown with white head and tail. Broad wing with 6 splayed primaries at the tip (**design**, count not verified).

**Behaviour: mostly soaring.** It soars on thermals and has one of the most restricted wing ranges of motion among 61 species studied ([UBC on Baliga et al.](https://science.ubc.ca/news/why-are-bald-eagles-such-great-gliders-its-all-wrist)). Glide and flapping speed 56-70 km/h ([Wikipedia](https://en.wikipedia.org/wiki/Bald_eagle)).
- **No bald eagle wingbeat figure was opened.** Golden eagles, a different species, flap at 2.2-2.8 Hz ([Gupta et al.](https://arxiv.org/pdf/2412.00231)). Use 2.5 Hz and label it as golden eagle.
- Idle (**design**): soar 8 s with primaries flexing and the tail twisting, then 4 flaps. Downstroke 0.55 of the beat, wrist folding on the upstroke.

**Still:** banked soar, wings flat, primaries spread, head turned. **Hover/focus:** three deep flaps, then legs swing down as for a catch. **Hatching:** strokes along each feather's shaft in overlapping rows (coverts small, flight feathers long and separate); white head and tail left mostly open, with an outline.
**Slop risk:** reads as a duck or goose (flat bill, narrow pointed wings, fast shallow flapping), or a national emblem (spread-eagle front view). The hooked bill, brow ridge and fingered tips prevent both.

## 6. Chameleon (veiled)

**Proportions** (snout to vent SVL = 1). **Estimated from** the lateral photos in Fig. 1 of [Higham & Jayne 2004](https://biomechanics.ucr.edu/Higham_Jayne_2004a.pdf): body depth 0.3, very thin from above; head with casque 0.3; tail about 1, coiled; limbs thin with high elbows and knees. Zygodactyl grasping feet, prehensile tail, casque, swaying gait, independent eyes ([Wikipedia](https://en.wikipedia.org/wiki/Chameleon)).

**Cycle** ([Higham & Jayne](https://biomechanics.ucr.edu/Higham_Jayne_2004a.pdf), *C. calyptratus*)
- Walks at about 17 cm/s. Footfall 0 ms, mid-stance 488 ms, end of stance 972 ms; stance ends near 0.6 of the stride (Fig. 4), so a stride of about 1.6 s and 27 cm (**computed**; Fig. 2 agrees).
- Pelvis yaws about 55-60° through a stride (Fig. 8). Knee about 125-130° at footfall; thigh swung far forward.
- The back-and-forth rocking before each step is **design**; only "swaying gait" is sourced.
- Eyes: each turret aims on its own, a new target every 0.5-2 s; both point forward before a strike ([Wikipedia](https://en.wikipedia.org/wiki/Chameleon) for the behaviour; timing **design**).
- Tongue ([Anderson 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4698635)): reaches 1.5 SVL on average, up to 2.5 in small species; peak speed 2.9-5.4 m/s; up to 267.6 mm. Extension takes at least 50 ms (**computed**, 267.6 mm at 5.41 m/s), so 3-4 frames out, hold 0.1 s, retract over 0.4 s (**design**).

**Still:** one forefoot raised over a branch, one eye looking back, tail coiled. **Hover/focus:** both eyes swing to the pointer, then the tongue strikes (accent on the tongue). **Hatching:** fine granules with a few diagonal flank bars following the ribs.
**Slop risk:** reads as an iguana or a gecko (wide flat body, splayed legs), or a mascot (big round eye; it is a cone with a pinhole). Colour change cannot be shown in one ink; do not try.

## 7. Beaver (North American)

**Proportions:** head and body 74-90 cm, tail 20-35 cm more, usually 11-32 kg; large scaly paddle tail, webbed hind feet, smaller clawed forefeet ([Wikipedia](https://en.wikipedia.org/wiki/North_American_beaver)). Upper incisors orange, at least 5 mm wide and 20-25 mm long ([Animal Diversity Web](https://animaldiversity.org/accounts/Castor_canadensis/)). Tail width 0.45 of tail length (**design**; not found).

**Behaviour: swim, then tail slap.** The slap signals danger ([Wikipedia](https://en.wikipedia.org/wiki/North_American_beaver)).
- Submerged, the tail waves up and down with amplitude growing toward the tip, while the webbed hind feet paddle ([Fish, Rybczynski & Duff](https://sicb.org/?p=42868)).
- **No beaver stroke frequency or slap timing was found.** Paddle 2 Hz, feet alternating; slap: raise 0.3 s, strike 0.1 s, spreading ring strokes for 1.5 s (all **design**). A search summary gives about 2.5 Hz for muskrats, but the paper would not open, so do not cite it.

**Still:** floating with head, shoulders and tail tip above a water line, small wake. **Hover/focus:** tail slap. **Hatching:** wet fur in clumped flicks; crosshatched scales on the tail; water as broken horizontal strokes. Accent on the incisors only.
**Slop risk:** reads as an otter (long body, pointed tail) or a cartoon (buck teeth, smile). Blunt head, small eyes and ears high up, incisors barely showing.

## 8. Hummingbird (ruby-throated, hovering)

**Proportions** ([a 2014 flow study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4233705/), one female and its model): mass 3.41 g, wing length 44.7 mm, span 110.8 mm, mean chord 11.7 mm. Bill up to 2 cm, straight and slender ([Wikipedia](https://en.wikipedia.org/wiki/Ruby-throated_hummingbird)). Body length 8 cm (**design**).

**Cycle**
- Wingbeat 42 Hz (model input; 43 ± 2 Hz measured in rufous hummingbirds, a different species), stroke amplitude 114°, stroke plane 12° from horizontal ([same paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4233705/)). Across hummingbirds, 12-99 beats per second ([Wikipedia](https://en.wikipedia.org/wiki/Hummingbird)).
- The wingtip traces a figure eight; downstroke gives 75% of lift, upstroke 25% ([Wikipedia](https://en.wikipedia.org/wiki/Hummingbird)). The wing turns over at each reversal.
- **Display rate: 7.5 Hz**, 8 distinct frames per beat at 60 fps (**design**). 42 Hz at 60 fps would alias to 18 Hz. Crisp wings, no blur ([models.md](../.claude/rules/models.md)); caption gives both rates.

**Still:** side view, body tilted about 45°, wings at the forward end of the stroke. **Hover/focus:** darts to a flower and feeds, tongue out. **Hatching:** tiny scale-like feather arcs on the throat (accent allowed there), long strokes on wing feathers.
**Slop risk:** reads as a sparrow or a moth. The slowed wing may look like a lazy bird: keep head and body dead still to sell the hover.

## 9. Octopus

**Proportions** (mantle length ML = 1): up to 25 cm mantle with arms to 1 m, so arms about 4 ML ([Wikipedia](https://en.wikipedia.org/wiki/Common_octopus)). Eight arms, webbed at the base ([Wikipedia](https://en.wikipedia.org/wiki/Octopus)); dorsal pair slightly shorter, others about equal; suckers in 2 rows ([FAO catalogue](http://www.fao.org/4/ac479e/ac479e34.pdf); the 2-row line is in its identification key). A related species has 103-267 suckers on a normal arm ([O. insularis](https://pmc.ncbi.nlm.nih.gov/articles/PMC6286802)); draw about 40 visible per arm, shrinking to the tip (**design**).

**Behaviour: crawl, then jet with a skin change.**
- Crawling has no rhythm: arms are recruited moment to moment, each pushing by lengthening from an anchored sucker group, in any direction, eyes held level ([Levy & Hochner 2017](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2017.00164/full)). Use a seeded schedule, not a sine.
- Speeds in *Abdopus aculeatus*, a small octopus ([Huffard 2006](https://birdsheadseascape.com/download/research/Locomotion-in-octopus.pdf)): crawl 1.54 ML/s (7.3 cm/s); jet 45.3 cm/s, 1.73 body lengths/s.
- Jetting: mantle first, body stretched, arms straight and tight together, skin smooth. Crawling: varied postures, papillae patterns, curled arms (same paper).
- Reaching: a bend travels out along the arm ([Levy & Hochner](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2017.00164/full)).

**Still:** sitting, mantle raised, arms spread with curled tips, two showing suckers. **Hover/focus:** papillae flatten, jets a short way and settles, papillae rise. **Hatching:** strokes ringing each arm, stipple and raised bumps on mantle, suckers as small rimmed cups.
**Slop risk:** highest. Eight identical curls in a symmetric fan reads as a logo; suckers as evenly spaced dots read as a zipper; smooth tubes read as sausages. Vary every arm, keep the web, use a slit pupil.

## Runtime notes

- `view.ground: false` for orca, turtle, bat, eagle and hummingbird. Orca and beaver need a water line: draw it as ink strokes in the piece.
- Feathers: a material whose strokes run along a per-feather shaft coordinate, with overlapping rows as geometry.
- Orca: a new material rather than 8 and 9, which are flat and lose the form.
- Octopus: eight arms at 40 suckers each is 320 small meshes. Measure the 4 ms budget before committing.

## Gaps

No bald eagle wingbeat, no flying-fox wingbeat, no beaver stroke or slap timing, no orca blow height or measured male length, no published turtle flipper-to-shell ratio, and only drawing estimates for turtle, bat and chameleon proportions.

## Pages opened

Rendered in Chrome:

- https://pmc.ncbi.nlm.nih.gov/articles/PMC9622894
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4698635
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3385481
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3352941/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4032239
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4233705/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC2892424
- https://pmc.ncbi.nlm.nih.gov/articles/PMC539726
- https://pmc.ncbi.nlm.nih.gov/articles/PMC6286802
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8317509
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11095751
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7150336
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8201949/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC1458926/, PMC8181164, PMC13048274, PMC10218737, PMC2696142 (nothing used)
- https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2017.00164/full
- https://peerj.com/articles/13611
- https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0303834
- https://sicb.org/?p=42868
- https://arxiv.org/abs/2412.00231
- https://science.ubc.ca/news/why-are-bald-eagles-such-great-gliders-its-all-wrist
- https://animaldiversity.org/accounts/Castor_canadensis/
- https://www.fisheries.noaa.gov/species/killer-whale
- Wikipedia: Bald_eagle, Orca, Rabbit, European_rabbit, North_American_beaver, Chameleon, Common_octopus, Octopus, Sea_turtle (nothing used), Hummingbird, Ruby-throated_hummingbird
- Wikimedia Commons media searches and previews (orca, turtle, bat skeleton, beaver, eagle, octopus, rabbit, chameleon)

Read as PDF: Higham & Jayne 2004, Huffard 2006, Simons, Spina et al. 2024, the FAO cephalopod sheet, Gupta et al.

Failed or unusable:

- West Chester University PDFs (Fish 1998 odontocetes, fluke mechanics, muskrat 1982 and 1984, a 2006 paper): 404.
- cob.silverchair.com (Rohr & Fish 2004, the muskrat paper): 403; one bat article page showed a maintenance notice.
- apps.dtic.mil ADA512435: 403.
- link.springer.com (the orca formation paper): 503; read from the whaleresearch.com copy.
- openpolar.no: a bot check, left alone.
- floridamuseum.ufl.edu orca profile and academic.oup.com cottontail paper: no text extracted.

Injection attempts: none seen. No cookie banner was accepted.
