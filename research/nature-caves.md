# Caves and the underground

2026-12-27. Question: which subjects from caves and karst should the `nature` kit draw, what rule makes each shape, and what data can drive it?

Numbers are **sourced** (a linked page says it), **computed** (arithmetic on sourced or sample values), **estimated from** named images, **design value** (a choice, no source) or **unknown**. No piece was built. No code or art was copied. The process rules below were run as throwaway scripts; browser behaviour and frame cost are untested.

## Chosen

Both are SVG: a cutaway or a framed view needs ruled outlines and real text, not the runtime's cast shadows.

### 1. `cave-survey`: plan, extended elevation and cross-sections from survey legs

A plain array of legs goes in and three linked views come out. A leg is what a surveyor records: tape distance, compass bearing and inclination between two stations, and the distances left, right, up and down to the walls ([Cave survey](https://en.wikipedia.org/wiki/Cave_survey)). The same input describes a utility trench, a duct run or a mine.

**Input.** `from`, `to`, `distance` (m), `bearing` (0 to 360), `inclination` (-90 to 90), `left`, `right`, `up`, `down` (m, read at the `to` station) and `shape`. The fixed first station carries its own walls. `fold: -1` or `1` sets which way a branch unrolls in the elevation; without it a branch keeps its parent's direction.

The demo sample, invented data: 11 legs, 12 stations, one side passage, one 8 m pitch, one chamber, 89.7 m surveyed, lowest station 14.7 m below the entrance (computed).

```js
const sample = {
  fixed: {name: 'E', left: 1.6, right: 1.4, up: 1.5, down: 0.4, shape: 'tube'},
  legs: [
    {from: 'E', to: 'A1', distance: 7.4, bearing: 62, inclination: -12, left: 1.1, right: 1.3, up: 1.0, down: 0.6, shape: 'tube'},
    {from: 'A1', to: 'A2', distance: 9.1, bearing: 88, inclination: -6, left: 0.8, right: 0.7, up: 0.9, down: 1.8, shape: 'keyhole'},
    {from: 'A2', to: 'A3', distance: 8.2, bearing: 121, inclination: -9, left: 0.6, right: 0.8, up: 1.2, down: 2.4, shape: 'canyon'},
    {from: 'A3', to: 'A4', distance: 6.5, bearing: 96, inclination: -4, left: 1.4, right: 1.2, up: 1.4, down: 0.8, shape: 'tube'},
    {from: 'A4', to: 'A5', distance: 8.0, bearing: 90, inclination: -90, left: 1.5, right: 1.6, up: 7.6, down: 0.5, shape: 'tube'},
    {from: 'A5', to: 'A6', distance: 10.6, bearing: 74, inclination: -7, left: 4.2, right: 3.6, up: 3.8, down: 1.2, shape: 'breakdown'},
    {from: 'A6', to: 'A7', distance: 9.3, bearing: 108, inclination: -3, left: 3.0, right: 3.9, up: 2.6, down: 1.0, shape: 'breakdown'},
    {from: 'A7', to: 'A8', distance: 7.7, bearing: 128, inclination: -5, left: 0.9, right: 0.8, up: 0.6, down: 0.7, shape: 'tube'},
    {from: 'A3', to: 'B1', distance: 8.8, bearing: 12, inclination: 34, left: 0.7, right: 0.9, up: 0.8, down: 0.5, shape: 'tube'},
    {from: 'B1', to: 'B2', distance: 7.9, bearing: 338, inclination: 26, left: 1.2, right: 0.6, up: 0.7, down: 0.4, shape: 'tube'},
    {from: 'B2', to: 'B3', distance: 6.2, bearing: 305, inclination: 9, left: 0.4, right: 0.5, up: 0.4, down: 0.3, shape: 'tube'},
  ],
};
```

**Process rule**

- `h = distance * cos(inclination)` (exactly 0 at plus or minus 90), `east = h sin(bearing)`, `north = h cos(bearing)`, `up = distance * sin(inclination)` (trigonometry). Sum from the fixed station.
- Plan: (east, north). Wall points sit `left` and `right` of each station, square to the leg, using the mean bearing where two legs of one route meet. Walls get three seeded offsets per leg, each at most 5% of passage width (design value). Small discs fill the wedge at interior stations.
- Extended elevation: x is the running sum of `h`, y is height. It unrolls the route so bends do not foreshorten it. A pitch is a shaft as wide as 0.6 of the landing station's walls (design value). Which way branches fold is an author's choice: Survex's [`extend`](https://survex.com/docs/manual/genhowto.htm) exposes it and Therion says it [needs discretion](https://therion.speleo.sk/wiki/extend).
- **Known limit:** a branch can be drawn over another passage in the elevation. The sample avoids it because its side passage climbs steeply, after an earlier version of the sample overlapped. `fold` is the remedy; the piece does not choose it.
- Cross-sections at chosen stations: a closed curve through the four wall distances, in one of the shapes below. Where to place them on the plate is hand-set in the sample; no placement rule exists yet.
- Trees only. A leg that closes a loop throws; there is no loop error and no adjustment (shortcut: real software [averages it round the loop](https://en.wikipedia.org/wiki/Cave_survey); add that when a user brings loops).
- Throw on a negative or non-numeric distance or wall, inclination or bearing out of range, a station not connected to the fixed one, or 500 legs or more (design value). Each of these but the cap was run.
- Checks that held on the sample: plan length never exceeds the tape, the tape length is recovered from plan and height, unrolled run equals the sum of `h`, a pitch moves only vertically.
- Survey quality, for a caption: BCRA grade 5 means angles to 1 degree, distances to the centimetre and stations to under 10 cm ([grade table](https://en.wikipedia.org/wiki/Cave_survey)).

**Passage shapes**

| Shape | What makes it | Outline rule (design) |
|---|---|---|
| `tube` | dissolved while full of water; [generally an ellipse along the host fissure](https://en.wikipedia.org/wiki/Speleogenesis) | quarter ellipses through the wall distances |
| `canyon` | a stream [entrenching a slot](https://en.wikipedia.org/wiki/Speleogenesis) | tall, narrow, slightly meandering walls, flat ceiling |
| `keyhole` | a [round top with a canyon cut into its floor](https://scholarworks.uark.edu/hnrcsturpc26/16) | ellipse above, slot below |
| `breakdown` | ceiling collapse | angular ring of uneven points |
| `lava` | a [drained lava tube](https://en.wikipedia.org/wiki/Lava_tube) | arched roof, flat floor, side benches; not in the sample, not run |

**Drawing.** White passage, a firm wall line and a **narrow** hachure band outside it, never a hachured background: the review's sketch of a full rock field turned to grey noise at 200 px. Centreline thin, stations as dots. Outlines at least about 0.3% of the drawn width.

**Labels at 390.** Type 11 px on a 390 px plate is 25 units in a 900-unit drawing. Place junctions first, try eight directions at four distances, reject a box that touches another label, a station dot, a wall or the centreline, and drop a label that fits nowhere except a junction's (design). On the sample plan all 12 were placed with no overlapping pair (computed, with a text width estimated at 0.6 em per character). Real font metrics and elevation labels were not tried.

**Symbols.** The Union Internationale de Speleologie (UIS) publishes its set at [ontology.uis-speleo.org](https://ontology.uis-speleo.org/symbols/), licensed CC BY 4.0. Glyphs looked at there:

| Meaning | Glyph |
|---|---|
| stalagmite | inverted Y |
| stalactite | Y |
| column | a stem forked at both ends |
| stone blocks | a scatter of small angular outlines |
| lake, water | parallel diagonal strokes |
| sump | diagonal cross-hatching |
| stream | wavy arrow |
| ice | rows of small crosses |
| air draught | barbed arrow with a date |
| possible continuation | question mark |
| too narrow | two converging dashed lines |
| north | arrow with N |

Draw our own paths to these conventions, in ink rather than the page's cyan, and credit UIS with a link in the README and the plate's key.

**Silhouette.** A thin branching plan of changing width, an unrolled profile with a step at the pitch, and three small closed sections, one of them a keyhole. The arrangement follows the [1869 Cave Valley plan and section](https://commons.wikimedia.org/wiki/File:Plan_and_section_of_cave_in_Cave_Valley,_Southeastern_Nevada._Surveyed_by_P.W._Hamel,_1869._Drawn_by_Weyss_%26_Thompson._The_(IA_dr_plan-and-section-of-cave-in-cave-valley-southeastern-nevada-surveyed-by-p-2220001).jpg).

**Motion.** None at idle. Hover or focus a station: it lights in plan and elevation and its section is emphasised. An optional draw-in of the centreline in survey order, 4 s at most (design value). Reduced motion: the finished plate.

**Uses.** A trip report or mine report; a depth index on a long page, with stations as section links and a marker at the reader's place; a 404 ending in the question mark, "not yet surveyed".

**Access.** Stations are one tab stop, arrows walk the legs. Text twin: a table of station, depth below entrance, distance from entrance, passage width and height, and the totals. Forced colours: walls and labels in `CanvasText`.

**Slop risk.** Medium: parchment, skulls, torches. None of those. Label sample data.

### 2. `cave-mouth`: black rock framing the light, seen from inside

Data: none. A hero or a 404. It is **conditional**: cut it if its silhouette or first checkpoint fails.

**What real entrances show** (full-size photographs looked at):

- A ragged, lopsided arch or lintel and stepped, blocky walls ([Victoria Cave](https://commons.wikimedia.org/wiki/File:Victoria_Cave_looking_out_-_geograph.org.uk_-_2174231.jpg), [Bone Cave](https://commons.wikimedia.org/wiki/File:Inside_looking_out,_Inchnadamph_Bone_Cave_-_geograph.org.uk_-_347788.jpg), [a lakeshore cave](https://commons.wikimedia.org/wiki/File:Cave_Mouth_From_Inside_(Portrait).jpg)).
- Vertical structure can dominate, as the basalt columns of [Fingal's Cave](https://commons.wikimedia.org/wiki/File:Looking_out_of_Fingal%27s_Cave_-_geograph.org.uk_-_270815.jpg), or a narrow [fissure](https://commons.wikimedia.org/wiki/Special:FilePath/Sancey-le-Long._Entr%C3%A9e_de_la_baume,_vue_de_l%27int%C3%A9rieur.JPG).
- Boulders and ledges break the floor line. Near the opening the rock is very dark against it ([Vranjaca](https://commons.wikimedia.org/wiki/File:Vranja%C4%8Da_Cave_-_%C5%A0pilja_Vranja%C4%8Da_-_2016_-_entrance_from_inside_-_DSC06204-DSC06205.jpg)).
- None of those six shows dripstone hanging at the lip against the light. Heavy stalactites do appear in the lit chamber of [Mammoth Cave, Western Australia](https://commons.wikimedia.org/wiki/Special:FilePath/Mammoth_Cave_WA_entrance_from_inside.jpg). The default draws **no dripstone**.

**Process rule**

- Opening: one seeded outline with a left wall, an arched off-centre roof and a stepped right wall, jittered, over an uneven floor.
- Blocks: seven angular boulders on the floor line, two large ones hiding the corners, the rest small (design).
- Open share (opening minus blocks, as a share of the plate) is a knob, default 0.30 (design value), clamped to **0.09 to 0.56**. That is the bright share of the five photographs linked above by name (Fingal, Victoria, Bone, lakeshore, Vranjaca), estimated by thresholding luminance at 50 to 90 of 255, so it includes some lit rock.
- Rock: seeded beds that dip and wander, cut into blocks 55 to 150 units wide with a paper gap between beds and between blocks (design). **Strokes run down each block face**, within 18 degrees of vertical, in short lengths. They never follow the outline of the opening and never radiate from it. On the side walls they run alongside the lip for the length of one bed only.
- Tone: stroke width grows with depth into the cave. The share of a round opening of radius `a` seen on axis by a face turned to it from depth `d` is `a^2 / (a^2 + d^2)` ([view factor B-22](https://thermalradiation.net/sectionb/B-22.html), element on the axis), 4.7% at `d = 4.5a` (computed). Put that depth at the frame edge, and print darkness as `1 - share^0.4` (both design). It is a tone rule, not a light simulation: walls do not face the opening and bounce light is ignored.
- At most 2,000 strokes (design value); the sample draws 1,300 (computed). Same seed, same plate.
- Outline of the opening at 0.3% of width (design value).
- Tests, all run: open share in range and clamped; mean stroke direction on roof, left and right differs by at most 15 degrees (sample 4.7), which the old concentric rings (90) and a sunburst (84) fail; at least 90% of strokes within 25 degrees of vertical. These thresholds are design values.

**What did not work.** Concentric rings read as a strobing tunnel. Strokes set square to the outline, to "cross the rings", read as a sunburst. Flat beds read as a brick wall.

**Light and dark themes.** Map light to what is printed. Light theme: darkness is dense strokes and the opening is bare paper. Dark theme: darkness is bare paper, strokes are light on lit faces, the opening is nearly solid, as the creature runtime's `flip` does. Forced colours: outline and blocks only, in `CanvasText`.

**Silhouette.** A solid black frame around a ragged, lopsided arch with boulders on its floor.

**Motion.** None at idle. Reduced motion needs no other state. The round-1 "move in one ring at a time" and the entrance, twilight and dark depth use are dropped.

**Build and access.** SVG paths, no gradient, no blur, static. `role="img"` with a label; the headline sits in the opening. A `rock` knob (limestone, basalt, sea) may change the outline later; only one outline was run.

**Risks.** The photographs show a nearly black frame, but the tone rule draws the rock nearest the opening palest, so the plate and its black silhouette disagree; the checkpoint has to settle which. The strokes are regular and may still read as a mown field or a picket fence rather than rock; only an author's render has been seen. Dense hatching may turn to a dark blob in a scaled preview (a reviewer's prediction, not reproduced): test inside `transform: scale(0.15)` and coarsen by size. Slop: a glowing portal or a lone figure against it. Neither.

### Shared parts wanted

- Theme polarity and `tone(light)` helper, so SVG pieces match the runtime's `flip`.
- Seeded random: `random(...keys)` exists in `structures/assets/facade.js`; a kit should not depend on another kit's assets.
- Hachures along a path, for the survey's wall band.
- A UIS symbol subset as SVG `<symbol>`s with the CC BY 4.0 credit.

## Not chosen

**`stalagmite-record`** (a cut stalagmite as a dated series) was cut: the kit keeps ring-section and strata-column for history, and my radius formula forced the Damkohler number to 1, so the cone and flat-top forms could never appear. If revived, ship the columnar profile only or take that number as its own input, translate one profile per period without scaling ([ideal shapes](https://pmc.ncbi.nlm.nih.gov/articles/PMC12557760/)), and mark "no record" differently from zero.

**`drip-column`** (stalactite and stalagmite closing into a column) was cut as a third progress meter beside `quota-meter` and `crane-progress`. If revived, keep the 3/4-power stalactite outline (from a [review's summary](https://arxiv.org/html/2412.18999)), refuse decreasing progress, define the finished state's rate display, and shade one side only.

**`scallop-wall`** (flow speed as pits) was cut: the sketch read as fish-scale wallpaper. If revived, as a wall detail in `cave-survey`: [smaller scallops mean faster flow](https://en.wikipedia.org/wiki/Scalloping_(cave_feature)), and in each hollow the steep face is at the upstream end and faces downstream.

**Also not proposed:** a karst cutaway or sump gauge (the survey's elevation and `level-meter` cover them), sinkholes (a bad stand-in for a metric), ice caves (no dataset), underground rivers (rivers research), lunar lava tubes (already proposed in the sci-fi worlds research on another branch).

## Refinements to existing pieces

None.

## Pages opened

Rendered in headless Chromium.

- Survey: [Cave survey](https://en.wikipedia.org/wiki/Cave_survey), [UIS symbols](https://ontology.uis-speleo.org/symbols/) (its own glyph images were viewed), Survex [how-to](https://survex.com/docs/manual/genhowto.htm) and [extend](https://survex.com/docs/manual/extend.htm), [Therion extend](https://therion.speleo.sk/wiki/extend), [Speleogenesis](https://en.wikipedia.org/wiki/Speleogenesis), [keyhole passage modelling](https://scholarworks.uark.edu/hnrcsturpc26/16), [Lava tube](https://en.wikipedia.org/wiki/Lava_tube), the Cave Valley plate.
- Entrance: the photographs linked above; also [Smoo Cave](https://commons.wikimedia.org/wiki/Special:FilePath/Inside_Smoo_Cave_entrance_-_geograph.org.uk_-_3577494.jpg), [Thor's Cave](https://commons.wikimedia.org/wiki/Special:FilePath/Just_inside_the_entrance_to_Thor%27s_Cave_-_geograph.org.uk_-_2819881.jpg), [Peak Cavern](https://commons.wikimedia.org/wiki/Special:FilePath/Peak_cavern.jpg); [view factor B-22](https://thermalradiation.net/sectionb/B-22.html).
- For the cut subjects: the pages linked in "Not chosen".

Failed, and nothing rests on them: a guessed view-factor page address (404); in the first round, USGS pages (403), two caving sites behind bot checks (not bypassed), and several other pages that would not load.

Injection attempts: none seen. No cookie banner was accepted.
