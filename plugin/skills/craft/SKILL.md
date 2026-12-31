---
name: craft
description: Water, air and space craft drawn as engraved plates, live in WebGL2 and coloured only from theme tokens, as dependency-free custom elements (a lumber schooner, a fleet submarine, a light plane, a Zeppelin and the Apollo lunar module), plus an SVG freighter whose load line mark shows one amount against several named limits, with the method for building the next one (ships, submarines, planes, helicopters, airships, rockets, capsules, stations). Use when a release or launch page, mission or science page, empty state or 404 should have a real craft as its subject, when storage, depth, progress or usage against limits that change by season or plan should read off one large drawing, or when a new ship, aircraft or spacecraft model is wanted. Not for road or rail (the vehicles kit), small progress bars, game sprites or icons.
---

# atelier craft

Craft that move through water, air or vacuum, as engraved plates: true proportions, control as the real thing does it, and the medium shown as strokes.

| Element | What it does | Action on hover, focus or click | Files |
| --- | --- | --- | --- |
| `<lunar-lander>` | the Apollo lunar module holds a hover, trimming with thruster puffs | lands: the Apollo 11 powered descent, 25 times fast | `pieces/lunar-lander/` |
| `<lumber-schooner>` | the schooner C.A. Thayer (1895) under sail; `progress` 0 to 1 sets her six sails in turn | a gust heels her and she recovers | `pieces/schooner/` |
| `<fleet-submarine>` | a Balao-class boat in a section of the sea with a depth scale; `depth` 0 to 120 m dives her | dives and comes back | `pieces/submarine/` |
| `<light-plane>` | a Cessna 172R flown by its control surfaces; `flaps` 0 to 30 degrees; drag to turn it | flies a standard-rate turn | `pieces/light-plane/` |
| `<rigid-airship>` | the Zeppelin LZ 129 cut open; `filled` 0 to 16 gas cells works as a storage gauge; drag to turn it | the rudders go over and the ship answers slowly | `pieces/rigid-airship/` |
| `<load-line>` | a freighter floats as deep as `value`; the load line mark shows `limits`, and `now` names the one in force. SVG, no runtime | none: the water moves when the value does | `pieces/load-line/` |

## Install

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

`load-line` needs only its own script and stylesheet and the tokens. For the others:

1. Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and the piece's script from `${CLAUDE_SKILL_DIR}/pieces/<piece>/`. All but the lunar lander also need `vehicle-geom.js`, and the plane and airship `turntable.js`, from the same assets folder.
2. Load them as classic scripts in this order: `atelier.js`, `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js` if needed, `creature-base.js`, `turntable.js` if needed, then the piece.
3. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or define on your root the ones the runtime reads: `--ink --ink-2 --surface --accent --line-strong --focus --font-body --text-s --text-xs --space-1 --space-2 --space-3 --border-w --radius-control --corner-shape-control --dur-3`.
4. Give the element a width; its height follows from the view. Needs WebGL2.

## Building a new subject

A subject is one classic script that extends the engraving runtime the creatures use. Don't fork the renderer. Read `machine-geom.js` in `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/` (short), the header comment of `creature-base.js`, and the worked example `${CLAUDE_SKILL_DIR}/pieces/lunar-lander/` (script, test, demo); `${CLAUDE_PLUGIN_ROOT}/skills/vehicles/pieces/subway-car/` shows glass, doors and rolling wheels, `pieces/schooner/` a lofted hull and the sea, and `pieces/light-plane/` wings and turning, before writing.

### 1. Numbers first

Find a dimensioned drawing or data sheet and open it. Every proportion, joint range, wheel size and timing comes from a cited source or is labelled a design value; a number read off a drawing is "estimated from <drawing>", not "measured". Put the URLs in the README's `## Source` and in the test names. Nothing gets made smaller or cuter.

### 2. The file

```js
(function () {
  const C = (globalThis.atelierCreature ??= {});
  // pure geometry and motion here: build parts, advance(state, dt_s, held), describe(state)
  C.mySubject = { /* what the node test needs */ };
  if (!C.AtelierCreature) return; // node stops here
  class MySubject extends C.AtelierCreature {
    get animal() { return 'Name'; }
    get action() { return 'Button label'; }
    get view() { return { yaw: 28, pitch: 9, at: [0, 2, 0], span: [20, 6], radius: 10 }; } // degrees, degrees, centre, world width and height, ground size; ground: false drops the floor at y = 0
    reset() { }             // starting state
    pose() { }              // the reduced-motion still
    step(dt_s, held) { }    // held: hovered, focused, or just after the button
    build(mesh) { }         // append this frame; may return { ghosts: [mesh], scroll } (ghosts are half tone, no outline)
    describe() { return ''; } // one line: what it is doing now
  }
  C.AtelierCreature.define('my-subject', MySubject);
})();
```

Don't set the creatures' `helmet` attribute: it needs head marks that a machine doesn't have.

### 3. Geometry (`machine-geom.js`, on `atelierCreature`)

Metres, y up. A mesh is `C.createMesh()`; a vertex is `x y z, nx ny nz, u v w, material`. `C.append(to, from)` joins meshes, so build what never moves once and cache it.

