# House types for `street-lots`

Researched 2026-12-28. Question: what proportions does a builder need to draw six contrasting house types, front on, so each is recognisable at 64 px?

Nothing was prototyped or timed, and the 64 px claims are untested. No code or art was copied. Every number is tagged **sourced** (a linked page says it), **computed** (arithmetic on sourced or estimated numbers), **estimated** (read by eye off the named drawing; expect 10-15% error, more for the small NYC and Roanoke figures) or **design** (a starting value with no source). Lots, setbacks and streets are in `structures-neighborhoods.md`, not here. The line and shade rules in [structures.md](structures.md) apply and are not repeated.

Types, chosen for silhouette: a wide flat ranch, a low bungalow under one big roof, a cube foursquare, an irregular Queen Anne with a turret, a flat-topped brick rowhouse, and a tall narrow Amsterdam neck-gable house.

## Shared rules

- Coordinates: metres, front elevation, ground at 0, `x` from the left edge of the main wall. Depth `D` is used only to compute roof heights. 1 ft = 0.3048 m.
- One scale for the whole street, or the massing contrast is lost. At 64 px = 15 m (**design**) the ranch is about 64 x 19 px and the neck-gable house 26 x 61 px.
- Renderer: SVG in its own grammar module beside [`facade.js`](../plugin/skills/structures/assets/facade.js), reusing its mark/stage model (as subjects-buildings.md advises for other SVG subjects).
- Pitch is rise:run. Apex = eave height + half-span x rise / run. Half-span includes the overhang.
- Seed order: type from the record's category, then one seeded draw per variation listed. A variation never changes the roof form's family, the storey count (except where listed) or the bay rhythm that identifies the type.
- Below about 96 px (**design**) drop muntins, brackets, siding and brick. Keep outline, roof, porch void and the two or three largest openings.
- State (active or not) is carried by the windows: inactive = paper-only glass with a drawn shutter or board line; active = the structures.md lit-window rule. Pair it with a shape change, never colour alone (**design**).

## Subjects

### 1. `ranch`

