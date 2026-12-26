---
name: kit
description: Starts a new kit (a new folder under plugin/skills, such as machines) and registers it everywhere the library, dashboard and atlas list kits. Use when adding a kit, when the first piece of a new kind does not fit an existing kit, or when a new kit is missing from the dashboard, atlas, router or counts.
argument-hint: "<kit name> <one line on what it holds>"
disable-model-invocation: true
---

Start the kit: $ARGUMENTS

A kit is a folder `plugin/skills/<kit>/` with `SKILL.md`, `pieces/` and, when pieces share code, `assets/`. The `structures` kit is the most recent full example: read its `SKILL.md` and `assets/` first.

## Before building

- Check that no existing kit fits. A kit earns its place with at least three pieces planned that share a kind of thing, not one piece.
- Models (machines, vehicles, robots) load the runtime from `skills/creatures/assets/` and follow `.claude/rules/models.md`. Don't fork the renderer.
- Shared code a kit's pieces need goes in its `assets/` with tests from the start. Structures' `facade.js` started there; the third copy rule in `pieces.md` covers the rest.

## Register it

`node --test scripts/gallery-kits.test.mjs` fails until the kit is in the manifest order, has a dashboard tile and has a router row. Run it first and fix what it names:

| Where | What |
|---|---|
| `scripts/build-manifest.mjs` | `ORDER` |
| `plugin/gallery/gallery.js` | `SHOWPIECE`: a piece and the selector of its main figure |
| `plugin/skills/atelier/SKILL.md` | the router row, and the kit count in the text |

No test covers these, so tick each by hand:

- [ ] `plugin/gallery/sky.js`: `FAMILY`, `HEROES` and `HUES`, the kit's own objects, its hero and its hue. Without them a new kit silently gets planets. Add the kit to the seed test in `scripts/gallery-kits.test.mjs`.
- [ ] `plugin/gallery/orrery.js`: `COMPOSED`, the cluster's arrangement. Pick one no other kit uses if the kit's objects call for it.
- [ ] `plugin/gallery/art.js`: the drawing of the kit's object, varied by the seed so no two pieces look the same (`showcase-pages.md`, "Uniform units").
- [ ] `plugin/gallery/atlas.html`: the help popover's sentence naming each kit's object.
- [ ] `scripts/atlas-data.mjs`: the kit's topics in `TOPICS`.
- [ ] `CLAUDE.md` (the "N kit skills" row), `README.md`, and the `description` in `plugin/.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.
- [ ] `CHANGELOG.md`: the kit under the next version.

Then `npm run manifest`, `node scripts/atlas-data.mjs` and `npm test`.

## Check

Look at the dashboard and atlas at 1440 and 390 before reporting, at rest and on hover, and send the screenshots as a checkpoint (`showcase-pages.md`). A kit whose atlas objects all look alike, or whose hero is smaller and plainer than its neighbours, is not done.
