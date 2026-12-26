# Adjacency matrix

Rows and columns are the items, a cell is a link. No lines cross at any density: blocks show modules and a full column shows what everyone depends on. It is poor at showing paths, so pair it with `path-finder`.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `adjacency-matrix.js`, `adjacency-matrix.css` and the foundations `atelier.js`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="adjacency-matrix.css">
<div id="slot"></div>
<script src="atelier.js"></script>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="adjacency-matrix.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.adjacencyMatrix(data));
</script>
```

Signature: `atelierGraph.adjacencyMatrix(data, options) -> HTMLElement`, with `destroy()`. Options: `order` (`group`, the default; `cluster`; `degree`; `name`), `verbs`, `unit` (what a link value counts), `title`. It fires `adjacency-matrix:select` with `{from, to}` on a click or Enter on a filled cell.

Over 500 items it throws. Over 200 the names are dropped and cells shrink to fit about 800px; the line above the grid still names the cell under the crosshair.

`cluster` is reverse Cuthill-McKee, which pulls linked items toward the diagonal. It is cheap and not the best at showing blocks: optimal-leaf-ordered hierarchical clustering scored higher in [ReorderBench](https://arxiv.org/html/2408.12169v2) and is not built here.

## Knobs

`--adjacency-matrix-ink` (cell colour), `--adjacency-matrix-height` (where it starts to scroll, 34rem).

## Accessibility and motion

The canvas is hidden from screen readers. A [grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) with one real cell lies over it: arrows move, Home and End go to the ends of a row, with Ctrl to the first and last cell, Page Up and Down jump ten rows. Each move is announced, as "a imports b, 3 names". Two tables give every link by weight and the links per item. Cycle cells are a ring and dot, a shape and not a colour. Nothing moves.

## Versions

Single version.

## Source

[Les Misérables co-occurrence](https://bost.ocks.org/mike/miserables/).