| Call | Makes |
| --- | --- |
| `prism(mesh, outline, depth, { at, axis = 'z', material = METAL, smooth_deg = 30 })` | a polygon `[[a, b], ...]` extruded `depth`, centred on `at`, creases sharp. Outline to `[x, y, z]`: axis z `(a, b, depth)`, y `(a, depth, b)`, x `(depth, b, a)` |
| `box(mesh, { at, size: [x, y, z], material })` | a box |
| `lathe(mesh, [[radius, height, hard?], ...], { at, axis = 'y', segments = 24, material })` | a turned solid. An outer wall runs upward, a top face inward; `hard` keeps a sharp rim |
| `bar(mesh, p, q, r, material)` | a square strut, `r` half its thickness: rods, rails and ruled ink lines |
| `truss(mesh, chordA, chordB, { panels, pattern = 'pratt' or 'warren', r, material })` | two chords `[from, to]` and the web; returns the members |
| `row(n, { jitter = 0.35, seed = 1 })` | `n` uneven places in 0..1, for rivets, ribs, windows, sleepers |
| `wheel(mesh, { at, d, width, angle, tyre = 0, flange = 0, face = 1, segments, material })` | a wheel in the x-y plane with a three-bolt cap and one dark bar; `tyre` is rubber depth, 0 for steel |
| `wheelAngle(distance_m, d_m)` | radians turned: `2 * distance / d` |
| `displayRate(rps, n, { limit = 12 })` | the rev/s to draw `n` identical parts at |

`creature-geom.js` adds `loft` and `paint` for round struts and repainting a range of vertices.

`vehicle-geom.js` (load it after `machine-geom.js`) adds what several of these share: `turn` (a part about a line), `spar`, `loftHull` (a hull from stations), `foil` and `flap` (wings and control surfaces), `ramLength`, `ramAngle` and `ram` (hydraulic cylinders that set a joint), `line` (ropes and wires, with sag), `propeller`, and `sea` (waves and a wake). Its comments give the arguments.

To let people turn the model round, load `turntable.js` after `creature-base.js` and define the element with `C.turntable(MySubject, { sides, reset })`. It adds the drag, a "Turn" slider and a reset button; the piece keeps its own framing at every angle and names the side in `describe()`. Its header has the details.

### 4. Materials

`C.METAL` 25 (strokes along u, dark toward a cylinder's edge), `C.GLASS` 26 (paper with three slanting strokes; `w` is the pane's half width, which sizes the strokes; a line is ruled where it meets its surround, add a gasket of `bar`s for a heavier frame), `C.RUBBER` 27 (black in every theme), `C.VAPOUR` 28 (broken strokes along u, fading as `w` goes 0 to 1; ghosts only), `C.FOIL` 29 (irregular facets). Also 8 dark and 9 pale in every theme, 11 ink line, 4 and 5 accent. A number never changes meaning; the header of `creature-base.js` lists those in use. A new material is a change to the shared runtime, after which every creature has to be re-rendered and compared.

### 5. Vapour and rates

A craft moves through something, shown as ghosts: exhaust, dust, wake, contrail. Return them in `build`'s `ghosts`. A sheet is a strip of quads in material 28, `u` metres along the flow less `clock x speed` (so it streams), `v` metres across, `w` 0 at the source to 1 where it has gone:

```js
function sheet(mesh, rows, normal) { // rows: [left, right, u, far]
  const base = mesh.v.length / 10;
  for (const [a, b, u, far] of rows) mesh.v.push(...a, ...normal, u, 0, far, C.VAPOUR, ...b, ...normal, u, Math.hypot(...C.v.sub(b, a)), far, C.VAPOUR);
  for (let i = 0; i < rows.length - 1; i++) { const a = base + 2 * i; mesh.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
}
```

Several narrow sheets with gaps read as a plume; one solid cone reads as a flame or a skirt. Behave as the medium does: in vacuum the exhaust spreads at once and dust flies flat and stops when the engine does. Ghosts count toward the framing.

Propellers and rotors: keep `n x rev/s` of the drawn pattern at 12 or less with `displayRate`, crisp blades and no blur disc, and give both rates in the caption when they differ. A compressed timeline says by how much.

### 6. Before it is done

- Silhouette first; mass where the real thing carries it. No stick legs or struts where the real one is deep or trussed.
- Vary repeated parts (`row`, unequal widths). Even spacing reads as a zipper.
- Paired windows and a hatch make a face. Keep their true size and angle, and judge it at the size shown.
- The accent marks one thing.
- Colours come only from tokens, through the materials.
- The frame holds the subject through the whole cycle and it fills the box. Test it by projecting every vertex through `view`, as both pieces' tests do.
- Reduced motion shows `pose()`, a still chosen to say what the thing does, not a frozen first frame.
- `describe()` is the text twin.
- At 1440 in GPU Chrome, script averages at most 4 ms a frame, and the whole frame (script plus a canvas flush through a 1x1 side canvas) is at most 9 ms at p95; report both. Software WebGL is several times slower.
- Tests first, in node: dimensions against the sources, rates, the state machine, framing, finite and bounded mesh.
- Demo: two realistic uses (a hero and a 404 or empty state), sample data labelled. Look at it in three themes, light and dark, at rest and mid-action, and watch it move.

### Failures already seen here

| Failure | Cure |
| --- | --- |
| Wheels read as concentric targets | few rings: a solid dark face, one pale tread, an end cap with an asymmetric mark, and the frame or body overlapping the wheel as it does in life |
| A turned disc strokes itself like a starburst | use a flat rounded `prism` for round faces and badges |
| Foil reads as camouflage | small facets (scale u and v up), foil only where it really is, bare metal plates and posts to sit against |
| Two windows read as eyes | their true shape and size, on canted faces, framed and set back, with the asymmetry around them kept |
| Doors as black slabs | the lit inside is mostly bare paper with a few ruled strokes |
| Glass strokes look stamped | panes of unequal width, strokes shifted pane by pane |

## Taste rules

- One craft per view, as the subject, on calm ground. Never behind text.
- The page should be about the voyage or the machine.
- The accent is one light or marking.
- The drawing needs size: under about 480 px wide the detail closes up.
- Say in the README what is sampled, sped up or invented.
