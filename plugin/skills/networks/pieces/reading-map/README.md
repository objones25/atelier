# Reading map

Items placed by date (across) and a number (up), with the citations between them. For a reading list or a decision log it separates foundations from recent work with no layout algorithm to trust.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `reading-map.js` and `reading-map.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="reading-map.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="reading-map.js"></script>
<script>
const data = {
  nodes: [{ id: 'a', name: 'Use Postgres', date: '2024-03-04' }, { id: 'b', name: 'Outbox table', date: '2025-01-20' }],
  links: [{ from: 'b', to: 'a' }],
};
document.getElementById('slot').append(atelierGraph.readingMap(data));
</script>
```

Signature: `atelierGraph.readingMap(data, {y = "cited", verbs, size = "size"}) -> HTMLElement`, with `destroy()`. Every node needs `date` as `YYYY-MM-DD`; a link means "from cites to". `y` is `cited`, `cites` or `size` (every node then needs one, and `size` names it). Clicking a point emits `reading-map:select` with `{id}`.

Ceiling: 500 points; over it, a `RangeError`. Items with the same date and number sit on top of each other; the arrow keys and the table still reach each one.

## Knobs

`--reading-map-dot`, `--reading-map-link`.

## Accessibility and motion

One slider walks the items in date order (arrows, Page Up and Down, Home, End) and announces title, date and value; the line below names what the item cites and is cited by. The table sorts by any column. Cites are solid and cited-by dashed. Nothing moves.

## Versions

Single version.

## Source

[Litmaps axes](https://docs.litmaps.com/en/articles/9181490-use-and-edit-litmaps-visualization).