References: Home Planners, [92 Low Cost Ranch Homes](https://archive.org/details/HomePlannnersInc92RanchHomes) (dimensioned plans, pp. 8-9 and 40); Florence, AL [Ranch House Style Guide](https://florenceal.org/wp-content/uploads/2023/10/Ranch-House-Style-Guide.pdf) (elevation drawing, p. 2).

| Part | Value | Tag |
|---|---|---|
| Plan width x depth | 38 x 24 ft (K189), 66 ft 2 in x 34 ft (K278, with garage), 70 ft x 34 ft 4 in (K383) = 11.6-21.3 x 7.3-10.5 m | sourced |
| Default width x depth | 15 x 9 m | design |
| Garage | 21 ft 4 in square = 6.5 m (K278) | sourced |
| Storeys; floor above ground; wall | 1; 0.25 m; 2.45 m, so eave at 2.7 m | sourced / design / design |
| Roof | gable or hip, ridge along the street, no dormers; "low-pitched" | sourced |
| Pitch; overhang | 4:12; 0.6 m (guides say "moderate to wide", no figure) | design |
| Ridge | 4.4 m | computed |
| Picture window | 3.0 x 1.5 m, sill 0.7 m above floor | design |
| High strip windows | 2-3 units of 1.0 x 0.5 m, head at door height | estimated, Florence p. 2 |
| Door | 0.95 x 2.05 m, off centre, recessed under the main roof | design (placement sourced) |
| Garage door | 4.9 x 2.1 m | design |
| Chimney | 1.3 m wide, 0.5 m above ridge | estimated, K383 and K278 renderings |
| Bays | unequal: garage, projecting gable or bedroom strip, entry, picture window | sourced (asymmetry) |

- Build order: ground; long wall; garage at one end; eave slab and roof; recessed entry; picture window; strip windows; low chimney; planter box.
- Variations: width 12-18 m; roof side gable, hip, or one front gable over 30-40% of the width; garage left, right, or an open carport on thin posts ([Florence](https://florenceal.org/wp-content/uploads/2023/10/Ranch-House-Style-Guide.pdf) shows carports); picture window 2.4-3.6 m.
- At thumbnail: width at least 3 times height, one low roof line, one big horizontal window, a garage door.
- Failure modes: a bungalow stretched sideways (cure: pitch at 4:12 or less, no porch columns, no stoop); evenly spaced vertical windows; a tall chimney; centred door.

### 2. `bungalow`

References: Roanoke [Residential Pattern Book, Bungalow](https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Bungalow.pdf) (hosted by Dallas; pp. 44-51 hold the drawings and dimensions).

| Part | Value | Tag |
|---|---|---|
| Width | 24-30 ft = 7.3-9.1 m; default 8.2 m | sourced / design |
| Depth of body | about 9.8 m (living 13 ft 3 + dining 11 ft 3 + sun parlour 7 ft 6, p. 49) | computed |
| Porch | full width; one plan shows 26 x 8 ft = 7.9 x 2.4 m | sourced |
| Storeys; floor; porch eave | 1.5; 0.6 m; 3.3 m | sourced / design / estimated, p. 46 |
| Roof | side gable (default) or front gable, one large gabled or shed dormer | sourced |
| Main / porch pitch | 6:12 to 8:12 / 3:12 to 5:12 | sourced |
| Eave overhang | 18-24 in = 0.46-0.61 m, open, with rafter tails and knee braces | sourced |
| Ridge | 6.6 m at 6:12 over body plus porch and 0.5 m overhangs | computed |
| Dormer | 3.2 m wide with three windows of 0.6 x 0.9 m | estimated, p. 46 / design |
| Windows | 0.91 x 1.78 m, upper sash in 3 or 4 vertical lights over 1; often paired or tripled | sourced |
| Door | 0.91-1.02 x 2.03 m, glass in the upper third | sourced |
| Porch supports | masonry pier about 0.55 x 1.1 m, tapered post above, 0.35 m at foot to 0.25 m at head | design (form sourced) |
| Chimney | exterior end chimney through the eave, 0.7 m wide | sourced / design |
| Bays | 3: paired window, door, paired window | estimated, p. 46 |

- Build order: ground and steps; piers; tapered posts; porch wall with door and windows in shade; porch beam; main roof sweeping down over the porch; dormer; rafter tails and braces; chimney.
- Variations: width 7.3-9.1 m; side gable with dormer, or front gable with a second lower porch gable; dormer gable or shed, 2.4-3.6 m; posts 2 or 4; knee wall solid or railed.
- At thumbnail: roof taller than the wall below it, deep black porch band, two or three stubby tapered posts.
- Failure modes: thin straight posts to the ground (cure: heavy pier, tapered post); eaves flush with the wall; a second full storey; shutters (the guide says bungalows had none).

### 3. `foursquare`

References: Roanoke [Pattern Book, American Foursquare](https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Foursquare.pdf) (pp. 34-38); DC [CHASE Pattern Book](https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/140318_CHASEPatternBook-LO_Part1_0.pdf) (pp. 22-23).

| Part | Value | Tag |
|---|---|---|
| Width = depth | 28, 29 or 30 ft = 8.5-9.1 m square | sourced |
| Storeys; floor; storey heights | 2; 0.7 m; 2.9 and 2.7 m; main eave 6.3 m | sourced / design |
| Roof | pyramidal or short-ridge hip, one centred dormer (hip, gable or pediment) | sourced |
| Pitch; overhang | 6:12 to 8:12; 0.6 m ("wide eave") | sourced; design |
| Apex | 8.8 m at 6:12 | computed |
| Porch | full width, one storey, roof eave about 3.1 m, depth 2.4 m | sourced / estimated, p. 36 / design |
| Porch posts | 12 in = 0.3 m square brick, or tapered wood 0.25-0.3 m on brick piers | sourced |
| Windows | 0.91 x 1.78 m, often paired, 4/1 or 1/1 | sourced |
| Door | 0.91-1.02 x 2.03 m; with 0.61 m sidelights and 0.74 m transom | sourced |
| Dormer | 2.4 m wide, three small lights | estimated, p. 35 |
| Bays | upper 2 windows; ground 2 windows and a centred or off-centre door; dormer centred | sourced |
| Chimney | exterior end, through the eave | sourced |

- Build order: ground; porch floor and steps; two-storey box; ground openings; porch posts, knee wall, shallow porch roof; upper windows; soldier course; hip roof with deep soffit shadow; dormer; chimney.
- Variations: width 8.5-9.1 m; dormer hip or gable; door centre or end bay; windows single or paired; porch posts full brick or tapered on piers.
- At thumbnail: near-square body, pyramid on top with a bump in the middle, one horizontal porch line cutting it in half.
- Failure modes: a child's-drawing house with a front gable (cure: hip, eave level across the whole front); upper windows crowding the porch roof; dormer off centre.

### 4. `queen-anne`

References: HABS IL-1215, Hinckley House, 1886: [north elevation, sheet 4](https://tile.loc.gov/storage-services/service/pnp/habshaer/il/il0900/il0905/sheet/00004v.jpg), [first floor plan, sheet 2](https://tile.loc.gov/storage-services/service/pnp/habshaer/il/il0900/il0905/sheet/00002v.jpg), [item](https://www.loc.gov/pictures/item/il0905/). CHASE Pattern Book p. 18.

This is a large house. Use its proportions, not its size. The drawing was read at about 7 px per foot from its scale bar.

| Part | Hinckley (tag) | Street version (design) |
|---|---|---|
| Width x depth overall | 63 ft 7 in x 71 ft 1 in = 19.4 x 21.7 m (sourced, plan); main body about 14.6 m wide (estimated) | 10 x 13 m |
| First floor above ground | 1.8 m on rough stone (estimated) | 1.2 m |
| Floor to floor | 3.35 m (estimated) | 3.1 and 2.9 m, eave 7.2 m |
| Front gable width / pitch | 6.4 m / about 11:12, 44 degrees (estimated) | 5 m / 12:12, apex 9.7 m |
| Main roof ridge | 12.3 m (estimated) | 10.5 m, hip with cross gables |
| Turret width; eave; tip | 3.5; 10.4; 12.5 m (estimated) | 2.8; 9.4; 11.5 m |
| Chimney top | 15.2 m, tall with corbelled cap and three pots (estimated) | 12.5 m |
| Turret window | 0.65 x 2.1 m (estimated) | 0.6 x 1.8 m |
| Front door | double, 1.7 x 2.4 m (estimated) | 1.4 x 2.3 m |
| Eave overhang | unknown | 0.35 m |
| Porch | wraps one side, classical columns on stone piers, small pediment over the steps (seen) | full width, 2.4 m deep, pediment over steps |

- Bays (seen on sheet 4): porch, then a gabled block with a paired window, a narrow stair window, the turret, a lower side wing. Never symmetrical.
- Build order: stone base; wall with the front gable block; turret shaft; hip roof behind; front gable roof; turret cone and finial; porch floor, columns, rail, pediment; windows; gable shingles and bargeboard; chimney.
- Variations: turret left, right or absent (then a two-storey three-sided bay under the gable, [CHASE](https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/140318_CHASEPatternBook-LO_Part1_0.pdf) p. 18); turret cap conical or pyramidal; width 8.5-11 m; gable pitch 9:12-14:12; porch partial or wrap.
- At thumbnail: ragged skyline with a steep triangle, a pointed cone and a tall chimney, all at different heights.
- Failure modes: a castle (cure: the turret starts from the house wall and its cone barely clears the ridge); symmetrical gables; a flat fascia-less triangle (cure: bargeboard, shingle field, small gable window).

### 5. `rowhouse`

References: NYC Landmarks Preservation Commission, [Rowhouse Styles](https://www.brownstoner.com/wp-content/uploads/2016/04/Rowhouse-Styles-.pdf) (LPC document, Italianate and Neo-Grec elevations, pp. 8-9; mirrored by Brownstoner); CHASE Pattern Book pp. 14-17 and 28.

Fractions below are of width `W` and total height `H`, estimated from the LPC Italianate elevation: a three-level house, H/W 1.5.

| Part | Value | Tag |
|---|---|---|
| Width | parcels as narrow as 14 ft = 4.3 m; default 5.5 m, range 4.3-6.5 | sourced / design |
| Height | 8.2 m at default width; four-level houses run H/W about 2.4 | computed / estimated, Neo-Grec p. 9 |
| Storeys | two to four over a brownstone basement | sourced |
| Basement; parlour floor; upper floor; cornice | 0.23; 0.36; 0.28; 0.12 H | estimated, p. 8 |
| Bays | 3, centres at 0.16, 0.49, 0.81 W; door takes one end bay | estimated, p. 8 |
| Window width | 0.15 W | estimated, p. 8 |
| Window height: basement, parlour, upper | 0.17, 0.27, 0.19 H | estimated, p. 8 |
| Door | 0.27 W x 0.29 H, round-headed double leaf under a bracketed hood | estimated, p. 8 |
| Stoop | 0.37 W wide, rises the basement height (0.23 H); 10-12 risers | estimated, p. 8 / design |
| Roof | reads flat; the cornice hides any slope | sourced |
| Cornice | overhang 0.3 m, 4 brackets | design / estimated, p. 8 |
| Depth, chimney | not needed front on; optional stub on a party wall | design |

- Build order: ground; wall between party lines; basement course line; windows bottom to top with lintel and sill; stoop with cast-iron rail and newels; door hood; cornice and brackets.
- Variations: add one upper storey (+0.28 H of the base house); bays 2 or 3; lintels flat, segmental or hooded; a rectangular projecting bay one window wide ([CHASE](https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/140318_CHASEPatternBook-LO_Part1_0.pdf) p. 16); low stoop of 2-4 steps with a round-arched ground floor (LPC Anglo-Italianate, p. 2); door left or right.
- At thumbnail: a tall flat-topped slab with a heavy overhanging lid and a diagonal or stepped wedge of stair at the lower corner.
- Failure modes: a pitched roof; no basement, so the door sits on the ground; all floors the same height; a freestanding box (cure: draw to the party lines and let neighbours touch).

### 6. `neck-gable`

References: Caspar Philips, Grachtenboek, about 1768: [plate 6, Keizersgracht and Herengracht fronts](https://commons.wikimedia.org/wiki/Special:FilePath/Philips,_Jan_Caspar_(1700-1775),_Afb_010097012561.jpg?width=3840); [Amsterdam plot widths](https://www.amsterdamtourism.org/?p=1298) (a weak secondary source).

| Part | Value | Tag |
|---|---|---|
| Plot width | about 30 ft; the page does not say which foot | sourced, weak |
| Default width | 6 m, range 5-8.5 | design |
| Height : width | 2.4 : 1, so 14.4 m | estimated, plate 6 / computed |
| Shoulder (eave) height | 0.70 H | estimated, plate 6 |
| Neck width x height | 0.47 W x 0.30 H, curved scroll pieces filling both shoulders, small curved pediment on top | estimated, plate 6 |
| Levels | stoop to 0.12 H; main floor 0.12-0.35; next 0.35-0.55; next 0.55-0.70; loft in the neck 0.70-0.88; cap 0.88-1.0 | estimated, plate 6 (rough) |
| Bays | 3; in upper floors the middle one is often a shuttered loading door; neck holds one door | estimated, plate 6 |
| Window height by floor, bottom up | 0.16, 0.13, 0.10 H; each 0.2 W wide | design (the shrinking upward is seen) |
| Door and steps | door in an end bay with a hood, iron-railed steps across the front, cellar door below | seen on plate 6 |
| Hoist beam | short beam with hook above the loft door, 0.25 x 0.3 m as seen end on | seen / design |

- Build order: ground and cellar door; front to shoulder height; neck; scrolls; pediment; windows, large to small; loading doors; hoist; stoop and rail.
- Variations: top neck, bell (one S-curve from shoulder to cap) or straight cornice with balustrade, all on plate 6; width 5-8.5 m; 3 or 4 floors below the shoulder; 2-4 bays (match neck width to the centre); stoop left or right.
- At thumbnail: the narrowest and tallest, a bottle-neck top, a dot of hoist under the cap.
- Failure modes: a triangle roof (cure: the neck is a rectangle with scrolls); Lego stepped gable as the only top; small square windows (cure: tall, and most of the facade); windows all one size.

## Comparison

Default street values. Heights exclude chimneys.

| Type | Width m | Height m | Height : width | Roof pitch | Storeys | Top of silhouette | Porch or entry |
|---|---|---|---|---|---|---|---|
| Ranch | 15 | 4.4 | 0.3 | 4:12 | 1 | long low line | recess |
| Bungalow | 8.2 | 6.6 | 0.8 | 6:12 | 1.5 | broad slope and dormer | deep porch, tapered posts |
| Foursquare | 8.8 | 8.8 | 1.0 | 6:12 | 2 | pyramid and dormer | porch band |
| Queen Anne | 10 | 11.5 (turret) | 1.15 | 12:12 | 2 + attic | gable, cone, chimney | porch with pediment |
| Rowhouse | 5.5 | 8.2 | 1.5 | flat | 2 + basement | flat heavy cornice | high stoop |
| Neck-gable | 6 | 14.4 | 2.4 | hidden | 3-4 + loft | neck and cap | steps, rail |

The ratios are computed from the two columns before. The riskiest pair at 64 px is rowhouse against neck-gable (both narrow); the top and the 1.8x height difference separate them. Second is foursquare against bungalow; the bungalow must stay visibly lower, with its roof running into the porch.

## Shared parts

| Part | Used by |
|---|---|
| Window: opening, frame, sash divisions, sill, head (flat, segmental, hood) | all |
| Door with panels, optional transom, sidelights, hood | all |
| Roof outline: gable, hip, flat-with-cornice, cone, curved gable; overhang and soffit shadow | all |
| Porch: floor, steps, posts (tapered, column, square), rail or knee wall, porch roof | bungalow, foursquare, Queen Anne |
| Stoop with iron rail | rowhouse, neck-gable |
| Dormer | bungalow, foursquare, Queen Anne |
| Chimney with cap | all but neck-gable |
| Courses: clapboard, shingle, brick, stone base | all |
| Brackets and rafter tails | bungalow, rowhouse, foursquare variant |

## Gaps

- No measured drawing for ranch, bungalow, foursquare, rowhouse or neck-gable. Their vertical dimensions are estimated or design. Only the Queen Anne has a HABS sheet with a scale bar, and it is one unusually large house.
- Storey heights for the American types other than the Queen Anne are design.
- Ranch pitch, overhang and window sizes have no numeric source.
- Rowhouse overall width in metres rests on one 14 ft lower bound; the rest is proportion.
- Amsterdam: plot width is weak, and no absolute height was found.
- Regional spread is thin: five North American types (several drawings from one Virginia city) and one Dutch. Machiya and other Asian, African or Latin American types were not researched.

## Pages opened

Rendered in Chrome: the LOC item and drawing gallery for HABS IL-1215 and sheets 2 and 4; Commons media search and Philips plate 6; Home Planners ranch book (search results, pp. 8-9, 40); first pages of Georgia [Ranch Houses in Georgia](https://gadnr.org/sites/default/files/hpd/pdf/RanchHousesinGeorgia.pdf) (no dimensions found in what was seen).

PDF pages viewed as images: Roanoke Bungalow and Foursquare; Florence ranch guide; CHASE pp. 12-18 and 20-28; LPC Rowhouse Styles pp. 1-6, 8-9.

Fetched as text: [PHMC ranch field guide](https://www.phmc.state.pa.us/portal/communities/pa-suburbs/field-guide/ranch.html) (features only); [Santa Barbara Queen Anne](https://santabarbaraca.gov/sites/default/files/documents/Services/Historic%20Resources%20Design%20Guidelines/Historic_Design_Guidelines_queen%20Anne.pdf) (no numbers extracted); Wikipedia, Canals of Amsterdam (no dimensions); amsterdamtourism plot page.

Failed: NYC LPC Rowhouse Manual (over the fetch size limit; blank in the PDF viewer, then the browser extension disconnected); Georgia DCA ranch evaluation guide (certificate error) and Georgia HPD copies (size limit); Springfield, MA guidelines (size limit); History Colorado ranch page (403); Dallas Ranch and Queen Anne pattern-book URLs (404, guessed); three MIT OCW Amsterdam and canal URLs tried (404); UGA ranch thesis (redirect, not followed); LOC and Commons searches for rowhouse measured drawings (no results).

Instructions found in page content: none seen. No banner was accepted and no donation prompt clicked.
