# Elevation plate

One building's front elevation, generated from a few numbers and drawn line by line, with a lettered key and a scale bar. Use it as a portfolio or docs hero, a section header, or a 404. Do not use it to show data: every part is architecture.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/pieces/elevation-plate/elevation-plate.js` and `elevation-plate.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="elevation-plate.css">
<elevation-plate bays="5" floors="2" seed="7" label="14 Alder Row"></elevation-plate>
<script src="facade.js"></script>
<script src="elevation-plate.js"></script>
```

## Knobs

- `bays` (3, 5 or 7), `floors` (upper floors, default 2), `seed`: the same number always draws the same building. It picks the bay rhythm (even, wider centre or wider ends), window heads (pediments, hoods or arches), sashes, cornice, ground floor (arcade, shopfronts or plain), wall (stucco, brick or banded), corners (quoins or pilasters) and roof (balustrade, panels or mansard), as well as the keystones, the open shutter and the drawn blind. The key names the parts for the style drawn. `label`.
- `unbuilt`: the plot and a dashed envelope, for a page that is not there.
- `--elevation-plate-ink`, `--elevation-plate-paper`, `--elevation-plate-accent`. Set the width on the element or its container; the drawing is made at that size.
- `el.describe()`; `structuresFacade.facade({ bays, floors, seed, plan })` returns the line work in metres and the `style` picked.

## Accessibility and motion

The SVG carries the description as its label, and the key is a real list of buttons: focusing or pointing at one puts its part in the accent, and pointing at the part does the reverse. The plate draws once, in about 4 seconds: ground, outline, floor lines, openings, mouldings, then shade. Under reduced motion, in print and in brutalist it is simply finished.

## Source

The order of line weights by depth: [Life of an Architect](https://www.lifeofanarchitect.com/architectural-graphics-101-line-weight/). The look of surrounds, pediments and quoins: [Letarouilly's elevation of the Palazzo Muti Papazzurri](https://commons.wikimedia.org/wiki/File:Edifices_de_Rome_moderne_1944_(142371814).jpg). The proportions are design values, not measured from a building.
