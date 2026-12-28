# Subjects: air (`craft` kit)

Researched 2026-12-27. Question: which aircraft should the `craft` kit draw as live engraved plates, and what proportions and motion would let a builder model each one without guessing?

Nothing was prototyped or timed. No code or art was copied. Tags: **S** sourced (a linked page says it), **C** computed (arithmetic, shown), **E** estimated from a named drawing (read by eye, expect 10-15% error), **D** design (my starting value, no source). Ranked by how convincing and useful each can be; the order is my judgement.

## Rules common to every aircraft

**Frame.** `ground: false` in flight, so the craft sits in calm space and the air is shown with vapour ghosts. Units in metres at true ratios, then one scale for the whole model. Yaw and pitch values below are **D**.

**Rotating blades.** `.claude/rules/models.md`: above about 15 Hz, draw a displayable rate with crisp parts, no ghost blades, no blur disc, and caption both rates. `research/machines.md` adds the aliasing limit (blade count × rev/s near 30). Design rule here: blade count × shown rev/s stays at or under 12 (**D**). Each blade is a closed solid with its own outline; give one blade a small asymmetric cue (a tip stripe) so the direction reads. The tip path may be one thin dashed ring, a drawing convention, never a tinted disc.

| Rotor | Real | Hz (**C**, rpm/60) | Shown |
|---|---|---|---|
| Wright pushers, 2 blades | 340 rpm | 5.7 | real |
| Zeppelin, 4 blades | 675 rpm | 11.3 | 2 rev/s |
| C172, 2 blades | 2400 rpm | 40 | 3 rev/s |
| R44 main, 2 blades | 400 rpm | 6.7 | real; 1 rev/s in the hub close-up |
| R44 tail, 2 blades | about 2380 rpm, unverified | 39.7 | 3 rev/s |
| Phantom 3, 4 rotors × 2 | 5300 rpm | 88 | 3 rev/s |
| A320 fan | 5000 rpm (N1 100%) | 83 | 1 rev/s |

**Control surfaces** are separate meshes rotated about a hinge line, with a narrow paper gap at the hinge so the joint survives without a depth step. A test asserts each surface stays inside its cited range.

