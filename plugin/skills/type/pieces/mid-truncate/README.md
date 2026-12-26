# mid-truncate

Shortens a long id, hash, path, branch or URL in the middle, so both ends stay readable: in a table of deploys or a log view, the ends are what tell two rows apart, and an end ellipsis removes one of them. Not for prose, titles or names, where a missing middle changes the meaning.

## Use
Copy `mid-truncate.js` and `mid-truncate.css`.

```html
<link rel="stylesheet" href="mid-truncate.css">
<div style="max-width: 14rem"><mid-truncate>services/billing/adapters/payment-gateway/retry_policy.ts</mid-truncate></div>
<script src="mid-truncate.js"></script>
```

The element takes the width of its text, up to the width of its container, and refits when either changes. Containers that size to their content need a hand:

- Table cells: `table-layout: fixed` on the table.
- Flex items: `min-width: 0` on the item, and on any wrapper between it and the element.
- Grid columns: `minmax(0, 1fr)`.

The text is read once, as plain text (markup inside is dropped). To change it later set `el.value = '…'`, not `textContent`.

## Knobs
`--mid-truncate-tail` (8): characters kept at the end. 0 gives an end ellipsis. When there is less room than twice the tail, both ends share it. A value that is not a whole number throws. `--mid-truncate-select` (`--accent-soft`): highlight of the selected string.

## Accessibility and motion
The full string is the element's text: screen readers get it, and the shortened copy and the pop-up are `aria-hidden`. A click selects the whole string, so copying gives all of it. Only a shortened value takes a tab stop; inside a link or button, that outer element is the stop. Focus or hover shows the full value beside it, the pointer can move onto it, and Escape or scrolling closes it. Nothing animates.

## Source
[Geist MiddleTruncate](https://vercel.com/geist/middle-truncate).
