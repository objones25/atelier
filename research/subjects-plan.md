# Subjects plan: buildings, civil works and vehicles

Written 2026-12-27. Question: how should atelier grow from animals and three building plates into a library of engraved machines, vehicles and structures that a new agent can build from?

## What exists

- `creatures` kit: 15 animals on the WebGL2 engraving runtime (`creature-base.js`, `creature-geom.js`). Materials 0 to 24 are in use; 25 to 39 are free.
- `structures` kit: `crane-progress`, `elevation-plate`, `city-skyline`. All three are SVG, sharing `assets/facade.js`, not the WebGL runtime.
- `research/machines.md`: robot arm, steam locomotive, saucer, quadruped walker, Saturn V, road bicycle, 2CV. None built. Its proposed materials 24 to 28 collide with the turtle's 24; renumber them from 25.
- `research/structures.md`: elevation, skyline, street, cutaway house, `span-load` bridge gauge, sun study, block map, rotunda section.

## Kit split

The split follows what the subjects share in geometry and motion, because that decides which helpers get written once.

| Kit | Subjects | What they share |
|---|---|---|
| `structures` (existing) | buildings, bridges, dams, towers | Static masses read through line weight and one sun; load paths (cable, arch, truss) as the "motion"; SVG for elevations, the runtime for anything that turns |
| `vehicles` (new) | road and rail: cars, trucks, buses, motorcycles, locomotives, subway cars, trams, funiculars | A wheel on a ground or rail line. Ground speed equals wheel speed, spokes alias near 30 patterns per second, suspension travels against a scrolling ground. Shared parts: wheel and tyre, bogie, axle, articulated coupling |
| `craft` (new) | water, air and space: ships, boats, submarines, planes, helicopters, airships, launchers, capsules, stations, landers | No ground (`ground: false`); they move through a medium shown as vapour ghosts (wake, contrail, plume, bubbles). Shared parts: lathed hulls and fuselages, rotors and propellers at a displayable rate, control surfaces with ranges |

Robots (arm, walker) and the saucer stay in `research/machines.md` for a later `machines` kit; they share joints and IK with the creatures more than wheels with the vehicles.

Rovers sit in `craft` with the other space subjects even though they have wheels. Helpers shared across kits (wheel, rotor, hull loft) live in `skills/creatures/assets/` beside the runtime, which every model kit already loads, so no kit depends on another kit's `assets/`.

## Research territories

One researcher each, one file each:

| File | Territory |
|---|---|
| `research/subjects-buildings.md` | building types the skyline lacks |
| `research/subjects-bridges.md` | bridges and civil works |
| `research/subjects-rail.md` | rail |
| `research/subjects-road.md` | road |
| `research/subjects-water.md` | water |
| `research/subjects-air.md` | air |
| `research/subjects-space.md` | space |

Synthesis of shared parts: `research/subjects-shared.md`.
