# Key hint

Keycaps that sink and light while the real key is held, so reading a shortcut doubles as trying it. Use in shortcut sheets, footers, empty states and menus. Don't decorate every button with one.

## Use

Copy `key-hint.css` and `key-hint.js`.

```html
<link rel="stylesheet" href="key-hint.css">
<p>Search <kbd class="key-hint" data-keys="Mod+k"></kbd></p>
<script src="key-hint.js"></script>
<script>keyHint();</script>
```

## Knobs

- `data-keys`: `KeyboardEvent.key` names joined by `+`, plus `Mod` (Command on Apple platforms, Ctrl elsewhere). The plus key itself can't be written this way.
- CSS: `--key-hint-bg`, `--key-hint-edge`.
- `keyHint.label('Mod+k')` gives the keys as plain text.
- `keyHint(root)` returns `{ destroy() }`. Call it again after adding chips, after destroying the previous one.

## Accessibility and motion

Real nested `<kbd>` elements with the key name as text. Symbol caps carry the word in `title`. Only the display changes on key press; no shortcut is bound. Reduced motion swaps state with no travel.

## Source

[`<kbd>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/kbd), [command menu entry in the research notes](https://rauno.me/craft/interaction-design).
