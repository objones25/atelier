# How engravers drew landscape, and stroke rules for the renderer

2026-12-27. Question: how did engravers, etchers, wood engravers and cartographers draw foliage, bark, grass, still and moving water, rock, snow, cloud and distance, and what stroke rules does that give our renderer?

"Seen" means read off a crop rendered in headless Chromium. "Design value" means my suggestion, with no source for the number. Angles are on the page, counterclockwise from horizontal. A "period" is one stroke plus one gap.

## What the renderer can do now

Read from `skills/creatures/assets/creature-base.js`:

- `stroke(q, tone)` draws one family of parallel strokes at coordinate `q`. `tone` is the share of each period that is ink, and the family turns into flat tone when the period gets too small to resolve.
- `flicks(p, th, tone)` draws short tapered hairs, two per cell, at angle `th`, thick at the root.
- `noise()` jitters a stroke or breaks it; `polygons()` gives cells with a random number each.
- The stroke period is the `--creature-line` knob: `max(3, min(4.2, width / 200))` CSS px.
- Every depth step is ruled as an outline unless the surface is written "soft" (fur, wing), and soft surfaces can ask for no line where they lie over each other.
- Material 10 (ground) already draws horizontal broken dashes that scroll.
- The camera is orthographic, so strokes do not close up with distance by themselves. There is no reflection pass.
- Materials 25 to 29 and `machine-geom.js` are not on the nature research branch. Runtime work starts from a branch that has them.
- In dark themes `flip` makes ink the light. `painted(pale, lit)` keeps white things white in both.

## Stroke rules

### Measured spacing and angles

Method: I drew a hand-picked patch of the scan at source resolution, took the dominant stroke direction from the image gradient (structure tensor), and took the period as the first autocorrelation peak across that direction. "Peak" is the height of that peak; under 0.2 the period is weak. "Ink" is the share of pixels darker than the patch's mid level.

