# Data table

A sortable table with keyboard row selection and inline edit. Use for queues and inventories people act on. A table that is only read should be a plain `<table>`, which is simpler for screen readers than a grid.

## Use

Copy `data-table.css` and `data-table.js`.

```html
<link rel="stylesheet" href="data-table.css">
<div id="queue"></div>
<script src="data-table.js"></script>
<script>
  const table = dataTable(document.getElementById('queue'), {
    label: 'Deploy queue',
    columns: [{ key: 'build', label: 'Build' }, { key: 'note', label: 'Release note', editable: true }, { key: 'seconds', label: 'Build (s)', numeric: true }],
    rows: [{ id: 1, build: 'b07de44', note: 'Retry on card timeouts', seconds: 120 }, { id: 2, build: 'b07fd33', note: 'Cache warm-up', seconds: 173 }],
    onSelect: (ids) => console.log(ids),
    onEdit: (change) => console.log(change),
  });
</script>
```

## Knobs

- CSS: `--data-table-height` (24rem), `--data-table-row-pad`, `--data-table-selected`.
- `data-density="compact"` on the root element, at any time. The demo drives it with the `view-switch` piece.
- Options: `label`, `columns` (`key`, `label`, `numeric`, `editable`, `validate(string)`), `rows`, `rowKey` (`id`), `empty` (text shown with no rows, "No rows."), `onSelect(keys)`, `onEdit({ key, column, value, previous })`.
- `selected()`, `clear()` (empties the selection), `setRows(rows)` (keeps the sort and the selection of rows that remain), `destroy()`. `onSelect` fires whenever the selection changes, including when `clear` or `setRows` drops selected rows.
- Every row is rendered, which suits up to a few thousand. `onEdit` is told after the cell changes; if the save fails, call `setRows` with the old value and say so.

## Accessibility and motion

`role="grid"` with one tab stop. Arrows move by cell, Home and End to the row ends (with Ctrl or Command, to the first or last row), Page Up and Down by ten. Space toggles the row, Shift with Space or arrows selects a range, Ctrl or Command with A selects all, Escape clears. Enter on a header sorts; Enter or F2 on a dotted cell edits, Enter saves, Escape cancels. Sorting sets `aria-sort` and is announced, as are saves and rejected values. A value left invalid when focus moves away is discarded and announced. Selection shows as checkbox and fill. No animation.

## Source

[APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/).
