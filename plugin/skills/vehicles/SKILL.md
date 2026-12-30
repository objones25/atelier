---
name: vehicles
description: Road, rail and building-site vehicles drawn as engraved plates, live in WebGL2 and coloured only from theme tokens, as dependency-free custom elements (a New York R160 subway car, a diesel switcher, a crawler excavator and an aerial ladder fire truck), with the method for building the next one (cars, trucks, buses, locomotives, trams). Use when a transit status page, a rollout, job or incident with progress, a boarding or loading state, 404 or hero should have a real vehicle as its subject, or when a new road or rail model is wanted. Not for ships, aircraft or spacecraft (the craft kit), maps, route diagrams or icons.
---

# atelier vehicles

Road, rail and building-site vehicles as engraved plates: true proportions, a wheel that rolls exactly as far as the ground passes, and one behaviour on hover.

| Element | What it does | Action on hover, focus or click | Files |
| --- | --- | --- | --- |
| `<subway-car>` | a New York R160 A car runs over its track (`kmh` attribute, 0 to 88.5) | brakes into a station, cycles its doors and leaves | `pieces/subway-car/` |
| `<diesel-switcher>` | an EMD GP38-2 road switcher idles, fans turning (`kmh` to run it) | opens the near hood on the V16 and generator | `pieces/diesel-switcher/` |
| `<crawler-excavator>` | a 20 tonne excavator digs a trench, its joints set by its rams; `progress` 0 to 1 is how much is dug; drag to turn it | tucks its arm and tracks back | `pieces/excavator/` |
| `<ladder-truck>` | an aerial ladder truck sets its jacks, raises, swings and extends; `progress` 0 to 1 is the ladder's extension; drag to turn it | replays the deployment | `pieces/ladder-truck/` |

## Install

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

1. Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; and the piece's script from `${CLAUDE_SKILL_DIR}/pieces/<piece>/`. The excavator and ladder truck also need `vehicle-geom.js` and `turntable.js` from the same assets folder.
2. Load them as classic scripts in this order: `atelier.js`, `creature-geom.js`, `machine-geom.js`, `vehicle-geom.js` if needed, `creature-base.js`, `turntable.js` if needed, then the piece.
3. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or define on your root the ones the runtime reads: `--ink --ink-2 --surface --accent --line-strong --focus --font-body --text-s --text-xs --space-1 --space-2 --space-3 --border-w --radius-control --corner-shape-control --dur-3`.
4. Give the element a width; its height follows from the view. Needs WebGL2.

## Building a new subject

A subject is one classic script that extends the engraving runtime the creatures use. Don't fork the renderer. Read `machine-geom.js` in `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/` (short), the header comment of `creature-base.js`, and the worked example `${CLAUDE_SKILL_DIR}/pieces/subway-car/` (script, test, demo) before writing. `pieces/excavator/` shows rams, dug ground and turning.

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

Metres, y up. A mesh is `C.createMesh()`; a vertex is `x y z, nx ny nz, u v w, material`. `C.append(to, from)` joins meshes by copying, so build what never moves once, cache it, and join it once per state rather than once a frame.

Strokes on a `prism` wall run along the extrusion when `depth` is at least the outline's longest edge, otherwise along the outline; end caps stroke along their longer side. So a tall panel hatches vertically: split a long wall into courses, or extrude a section along the body (the subway car extrudes its roof section along x to keep lengthwise strokes).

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

`C.METAL` 25 (strokes along u, dark toward a cylinder's edge), `C.GLASS` 26 (paper with three slanting strokes; `w` is the pane's half width, which sizes the strokes; a line is ruled where it meets its surround, add a gasket of `bar`s for a heavier frame), `C.RUBBER` 27 (black in every theme), `C.VAPOUR` 28 (broken strokes along u, fading as `w` goes 0 to 1; ghosts only: put the mesh in `build()`'s `ghosts`, then set `w` to distance from the source with `C.paint(plume, 0, C.VAPOUR, (x, y, z, u, v) => [u, v, t])`, and move `u` each frame for flow), `C.FOIL` 29 (irregular facets). Also 8 dark and 9 pale in every theme, 11 ink line, 4 and 5 accent. A number never changes meaning; the header of `creature-base.js` lists those in use. A new material is a change to the shared runtime, after which every creature has to be re-rendered and compared.

### 5. Wheels and rails

- One distance drives everything: ground speed equals wheel speed. Scroll the track by `s`, turn wheels by `wheelAngle(s, d)`. No separate wheel clock, or they skate.
- A pattern of `n` identical parts strobes near `n x rev/s = 30` at 60 frames a second. Keep the drawn `n x rev/s` at 12 or less with `displayRate`; above that, turn the pattern slower while the ground keeps the true speed. Never blur or ghost it.
- When the two differ, the caption states both rates.
- Trucks on a curve: each turns to the body by `asin((P / 2) / R)`, `P` between truck pivots, `R` the curve radius. Refuse a radius the real vehicle cannot take.

### 6. Before it is done

- Silhouette first; mass where the real thing carries it. No stick legs or struts where the real one is deep or trussed.
- Vary repeated parts (`row`, unequal widths). Even spacing reads as a zipper.
- A windscreen, two lamps and a coupler make a face. Set them as the real front does, unevenly where it is uneven, and judge it at the size shown.
- The accent marks one thing.
- Colours come only from tokens, through the materials.
- The frame holds the subject through the whole cycle and it fills the box. Test it by projecting every vertex through `view`, as `subway-car`'s test does.
- Reduced motion shows `pose()`, a still chosen to say what the thing does, not a frozen first frame.
- `describe()` is the text twin.
- Cutaways: `ghosts` are a half-tone dither with no outline. Ghost thin skins (doors, louvre panels), never a whole wall, or what sits behind it turns grey.
- Dark themes: large areas of material 9 (pale) glare, and an ink ring round them merges into a white block. Keep pale to small parts and look at nocturne early.
- Narrow screens: at 390 a whole vehicle is a few dozen pixels tall. Close in on the identifying end, as `subway-car` does below 560 px.
- Register a new piece: add its row to the table above (the library's checker fails without it).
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
| Glass strokes look stamped | glints shifted pane by pane; widths stay as the drawing gives them |

## Taste rules

- One vehicle per view, as the subject, with room around it. Never behind text.
- The page should be about the journey or the machine.
- Liveries stay in ink and paper; the accent is one badge or lamp.
- Say in the README what is sampled, sped up or invented.
