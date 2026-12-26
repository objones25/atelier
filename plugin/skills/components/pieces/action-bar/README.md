# Action bar

Bulk actions for whatever is selected in a table or list. It appears under the list, stays at the bottom of the screen while the list scrolls, says how many are selected and clears on Escape. Use it where selecting rows should lead to doing something. For one action on one row, put a button or menu on the row.

## Use

Copy `action-bar.css`, `action-bar.js`, `data-table.css` and `data-table.js`.

```html
<link rel="stylesheet" href="data-table.css">
<link rel="stylesheet" href="action-bar.css">
<div id="samples"></div>
<div id="actions"></div>
<script src="data-table.js"></script>
<script src="action-bar.js"></script>
<script>
  const rows = [{ id: 'FB-2041' }, { id: 'FB-2048' }, { id: 'FB-2055' }];
  const el = document.getElementById('samples');
  const table = dataTable(el, { label: 'Samples', columns: [{ key: 'id', label: 'Sample' }], rows, onSelect: (keys) => bar.update(keys) });
  const bar = actionBar(document.getElementById('actions'), {
    target: el,
    noun: ['sample', 'samples'],
    actions: [{ label: 'Print labels', run: (keys) => console.log(keys) }],
    onClear: () => table.clear(),
  });
</script>
```

Any list works: call `update(keys)` when its selection changes and empty it in `onClear`.

## Knobs

- Options: `target` (the list's element, used for Escape and for returning focus), `noun` (`['row', 'rows']`), `actions` (`label`, `run(keys)`, `danger`), `onClear()`.
- `update(keys)`, `clear()`, `destroy()`. `data-table` calls `onSelect` when `setRows` drops selected rows, so the bar follows on its own.
- CSS: `--action-bar-inset` (distance from the bottom), `--action-bar-bg`.

## Accessibility and motion

A `toolbar` with one tab stop; Left, Right, Home and End move between actions. It never takes focus by appearing. The count is announced politely when it changes, and clearing says so. Escape clears from the bar, the list or an unfocused page, and leaves open dialogs and menus to close first. If the bar goes away while it has focus, focus returns to the list. `danger` adds a heavier border, so name the action plainly ("Discard") and make it undoable. It slides in; reduced motion just shows it. Toasts share the bottom corner: raise them with `--toast-stack-inset-block`.

## Source

"Take actions on selected issues" in [Linear's docs](https://linear.app/docs/creating-issues).
