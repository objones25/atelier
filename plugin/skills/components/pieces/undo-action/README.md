# Undo instead of confirm

Destructive buttons without "Are you sure?". `undoActions` acts at once and offers Undo in a toast. `holdAction` is for what can't be reversed: it fires only after the button is held. Prefer undo whenever the delete can be soft.

## Use

Needs the `toast-stack` piece. Copy `toast-stack.css`, `toast-stack.js`, `undo-action.css` and `undo-action.js`.

```html
<link rel="stylesheet" href="toast-stack.css">
<link rel="stylesheet" href="undo-action.css">
<p id="draft">Harbor dredging <button type="button" class="undo-action" id="remove">Remove</button></p>
<button type="button" id="purge">Delete all readings</button>
<script src="toast-stack.js"></script>
<script src="undo-action.js"></script>
<script>
  const undoable = undoActions(toastStack());
  const draft = document.getElementById('draft');
  const remove = document.getElementById('remove');
  remove.onclick = () => undoable.run({
    trigger: remove,
    title: (n) => (n === 1 ? 'Draft removed' : `${n} drafts removed`),
    act: () => { draft.hidden = true; return () => { draft.hidden = false; return remove; }; },
  });
  holdAction(document.getElementById('purge'), () => console.log('purged'));
</script>
```

## Knobs

- CSS: `--undo-action-tone` (`--bad`).
- `run({ act, title, trigger })`: `act()` returns its reverse; the reverse may return the element to focus. `trigger` matters only when the action removes it.
- Repeated actions share one toast with "Undo all", newest reversed first, up to 50. Dismissing the toast gives up the undo.
- `undo()` reverses everything pending. `holdAction(button, run, { hold_ms })` defaults to 1200 ms.

## Accessibility and motion

The undo toast never times out. Ctrl or Command with Z undoes, except inside a text field. If the pressed button disappears, focus moves to Undo. Hold works with pointer, Space and Enter; letting go, leaving or Escape cancels. A screen reader's activation can't hold, so it takes two activations within 5 seconds, and a description says so. With reduced motion or a theme with zero durations there is no sweeping fill, only the "Keep holding" label.

## Source

Project idea; no external source. [`<button>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button).