| Patch | Source px wide | Period px | Peak | Angle | Ink | Period on the sheet |
|---|---|---|---|---|---|---|
| [Daubigny](https://clevelandart.org/art/1920.669), open sky | 3400 | 6 | 0.13 | 18° | 0.31 | 0.73 mm |
| Daubigny, cloud | 3400 | 6 | 0.21 | 36° | 0.26 | 0.73 mm |
| [Haden, Egham](https://clevelandart.org/art/1921.149), sky | 3400 | 6 | 0.45 | 178° | 0.22 | no size given |
| [Naiwincx](https://clevelandart.org/art/1943.593.4), far water | 3400 | 7 | 0.52 | 5° | 0.12 | no size given |
| Naiwincx, shaded rock face | 3400 | 13 | 0.27 | 104° | 0.72 | no size given |
| [Bléry](https://clevelandart.org/art/2009.491), still pool | 2757 | 4 | 0.25 | 176° | 0.75 | 0.53 mm (inferred) |
| Bléry, thin fall | 2757 | 4 | 0.37 | 88° | 0.66 | 0.53 mm (inferred) |
| Bléry, broad fall | 2757 | 4 | 0.43 | 128° | 0.31 | 0.53 mm (inferred) |
| Bléry, lit rock | 2757 | 14 | 0.40 | 124° | 0.37 | 1.9 mm (inferred) |
| [Dufour map](https://www.swisstopo.admin.ch/en/digital-dufour-map), shaded slope | 1400 | 21 | 0.31 | 88° | 0.72 | 0.30 mm |
| Dufour, middle slope | 1400 | 22 | 0.64 | 71° | 0.48 | 0.31 mm |
| Dufour, lit slope (includes dots) | 1400 | 24 | 0.28 | 93° | 0.48 | 0.34 mm |

Millimetres: Daubigny's image is 392 mm wide on the museum record and 3232 px here. For Bléry I assumed the scan shows the 365 mm platemark, because the aspect ratios match. The Dufour crop is 2000 m of a 1:100,000 map, so 20 mm, in 1400 px.

Two things follow. Etched plates run about 540 to 580 periods across the picture (Daubigny, Bléry), and the renderer runs 343 at 1440 px. And the map holds spacing nearly constant while ink changes, which is what `stroke(q, tone)` already does.

### Foliage

- Plates: [Ruisdael, The Wheat Field](https://clevelandart.org/art/1969.299) (oak crown against sky), [Rembrandt, The Three Trees](https://clevelandart.org/art/1966.334) (crowns), Bléry (trees behind the mill).
- Seen: Ruisdael builds the crown from thousands of tiny hooked marks a few periods long, grouped on the ends of visible twigs, with sky showing between groups. Rembrandt's crowns are solid in the core and break into separate leaf sprays at the edge. Bléry draws each clump as its own ball, pale on the upper side and dark underneath, so one clump reads in front of another with no outline.
- Ruskin: at a distance stalk and tip vanish and a leaf becomes a short dark middle ([Elements of Drawing](https://www.gutenberg.org/cache/epub/30325/pg30325-images.html), §78), and far trees are soft globular masses with confused edges (§140). Deussen and Strothotte draw leaves as small primitives and ink one only where it stands clear in depth of what is behind it, more abstractly for background trees ([paper](https://www.cs.princeton.edu/courses/archive/fall00/cs597b/papers/plantsketch.pdf)). Kowalski et al. place stroke tufts at a controlled screen-space density and draw them with less detail where little is wanted ([paper](https://cs.brown.edu/~jhughes/papers/Kowalski-ARO-1999/paper.pdf)).
- Rule: hanging curved leaf marks over solid underside masses, on 20 to 80 clumps at branch ends, with 3 to 6 sky holes left in the crown (counts are design values). The coded form is material 36 below. Flicks radiating from a clump centre are not used.
- Failure: fingerprint (strokes following the clump's surface), lollipop (one smooth ball with an outline), mush (every leaf card ruled round).

### Bark and wood

- Plates: Ruisdael (the oak trunk), Daubigny (the leaning trunks), [Dillis, The Old Willow at a Brook](https://clevelandart.org/art/1993.134), Rembrandt (young trunks), Bléry (the plank wall).
- Seen: Ruisdael uses short broken strokes running up the trunk; the shaded side is nearly solid and the lit side mostly paper with flecks. Daubigny and Dillis use long wavy near-parallel lines that run along the limb, split round knots and follow forks. Rembrandt crosses his smooth trunks with short bands. Bléry's planks take grain lines along each board, with uneven board ends.
- Rule: material 32 below. Stroke coordinate runs along the limb, in staggered broken dashes. Forks, knots and the cross bands of smooth bark come from geometry and are not proven.
- Failure: zebra (even continuous rings or lines), drainpipe (straight strokes that ignore forks).

### Grass and low ground

- Plates: Ruisdael (field and foreground), Daubigny (heath).
- Seen: blades are short curved strokes in tufts, all leaning loosely one way, overlapping. Near tufts show single dark blades on a mid ground, or pale blades left against dark. A few metres back it becomes short ticks, and at the horizon a band of dots and then bare paper. Lit banks are left almost white between tufts.
- Rule: tufts of 5 to 12 blades on seeded jittered points, blade length 4 to 10 periods near and 1 to 2 far, one wind direction with about 20° spread (design values). Draw tufts only at the foreground, along silhouettes of rises and at tone boundaries; elsewhere use flicks or nothing.
- Failure: lawn comb (even spacing and length), fingerprint.

### Still water

- Plates: [Haden, Egham](https://clevelandart.org/art/1921.149), Bléry (the pool), Naiwincx, [Whymper fig. 48](https://www.gutenberg.org/cache/epub/41234/images/fig48.jpg).
- Seen: Haden leaves most of the river as bare paper. Reflections are short vertical strokes hanging under each bank and post, crossed by a few long horizontals, ragged at the lower end. Whymper's lake is rows of short horizontal dashes with a bare bright path under the light. Bléry's darker stream is dense near-horizontal dashes, broken, with paler slots, and darkest directly under each boulder.
- Ruskin: water is its reflections. Ripple breaks up the horizontal lines of an image and leaves the verticals, and large ripple needs bold wavy descending strokes (§141 and §142).
- Rule: material 30 below. Default tone 0, paper; ink only where something is reflected, in horizontal strokes, broken by ripple. Under a rock or hull, a solid contact band a few periods deep (design value, not rendered).
- Failure: wavy-line water; even horizontal lines standing for the surface, a convention Ruskin calls vain (§141).

### Moving water and falls

- Plates: Bléry (falls), Naiwincx (weir), [Whymper fig. 82](https://www.gutenberg.org/cache/epub/41234/images/fig82.jpg) (torrent).
- Seen: white water is paper, shaped by the dark rock round it. Bléry's thin fall is near-vertical parallel strokes (88°) with pale threads left between them; the broad fall is loose curved flecks following the arc of the drop (128° in the patch), getting sparser downward into a foam of short curls. Naiwincx draws the sheet over a weir as long slanted strokes that bend at the lip. Whymper's torrent is long flowing lines that part round each stone and leave the middle of the current white.
- Rule: strokes follow the flow line (streamline coordinate as `v`), never across it. Lip: strokes start dense and bend over. Drop: gaps lengthen as the water accelerates, edges darker than the middle. Foot: replace lines with short curled flecks, then paper. Spray is material 28. Animate by scrolling the break noise along the flow, with the strokes themselves fixed.
- Failure: a striped ramp (continuous even lines), and falls outlined like a ribbon.

### Rock, bedded

- Plates: [Holmes, panorama from Point Sublime](https://commons.wikimedia.org/wiki/File:(Composite)_Panorama_From_Point_Sublime._%EF%BC%88Parts_I-III.%EF%BC%89_W.H._Holmes._Atlas_Sheets_XV-XVII._Julius_Bien_%26_Co._lith._U.S._(IA_dr_composite-panorama-from-point-sublime-parts-i-iii-wh-holmes-atlas-00094159).jpg) (1882 lithograph), [Whymper fig. 77](https://www.gutenberg.org/cache/epub/41234/images/fig77.jpg).
- Seen: Holmes separates two kinds of bed. A hard bed is a cliff: a line along its top and foot and many short vertical joint strokes of uneven length between. A soft bed is a slope: nearly bare, with a few long thin gully lines fanning downhill. The alternation alone reads as geology, and it holds into the distance as the strokes shorten and pale. Whymper's tilted beds are long strokes along the dip, running past the edge of the form, with shorter steep hatching filling the undersides of the ledges.
- Rule: per bed take thickness, hardness and dip. Hard: vertical joints at seeded spacing (design value: 0.3 to 1.5 bed thicknesses), darker on the face turned from the light. Soft: fall-line hairlines only, converging into gullies. Rule the bed top only where a hard bed sits over a soft one. Vary thickness; beds follow one dip and fold together.
- Failure: a layer cake of equal stripes; joints that line up across beds read as masonry.

### Rock, massive

- Plates: [Naiwincx](https://clevelandart.org/art/1943.593.4) (boulder), Bléry (lit crag), [Whymper fig. 27](https://www.gutenberg.org/cache/epub/41234/images/fig27.jpg).
- Seen: the block is split into a few flat faces. Each face has one family of straight strokes at its own angle; the turn of angle shows the edge. Lit faces are nearly all paper with a few chips and cracks (Bléry, ink 0.37 at a period three and a half times the water's). Shaded faces are cross-hatched.
- Rule: material 37 massive below. Geometry makes the faces, the shader never invents them. One stroke angle to a face, lit faces nearly paper with a few nicks, cracks as single irregular lines (design value, not rendered).
- Failure: noise mountains (strokes that follow the noise, so no face exists), foil-like uniform facets.

### Rock, broken, and maps of rock

- Sources: [Jenny and others, Design principles for Swiss-style rock drawing](https://mail.colororacle.org/berniejenny/pdf/2014_Jenny_etal_DesignPrinciplesForSwiss-styleRockDrawing.pdf); [Dufour](https://www.swisstopo.admin.ch/en/digital-dufour-map) and Siegfried sheets.
- Jenny: about 7 strokes per 2 mm (under 0.3 mm apart); 4 to 5 on lit faces, up to 9 thick ones on the darkest; width about 0.12 mm on average, 0.22 to 0.26 mm on shaded slopes and 0.1 to 0.06 mm on lit ones; light from the northwest; strokes should not cross; rock is built from small triangular elements, a skeleton of edge and gully strokes first, fill hachures second. Loose rock is drawn along the contours.
- Seen: Siegfried scree is dots of mixed size, denser at the foot of cliffs and along runnels.
- Scree rule: dots, then small closed polygons near the viewer; size grows downslope (design value, not checked against a source); edge of the fan fades by dropping dots.

### Relief by hachures

- Sources: [Hachure map](https://en.wikipedia.org/wiki/Hachure_map), summarising Imhof's five rules: strokes follow the steepest gradient; they sit in horizontal rows; length matches the horizontal distance between contours; steeper means thicker; density stays constant, a rule dropped under oblique light. Jenny's numbers above are the oblique case.
- Seen on Dufour: rows of short strokes with a visible seam between rows, width swelling on the shaded side, rows of dots on the palest slopes, ridge tops and glaciers left blank.
- Rule: trace downhill from a seeded row along a contour, stop at the next contour, repeat. Width = k × slope × (1 − light). Below a minimum width, turn the stroke into dots. This is an SVG job, and it sits next to `field-contour` without replacing it.
- Failure: hairy caterpillar ridges (no rows, random direction), moiré where rows are dead regular.

### Snow

- Plates: [Whymper fig. 50](https://www.gutenberg.org/cache/epub/41234/images/fig50.jpg), fig. 27, fig. 82.
- Seen: snow is paper. Its shape comes from the dark rock and sky round it and from sparse long thin strokes down the fall line, curving with the slope and fading before the crest. A shadowed snow face takes a light even hatch, much paler than shadowed rock. Small rock islands and a rough lower edge give scale.
- Rule: lit snow is paper with no outline; shade is one broken family down the fall line, never cross-hatched, tone at most 0.35 (design value). No material in the renderer draws this yet. Material 18 with paint +1 does not: its white tone is `0.02 + 0.6 (1 - lit)^2`, 0.17 at `lit` 0.5, in continuous strokes. For flat lit snow use material 9, which is white in every theme (read from the code, not rendered).
- Failure: a white blob with a black outline; grey snow from the usual tone curve.

### Cloud

- Plates: [Daubigny](https://clevelandart.org/art/1920.669), Rembrandt, Ruisdael, Haden.
- Seen: four different methods. Daubigny rules fine short parallels at a shallow slant and makes the cloud by changing their weight, with no contour. Rembrandt uses long sweeping curved strokes in bundles. Ruisdael draws only the lower and upper edges as a chain of small curls and hatches the sky above them. Haden scratches loose diagonal patches. All leave the lit tops bare.
- Rule: hatch the sky, not the cloud. Keep the cloud's lit side at paper; shade its base with strokes within 10° to 35° of horizontal, fading out with no line. For wind cloud use long arcs along the wind.
- Failure: a cartoon outline; soft airbrush (`noise` tone with no visible stroke).

### Distance

- Plates: Ruisdael (far wood), Rembrandt (the plain), Holmes, Naiwincx (far shore).
- Seen: the far wood in Ruisdael is the same marks, smaller and in thinner line, with no dark core. Holmes keeps the bed structure to the horizon but drops fill strokes and lightens line. Rembrandt's flat plain is alternating horizontal bands of light and dark, each band a few periods tall, with tiny upright marks for towers and mills. Naiwincx lays plain horizontal hairlines for water and air.
- Rule: one rule, ink times `1 - 0.6 d`, with `d` from 0 near to 1 far.
- Failure: every layer drawn at the same weight, so the picture flattens.

## Scale

Stroke periods across the drawing, from the knob formula: 343 at 1440 px, 130 at 390 px, 67 at a 200 px thumbnail. The plates measured above have 540 to 580.

I scaled the Daubigny and Rembrandt scans to 1440, 390 and 200 px and looked at them. At 390 the single strokes are gone as strokes and read as tone, while crown outlines, sky holes, the main trunks, cloud masses and the rain wedge still read. At 200 only three or four tonal masses remain: crown silhouette, ground against sky, the largest trunk, the rain wedge. This is image downscaling, so it shows which features matter, not how our shader will alias.

Praun and others keep strokes stable across sizes by nesting them: every stroke in a coarse or light texture is also in the finer and darker ones ([Real-time hatching](https://hhoppe.com/hatching.pdf)). Winkenbach and Salesin give strokes priorities and draw from the top until the tone is reached, so a brick's outline comes first and overall hatching last; detail is only indicated in places and faded elsewhere ([Computer-generated pen-and-ink illustration](https://www.cin.ufpe.br/~sbm/p91-winkenbach.pdf)). Jenny's maps aggregate rock elements and remove small ones as the scale drops. So each texture needs a priority order, chosen by the element's width in CSS px (drop any feature smaller than about three periods, design value).

| Texture | 1440 | 390 | Thumbnail |
|---|---|---|---|
| Foliage | clumps, leaf marks, twigs, sky holes | 8 to 20 clumps, core tone, edge marks | 3 to 5 masses, ragged silhouette |
| Bark | dashes, knots | lit and dark halves, a few long lines | solid or paper trunk |
| Grass | tufts and blades | ticks in clusters | one tone band |
| Still water | broken reflection strokes, hairlines | the same, coarser | paper with contact dark |
| Falls | threads, flecks, foam | white shape, 3 to 6 threads | white gap in dark rock |
| Bedded rock | beds, joints, gullies | hard beds only, joints merged to tone | 3 to 5 bands |
| Massive rock | facets, cracks | facets, one family | light and shade faces |
| Scree and hachures | dots, rows | coarser rows from a coarser height grid | flat tone |
| Snow | fall-line strokes | shade patch | paper |
| Cloud | hatched sky, cloud base | two tones | omit |
| Distance | all layers | two far layers | one |

Numbers in the table are design values; where a material below was rendered at that size, its "Small size" line says what happened. For hachures, regenerate rows from a smoothed grid at each width; scaling the SVG gives moiré (my expectation, not tested).

## Proposed materials

The four definitions (30 water, 32 bark, 36 leaves, 37 rock) and what each render showed are in [nature-shared.md](nature-shared.md).

### Not new materials

| Need | Use | Rendered |
|---|---|---|
| Grass, moss, reeds, far shrubs | 15 fur with `comb` in `creature-geom.js`; 11 for single blades | no |
| Flat lit snow | 9 | no |
| Shaded or textured snow | no proven material | no |
| Spray, mist, fall plume | 28 vapour | no |
| Night or silhouette masses | 8 and 9 | no |

Material 10 is not used for rock or sand: it ignores normals, fades by distance from the centre and is never outlined. Numbers 38 and 39 stay free.

## Rights

No plate is copied into the repo. The pieces take technique only.

| Source | Stated terms |
|---|---|
| Cleveland Museum of Art prints (all `clevelandart.org/art/` links) | [CC0](https://www.clevelandart.org/open-access); the object records also say CC0 |
| Project Gutenberg 41234, Whymper figures | ["Public domain in the USA"](https://www.gutenberg.org/ebooks/41234) |
| Project Gutenberg 30325, Ruskin | rights page not checked |
| Holmes panorama on Wikimedia Commons | Commons marks it public domain. The file name suggests it came from the David Rumsey scans (inference), and [Rumsey states CC BY-NC-SA 3.0](https://www.davidrumsey.com/about) for its images, so don't ship a crop without clearing that |
| Dufour and Siegfried tiles from `wms.geo.admin.ch` | swisstopo's [free-geodata terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices) require a source credit such as "©swisstopo". The [Dufour product page](https://www.swisstopo.admin.ch/en/digital-dufour-map) says the dataset is not a free download, so check before reusing pixels |
| Jenny, Deussen, Kowalski, Praun, Winkenbach papers | in copyright; cited only |

## Overlap

`atelier-motion/research/` held no natural-motion file when this was written. Nothing here proposes a piece. The hachure rule would sit under `strip-map` or the atlas idea in `routes-and-scenes.md`, and near `isophote-hole` in the sci-fi worlds file, without repeating either.

## Pages opened

Plates, rendered and cropped: the eight Cleveland records above (1966.334, 1993.134, 1920.669, 2009.491, 1943.593.4, 1947.400, 1921.149, 1969.299; 1947.400 was fetched but not looked at, and no rule uses it); [Whymper's book](https://www.gutenberg.org/cache/epub/41234/pg41234-images.html) with all figures, and figs. 11, 27, 48, 50, 77 and 82 at size; the Holmes composite; `wms.geo.admin.ch` layers `ch.swisstopo.hiks-dufour` and `ch.swisstopo.hiks-siegfried` near Brig.

Text read: Ruskin, selected sections; the Jenny, Deussen, Kowalski, Praun, Winkenbach papers (text extracted, passages searched, not read cover to cover); an [ICA relief paper](https://ica-proc.copernicus.org/articles/1/90/2018/ica-proc-1-90-2018.pdf) (nothing used); Wikipedia's hachure page; the rights pages above.

Failed: Art Institute of Chicago image server, HTTP 403 to the headless browser, so its Rousseau and Calame plates were not seen; Met collection API, HTTP 410; Library of Congress search returned a non-JSON page; Wikimedia API rate-limited one batch, so no Picturesque America plate was viewed; a Winkenbach URL at `grail.cs.washington.edu`, 404. Not opened: British Museum, Rijksmuseum, Biodiversity Heritage Library, Imhof's book itself, Salisbury's and Hertzmann's papers, any period etching or wood-engraving manual besides Ruskin.

Injection attempts: none seen.
