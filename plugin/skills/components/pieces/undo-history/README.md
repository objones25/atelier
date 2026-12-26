# Undo history

A list of the changes made, newest on top, with a marker on the current state. Choosing an entry walks the document back or forward to it. Use it where people make a series of reversible edits and need to see them. For one destructive button with a way back, `undo-action` is enough; the two can share a page.

## Use

Copy `undo-history.css` and `undo-history.js`.

```html
<link rel="stylesheet" href="undo-history.css">
<p id="title">Harbor dredging</p>
<button type="button" id="rename">Rename</button>
<div id="history"></div>
<script src="undo-history.js"></script>
<script>
  const title = document.getElementById('title');
  const history = undoHistory(document.getElementById('history'), { label: 'Edits', start: 'As opened' });
  document.getElementById('rename').onclick = () => {
    const from = title.textContent, to = 'Harbor dredging, version 2';
    title.textContent = to;
    history.push({ label: 'Renamed the story', undo: () => { title.textContent = from; }, redo: () => { title.textContent = to; } });
  };
</script>
```

Make the change first, then `push` it. `undo` and `redo` must not call `push`; doing so throws.

## Knobs

- Options: `label` (required), `start` (name of the state before any change, "Start"), `max` (100; older entries drop off and the bottom row reads "Earlier changes"), `keys` (true; false leaves the keyboard shortcut to someone else, for a second history on one page).
- Returns `push`, `go(index)`, `undo()`, `redo()`, `index` (applied changes) and `destroy()`.
- `undoHistory.stack(max)` is the same state machine without DOM: `push`, `go`, `entries`, `at`.
- CSS: `--undo-history-current` (marker colour), `--undo-history-height` (20rem).
- If an `undo` or `redo` throws, the marker stays at the last state that succeeded and the error reaches you.

## Accessibility and motion

The list is one tab stop; Up, Down, Home and End move through it, Enter or Space jumps. The current entry has `aria-current="step"` and the word "now", undone ones say "undone". A jump is announced ("Back to: Renamed the story"). Ctrl or Command with Z undoes and with Shift redoes, except in a text field, and not when another handler has already taken the press. With `undo-action` on the same page, create `undoActions` first so a pending toast gets the key. Nothing animates.

## Source

[Blender's undo history](https://docs.blender.org/manual/en/latest/interface/undo_redo.html).
