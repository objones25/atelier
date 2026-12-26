# Command palette

A searchable list of every action, on a native `<dialog>`. Reach for it when an app has more actions than fit in its toolbar, especially ones used by keyboard. Skip it for under about eight actions, where buttons are faster.

## Use

Copy `command-palette.css` and `command-palette.js`.

```html
<link rel="stylesheet" href="command-palette.css">
<button type="button" id="search">Search commands</button>
<script src="command-palette.js"></script>
<script>
  const palette = commandPalette({ commands: [
    { group: 'Deploys', title: 'Roll back production', hint: 'to 4f2a91c', keywords: 'revert undo', run: () => console.log('rollback') },
    { group: 'Logs', title: 'Tail api-gateway logs', run: () => console.log('tail') },
  ] });
  document.getElementById('search').onclick = palette.open;
</script>
```

## Knobs

- CSS: `--command-palette-width` (36rem), `--command-palette-top` (12vh).
- Commands: `title`, and optionally `group`, `hint`, `keys`, `keywords`, `run`. `keys` shows as the hint; entries without `run` are left out. The same list drives `shortcut-sheet`, which binds the keys.
- Options: `commands`, `parent` (mount point, which also picks the theme), `hotkey` (letter used with Command or Ctrl, default `k`, `null` for none), `placeholder`.
- `commandPalette.match(query, text)` returns `{ score, at }` or `null`.
- Results are capped at 50 while searching.

## Accessibility and motion

Combobox input plus listbox, with `aria-activedescendant`, so focus stays in the input. Up and Down wrap, Enter runs, Esc closes and focus returns to the opener. Home and End move the text caret. A status line announces the result count. The selected row is a filled block, and matched letters are underlined and bold, so neither relies on hue. It opens with no animation, so reduced motion needs no branch.

## Versions

`command-palette.v1.js` filters by substring in source order. Critique after building it: "rbp" finds nothing, matches are not shown, groups are lost, there is no count or empty message, arrows stop at the ends, and a screen reader hears no options because there are no roles.

v2 (`command-palette.js`) matches subsequences and ranks word starts and adjacent letters higher, underlines what matched, groups the unfiltered list, searches `group` and `keywords` too, and has the combobox roles. The matcher takes each later letter greedily, so for some strings it underlines a worse set of letters than the best one.

## Source

[APG combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [Rauno on command menus](https://rauno.me/craft/interaction-design), [`<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog).
