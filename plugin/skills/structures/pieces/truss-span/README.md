# Truss span

A through truss in side elevation as a capacity gauge. The load crosses it as a three-axle truck and every member's force is solved again as the truck moves. Each member's line follows the larger of its two peaks over a whole crossing, so it never changes kind on the way: doubled when mostly pulled, a solid bar when mostly pushed, dashed when it stays under 3% of the governing force throughout. A member that carries the other way at this moment is read as reversed. Width follows the force of the moment. The member that governs takes the accent and a pointer, and is named. Use it for a queue, a quota, a budget or a licence count where "how close to the limit, and what goes first" is the question. Do not use it for engineering: the force model illustrates your quantity and rates no bridge.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/assets/truss.js`, `${CLAUDE_SKILL_DIR}/pieces/truss-span/truss-span.js` and `truss-span.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="truss-span.css">
<truss-span load="62" capacity="100" unit="t" label="Ingest queue"></truss-span>
<script src="facade.js"></script>
<script src="truss.js"></script>
<script src="truss-span.js"></script>
```

## Knobs

- `load`, `capacity` (default 100), `unit`, `label`: the data. Both are live. A negative load or one that is not a number throws and changes nothing on the page; the next good one is shown.
- `type`: `parker` (default, 170 ft in 10 panels), `pratt` and `warren` (170 ft, 8 panels) or `k` (320 ft, 8 panels).
- `--truss-span-ink`, `--truss-span-paper`, `--truss-span-accent`.
- `el.describe()`, `el.pause()`, `el.play()`; `trussSpan.analyse(truss, front_ft, load, capacity)` gives forces and shares without the element.

## The force model

Pin joints, a pin at one end and a roller at the other, solved by the method of joints. The load is the truck's whole weight; the bridge weighs nothing. Every member has the same rating: the most any member carries during a crossing when the load equals the capacity. So the member that governs peaks at exactly load divided by capacity, the same figure as the headline, at every load. Real members differ in section and buckle when pushed. The centre panels of the Pratt and Parker have crossed ties; the one that would be pushed hangs slack and is drawn faint. Under 100 px wide a plain truss bridge is drawn, with no truck and no forces.

## Accessibility and motion

The load is a `role="meter"` whose text names the limit and the member that governs. The drawing is one tab stop: arrow keys, Home and End read each member's force at this moment, worded as "now"; Escape goes back to the one that governs. A hidden table lists every member's role and peak over a crossing. The truck waits a third of the way over, then drives round; it stops while a member is being read (focus leaving lets the member go), offscreen, on hidden tabs and with the pause button. Under reduced motion and in a theme with no motion it stands at the third point. Status never rests on colour: force is line shape, the governing member has a pointer and is named, and over limit is written with a glyph.

## Source

- Parker proportions: [HAER AR-38, Wyman Bridge, sheet 1](https://commons.wikimedia.org/wiki/File:Cover_Sheet_and_West_Elevation_-_Wyman_Bridge,_Spanning_West_fork_of_White_River_at_County_Road_48,_Fayetteville,_Washington_County,_AR_HAER_ARK,72-FAYVI,2-_(sheet_1_of_3).png), 170 ft in 10 panels; joint depths of 17, 22.7, 24, 24.7 and 24.8 ft are estimated from the elevation.
- Which truss is which: [HAER truss identification poster](https://www.nps.gov/subjects/heritagedocumentation/upload/HAER-Truss-Poster_508.pdf).
- Design values, with no source: Pratt and Warren 8 panels 1.4 panels deep; K 320 ft, 2 panels deep; the truck's axles 14 ft apart carrying 20, 40 and 40%; speed 20 m/s; wheels 3.4 ft; the 4 s rest; "idle" below 3% of the governing force; water 26 ft below the deck.
