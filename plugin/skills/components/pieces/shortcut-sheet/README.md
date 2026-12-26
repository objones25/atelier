# Shortcut sheet

The "?" overlay: every shortcut, grouped and filterable. It reads the command-palette action list and binds the keys itself, so the sheet, the palette hints and what the keys do can't disagree.

## Use

Needs `key-hint`. Copy `key-hint.css`, `key-hint.js`, `shortcut-sheet.css` and `shortcut-sheet.js`; add `command-palette` to search the same list.

```html
<link rel="stylesheet" href="key-hint.css">
<link rel="stylesheet" href="shortcut-sheet.css">
<button type="button" id="help">Keyboard shortcuts</button>
<script src="key-hint.js"></script>
<script src="shortcut-sheet.js"></script>
<script>
  const commands = [
    { group: 'Deploys', title: 'Next deploy', keys: 'j', run: () => console.log('next') },
    { group: 'In lists', title: 'Close any panel', keys: 'Escape' },
  ];
  const sheet = shortcutSheet({ commands });
  document.getElementById('help').onclick = sheet.open;
</script>
```

## Knobs

- CSS: `--shortcut-sheet-width` (44rem).
- `keys`: `KeyboardEvent.key` names joined by `+`, with `Mod`, `Shift`, `Alt`. Binding two commands to one combination, or any to `?`, throws.
- An entry without `run` is listed only, for keys another piece already handles (`Mod+k` for the palette).
- Options: `parent`, `single_keys` (true), `onSingleKeys(on)` to save the choice.
- Add commands before opening; the list is rebuilt each time. Sequences such as "g then d" are not supported.

## Accessibility and motion

A labelled modal dialog; Esc closes and focus returns. Single-character keys are ignored while typing and can be switched off in the sheet (WCAG 2.1.4). Enter and Space are left to the focused control, and nothing fires while a modal dialog is open. No motion of its own; the key chips follow key-hint.

## Source

[WCAG 2.1.4 character key shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html).
