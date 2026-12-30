# Slab block

A long apartment slab on pilotis, after Le Corbusier's Unité d'Habitation in Marseille, where each flat is one record with a name and a status. Use it to answer "which of these units need attention?" for flats, rooms, berths or any set of 2 to 370 addressable things. Beside it the end of the block is cut open to show how two duplex flats interlock round a corridor, with the chosen flat filled. Do not use it for data with no natural "one of these", or for a handful of items, which would leave a long blank slab.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/pieces/slab-block/slab-block.js` and `slab-block.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="slab-block.css">
<slab-block label="Block A">
  <ul>
    <li>Flat 101</li>
    <li data-state="warn" data-note="filter due">Flat 102</li>
    <li data-state="bad" data-note="burst pipe">Flat 103</li>
    <li data-state="off">Flat 104</li>
  </ul>
</slab-block>
<script src="facade.js"></script>
<script src="slab-block.js"></script>
```

One `<li>` per flat, in reading order: top row first, left to right. Flats fill in list order, so inserting or removing a record moves every one after it to a different window; keep a place for each flat in the list (`data-state="off"` if it is empty). `data-state` is `ok` (the default, an open loggia), `off` (closed shutter), `warn` (blind half down) or `bad` (boarded). `warn` and `bad` count as needing attention. `data-note` is added to the words. Any `<ul>` that is a direct child is read, whatever its class. Changes to the list redraw the block, and focus stays on the same record.

Places with no record are drawn as blank wall. More records than places, an empty name or an unknown state raise an error, and the block shows the message in place of the drawing and the step buttons.

## Knobs

- `bays` (1 to 37) and `stacks` (1 to 5, three floors each). Both default to fit the records: 12 to 37 bays, and 37 bays by 5 stacks above 288.
- `label`, `noun` (default `flats`): what the records are, as a plural in s, such as `berths` or `replicas`. With another noun the sentence about the flat's stair is left out.
- `seed` (loggia furnishings and concrete grain).
- `--slab-block-ink`, `--slab-block-paper`, `--slab-block-accent` (the chosen flat only).
- `el.select(i)` (a `RangeError` for a flat with no record), `el.describe()`; `slabBlock.plan`, `.slot`, `.move` and `.describe` work without the element.

## Accessibility and motion

A flat is always chosen: at first the first urgent one, else the first that needs attention, else the first flat, and it follows the data until somebody chooses. The flats are a grid with one tab stop: arrow keys, Home and End move and choose; with Alt, Ctrl or Meta held they are left to the browser. With no records it is not a tab stop. A line below reads the chosen flat, with large Previous and Next buttons for touch, where a flat is too small to aim at. Flats that need attention are listed as buttons under it, urgent ones first and then in list order, and every flat is a button in the list that opens from "All flats". Status is told by shutter shape and words, not colour. Nothing animates.

Under 200 px wide the element draws one end of an apartment block instead, seven floors on short piers, with no grid and no statuses; the count, lists and buttons stay.

## Numbers

Cited:

- 137 m long, 24 m deep, 56 m high on 18 levels, 337 apartments, cross walls 3.66 m apart, two duplexes interlocking round a corridor every third floor: [ArchEyes](https://archeyes.com/?p=37700).
- Shopping streets on floors 7 and 8 (that page gives 135 m and 330 homes): [Fondation Le Corbusier](https://www.fondationlecorbusier.fr/en/?p=15892).
- 2.26 m ceilings, the Modulor raised-arm height: [Modulor](https://en.wikipedia.org/wiki/Modulor).

Design values, not measured from a drawing (none with dimensions was found): 2.7 m storeys, 7 m pilotis and their width, taper and spacing, the shop, restaurant and terrace fittings in the section, the 3.1 m parapet, the lift strip and its place, the 3 m corridor, which flat goes up and which down, stairs, loggia furnishings, and everything on the roof (its funnels, vault, lift housing and track rail follow the building's known roof terrace, but their sizes and places are invented). Blocks smaller than 37 bays by 5 stacks are not the Marseille building.

## Source

The research idea of a status board drawn as a building, and the slab itself: [Unité d'Habitation](https://en.wikipedia.org/wiki/Unit%C3%A9_d%27habitation).
