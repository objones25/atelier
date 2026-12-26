# Radial menu

A pie menu of 2 to 8 wedges around its button, or around the pointer on right-click. Use it for a fixed set of short actions on a canvas, map or plan. For long labels or more than eight actions use anchor-menu.

## Use

Copy `radial-menu.css` and `radial-menu.js`.

```html
<link rel="stylesheet" href="radial-menu.css">
<div id="plan">Floor plan</div>
<button type="button" id="actions">Room actions</button>
<script src="radial-menu.js"></script>
<script>
  radialMenu(document.getElementById('actions'), {
    label: 'Room actions', area: document.getElementById('plan'),
    items: [{ label: 'Hang', onSelect() {} }, { label: 'Light', onSelect() {} }, { label: 'Loan', disabled: true }],
  });
</script>
```

## Knobs

- CSS: `--radial-menu-size` (16.5rem), `--radial-menu-fill`.
- JS: `radialMenu(trigger, { label, items: [{ label, onSelect, disabled }], area })`, returns `{ destroy() }`. `area` is optional. Keep labels to one short word.

## Accessibility and motion

Menu pattern: opening focuses the first wedge; arrows cycle, Home, End and first letters jump, Enter or Space chooses, Esc and Tab close and return to the button. The keyboard menu key over `area` opens it at the middle. Disabled wedges stay focusable and do nothing. The focus ring is the wedge outline. Reduced motion removes the spin-in.

## Source

[Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API).