**Vapour.** Ghost meshes only, broken strokes along the flow, density falling downstream (the `vapour` material proposed in `research/machines.md`). Contrails come from water vapour condensing and freezing, start some distance behind the engine, and usually form above about 8,000 m; pressure drop also makes trails at wingtips and propeller and rotor tips ([Contrail](https://en.wikipedia.org/wiki/Contrail)). So: leave a clear gap behind a nozzle, and never draw a contrail on a parked, low or piston aircraft. Prop wash streaks are a drawing convention (**D**).

**Materials.** `metal`, `glass`, `rubber`, `vapour` as described in `research/machines.md` (take free numbers from 25; see `subjects-plan.md` on the collision). One new one is needed here: `fabric`, doped cloth over ribs: bare paper between ribs, a short shade stroke beside each rib, scalloped trailing edge.

**Geometry to add** (`creature-geom.js` has `loft`, `tube`, `blob`, `resample`, `frames`, `twoBone`, `shear`, `paint`, `vane`, `tension`, `append`): see Shared parts at the end. `loft` can rough out a wing as flat ellipses along the span, but the trailing edge comes out round, so write `foil()`.

**Contract.** `describe()` states the current state ("Flaps at 20 degrees, gear down"). One accent per plate. Highlight band: bare paper along the upper third of every metal fuselage, packed axial strokes at the belly (as on the Fairlie plate, `research/machines.md`).

## Subjects, ranked

### 1. `light-plane`

Kit `craft`. Cessna 172R/S.

Use: docs or landing hero; a preflight checklist whose items each move one surface.

Reference drawings: [172R handbook, Figure 1-1 three view](https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf) (PDF pages 10-11, opened and rendered); [UK CAA type certificate data sheet UK.TC.A.00061](https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660) and [EASA's 172 sheet](https://www.easa.europa.eu/en/downloads/7423/en).

| Dimension | Value | Tag |
|---|---|---|
| Span / length / height | 10.998 m / 8.20 m (handbook 27'-2" = 8.28) / 8'-11" = 2.72 m | **S** data sheet, handbook |
| Length : span | 0.75 | **C** 8.28/11.0 |
| Wing area / aspect ratio | 16.2 m² / 7.5 | **S** / **C** 11²/16.2 |
| Tail span / wheelbase | 11'-4" = 3.45 m / 65" = 1.65 m | **S** handbook |
| Propeller | 75" = 1.905 m, ground clearance 11¼" = 0.29 m | **S** handbook |
| Tyres | main 6.00×6, nose 5.00×5 | **S** data sheet |

#### Measured from Figure 1-1 (2026-12-28)

Method: PDF pages 10 and 11 rendered at their native raster resolution (299 and 332 dpi) and read in pixels, in the [172R handbook](https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf). Every number in this block is **E** from Figure 1-1 unless tagged otherwise.

| View | Scale | Check |
|---|---|---|
| Top | 7.086 mm/px from the 11'-4" tail span | wing tip to tip 10.96 m against 11.0 |
| Front | 7.08 mm/px from the 36'-1" span | propeller circle 1.91 × 1.92 m against 75", so the view is isotropic |
| Side | 4.80 mm/px from the 27'-2" line | wheelbase 1.646 m against 65"; blade tip to tip 1.895 m |

- **The side view is drawn about 6.8° nose-up** (door, baggage door, spine and blade line all agree). All side numbers below are after rotating it level about the propeller hub. Without that, heights near the tail are wrong by up to 0.8 m.
- **Take x from top or side, y from the side view, z from top or front. Do not take heights from the front view.** With the hub aligned, the front view puts the wing about 0.15 m lower, the fin top 0.23 m lower and the gear about 0.18 m shorter than the side view. The cowl agrees within 0.05 m.
- The 8'-11" line does not match the side view's own scale (it would give 5.39 mm/px), and the handbook height is for a different gear state. Don't scale from it. Top and side length agree at 8.02-8.03 m, 3% under the 8.28 m dimension line, which spans more than the inked aircraft. A 3% test should compare with the tables here, not with 8.28.
- Error: lines are about 4 px wide, so ±0.01 m side and ±0.015 m top and front. Where two views give the same length they agree within 0.02 m, except the front-view heights above. Window and door corners are ±0.03 m.

**Frame.** Metres. Origin at hub height, on the centreline, at the constant-chord leading edge. x forward, y up, z out from the centreline (both sides mirrored unless said). The propeller disc is at x = 1.605, so the hub is at (1.605, 0, 0).

**Ground line** (under the drawn tyres): y = -1.15 - 0.097x, which is 5.6° to the fuselage axis. Nose tyre bottom (0.78, -1.23), main (-0.84, -1.07). The line the figure itself draws is at 6.8°. In flight use neither.

Fuselage stations (`hw` = half-width):

| x | top y | bottom y | hw | Where |
|---|---|---|---|---|
| 1.93 | 0.00 | 0.00 | 0 | spinner tip |
| 1.55 | 0.13 | -0.14 | 0.135 | spinner base |
| 1.43 | 0.17 | -0.30 | 0.42 | cowl face |
| 1.25 | 0.23 | -0.49 | 0.45 | |
| 1.00 | 0.27 | -0.61 | 0.47 | |
| 0.62 | 0.32 | -0.64 | 0.52 | cowl to cabin seam |
| 0.24 | 0.58 | -0.65 | 0.54 | windscreen |
| 0.00 | 0.71 | -0.65 | 0.55 | top of windscreen, wing leading edge |
| -1.00 | 0.83 | -0.57 | 0.55 | cabin, roof is the wing root |
| -1.71 | 0.63 | -0.45 | 0.50 | top of rear window |
| -2.17 | 0.44 | -0.39 | 0.43 | |
| -2.88 | 0.44 | -0.30 | 0.33 | |
| -3.65 | 0.44 | -0.19 | 0.25 | |
| -4.42 | 0.43 | -0.04 | 0.17 | tailplane root |
| -5.16 | 0.40 | 0.08 | 0.08 | rudder hinge foot |

The roof at x -1.00 is inferred from the wing section (**C**). Section shape (**D**, read off the front view): cowl and cabin are near-square with flat sides and corner radius about 0.18 m (superellipse exponent about 4); from x -1.7 aft the ring is an oval taller than it is wide (exponent about 2.5). The front view gives cowl width 1.06 m and height 0.81 m.

Wing, per side. Dihedral 1.7° (front view; the side view's two tip and root sections give 1.55°). Incidence 1.4° at the root (**C**, leading edge 0.038 m above trailing edge over 1.61 m). Airfoil NACA 2412 at the root, "2412 mod" at the tip for the 172 Skyhawk since 1973 (**S** [UIUC airfoil list](https://m-selig.ae.illinois.edu/ads/aircraft.html)), so 12% thick: 0.19 m root, 0.135 m tip.

| Span station z | Leading edge x, y | Trailing edge x, y |
|---|---|---|
| 0.55 (fuselage side) | 0.00, 0.73 | -1.61, 0.69 |
| 2.55 (break) | 0.00, 0.79 | -1.61, 0.75 (y **C** from dihedral) |
| 5.28 (tip seam) | -0.13, 0.87 | -1.25, 0.84 (y **C**) |
| 5.49 (tip cap) | -0.45, 0.87 | -1.25, 0.84 |

- Flap: z 0.52 to 2.55, hinge x -1.28, chord 0.33 m, trailing edge x -1.61.
- Aileron: z 2.55 to 5.28; hinge x -1.35 inboard to -1.00 outboard (the drawn gap line, so it is skewed against the edge); trailing edge -1.61 to -1.25; chord 0.26 m throughout.
- Strut: lower end (-0.08, -0.51, z 0.53), upper end (-0.24, 0.67, z 2.45). Fairing chord 0.11 m, thickness 0.035 m. Angle to horizontal is 32° from these points (**C**); the front view alone reads 27°.

Tail. Points are (x, y):

- Dorsal fillet: starts (-2.49, 0.44), passes (-4.30, 0.74), meets the fin at (-4.65, 0.90).
- Fin leading edge: (-4.65, 0.90) to (-5.31, 1.67); cap top (-5.47, 1.81). Fin root sits on the spine at y 0.43. Beacon top (-5.54, 1.87).
- Rudder: hinge foot (-5.21, 0.37), hinge head (-5.82, 1.69); trailing edge top (-6.06, 1.69), bottom (-5.63, 0.23); horn balance cap forward to x -5.66 between y 1.69 and 1.80. Tail light (-5.75, 0.27).

Tailplane in plan, (x, z), at y 0.26 (front view agrees within 0.03), no dihedral drawn:

| Point | Root | Tip |
|---|---|---|
| Leading edge | -4.41, 0.15 | -4.69, 1.60, rounding to -4.84, 1.72 |
| Elevator hinge (straight) | -5.13 | -5.13 |
| Trailing edge | -5.64, 0.23 | -5.45, 1.62 |

Elevator horn balance: z 1.52 to 1.72, reaching forward to x -4.93. Inboard elevator edge slants from (hinge, z 0.06) to (-5.64, 0.23), leaving the rudder room. Trim tab on the **right** elevator only: z 0.34 to 1.19, hinge x -5.40 to -5.47, to the trailing edge.

Gear, propeller, cowl:

| Part | Measured |
|---|---|
| Main wheel | axle (-0.85, -0.85), z 1.27 (track 2.55); tyre 0.45 across side-on (0.35 in the front view), 0.165 wide |
| Main leg | from (-0.95, -0.47, z 0.53) to the axle |
| Main fairing | x -0.48 to -1.38, y -0.61 to -0.97, tail slightly raised |
| Nose wheel | axle (0.78, -1.05), tyre 0.37 |
| Nose strut | (0.69, -0.68) to (0.78, -0.86), with a torque link behind |
| Nose fairing | x 1.09 to 0.28, y -0.86 to -1.18 |
| Propeller | centre (1.605, 0), radius 0.952 (**S** 75"), two blades |
| Spinner | base x 1.55, radius 0.13, tip x 1.93 |
| Cowl inlets | a pair, z 0.15 to 0.36, y ±0.08, at x about 1.5 |
| Lower intake | z ±0.13, y -0.36 to -0.53, below the spinner |
| Exhaust | one pipe on the **right** side, z 0.28, y -0.40 to -0.55; x 0.35 is **D** (hidden in side view) |

Glazing and doors, side outlines as (x, y), rounded corners:

- Windscreen: (0.47, 0.33), (0.22, 0.58), (0.00, 0.71), (-0.16, 0.57), (-0.07, 0.23), (0.17, 0.24), (0.44, 0.36).
- Door window: (-0.29, 0.56), (-0.99, 0.56), (-1.01, 0.20), (-0.23, 0.20).
- Door: (-0.31, 0.60), (-1.04, 0.60), (-1.04, -0.33), (-0.96, -0.41), (-0.14, -0.46); its front edge runs behind the strut.
- Rear side window: (-1.09, 0.54), (-1.61, 0.53), (-1.77, 0.36), (-1.73, 0.26), (-1.09, 0.21).
- Rear window wrap: (-1.71, 0.63), (-2.17, 0.45), (-2.11, 0.39), (-1.95, 0.35).
- Baggage door (left side only is drawn): x -1.67 to -2.08, y 0.22 to -0.34.

#### Turning

- Standard rate is 3°/s, bank = arctan(V·ω/g) ([standard rate turn](https://en.wikipedia.org/wiki/Standard_rate_turn)). **C**: at 122 kn (62.8 m/s) bank 18.5°, radius 1199 m; at a 65 kn approach (handbook: 60-70 KIAS, flaps 30°; treated as true airspeed) bank 10.1°, radius 638 m. A full circle takes 120 s.
- Sequence, all **S** from the [FAA Airplane Flying Handbook, chapter 3](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/04_afh_ch3.pdf) (FAA-H-8083-3C, pages 3-11 to 3-16):
  1. Roll in: aileron and rudder together, same direction. The rising wing drags more and yaws the nose the wrong way; rudder cancels it. Add elevator back pressure.
  2. Hold: it is the horizontal part of lift that turns the airplane, not the rudder. Up to about 20° (shallow, so 18.5° counts) keep a little aileron into the bank, with rudder. From 20° to 45° neutralise both. Above 45° hold opposite aileron. Keep the back pressure.
  3. Roll out: aileron and rudder together toward the high wing, starting early by about half the bank angle (9° of heading for 18.5°). Relax the elevator, then neutralise.
- Roll rate: no measured figure found. The certification floor is 30° bank to 30° the other way in 5 s at take-off and 4 s on approach for airplanes of 6,000 lb or less (**S** [14 CFR 23.157, 2016](https://www.govinfo.gov/content/pkg/CFR-2016-title14-vol1/xml/CFR-2016-title14-vol1-sec23-157.xml)), at least 12-15°/s. The handbook advises small, slow inputs, so roll at 6°/s (**D**), about 3 s into the standard turn.
- Deflections in the turn (**D**, inside the data-sheet ranges): roll in with 6° up and 5° down aileron and 5° rudder; hold with 1° aileron, 2° rudder, 3° up elevator.

Parts in build order:
1. Fuselage: `loft` with elliptical rings, deep and near-square at the cabin, tapering to a thin tail cone.
2. High wing: `foil` panels on the cabin roof, two sections per side (straight, then tapered).
3. Fin (swept, with a dorsal fillet) and low tailplane: `foil`.
4. One streamlined strut per side (`tube`, flattened `rx`), three gear legs, wheels in teardrop fairings (`blob`).
5. Spinner (`blob`), two blades (`foil` with twist), cowl intakes.
6. Glazing: windscreen and two side windows per side; door line; corrugated ribs on control surfaces (the drawing shows them as close parallel lines).

Motion: idle is a 0.4 Hz bank of ±2° with the propeller turning (**D**). Hover or focus runs a control check, one surface at a time (**S** ranges, data sheet):

| Surface | Range |
|---|---|
| Ailerons | up 20°, down 15° |
| Elevator | up 28°, down 23° |
| Elevator tab | up 22°, down 19° |
| Rudder (parallel to waterline) | 16°10' each way |
| Flaps | take-off 0-10°, landing 0-30° |

The button lowers flaps 0, 10, 20, 30°. Rudder deflects with the yaw it commands; ailerons always oppose each other. Cruise is 122 kn = 62.8 m/s ([Cessna 172](https://en.wikipedia.org/wiki/Cessna_172)), 1.57 m of air per propeller revolution (**C**). If taxiing: wheel rad/s = v / (d/2).

Engraving: metal along the fuselage; rib lines on flaps and ailerons; glass with two diagonals; tyres black. Accent: the spinner. Still: three-quarter from front-left, flaps 20°, one blade near vertical.

Failure modes: low wing or missing strut (reads as a generic toy); propeller too small (it reaches near the wheel line in the front view); cabin windows as round portholes; wheels without fairings drawn as fat discs. Cure: build from the measured tables, strut to the lower fuselage.

### 2. `rigid-airship`

Kit `craft`. LZ 129.

Use: progress or storage gauge (16 gas cells fill aft to forward); a slow 404 hero; an architecture diagram in docs.

Reference drawings: David Fowler's [profile with frame and cell numbers](https://www.airships.net/wp-content/uploads/lz129-profile21.jpg) and [ring cross-sections](https://www.airships.net/wp-content/uploads/lz129-main-rings-1024x563.jpg), both viewed; they are copyrighted, so read proportions and draw our own. [Zeppelin patent US621195](https://patents.google.com/patent/US621195A/en) (thumbnails only seen).

| Dimension | Value | Tag |
|---|---|---|
| Length / diameter / fineness | 245 m / 41.2 m / 5.95 | **S** [statistics](https://www.airships.net/hindenburg/size-speed/) / **C** |
| Structure | 15 main rings, 36 longitudinals, axial corridor, triangular keel, cruciform tail, 16 gas cells numbered aft to forward | **S** [design page](https://www.airships.net/hindenburg/hindenburg-design-technology/) |
| Frame stations, m from near the stern | 2, 3.5, 20, 33.5, 47, 62, 77, 92, 107, 123.5, 140, 156.5, 173, 188, 203, 218, 233, 244.5, 247 | **S** read off the profile labels |
| Bay length | mostly 15 or 16.5 m, shorter at the ends | **C** differences of the above |
| Between main rings | lighter intermediate rings, diagonal shear wires in every panel | **S** profile labels |
| Engine cars | 4: two at ring 92, two at ring 140, rear pair mounted lower | **S** design page |
| Propeller | 4 blades, 19.7 ft = 6.0 m, 2:1 reduction gearing | **S** design page |
| Cruise | 1350 engine rpm, so 675 propeller rpm; 125 km/h | **S** / **C** / **S** |

#### Hull

The [David Fowler drawing set](https://voyagerglobal.us/wp-content/uploads/2021/08/Hindenburg-LZ-129-Detailed-Technical-Drawings-High-Resolution-by-David-Fowler.pdf) (31 sheets, copyrighted: read numbers, copy no linework) prints hull diameter by ring on its last sheet. This replaces any profile read by eye. **S** diameters, radius = half:

| Station | D m | Station | D m | Station | D m | Station | D m |
|---|---|---|---|---|---|---|---|
| 2 | 0 | 47 | 28.0 | 112.5 | 40.1 | 188 | 38.9 |
| 2.5 | 2.2 | 52 | 29.6 | 118 | 40.4 | 193 | 38.3 |
| 3.5 | 3.8 | 57 | 31.2 | 123.5 | 40.7 | 198 | 37.5 |
| 9 | 9.1 | 62 | 32.6 | 129 | 41.0 | 203 | 36.4 |
| 14.5 | 12.7 | 67 | 33.8 | 134.5 | 41.2 | 208 | 35.1 |
| 20 | 15.9 | 72 | 34.8 | 140 | 41.2 | 213 | 33.5 |
| 24.5 | 18.3 | 77 | 35.8 | 145.5 | 41.2 | 218 | 31.6 |
| 29 | 20.5 | 82 | 36.6 | 151 | 41.2 | 223 | 29.3 |
| 33.5 | 22.6 | 87 | 37.3 | 156.5 | 41.2 | 228 | 26.4 |
| 38 | 24.6 | 92 | 38.0 | 162 | 41.1 | 233 | 22.4 |
| 42.5 | 26.3 | 97 | 38.6 | 167.5 | 40.8 | 237 | 18.5 |
| | | 102 | 39.2 | 173 | 40.4 | 241 | 13.0 |
| | | 107 | 39.7 | 178 | 39.9 | 244.5 | 5.9 |
| | | | | 183 | 39.4 | 246.5 | 0.8 |
| | | | | | | 247 | 0 |

- Main rings: 20, 33.5, 47, 62, 77, 92, 107, 123.5, 140, 156.5, 173, 188, 203, 218, 233 (15). The rows between are intermediate rings.
- The ship runs from station 2 to 247, which is the 245 m. Station 0 is the point of a dashed construction cone aft of the hull; draw nothing there. Stern: a small rounded cap, radius 1.9 m by station 3.5. Nose: blunt ogive, radius 11.2 m still at station 233, closing to a small anchor cone at 247.
- Section: a 36-sided polygon with a vertex at top and at each side (front elevation, same set).
- My pixel reading of the separate [profile](https://www.airships.net/wp-content/uploads/lz129-profile21.jpg) agrees with the table within 0.5 m from station 20 to 233.

Coordinates below: station in metres as above, h above the hull axis, z out from the centreline. All **E** from the same set (exterior profile, front elevation, ring sections), about ±0.2 m on the hull and ±0.05 m on the car details.

#### Fins

Four fins in a plain cross; the horizontal pair has the same span as the vertical (front elevation tips at 21.8 m in all four directions), so reuse the upper outline for both sides (**D** for the side fins' outline).

| Upper fin point | Station, h |
|---|---|
| Leading edge meets hull | 52.0, 14.8 |
| Curve | 49.3, 17.4; 46.0, 19.5; 42.4, 20.9; 38.8, 21.6; 34.0, 21.8 |
| Top, straight | to 20.0, 21.8 |
| Rudder top corner, rounded | 17.3, 21.8; 16.1, 20.8 |
| Rudder trailing edge | to 13.8, 6.9 |
| Rudder root | 19.5, 8.3 |
| Hinge line | 20.0, 21.8 to 19.5, 8.3 |

Lower fin (as modified in 1936): leading edge 52.0, -14.8; 49.3, -17.9; 46.0, -19.8; 42.4, -21.0; 37.3, -21.6; 33.3, -21.5; bottom to 20.0, -20.4. Rudder 17.0, -20.2; 15.8, -19.1; 13.8, -6.8; hinge 20.0, -20.4 to 19.8, -7.7. A small landing wheel and an auxiliary control post sit under it at station 34 to 38.

Thickness: about 3.8-4.1 m at the root near station 40, 1.7 m at the hinge, 0.6 m at the tip, sharp at the trailing edge (side view lens and ring 33.5 section). Leave the fins blank.

Travel: there was no set limit; rudder angles of 15° and more, elevator swings from 15° up to 15° down and 18° up were observed, and the elevator indicator read to 20° (**S** [flight operations](https://www.airships.net/hindenburg/flight-operations-procedures/), [control car](https://www.airships.net/hindenburg/interiors/control-car-flight-instruments/)). Use ±20° as the hard stop.

#### Cars and windows

| Part | Value |
|---|---|
| Forward engine cars (ring 140) | propeller at station 138.9, nose 145.5; axis h -13.5, z ±20.1 |
| Aft engine cars (ring 92) | propeller at station 90.8, nose 97.3; axis h -17.6, z ±14.9 |
| Engine car body | 6.4 m long, 2.5 wide, 2.9 high; egg section, fullest about 2.8 m ahead of the propeller, tail tapering to the shaft; body centre 0.4-0.5 m above the propeller axis; blunt nose with two clamshell radiator doors |
| Mounts | three struts and wires to the hull; cars toed out 4° forward, 3° aft (**S** drawing note) |
| Propeller | 6.0 m, 4 blades, pusher, at the car's aft end (**S**) |
| Control car | station 198.6 to 210.4, 3.8 m wide, about 2.9 m deep; hull line h -18.2 at ring 203, car bottom -20.7, wheel bottom -22.1; boat-shaped plan, pointed aft, round front, sides flaring upward |
| Control car windows | one continuous framed band h -17.6 to -19.3 |
| Passenger windows (A deck) | a framed strip per side, station 173.2 to 187.8, h -15.0 to -16.0 at the aft end, -14.3 to -15.4 at the forward end, ten panes |
| Lower windows (B deck) | thinner strip, station 173.2 to 187.8, h -18.2 to -19.4 |

#### Gas cells

16 cells, numbered aft to forward, divided at the main rings (**S** profile labels). Volumes are **C**: the hull solid from the diameter table between each pair of rings, scaled so the total is 200,000 m³ ([Hindenburg-class airship](https://en.wikipedia.org/wiki/Hindenburg-class_airship), seen as a search result only; the raw solid is 218,000 m³). No per-cell table was found. Fins, corridor and cell sag are ignored, and cells 1 and 16 start and stop at 3.5 and 244.5 (**D**).

| Cell | Stations | m³ | Cell | Stations | m³ |
|---|---|---|---|---|---|
| 1 | 3.5-20 | 1,500 | 9 | 123.5-140 | 20,000 |
| 2 | 20-33.5 | 3,700 | 10 | 140-156.5 | 20,200 |
| 3 | 33.5-47 | 6,300 | 11 | 156.5-173 | 19,900 |
| 4 | 47-62 | 10,000 | 12 | 173-188 | 17,000 |
| 5 | 62-77 | 12,700 | 13 | 188-203 | 15,500 |
| 6 | 77-92 | 14,700 | 14 | 203-218 | 12,700 |
| 7 | 92-107 | 16,300 | 15 | 218-233 | 8,300 |
| 8 | 107-123.5 | 19,200 | 16 | 233-244.5 | 2,200 |

A gauge driven by "cells filled" therefore does not rise evenly: cell 1 is 0.7% of the gas and cell 10 is 10%. Either say "cells", or weight the fill by these volumes.

#### Trim and motion

- Cruise 1350 engine rpm, about 125 km/h (**S** [flight operations](https://www.airships.net/hindenburg/flight-operations-procedures/)); the drawing set says 120 km/h, and its sheets give both 625 and 675 propeller rpm. 2:1 gearing makes 675.
- Pitch (**S** same page): over 5° was thought uncomfortable, at 8° cups slid off tables; the elevatorman kept the ship level first and held height second. The most seen on one rough flight was about 5° nose-up.
- Trim (**S** same page): normally flown within half a degree of static equilibrium (the page's unit), never meant to exceed three heavy or two light. It got lighter as diesel burned and hydrogen was valved off to match, up to 1.5 million cu ft a crossing. Water ballast: seven 2,000 kg tanks and eight 500 kg bags (**S** control car page).
- Turns: rudder to 15° or more was used for sharp turns. No turn radius or rate found. **D**: 1°/s at full rudder (radius about 2 km at 125 km/h, **C**), pitch drift ±0.5°, and elevator countering it.

Parts in build order:
1. Envelope: `loft` of those stations with `segments: 36`, so flats between longitudinals catch light.
2. Fins: four `foil` slabs from station 13.8 to 52, rudders and elevators hinged at station 20.
3. Four engine cars (`blob`) on struts, each with a four-blade propeller; control car under the bow at ring 203.
4. Seams: meridian lines per longitudinal, ring lines at the stations; passenger windows as one short strip inside the hull outline.
5. Cutaway set: main rings (36-gon plus radial wires, as the ring drawing shows), intermediate rings, corridor, 16 cells as sagging `blob`-like lofts.

Motion: idle drift with ±0.5° pitch at 0.1 Hz and propellers at 2 rev/s (**D**). Hover: the near half of the outer cover fades to a ghost, showing rings, wires and cells; cells breathe a few percent (**D**). Progress mode: cells fill from 1 to 16, partial cell sags from the top. Control travel is under Fins above.

Engraving: fabric cover, strokes along the hull, one highlight band above the axis, seams as fine lines that bunch toward the limb; girders as thin ink, wires finer. Accent: the gas cell currently filling. Never draw period insignia on the fins; leave them plain. Still: three-quarter side with the cover opened over three bays.

Failure modes: a smooth cigar or blimp (no seams or facets); symmetrical ends; fins too big and party-balloon gondola under the middle; lines at even spacing turning to moire at thumbnail size. Cure: the diameter table, drop intermediate rings below 600 px width.

### 3. `wright-flyer`

Kit `craft`. The biplane of the set: every wire is a line, so it is native to engraving.

Use: "first release" or changelog hero; 404 ("lost in the dunes"); a history timeline.

Reference drawings: [Wright Flyer three view, Commons SVG](https://commons.wikimedia.org/wiki/File:Wright_Flyer_1903_3-view.svg) (viewed); [specification sheet](https://wright-brothers.org/Information_Desk/Help_with_Homework/Wright_Plans/Wright_Plans_images/1903_Wright_Flyer_Specifications_Isometric_11x17.pdf); [US821393, Flying-machine](https://patents.google.com/patent/US821393A/en) (wing warping; thumbnails only seen).

| Dimension | Value | Tag |
|---|---|---|
| Span / length / height | 12.29 m / 6.40 m / 2.46 m | **S** sheet |
| Chord / gap / camber | 1.98 m / 1.89 m / 1:20 | **S** sheet, [facts page](https://wright-brothers.org/Information_Desk/Just_the_Facts/Airplanes/Flyer_I.htm) |
| Incidence / anhedral | 3°25' / 0.25 m droop at tips | **S** sheet |
| Span : chord, gap : chord | 6.2, 0.95 | **C** |
| Elevator (front) / rudder (rear) area | 4.46 m² both / 1.86 m² both | **S** sheet |
| Right wing | 4" (0.10 m) longer than left | **S** [Wright Flyer](https://en.wikipedia.org/wiki/Wright_Flyer) |
| Propellers | 2, contra-rotating pushers, chain driven, 8 → 23 teeth, 340 rpm (other pages: 350; length 8 ft or 8.5 ft) | **S** sheet, facts, Wikipedia |
| Rigging wire | 15-gauge bicycle spoke wire | **S** facts page |
| Propeller diameter / centres | 2.55 m / ±1.6 m from centre | **E** three view |
| Canard planform | span 3.7 m, chord 0.8 m, about 2 m ahead of the wing | **E** |
| Rudders | twin, about 2.1 m tall | **E** |
| Wing ribs | about 40 across the span | **E** |

Parts in build order: two cambered `fabric` wings; upright struts, front and rear rows, three braced bays per side outboard of the centre (**E**); crossed wires in every bay; twin skids with the almond-shaped double elevator forward; tail booms and twin rudders; engine block right of centre and pilot lying prone left of it; two chains (one crossed) and sprockets; two two-blade propellers behind the wing.

Motion: idle: propellers at the real 340 rpm, turning opposite ways; a ±1° float (**D**). Chain links travel at sprocket speed. Hover or focus: wing warp, hip cradle slides, outer trailing edge twists one way up and the other down, and the rudders turn with it (**S** that warp and rudder are linked; twist ±5° is **D**). Elevator ±10° is **D**. Ground take-off variant: skids on a launch rail.

Engraving: fabric with rib strokes; struts as two lines; wires as single hairlines that must not take the outline pass (soft, like material 11); engine solid dark as in the reference. Accent: the warping trailing edge tips. Still: front three-quarter from above, wires all visible, warp applied.

Failure modes: thick wires turning to a cage; flat boards for wings; propellers in front; upright seated pilot. Cure: camber, scalloped edge, wire weight one step below struts.

Stagger variant (later): the Stearman PT-17 has staggered wings, N struts and a radial engine; span 9.80 m, length 7.54 m, height 2.95 m, wing area 27.7 m² (**S** [Model 75](https://en.wikipedia.org/wiki/Boeing-Stearman_Model_75)), [Navy three view](https://commons.wikimedia.org/wiki/File:Boeing_Stearman_N2S_Kaydet_drawings.PNG) (viewed). No stagger or dihedral figure found.

### 4. `airliner`

Kit `craft`. A320-200.

Use: deploy or release status (gear and flaps are the states: parked, take-off, climb, cruise); loading; travel dashboard hero.

Reference drawings: [Airbus A320 Aircraft Characteristics, May 2023](https://www.airbus.com/sites/default/files/2023-05/Airbus-techdata-AC-A320_0523.pdf), section 2-2-0 general arrangement and 2-3-0 flap and slat positions (PDF pages 41-44 and 53, rendered).

| Dimension | Value | Tag |
|---|---|---|
| Length / span (fence tips; sharklets) | 37.57 m / 34.10 m; 35.80 m | **S** drawing |
| Fuselage width / depth | 3.95 m / 4.14 m | **S** |
| Fineness | 9.5 | **C** 37.57/3.95 |
| Fin above fuselage crown / tail span | 5.87 m / 12.45 m | **S** |
| Nose to nose gear / wheelbase / main track | 5.07 / 12.64 / 7.59 m | **S** |
| Engine centreline from aircraft centreline | 5.75 m | **S** |
| Nose to engine inlet (CFM56) | 11.19 m | **S** |
| Main tyre / nose tyre | 1168 × 432 R20 (1.17 m) / 762 × 233.5 R15 (0.76 m) | **S** section 2-14 |
| Track : length, wheelbase : length, span : length | 0.20, 0.34, 0.91 | **C** |
| Sharklet height | 2.43 m | **S** |
| Sweep (quarter chord) / wing area | 25° / about 124 m² | **S** [A320 family](https://en.wikipedia.org/wiki/Airbus_A320_family) |
| Dihedral | about 5° | **D** (front view reads 3°) |
| Nacelle outer diameter | 2.0 m | **E** front view |
| Ground to fin tip | about 11.8 m | **E** side view |

Parts in build order: `loft` fuselage (blunt nose, constant section for the middle half, upswept tail cone); swept wings with a kinked trailing edge inboard (visible in plan); fin and tailplane; two nacelles hung forward of and below the wing on pylons, with open inlets and a spinner; flap-track canoes under the wing; gear (two wheels per leg) and doors; slats and flaps as separate strips; window row, cockpit panes, doors.

Flap and slat stops (**S**, from a [flight-simulator manual](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/pedestal/flaps/), not Airbus):

| Lever | 0 | 1 | 1+F | 2 | 3 | Full |
|---|---|---|---|---|---|---|
| Slats | 0° | 18° | 18° | 22° | 22° | 27° |
| Flaps | 0° | 0° | 10° | 15° | 20° | 40° |

Flaps move aft and down (Fowler motion along the track canoes), not just rotate; aft travel 0.6 m at Full is **D**.

Gear retraction: no primary timing or sequence document was found. Sequence (**D**, with door logic from search summaries only, so unverified): doors open 2 s, legs swing 6 s (nose forward, mains inboard), doors close 2 s, wheels braked to a stop as they lift. Extension reverses it. Ailerons ±25° and spoilers 0-40° are **D**.

Motion: idle cruise with gear up, fan spinner at 1 rev/s (caption: 5,000 rpm, [CFM56](https://en.wikipedia.org/wiki/CFM_International_CFM56)), two contrails starting about one fuselage diameter or more behind each nozzle (gap **D**). Hover or button: approach configuration, gear down, flaps Full. On the ground, wheel rad/s = v / 0.584.

Engraving: metal along the fuselage, along the span on wings; panel lines sparse; windows as small rounded rectangles with slight tone variation, not all identical. Accent: fin flash, no livery or logos. Still: slightly below side-front, gear down, flaps 1+F.

Failure modes: fuselage too short and fat (the emoji plane); engines as tubes glued under the wing; straight wing; windows too large; wheels oversized. Cure: fineness 9.5, pylons with nacelle ahead of the leading edge.

### 5. `sailplane`

Kit `craft`. Schleicher ASK 21.

Use: quiet empty state; a "coasting" or budget-burndown metaphor where altitude is remaining quota; scroll progress.

Reference drawings: [ASK 21 three view](https://commons.wikimedia.org/wiki/File:Schleicher_ASK_21_Three-view.svg) (viewed); [EASA type certificate data sheet](https://www.easa.europa.eu/nl/downloads/7234/en).

| Dimension | Value | Tag |
|---|---|---|
| Span / length / wing area | 17.0 m / 8.35 m / 17.95 m² | **S** data sheet |
| Height / aspect ratio | 1.55 m / 16.1 | **S** [ASK 21](https://en.wikipedia.org/wiki/Schleicher_ASK_21) / **C** 17²/17.95 |
| Length : span | 0.49 | **C** |
| Best glide / minimum sink | 34:1 at 90 km/h / 0.64 m/s at 67 km/h | **S** Wikipedia |
| Sink at best glide | 0.74 m/s | **C** 25/34 |
| Tail | T-tail; airbrakes on the upper wing surface; fixed gear | **S** data sheet |
| Root / tip chord | 1.47 / 0.5 m | **E** three view |
| Tailplane span / fuselage max depth | 3.0 m / 1.06 m | **E** |
| Dihedral | 3.5° | **E** front view |

Parts: a tadpole fuselage (`loft`: fat two-seat pod, thin boom); long wings with taper mostly on the leading edge outboard; T-tail; tandem canopy as two glass lofts; nose and main wheel in line, small tail wheel; airbrake blades in slots at mid-semispan.

Motion: idle wide bank ±8° over 12 s, wingtips flexing up 0.25 m (**D**). Hover: airbrakes rise 0.15 m from both wings together, nose lowers a few degrees (**D**). Real rate to show: 1 m lost for 34 m flown. No deflections in degrees were found (the data sheet refers to the maintenance manual): ailerons ±20°, elevator ±20°, rudder ±30° are **D**.

Engraving: gelcoat is smoother than metal: very few strokes, long, along the span; most of the wing stays paper. Accent: wingtip. No prop, no contrail, at most faint tip vortices. Still: banked 20° seen from above and behind, so the whole span reads.

Failure modes: wings shortened to fit the box (the most likely mistake; use a wide aspect box instead); wings that are thick planks; low tail. Cure: frame 2.2:1 and keep the true 16:1.

### 6. `helicopter`

Kit `craft`. Robinson R44.

Use: a hover or "standing by" status; docs hero for a control system (the hub close-up shows input becoming blade pitch).

Reference drawings: no dimensioned three view could be opened (maker's handbook URLs returned 404), so fuselage shape is the weakest of the set. Numbers: [EASA type certificate data sheet IM.R.121](https://www.easa.europa.eu/en/downloads/7929/en). Mechanism drawing: [US2368698, Young's Bell helicopter](https://patents.google.com/patent/US2368698A/en) (six sheets; sheet 1 viewed: two-blade rotor, pod and boom). Get a side view before building.

| Dimension | Value | Tag |
|---|---|---|
| Length / height | 11.66 m / 3.28 m | **S** data sheet |
| Main rotor | 2 blades, 10.06 m, free to teeter and cone, rigid in-plane | **S** |
| Tail rotor | 2 blades, 1.47 m, teetering | **S** |
| Rotor : length | 0.86 | **C** |
| Rotor rpm power-on / power-off | 396-408 / 360-432 | **S** |
| Main tip speed | 211 m/s at 400 rpm | **C** π·10.06·400/60 |
| Tail rotor rpm | about 2,380 | unverified: gear ratios seen only in a search summary |
| Collective | 12.5° total travel | **S** |
| Cyclic | fore and aft 13.5-14.25°, left 7.5-8.5°, right 6-7° | **S** |
| Tail pitch | right pedal 15.5-16.5°, left 18.5-19° | **S** |
| Blade chord / cabin length | 0.25 m / 40% of fuselage | **D** |
| Coning / teeter flap | 3° / ±4° | **D** |

How it moves ([Helicopter rotor](https://en.wikipedia.org/wiki/Helicopter_rotor)): a swashplate of a fixed and a rotating ring rises for collective (both blades pitch together) and tilts for cyclic (pitch varies once per turn); pitch links carry it to the blade roots; teetering blades flap as a seesaw. Coning is the balance of lift against centrifugal force, deeper with weight or low rpm ([Coning](https://en.wikipedia.org/wiki/Coning_(aerodynamics))).

Parts: glazed egg-shaped cabin (`loft`); tall mast fairing (the R44's signature); thin tapered tail boom; tail fins and guard; two skids on bowed cross tubes (`tube`); main rotor with hub, swashplate, two pitch links; two-blade tail rotor on one side of the boom; engine cowl.

Motion: idle hover, rotor at real 400 rpm with blades coned, body bobbing 0.05 m at 0.3 Hz (**D**). Hover: camera to the hub, rotor slows to 1 rev/s (caption), swashplate tilts, each blade's pitch = collective + cyclic·sin(azimuth), disc tilts toward the stick. Flap response lags the pitch input by a quarter turn (textbook gyroscopic behaviour, not sourced here; verify before asserting in a test). Ground variant: run-up with droop flattening to cone.

Engraving: metal on boom and cowl; glass large, two diagonals and frames, seats faintly visible; blades solid with a pale tip. Accent: tail rotor guard or a beacon. Vapour: a sparse downwash ring under the craft (**D**). Still: three-quarter, one blade forward-left, one back, coned.

Failure modes: four thick paddle blades; a flat rigid cross; tail rotor as a fan disc; skids as two sticks with no cross tubes; dome cockpit of a cartoon. Cure: two thin blades, visible cone, mechanism at the hub.

### 7. `quadcopter`

Kit `craft`. DJI Phantom 3 class, drawn without branding.

Use: loading spinner with a job (hover while working, tilt toward completion); upload status; empty state.

Reference drawings: none dimensioned. [NASA wind tunnel and hover report](https://rotorcraft.arc.nasa.gov/Publications/files/72-2016-374.pdf) (photographs, size table and rpm); [DJI specifications](https://www.dji.com/phantom-3-adv).

| Dimension | Value | Tag |
|---|---|---|
| Motor diagonal (props excluded) | 350 mm | **S** DJI |
| Rotor-to-rotor length × width (motor spacing, not body size) / rotor diameter | 9.8 × 9.9 in = 249 × 251 mm / 9.4 in = 239 mm | **S** NASA, Table 1 |
| Weight | 1280 g | **S** DJI |
| Overall with props | about 589 mm | **C** 350 + 239 |
| Hover | 5,300 rpm per rotor at 2.8 lb thrust; tested 4,300-6,500 | **S** NASA |
| Tip speed | 66 m/s | **C** |
| Shell height / skid height | 70 mm / 110 mm | **D** |

Parts: low rounded shell (`blob`/`loft`), four arms moulded into it (`loft`, fat at the root), motor cans, four two-blade props, two skid loops (`tube`), camera on a gimbal below.

Motion: idle hover with 1-2° wander, gimbal holding the camera level (**D**). Hover action: translate by tilting: the two rear motors speed up, nose dips 10°, moves, levels, brakes (NASA tested differential rpm; tilt and timing **D**). Adjacent rotors turn opposite ways (standard practice, not sourced here). Shown at 3 rev/s, the faster pair visibly faster at 3.6.

Engraving: moulded plastic: few curved strokes following the shell; motors as turned metal; props crisp; skids ink. Accent: one front arm band (orientation light). No downwash rings on every rotor; one faint set at most (**D**). Still: tilted 8°, props at different angles.

Failure modes: flat X with four discs (an app icon); props not overlapping the real footprint; all four blades at the same angle. Cure: per-rotor phase, gimbal and arm roots modelled.

A tiltrotor is left out: it repeats rotor and wing work, and no source was opened for its conversion schedule.

## Shared parts

| Part | Used here | Also needed by |
|---|---|---|
| `foil(mesh, stations)`: aerofoil along a span with chord, sweep, dihedral, twist, camber | every wing, fin, blade | sails, keels, hydrofoils, spacecraft fins |
| Hinged control surface (rotate a strip about a line, with a gap) | 1, 2, 4, 5 | ship rudders, bascule bridges |
| `rotor(n, radius, rpm)` with displayable-rate rule and phase cue | 1, 2, 3, 6, 7 | ship screws, windmills, fans |
| Lofted hull from station list | 2, all fuselages | ships, submarines (`subjects-water`) |
| Ring-and-longitudinal cage, radial wires | 2 | space stations, domes, wheels |
| Strut and hairline wire | 1, 3, 6, 7 | rigging, suspension and truss bridges |
| Wheel and tyre, oleo leg | 1, 4, 5 | road and rail kits (use theirs) |
| Retraction linkage (`twoBone` plus doors) | 4 | landers, drawbridge |
| Glazing panel with frame | all | cars, trains, boats |
| Vapour trail, plume, ring | 2, 4, 6, 7 | wakes, steam, rocket exhaust |
| Chain and sprocket | 3 | bicycle, motorcycle |

## Pages opened

Opened and used:

- https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf
- https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660
- https://www.easa.europa.eu/en/downloads/7423/en
- https://en.wikipedia.org/wiki/Cessna_172
- https://www.airbus.com/sites/default/files/2023-05/Airbus-techdata-AC-A320_0523.pdf
- https://en.wikipedia.org/wiki/Airbus_A320_family
- https://en.wikipedia.org/wiki/CFM_International_CFM56
- https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/pedestal/flaps/
- https://www.easa.europa.eu/en/downloads/7929/en
- https://en.wikipedia.org/wiki/Robinson_R44
- https://en.wikipedia.org/wiki/Helicopter_rotor (first 100,000 characters)
- https://en.wikipedia.org/wiki/Coning_(aerodynamics)
- https://patents.google.com/patent/US2368698A/en
- https://www.easa.europa.eu/nl/downloads/7234/en
- https://en.wikipedia.org/wiki/Schleicher_ASK_21
- https://commons.wikimedia.org/wiki/File:Schleicher_ASK_21_Three-view.svg
- https://www.airships.net/hindenburg/size-speed/
- https://www.airships.net/hindenburg/hindenburg-design-technology/
- https://www.airships.net/wp-content/uploads/lz129-profile21.jpg
- https://www.airships.net/wp-content/uploads/lz129-main-rings-1024x563.jpg
- https://patents.google.com/patent/US621195A/en
- https://wright-brothers.org/Information_Desk/Help_with_Homework/Wright_Plans/Wright_Plans_images/1903_Wright_Flyer_Specifications_Isometric_11x17.pdf
- https://wright-brothers.org/Information_Desk/Just_the_Facts/Airplanes/Flyer_I.htm
- https://en.wikipedia.org/wiki/Wright_Flyer
- https://commons.wikimedia.org/wiki/File:Wright_Flyer_1903_3-view.svg
- https://patents.google.com/patent/US821393A/en
- https://en.wikipedia.org/wiki/Boeing-Stearman_Model_75
- https://commons.wikimedia.org/wiki/File:Boeing_Stearman_N2S_Kaydet_drawings.PNG
- https://rotorcraft.arc.nasa.gov/Publications/files/72-2016-374.pdf
- https://www.dji.com/phantom-3-adv
- https://en.wikipedia.org/wiki/Contrail

Opened, not used: https://en.wikipedia.org/wiki/LZ_129_Hindenburg, https://www.robinsonheli.com/helicopters/r44-i (no dimensions), https://www.easa.europa.eu/en/downloads/16507/en (A320 data sheet, no surface angles found), Commons media searches.

Failed:

- 404: aircraft.airbus.com AC_A320 0624 and 1223; robinsonheli.com and shop.robinsonheli.com handbook PDFs (r44_poh_full_book, r44_poh_1, r44_poh_7, r44_poh_jan2024, r44ii_poh_1 twice, UMpresentationJan2018); boeing.com 737NG_REV_C (boeingdotcom path).
- 403: members.gliding.co.uk ASK21.pdf; FAA Helicopter Flying Handbook chapter 5; airinsight.com E37NE (CFM56 data sheet).
- Too large to fetch: boeing.com v2 737NG_REV_C.pdf.

Added 2026-12-28 for `light-plane` and `rigid-airship`:

- https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/04_afh_ch3.pdf (403 to the fetch tool; read in Chrome)
- https://www.govinfo.gov/content/pkg/CFR-2016-title14-vol1/xml/CFR-2016-title14-vol1-sec23-157.xml
- https://en.wikipedia.org/wiki/Standard_rate_turn
- https://m-selig.ae.illinois.edu/ads/aircraft.html
- https://www.airships.net/hindenburg/flight-operations-procedures/
- https://www.airships.net/hindenburg/interiors/control-car-flight-instruments/
- https://voyagerglobal.us/wp-content/uploads/2021/08/Hindenburg-LZ-129-Detailed-Technical-Drawings-High-Resolution-by-David-Fowler.pdf (a third-party copy of a copyrighted set)
- Re-opened and measured: the 172R handbook, the LZ 129 profile, ring sections and design page.
- Failed: faasafety.gov copies of Airplane Flying Handbook chapter 3 (two, too large to fetch).

Gaps: no primary source for airliner gear timing, airliner or glider aileron travel, any coning or flapping angle, airship turn radius or per-cell gas volume, a measured light-plane roll rate, biplane stagger, or a helicopter side view.

Injection attempts: none seen.
