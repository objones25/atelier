# Filter bar

A search field and facet chips that show what each one is filtering by, for narrowing a table or list. Use it when people return to the same list with different questions. A short list needs only a search field, and running actions belongs in `command-palette`.

## Use

Copy `filter-bar.css` and `filter-bar.js`.

```html
<link rel="stylesheet" href="filter-bar.css">
<div id="filter"></div>
<ul id="deploys"></ul>
<script src="filter-bar.js"></script>
<script>
  const rows = [{ service: 'web', status: 'Live' }, { service: 'mailer', status: 'Failed' }];
  const show = (list) => document.getElementById('deploys').replaceChildren(...list.map((r) => Object.assign(document.createElement('li'), { textContent: `${r.service}: ${r.status}` })));
  const bar = filterBar(document.getElementById('filter'), {
    label: 'deploys',
    facets: [{ key: 'status', label: 'Status', options: ['Live', 'Failed'] }],
    onChange: (state) => {
      const hits = rows.filter((r) => filterBar.match(r, state));
      show(hits);
      bar.setCount(hits.length, rows.length);
    },
  });
  bar.set({});
</script>
```

With `data-table`, call `table.setRows(hits)` in `onChange`. The table keeps its sort, rows filtered away drop out of the selection and `onSelect` reports it. Pass the table's `empty` option for the "nothing matches" line.

## Knobs

- Options: `label` (used in "Search <label>"), `facets` (`key`, `label`, `options` as strings), `onChange(state)`, `hotkey` (`/`; `false` turns it off, and only one bar on a page should have it).
- `state()` and `set(state)` with `{ query, facets: { key: [values] } }`. `set` calls `onChange`.
- `setCount(shown, total)`, `destroy()`.
- `filterBar.match(item, state, searchKeys)`: every query word must appear somewhere in the searched keys (all keys by default); each facet matches any of its chosen values.
- CSS: `--filter-bar-height`, `--filter-bar-search` (field basis), `--filter-bar-active`, `--filter-bar-idle-border`.

## Accessibility and motion

A `search` landmark. `/` focuses the field and is ignored while typing elsewhere. Escape empties the field; Backspace in the empty field drops the last facet in use. Chips open on Enter, Space or Down, focus the first checkbox, move with arrows, Home and End, and close on Escape back to the chip. Each active chip has its own clear button. An active chip differs by border, weight and value text as well as fill. The count is a status region. Nothing animates.

## Source

The filter row on [Stripe's changelog](https://docs.stripe.com/changelog).
