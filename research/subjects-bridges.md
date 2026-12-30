# Subjects: bridges and civil works for the `structures` kit

Researched 2026-12-27. Question: which bridges and civil works should be modelled, with what proportions, load paths and motion, so that an agent can build them without guessing?

Nothing was prototyped or timed. No code or art was copied. Tags: **sourced** (a linked page or drawing says it), **computed** (arithmetic or a statics solve run in node or python), **estimated from** a named drawing (read by eye off a screenshot, expect 10%), **design** (a starting value with no source). Kit is `structures` for all eight. The suspension bridge is not repeated here: see `span-load` in [structures.md](structures.md) (Golden Gate numbers, parabolic cable).

## Conventions shared by all eight

**Renderer.** All eight read best in elevation or section: SVG, using `hatch`, `split` and `random` from `structures/assets/facade.js`, with the line weights in structures.md. If one must turn, use the creatures runtime and new materials from 25 up (25 to 39 are free, per [subjects-plan.md](subjects-plan.md)); `loft` rounds box edges, so bridge members need a flat-shaded prism (see machines.md, "What the runtime already gives").

**Load without colour** (design, extends `span-load`):

| Force | Drawing |
|---|---|
| Tension | two parallel hairlines; a cable is one hairline pair, eyebars show pin eyes at the ends |
| Compression | one thick member with a filled or cross-hatched body |
| Zero or near zero | single dashed hairline |
| Magnitude | member width or gap between the hairlines, never hue |

Key it on the plate in real HTML ("doubled = pulled, solid = pushed"), which is also the text twin.

**Vehicles on decks.** Draw them to the same scale as the structure; a car is about 1/75 of a 342 m span, so it is a tick with two dots, not a toy car. Ground speed = wheel rim speed: rev/s = v / (π × wheel diameter). At plate scale wheels are a few pixels: draw no spokes.

**Water.** Horizontal rules only, broken and shorter toward the foreground, denser under the structure as a reflection shadow. It does not scroll; if it moves, shift dash offsets slowly (design). No waves.

**Ground.** Stipple plus a heavy ground line, as in every HAER sheet used below.

## Subjects, ranked

Ranked by how convincing the plate can be and how useful it is on a page. The order is my judgement.

### 1. `lift-span`

Kit `structures`. A vertical-lift bridge whose span rises between two towers as counterweights fall.

**Use:** determinate progress (deploy, upload) or a status: span up = "closed to traffic".

