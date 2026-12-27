# Subjects: shared parts, materials and build order

Written 2026-12-27. Question: across the seven territory files (`subjects-buildings`, `-bridges`, `-rail`, `-road`, `-water`, `-air`, `-space`), which parts and materials recur, and what has to exist in the runtime before any one subject is built?

Every territory found the same gap: `creature-geom.js` builds soft organic shapes. `loft` makes elliptical rings and averages normals around them, so it cannot make a box, a crease or a flat panel. Hard subjects need one new geometry file and a handful of materials, written once, before the first vehicle.

## One new file: `skills/creatures/assets/machine-geom.js`

It lives beside the runtime, not in a kit, so `structures`, `vehicles` and `craft` all load it the way they load `creature-geom.js`, and no kit depends on another kit's `assets/`. It holds geometry and pure motion maths, tested in node. Helpers, ranked by how many subjects need them:

| Helper | What it makes | Needed by | Notes |
|---|---|---|---|
| `prism(mesh, outline, depth)` / `box` | flat-shaded extrusion with duplicated vertices at creases | nearly every hard subject: car bodies, rail cars, deckhouses, containers, lander stages, buildings | rail, road, water, space and buildings all asked for it; machines.md too |
| `lathe(mesh, profile, {creases})` | turned solid with sharp rims where asked | wheels, tank heads, domes, nozzles, sheaves, lighthouse, pads | `loft` up a straight path is a soft lathe; this adds creases |
| `sweep(mesh, section, path)` | any closed section along a path, incl. rounded rectangle and superellipse | fuselages, rail car bodies, bus, barrel vaults | rail and road asked for a rounded-rectangle `loft` option |
| `hull(mesh, stations)` | rings from a table of half-breadths per waterline | every ship, flying boats, airship | water file; template is the Hercules HAER offsets table |
| `foil(mesh, stations)` | aerofoil along a span: chord, sweep, dihedral, twist | wings, fins, rotor blades, sails, keels, grid fins | air file |
| `wheel(mesh, {d, tyre, pattern})` + `wheelAngle(distance, d)` | tyre, rim, spokes/disc, end cap with one asymmetric mark | road, rail, aircraft gear, rovers, bridges at plate scale | one angle from distance travelled, so ground and wheel never disagree |
| `rotor(mesh, {n, r})` + `displayRate(rps, n)` | blades or spokes, with the displayable-rate rule | propellers, helicopter rotors, ship screws, windmill sails, fans, wheels | see "Rates" below |
| `truss(mesh, chords, pattern)` | chords plus alternating diagonals/verticals | crane jib, bridges, lander legs, station truss, ladder truck, airship rings | bridges also need a joint-method force solver; that is SVG, below |
| `hinge(mesh, from, axis, angle)` | rotates a strip about a line, with a gap | control surfaces, rudders, doors, bascule leaves, hatches, arrays | air, water, space, bridges |
| `cable(a, b, sag)` | catenary or straight tension line as an ink line | rigging, stays, hangers, contact wire, tow line, ladder cables | bridges' "tension pair" drawing rule applies |
| `row(n, jitter, seed)` | positions with seeded uneven spacing | rivets, windows, louvres, ribs, teeth, sleepers | models.md: never even spacing |
| `cylinder2pin(a, b, stroke)` | hydraulic cylinder between two pins, stroke-limited | excavator, ladder, landing gear, robot arm | road file; `twoBone` already solves the linkage |

Existing helpers that already fit: `twoBone` (linkages, gear retraction), `tension` (membranes: parachutes, sunshields, sails), `ghosts` (steam, smoke, plume, wake, dust), `append` (static mesh built once, moving parts added per frame), `paint` (two-tone liveries).

### Rates, shared by every turning part

One function, one test file, used by every piece:

