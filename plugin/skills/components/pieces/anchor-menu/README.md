# Anchor menu and tooltip

A dropdown menu and a tooltip placed with CSS anchor positioning, with measured coordinates where the browser lacks it. Use the menu for row actions and the tooltip for one sentence of why. Never put anything interactive in the tooltip.

## Use

Copy `anchor-menu.css` and `anchor-menu.js`.

```html
<link rel="stylesheet" href="anchor-menu.css">
<button type="button" popovertarget="actions">Actions</button>
<div id="actions" popover role="menu" aria-label="Deploy actions">
  <button type="button" role="menuitem">Deploy now <span class="anchor-menu__hint">D</span></button>
  <button type="button" role="menuitem">Cancel build</button>
</div>
<button type="button" id="why">Why is it waiting?</button>
<script src="anchor-menu.js"></script>
<script>
  anchorMenu(document.getElementById('actions'));
  anchorTip(document.getElementById('why'), 'One production deploy runs at a time.');
</script>
```

## Knobs

- CSS: `--anchor-menu-width` (15rem), `--anchor-menu-gap`.
- `anchorMenu(menu, { fallback })` and `anchorTip(trigger, text, { fallback, delay_ms })` (hover waits `delay_ms`, default 400; focus, or moving straight from another tip, opens at once); `fallback: true` forces the script path for testing.
- Items are read when the menu is wired. `aria-disabled="true"` items stay focusable and do nothing.
- Menu hints are labels only; bind the keys yourself.

## Accessibility and motion

Menu button pattern: Down or Up opens at the first or last item, arrows wrap, Home, End and first-letter jump, Esc and Tab close and return to the button. The tooltip opens on hover and focus, stays while the pointer is on it, closes on Esc and is linked with `aria-describedby`. Reduced motion removes the fade.

## Source

[`position-area`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position-area) and [`anchor-name`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/anchor-name) (MDN lists these as newly available since January 2026, as of 2026-12-24, which is why there is a fallback), [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API).