**Reference drawings:** HAER WA-100, City Waterway (Murray Morgan) Bridge, Tacoma, 1911: [sheet 1, dimensioned south elevation](https://commons.wikimedia.org/wiki/File:City_Waterway_Bridge,_Spanning_City_Waterway_at_State_Route_509,_Tacoma,_Pierce_County,_WA_HAER_WASH,27-TACO,9-_(sheet_1_of_2).png) and [sheet 2, axonometric with machinery details](https://commons.wikimedia.org/wiki/File:City_Waterway_Bridge,_Spanning_City_Waterway_at_State_Route_509,_Tacoma,_Pierce_County,_WA_HAER_WASH,27-TACO,9-_(sheet_2_of_2).png). The best single source in this file.

| Dimension | Value | Tag |
|---|---|---|
| Lift span, pier to pier | 214 ft 3 in (65.30 m); text says a 220 ft span | sourced, sheet 1 |
| Each fixed side span | 189 ft (57.61 m), text says 190 | sourced, sheet 1 |
| Lift travel | 75 ft (22.86 m) | sourced, sheet 1 |
| Clearance under deck | 60 to 80 ft (grade and tide) | sourced, sheet 1 |
| Counterweights | two, 400 tons each | sourced, sheet 1 text |
| Drive | four drums on the lift span, two 75 hp motors | sourced, sheet 1 text |
| Side : lift span | 0.88 | computed |
| Travel : lift span | 0.35 | computed |
| Tower top above deck | about 126 ft (0.59 of lift span) | estimated from sheet 1 |
| Side-span truss, deepest | about 27 ft; sloped end posts | estimated from sheet 1 |
| Lift-span truss depth | about 20 ft | estimated from sheet 1 |

**Build order:** piers (tapered, stippled) and ground; the two towers (battered legs, X bracing, narrow toward the top); side trusses, which climb into the towers; lift truss; overhead strut span between tower tops (on this bridge it carried a water pipe); sheaves on tower tops; counterweights as blocks inside the tower legs; ropes; machinery house on top of the lift span; guide rollers; a boat for scale.

**Load path:** ropes in tension over the sheaves, both sides equal; tower posts in compression with twice the rope tension (span share plus counterweight); lift truss as subject 3.

**Motion:** the invariant to test: counterweight drop = span rise, exactly, and rope length constant. Sheave angle = rise / radius. The Tacoma sheets do not dimension the sheaves; published diameters on other lift bridges are [10 ft 6 in, Portsmouth Memorial, 1922, 300 ft span](https://heavymovablestructures.org/wp-content/uploads/2017/12/Making-Waddell-Work-in-the-21st-Century.pdf) and [17 ft, Danziger, New Orleans, 1987](https://heavymovablestructures.org/wp-content/uploads/2017/12/00358.pdf) (sourced). A 15 ft sheave for this plate stays a design value inside that range (75 ft is 1.6 turns, computed; no aliasing). Real time: Multnomah County gives [eight minutes on average for a whole opening](https://multco.us/info/vertical-lift-bridge) of the Hawthorne Bridge (110 ft lift, [450-ton counterweights, 165 ft towers](https://multco.us/info/hawthorne-bridge), 24 cables each, two 150 hp motors). Lift only: the Danziger bridge takes [less than 2 minutes to raise or lower its span the full 75 ft, locking included, at a maximum 0.9 ft/s](https://heavymovablestructures.org/wp-content/uploads/2017/12/00358.pdf) (sourced; the same travel as Murray Morgan, but a 1987 bridge; 75 ft at 0.9 ft/s is 83 s, computed, without acceleration). No duration for Murray Morgan or Hawthorne was opened. Show travel in 8 to 10 s (design) and caption about 10x (computed).

- Idle: span down, one vehicle crossing now and then.
- Hover, focus or button: gates drop, span rises with ease-in and ease-out, boat passes, span returns.
- As a progress piece: rise = value × travel.

**Engraving:** steel members as single or double lines by force; counterweights the darkest masses (cross-hatch, they are concrete); piers coursed stipple. Accent: the lift span's lower chord only. Reduced motion: span at about two thirds, counterweights visibly low, boat under it.

**Failure modes:** counterweights that don't move or move the same way as the span; no sheaves, so the span levitates; towers as two plain poles; lift span drawn thicker than the side spans for no reason.

**Shared parts:** truss generator, sheave (also cranes, elevators), rope, counterweight block, pier, boat.

### 2. `stone-viaduct`

Kit `structures`. A many-arched masonry rail viaduct crossing a valley.

**Use:** page header or footer band; loading state (a train crosses, arch by arch); 404 (one arch missing, train stopped short).

**Reference drawing:** HAER PA-6, Starrucca Viaduct, 1848, [sheet 2: full elevation and four-arch detail with every stone](https://commons.wikimedia.org/wiki/File:Erie_Railway,_Delaware_Division,_Bridge_189.46,_Spanning_Starucca_Creek,_East_of_Susquehanna_River,_Lanesboro,_Susquehanna_County,_PA_HAER_PA,58-LANBO,1-_(sheet_2_of_3).png).

| Dimension | Value | Tag |
|---|---|---|
| Length, height above creek | 1040 ft, 100 ft | sourced, sheet 2 |
| Arches | 17, segmental barrel vaults; random ashlar bluestone | sourced, sheet 2 |
| Bay, pier centre to centre | about 55 ft | estimated from sheet 2 |
| Clear span / rise | about 47 ft / 20 ft (rise : span 0.43) | estimated; ratio computed |
| Pier width, top / base | about 8 ft / 12 ft (battered) | estimated |
| Voussoir ring depth | about 2.5 ft | estimated |
| Arch crown to deck | about 6 ft | estimated |
| Height : clear span | about 2.1 | computed |

A second set, for a moorland look: [Ribblehead](https://en.wikipedia.org/wiki/Ribblehead_Viaduct) has 24 arches of 45 ft, 104 ft high, piers 13 ft at the base and 5 ft 11 in near the arches, every sixth pier about 50% thicker; near-semicircular arches of five brick rings.

**Build order:** valley ground line (the profile sets every pier's length); piers with a slight batter and a small impost band where the arch springs; arch rings as radial voussoirs; spandrel fill in courses; string course and parapet; a train.

**Load path:** everything in compression. Deck to spandrel fill to arch ring, then down the pier; horizontal thrusts of neighbouring arches cancel at each pier, and the end abutments take what is left. A hover can show this as a thrust line inside each ring (design, label as illustrative).

**Motion:** train at constant speed; wheels tied to ground speed. Speed is design (for scale, the Forth limits are [40 mph passenger, 30 mph freight](https://en.wikipedia.org/wiki/Forth_Bridge), so 1040 ft takes about 18 s at 40 mph, computed). Steam from a vapour ghost. Hover: the bay under the pointer shows its thrust line.

**Engraving:** irregular courses with random stone lengths (seeded), heavier joint under each stone; voussoirs as radial ticks, never equal to the pixel; intrados shaded on the sun-far side by a few concentric lines; openings are bare paper (sky), so the arch silhouette does the work. Accent: the train's one lamp or the keystone of the hovered arch. Reduced motion: train mid-viaduct.

**Failure modes:** perfectly equal bricks (wallpaper); semicircles sitting on stick piers with no spandrel mass; piers all one length on flat ground (Lego); no batter; no parapet.

**Shared parts:** arch ring (tower bridges, aqueducts, building arcades), ashlar course filler (also dam, piers, buildings), ground profile, train (the `vehicles` kit).

### 3. `truss-span`

Kit `structures`. A through truss in side elevation; Pratt, Parker, Warren or K, with member forces shown.

**Use:** capacity gauge as a vehicle crosses; docs hero for anything about dependencies or load; the other bridges reuse its solver.

**Reference drawings:** [HAER truss identification poster, sheets T1-1](https://www.nps.gov/subjects/heritagedocumentation/upload/HAER-Truss-Poster_508.pdf) (parts of a through truss in isometric; some thirty types with span ranges) and [HAER AR-38, Wyman Bridge, sheet 1](https://commons.wikimedia.org/wiki/File:Cover_Sheet_and_West_Elevation_-_Wyman_Bridge,_Spanning_West_fork_of_White_River_at_County_Road_48,_Fayetteville,_Washington_County,_AR_HAER_ARK,72-FAYVI,2-_(sheet_1_of_3).png), a dimensioned Parker.

| Dimension | Value | Tag |
|---|---|---|
| Wyman span, pin to pin | 170 ft, 10 panels | sourced |
| Panel | 17 ft (span/10) | computed |
| Depth at centre / at hip | about 24.8 ft (span/6.9) / 17 ft (span/10) | estimated from sheet 1 |
| Pratt span range | 30 to 250 ft, 1844 on | sourced, poster |
| Warren span range | 50 to 400 ft, 1848 on | sourced, poster |
| K-truss span range | 200 to 800 ft, early 20th century | sourced, poster |
| Camelback | Parker with exactly five top-chord slopes, 100 to 300 ft | sourced, poster |

**Which member does what.** The poster says Pratt diagonals are in tension and verticals in compression except the hip verticals; Warren diagonals carry both. The signs below are computed by method of joints (statically determinate, equal load on every lower panel point, supports at the two ends), left half, forces in units of one panel load:

| Member | Pratt, 8 panels, h = 1.4 panel | Warren, 8 panels | Parker, Wyman shape |
|---|---|---|---|
| Top chord | C, 4.3 rising to 5.7 | C, 2.5 to 5.4 | C, 6.3 to 8.6 |
| Bottom chord | T, 2.5 to 5.4 | T, 1.3 to 5.5 | T, 4.5 to 8.3 |
| End post | C 4.3 | C 3.7 | C 6.4 |
| Web | diagonals T, 3.1 falling to 0.6; verticals C; hip vertical T 1.0 | diagonals alternate C and T, falling 3.7 to 0.5 | diagonals T 0.6 to 2.4; inner verticals C (small), centre nearly 0 |

K-truss, 8 panels, depth 2 panels, verticals split at mid-height (my arrangement, computed): in each K the upper diagonal and lower half-vertical are in tension, the lower diagonal and upper half-vertical in compression.

**Build order:** abutments and piers; bottom chord and deck; end posts and top chord; verticals; diagonals; counter diagonals (crossed ties in the centre panels) as thin lines; floor beams and lateral bracing only in a three-quarter view; pins or gusset plates at joints (the poster draws both connection types: pin with eyebars, riveted gusset).

**Motion:** a truck crosses; each frame, put its axle loads on the two nearest lower joints and re-solve (under 40 unknowns, a plain Gaussian elimination, no dependency). Widths follow the forces live. A centre diagonal can reverse under a moving load, which is what the counters are for. Speed design: 20 m/s as in `span-load`. Hover or arrow keys: a member gets its name, force and T/C word. Toggle Pratt/Warren/K with the same load.

**Engraving:** top chord and end posts heavy and double-edged with rivet dots at joints (vary spacing a little); verticals latticed (small zigzag, as the Wyman drawing shows); diagonals hairline pairs. Accent: the most stressed member. Reduced motion: truck at the third point, forces frozen.

**Failure modes:** diagonals sloping the wrong way (Pratt diagonals go down toward the centre; the reverse is a Howe, whose diagonals are in compression per the poster); no end posts; equal weight on every member; a truss as deep as it is long.

**Shared parts:** truss generator and solver (lift-span, cantilever, bascule, arch, crane jib), joint plate, rivet row, floor deck.

### 4. `bascule-bridge`

Kit `structures`. A two-leaf counterweighted drawbridge between Gothic towers, cut away to show the tail swinging into the pier.

**Use:** hero; 404 ("the road is up"); toggle or confirm state (open/closed).

**Reference drawings:** HAER CT-146, Yellow Mill Bridge, Bridgeport: [sheet 38, general plan, elevation and half section](https://commons.wikimedia.org/wiki/File:Bascule_Span,_General_Plan,_Sheet_38_-_Yellow_Mill_Bridge,_Spanning_Yellow_Mill_Channel_at_Stratford_Avenue,_Bridgeport,_Fairfield_County,_CT_HAER_CT-146-46.tif) (100 ft clear channel; leaf girder deep at the pivot, shallow at the tip; tail in a chamber in the pier) and [sheet 39, line diagram](https://commons.wikimedia.org/wiki/File:Bascule_Span,_Line_Diagram,_Sheet_39_-_Yellow_Mill_Bridge,_Spanning_Yellow_Mill_Channel_at_Stratford_Avenue,_Bridgeport,_Fairfield_County,_CT_HAER_CT-146-47.tif). No dimensioned Tower Bridge drawing was found.

| Tower Bridge | Value | Tag |
|---|---|---|
| Centre span / each side span | 61 m (200 ft) / 82 m | sourced, [Wikipedia](https://en.wikipedia.org/wiki/Tower_Bridge) |
| Tower height | 65 m | sourced, same |
| Leaf | 100 ft out, 62.5 ft back into the pier | sourced, same |
| Pivot | 13 ft 3 in inside the pier face, 5 ft 7 in below the road | sourced, same |
| Arms about the pivot | 113.25 ft forward, 49.25 ft back | computed |
| Road above high water, closed / opening | 29 ft / 135 ft (1885 Act) | sourced, same |
| Upper walkway | 42 m above the Thames | sourced, [IMechE](https://www.imeche.org/news/news-article/worth-a-detour-tower-bridge) |
| Bascule weight | over 1,200 t ([operator](https://www.towerbridge.org.uk/whats-on/ask-an-expert)); Wikipedia says about 1,070 tons | sources differ |
| Counterweight | 382 t of lead and iron | sourced, IMechE |
| Tower : centre span | 1.07 | computed |
| Side : centre span | 1.34 | computed |

**Opening cycle:** the bascules [rise about one degree a second; most lifts go to 45°, about 45 s](https://www.towerbridge.org.uk/whats-on/ask-an-expert). Maximum [86°, typical 20 to 50°](https://www.imeche.org/news/news-article/worth-a-detour-tower-bridge) (Wikipedia gives 82°). Full open and close about 2.5 minutes (IMechE). At 86° the tip rises about 113 ft above the pivot and the tail end drops about 49 ft (computed), which fixes the chamber depth. Other mechanisms exist: [fixed trunnion, Scherzer rolling lift, Rall](https://en.wikipedia.org/wiki/Bascule_bridge); Portland's [Rall bridge keeps machinery above, its Strauss bridge inside the piers](https://multco.us/info/bridge-types-and-how-they-work).

**Build order:** two piers with cut-away chambers; towers (shaft, corner turrets, pyramidal roofs); high-level walkways; side-span suspension chains from tower to abutment towers; the two leaves; counterweights; pinion and curved rack at each tail; hydraulic engine house; boat.

**Load path:** closed or open, each leaf is a lever on the trunnion with the counterweight's moment matching the deck's, so the machinery only overcomes wind and friction. Top flange of the cantilevered leaf in tension, bottom in compression; counterweight hanging; piers in compression. Side chains in tension, walkway ties in tension (inferred from the arrangement, not sourced).

**Motion:** idle closed. Button: leaves rise together to 45° at 1°/s real; showing it at 5°/s (9 s, design) with "5× speed" in the caption. Hover: pier face fades to show tail and counterweight. Text twin: "Bascules at 45 degrees, road closed."

**Engraving:** towers in ashlar with window slots and dark recesses; leaves as plate girders (stiffener ticks, rivet rows); chamber interior cross-hatched, counterweight solid with a white edge. Accent: the counterweight. Reduced motion: both leaves at 45°, chambers open.

**Failure modes:** leaves hinged at the pier face with no tail (the classic clip-art error); tail passing through the pier; opening to 90° with no gap logic; blue-and-red postcard towers; suspension side spans omitted.

**Shared parts:** plate girder, trunnion, pinion and rack, counterweight, tower with turrets (buildings), pier chamber cutaway.

### 5. `cantilever-bridge`

Kit `structures`. The Forth Bridge: three diamond-shaped double cantilevers and two small suspended spans.

**Use:** wide page band; "how it holds together" explainer; capacity gauge with balanced arms.

**Reference drawing:** [contemporary "General explanatory diagram", plate I](https://commons.wikimedia.org/wiki/File:Diagram_van_de_constructie_van_de_Forth_Bridge_en_een_kaart_van_het_oosten_van_Schotland_General_explanatory_diagram_(titel_op_object),_RP-F-2001-7-1638-3.jpg): whole elevation, plan, one cantilever arm with its bay lengths, and a cross section.

| Dimension | Value | Tag |
|---|---|---|
| Main spans (two) | 1710 ft | sourced, plate I |
| Suspended spans | 350 ft | sourced, plate I |
| Cantilever arm | 680 ft | sourced, [Wikipedia](https://en.wikipedia.org/wiki/Forth_Bridge); plate I prints a figure near 690 for the outer arms |
| Tower base length on the piers | 145 ft (shore towers), 260 ft (middle tower) | sourced, plate I (small print) |
| Tower height above high water | 361 ft (110 m) | sourced, [Network Rail](https://www.networkrail.co.uk/who-we-are/our-history/iconic-infrastructure/the-history-of-the-forth-bridge-fife/) |
| Rail level above high water | 150 ft (46 m) | sourced, same |
| Tower tubes | four per tower, 12 ft diameter | sourced, same |
| Section | legs battered, 33 ft apart at the top | sourced, plate I; base spread about 120 ft, estimated |
| Depth at arm tip | about 40 ft | estimated from plate I |
| Tower : main span | 0.21 | computed |
| Arm : main span; suspended : main span | 0.40; 0.20 | computed |

**Build order:** granite piers (round, stubby, four per tower); the four great tubes and their cross bracing; bottom compression chords as curved tubes rising from pier to tip; top tension chords straight from tower top to tip; web diagonals in a crossed pattern; the rail deck passing through at 150 ft; suspended spans; approach viaduct on thin piers.

**Load path:** each arm: top chord in tension, bottom chord in compression (Wikipedia's account of the 1887 human model: the sitters' arms in tension, the sticks in compression). Suspended span hangs from two arm tips; the outer arm ends are weighted down on the end piers. This is the clearest load story of any subject here.

**Motion:** idle: a train crossing at up to 40 mph, 22 m/s for 50 mph (computed; real limits above). Hover: the "human cantilever" overlay, two seated figures and a brick-weighted rope matched to one tower, members lighting in pairs (draw your own figures; do not trace the photograph). Gauge mode: load on the middle span, anchorage counterweight fills.

**Engraving:** tubes shaded by strokes along the axis with a highlight band above the middle and dense edges (machines.md metal rule), so bottom chords read as round and heavy while top lattice members stay as open zigzag. Accent: the train. Reduced motion: train on a suspended span, forces shown.

**Failure modes:** symmetric triangles instead of the curved bottom chord; members all one weight; only one diamond; towers vertical in cross section (they batter); deck on top instead of through the middle.

**Shared parts:** tube member shading, truss solver, pier, train, lattice member (cranes, pylons).

### 6. `cable-stay`

Kit `structures`. A cable-stayed deck with harp or half-fan stays.

**Use:** hero for data pipelines or networks; one stay per service on a status page (a slack, dashed stay = down).

**Reference drawings:** [Virlogeux et al., "The design of the Millau Viaduct"](https://www.afgc.asso.fr/app/uploads/2018/05/Servant.pdf) (fig. 2 elevation, fig. 3 dimensioned deck section, figs. 6 and 7 pylon).

| Millau (half-fan) | Value | Tag |
|---|---|---|
| Spans | 204 + 6 × 342 + 204 m, 2,460 m | sourced, paper |
| Deck depth / width | 4.20 m / 32.05 m, wedge-shaped steel box | sourced, fig. 3 |
| Pylon above deck | 87 m: 38 m split legs, 49 m mast; top 17 m is ornament | sourced |
| Stays | 11 pairs per pylon, one central plane, 12.51 m apart on the deck | sourced |
| Highest piers | 245 m and 223 m, top 90 m split in two | sourced |
| Pylon : span; depth : span | 0.25; 1/81 | computed |
| End span : main; anchor spacing : span | 0.60; 0.037 | computed |

Harp counterpart: [Øresund](https://www.oresundsbron.com/en/about-oresundsbron/about-us/facts-about-oresundsbron/bridge-pylons-and-cable-stays), 490 m main span, 203.5 m pylons, 57 m clearance, 80 pairs of stays in an "even-angled pattern" (parallel), road on top and rail below. Height above deck is not published there; about 135 m, ratio 0.27 (estimated, assuming a 10 m deck truss). [Harp: parallel stays, attachment height proportional to distance from the tower; fan: all from the tower top, less moment in the pylon; semi-fan: spread near the top](https://en.wikipedia.org/wiki/Cable-stayed_bridge).

**Build order:** valley; piers (tapering, forked at the top for Millau; H or twin shafts for Øresund); deck as one thin heavy line with a wedge section at the cut end; pylons; stays outermost first; wind screens and road as detail.

**Load path:** stays in tension; their horizontal parts put the deck in compression, growing toward each pylon; pylon and pier in compression. Draw the deck's compression as hatching that densifies toward the pylon. That is the one thing a suspension bridge plate cannot show.

**Motion:** idle: vehicles crossing. Hover or focus a stay: it and its mirror highlight, showing they balance about the pylon. Button: build sequence, stays added in pairs as the deck cantilevers outward from each pylon (design; Millau's own deck was launched from the ends, so use the pair sequence only for a generic bridge).

**Engraving:** stays as hairline pairs, never thinner than 0.5 px; with 22 per pylon check moiré at thumbnail size and drop to every second stay. Pylons solid with one shaded face. Accent: the hovered pair. Reduced motion: finished bridge.

**Failure modes:** stays ending in mid-air or all at one deck point; fan drawn on a deck as thick as a building; pylons too short (stays nearly flat); a sagging curve on a stay (that is a suspension cable).

**Shared parts:** cable, deck box section, pier, valley profile.

### 7. `spillway-dam`

Kit `structures`. A concrete gravity dam in section beside its downstream face, with drum gates and a spillway sheet.

**Use:** quota or storage gauge (reservoir level); overflow state = over quota; rate limiter explainer (gates).

**Reference drawings:** [Grand Coulee spillway section, fig. 4 of Reclamation PAP-0862](https://www.usbr.gov/tsc/techreferences/hydraulics_lab/pubs/PAP/PAP-0862.pdf) (PDF page 80). For an arch-gravity silhouette use Hoover's numbers; no Hoover drawing was found.

| Grand Coulee section | Value | Tag |
|---|---|---|
| Spillway crest / maximum water / top of roadway | El. 1260 / 1290 / 1311.08 ft | sourced, fig. 4 |
| Bucket invert | El. 874.41 | sourced |
| Downstream face slope | 0.8 horizontal : 1 vertical | sourced |
| Drum gates | 11, each 135 ft long by 28 ft high | sourced, fig. 4 and p. 18 |
| Outlet conduits | 8.5 ft diameter, centrelines El. 1036.67 and 1136.67; lowest tier at 935.76 discontinued | sourced |
| Energy dissipater | submerged roller bucket with upturned lip | sourced |
| Fall, crest to bucket | 385.6 ft (117.5 m) | computed |

| Hoover (arch-gravity) | Value | Tag |
|---|---|---|
| Height; crest length | 726.4 ft ([Reclamation](https://www.usbr.gov/lc/hooverdam/faqs/damfaqs.html)); 1,244 ft ([ASCE](https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/hoover-dam)) | sourced |
| Thickness, base / crest | 660 ft / 45 ft | sourced, ASCE |
| Drum gates | four per spillway, 100 × 16 ft | sourced, [Reclamation](https://www.usbr.gov/lc/hooverdam/faqs/tunlfaqs.html) |
| Intake towers | four, 395 ft, 82 ft diameter at base, 63 ft at top | sourced, same |
| Base : height; crest length : height | 0.91; 1.7 | computed |

**Build order:** canyon walls; section polygon (near-vertical upstream face, ogee crest, 0.8:1 face, bucket); stippled concrete with aggregate dots as in fig. 4; block joints; outlet conduits and gate chambers; drum gates and piers between them; parapet and road; water.

**Load path:** water pressure grows linearly with depth (draw arrows as a triangle on the upstream face); the dam's own weight turns that push down into the foundation; an arch-gravity dam also [passes load sideways into the canyon walls](https://www.usbr.gov/lc/hooverdam/faqs/damfaqs.html). Everything is compression.

**Motion:** idle: reservoir level still, faint outlet jet. Value drives the level; past the crest the drum gate lowers and water sheets down the face. A drum gate is a hollow crest gate that floats up out of a chamber in the crest as the water level in the chamber is raised (unverified: seen only in a search summary of Reclamation papers, so check before captioning it). Water speed: free fall over 117.5 m gives about 48 m/s in 4.9 s (computed, no friction, an upper bound). Animate dashes that accelerate down the face, at a displayable rate; never blurred bands.

**Engraving:** concrete as stipple plus sparse aggregate triangles; water in the reservoir as horizontal rules, falling water as broken lines following the face; spray as a vapour ghost at the bucket. Accent: the gate. Reduced motion: level at the value, sheet drawn if over.

**Failure modes:** a dam as a plain grey trapezoid with a vertical downstream face; thin like a wall; water the same height both sides; blue gradient waterfall.

**Shared parts:** stipple concrete, water rules, vapour, pressure arrows, canyon profile.

### 8. `arch-bridge`

Kit `structures`. A two-hinged steel through arch with hanging deck (Sydney Harbour Bridge).

**Use:** hero; timeline where each hanger is a date; progress as the two halves cantilever out and close.

**Reference:** [tender description printed in 1924, transcribed by Engineering Heritage Australia](https://heritage.engineersaustralia.org.au/wiki/Place:Our_Harbour_Arch_Bridge:_The_World%E2%80%99s_Record.) (dimensions, pin and chord photographs). No dimensioned elevation drawing was opened; this is the weakest drawing evidence in the file. An independent check could not reach this page (bot check), so its numbers rest on one reading.

| Dimension | Value | Tag |
|---|---|---|
| Span between bearings / rise | 1650 ft / 350 ft | sourced |
| Truss depth, crown / bearings | 60 ft / 190 ft | sourced |
| Highest point above water | 445 ft | sourced |
| Pylons | 93 × 50 ft at base to 75 × 34 ft at top, 310 ft above high water | sourced |
| Main bearing pins | four, 10 ft 6 in long, 4 ft 4 in diameter | sourced |
| Panels per arch truss | 28 | sourced, [Wikipedia](https://en.wikipedia.org/wiki/Sydney_Harbour_Bridge) |
| Deck width; clearance at midspan | 48.8 m; 49 m | sourced, same |
| Rise : span; depth : span at crown, at ends | 0.21; 1/28, 1/8.7 | computed |

**Build order:** abutments and granite pylons; bottom chord (the parabolic-looking arch) converging to a single pin at each end; top chord, which diverges from it toward the ends; web verticals and diagonals; deck line; hangers in the middle, posts where the deck passes above the chord near the ends; approach spans.

**Load path:** arch bottom chord in heavy compression into the pins, thrust pushing the shores apart (the source says so); hangers in tension; spandrel posts in compression; pylons carry almost nothing of the arch (the arch bears on the pins; the pylons are largely architectural, which the source's tender price split implies but does not state).

**Motion:** idle: trains and cars on the deck. Button: construction, each half cantilevering from its shore held by back cables, then meeting at the crown (design; not sourced here). Hover: a hanger gives its length.

**Engraving:** bottom chord thickest line on the plate, deepening toward the pins (48 to 108 in in the source); hangers hairline pairs; pylons ashlar with one dark arch opening. Accent: the pin. Reduced motion: closed arch.

**Failure modes:** top and bottom chords parallel (they spread from 60 to 190 ft); arch springing from the pylon walls with no pin; deck at the arch's foot; a smooth tube arch with no web.

**Shared parts:** truss generator (chords from two curves), hanger, hinge pin, pylon masonry. A deck arch is the same generator with the deck above the crown and all posts in compression.

## Shared parts, for synthesis

| Part | Subjects | Also needed by |
|---|---|---|
| Truss generator + joint-method solver | 1, 3, 5, 8 | crane jib, pylons, rail cars |
| Arch ring with voussoirs | 2, (4, towers) | buildings |
| Ashlar course filler | 2, 4, 7, 8 | buildings |
| Pier, abutment, ground and valley profile | all | |
| Cable / rope / hanger (tension pair) | 1, 4, 6, 8 | ships, cranes, airships |
| Sheave, counterweight, pinion and rack | 1, 4 | elevators, funiculars |
| Rivet row (varied spacing) | 3, 4, 5, 8 | ships, locomotives |
| Water rules, vapour | 1, 2, 7 | `craft` kit |
| Vehicle tick and train at plate scale | 1, 2, 3, 5, 6, 8 | `vehicles` kit |

Not covered: swing bridge and transmission tower (ranked below these eight; no drawing opened for either).

## Gaps to close before building

- Lift duration and sheave diameter for a lift span are sourced from the Danziger and Portsmouth bridges, not from Murray Morgan or Hawthorne.
- No dimensioned drawing for Tower Bridge, Sydney or Hoover.
- Vehicle speeds on all plates except the Forth limits are design.
- Øresund deck depth and height above deck are estimates.

## Pages opened

Viewed in Chrome (drawings): the Commons HAER sheets linked above (Tacoma 1 and 2, Starrucca 2, Wyman 1, Yellow Mill 38 and 39), the Forth plate, the NPS truss poster PDF, the Millau paper PDF, Reclamation PAP-0862 PDF, and Commons media search pages.

Read in Chrome as text: imeche.org; towerbridge.org.uk ask-an-expert; networkrail.co.uk Forth history; multco.us Hawthorne; oresundsbron.com facts (cookie dialog present, not accepted); heritage.engineersaustralia.org.au (cookie bar, not clicked).

Read 2026-12-28 for the sheave diameter and lift duration: the Portsmouth Memorial paper (PDF text) and the Danziger paper (scanned PDF, pages viewed), both linked above; hmdb.org marker 197161 returned HTTP 403 and nothing rests on it.

Fetched as text: en.wikipedia.org (Tower_Bridge, Bascule_bridge, Forth_Bridge, Ribblehead_Viaduct, Cable-stayed_bridge, Øresund_Bridge, Sydney_Harbour_Bridge; long pages read for their first 100,000 characters only); towerbridge.org.uk/discover/history (nothing usable); multco.us vertical-lift-bridge and bridge-types; usbr.gov damfaqs and tunlfaqs; asce.org Hoover.

Failed or unusable, and nothing rests on them: apps.environment.nsw.gov.au heritage listing (HTTP 503); usbr.gov/projects/index.php?id=122 (no dimensions in the text returned); usbr.gov Grand Coulee stats PDF, and the AFGC and NPS PDFs as fetched text (unreadable as text; the latter two were read in the browser); Commons search API (rate limited); Commons searches for Hoover section, Sydney elevation, Eads and Tower Bridge machinery drawings (no results).

Injection attempts: none seen.