- Wheel or rotor angle comes from distance or time, never a separate clock: `angle += v·dt / r`.
- A pattern of `n` identical parts aliases near `n × rev/s ≈ 30` at 60 fps (machines.md, computed). Keep the drawn pattern at `n × rev/s ≤ 12` (rail file's design margin). Above that, turn the pattern at the displayable rate while the ground, rods and caption keep the true rate.
- Every piece's caption states both rates when they differ (models.md).

Rail wheels are solid discs: the visible turning cue is the end cap (rail file). Helicopter rotors (R44 main about 400 rpm, sourced in the air file) and propellers are the extreme case: crisp blades at the displayable rate, never a blurred disc.

## Materials, 25 to 39

`creature-base.js` uses 0 to 24 and reserves 25 to 39 (its header comment). machines.md proposed 24 to 28 for hard surfaces before the turtle took 24, so its numbers shift. Assigned in the order the first exemplars need them; a number becomes permanent only when a shipped piece uses it:

| No. | Name | Drawing rule | First user |
|---|---|---|---|
| 25 | metal | strokes along the panel or axis; denser toward cylinder edges; a bare highlight band | every exemplar |
| 26 | glass | left as paper, two or three diagonal strokes, a firm frame | subway car |
| 27 | rubber | black in every theme through material 18's painted path, one crown highlight | subway car |
| 28 | vapour | ghost strokes along the flow, density falling with distance | lander (plume, dust) |
| 29 | foil | short straight strokes in irregular facets, one tone per facet, hard jumps | lander |
| 30 | water | horizontal broken strokes, opening toward the viewer, denser under a hull | first ship |
| 31 | masonry | coursed: strokes along the bed joints, joints left pale, quoins varied | first stone building or viaduct |
| 32 | timber | strokes along the grain, boards or shingles with uneven ends | windmill, stave church, schooner deck |
| 33 | cells | ruled grid of slightly unequal columns over dark, one diagonal bare glint | satellite, station |
| 34 | tile | small offset squares, a few paler replacements | orbiter, pagoda roof |
| 35 | chrome | two tones with a hard horizon under a bare band, few strokes | first road vehicle |

36 to 39 stay free. Membranes reuse 16 (`tension()`), and painted liveries reuse 18.

## SVG side: `structures`

Seven of the eight bridges and two of the buildings read best in elevation or section as SVG, next to `skills/structures/assets/facade.js` (bridges and buildings files). Two shared modules belong in `structures/assets/`:

- `truss.js`: generate Pratt, Warren, Parker and K panels, and solve member forces by the method of joints (the bridges researcher has a working solver to port as a test oracle; the code is not in the repo). Members draw as tension pairs, compression solids and dashed zero members, never by hue.
- A second facade grammar for non-classical fronts (gothic west front, slab block), reusing `split`, `hatch` and `random` from `facade.js`.

## Build order

1. Runtime first, one builder (models.md: one builder at a time edits `creature-base.js`): add materials 25 to 29, write `machine-geom.js` with `prism`, `lathe`, `sweep`, `wheel`, `rotor`/`displayRate`, `truss`, `row`, plus its node tests. Re-render every creature's golden before and after; they must not change.
2. Exemplars in parallel, new files only:
   - `vehicles`: `subway-car` (NYCT R160, rail file rank 1; dimensioned agency sheet, doors cycle on hover). Exercises prism, wheel, bogie, row, glass, rubber.
   - `craft`: `lunar-lander` (Apollo LM, space file rank 1; NASA diagrams, landing timed from the Apollo 11 timeline). Exercises prism, lathe, truss, foil, vapour.
3. Cold-builder trial: `diesel-switcher` (rail file rank 2), built by a fresh agent from its section and the `vehicles` `SKILL.md` only.
4. Later, in rank order per territory file: `lighthouse`, `windmill`, `lift-span`, `stone-viaduct`, `excavator`, `semi-truck`, `schooner`, `light-plane`, `booster-landing`.

## Where the research is thin

Collected from the seven reports, so a builder knows which numbers are design values:

- No dimensioned drawing: Tower Bridge, Sydney Harbour Bridge, Hoover Dam, Palm House, the cathedral front, the slab block, the Falcon 9 booster, the ISS truss, JWST, the R44 fuselage, the Vectron, a modern freight car, the Gato-class submarine.
- No primary source for: subway door timings, pantograph raise time, airliner gear timing, coning and flapping angles, excavator cycle time, vehicle pitch and roll per g, heel angle, tug shaft rpm, vertical-lift bridge lift time.
- Sources disagree: Tower Bridge bascule weight and maximum angle (both given); the GP38-2's truck centres (EMD's drawing used); Saturn V liftoff acceleration (machines.md).
